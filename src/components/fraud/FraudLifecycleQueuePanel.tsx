import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, X } from 'lucide-react';
import {
  ALLOWED_TRANSITIONS,
  classifyRiskBand,
  getAlertScore100,
  mapLegacyStatusToStage,
  validateFraudTransition,
} from '../../data/fraudEngine';
import { formatInr } from '../../utils/security';
import type { FraudWorkflowStage, SynthFraudAlert } from '../../types/platform';

interface FraudLifecycleQueuePanelProps {
  alerts: SynthFraudAlert[];
  canDispose: boolean;
  denyReason?: string;
  actorId: string;
  onTransitionAlert: (params: {
    alertId: string;
    toStage: FraudWorkflowStage;
    reason: string;
    evidenceId: string;
    mlFeedbackSubmitted: boolean;
  }) => void;
}

export function FraudLifecycleQueuePanel({
  alerts,
  canDispose,
  denyReason,
  actorId,
  onTransitionAlert,
}: FraudLifecycleQueuePanelProps) {
  const [filter, setFilter] = useState<'ALL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'CLOSED'>('ALL');
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>(alerts[0]?.alertId ?? null);
  const [targetStage, setTargetStage] = useState<FraudWorkflowStage | ''>('');
  const [reasonNote, setReasonNote] = useState('');
  const [evidenceInput, setEvidenceInput] = useState('');
  const [sendFeedback, setSendFeedback] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const stageOf = (a: SynthFraudAlert): FraudWorkflowStage =>
    a.workflowStage ?? mapLegacyStatusToStage(a.reviewStatus);

  const visible = useMemo(() => {
    return alerts.filter((a) => {
      const score = getAlertScore100(a);
      const band = classifyRiskBand(score);
      const st = stageOf(a);
      if (filter === 'HIGH') return band === 'High';
      if (filter === 'MEDIUM') return band === 'Medium';
      if (filter === 'LOW') return band === 'Low';
      if (filter === 'CLOSED') return st === 'Closed';
      return true;
    });
  }, [alerts, filter]);

  const selectedAlert = alerts.find((a) => a.alertId === selectedAlertId) ?? null;
  const currentStage = selectedAlert ? stageOf(selectedAlert) : 'New';
  const allowedNext = selectedAlert ? ALLOWED_TRANSITIONS[currentStage] : [];

  const openAlert = (a: SynthFraudAlert) => {
    const st = stageOf(a);
    const nextOpts = ALLOWED_TRANSITIONS[st];
    setSelectedAlertId(a.alertId);
    setTargetStage(nextOpts[0] ?? '');
    setEvidenceInput(a.evidenceId ?? `EVD-202612-${a.alertId.slice(-4)}`);
    setReasonNote('');
    setSendFeedback(nextOpts[0] === 'Confirmed Fraud' || nextOpts[0] === 'False Positive' || nextOpts[0] === 'Closed');
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleSubmitTransition = () => {
    if (!selectedAlert) return;
    if (!canDispose) {
      setErrorMsg(denyReason ?? 'Disposition blocked by RBAC.');
      return;
    }
    if (!targetStage) {
      setErrorMsg('No further transition available from Closed state.');
      return;
    }
    const validation = validateFraudTransition({
      from: currentStage,
      to: targetStage,
      reason: reasonNote,
    });
    if (!validation.valid) {
      setErrorMsg(validation.error ?? 'Invalid transition.');
      return;
    }
    const finalEvd = evidenceInput.trim() || `EVD-202612-${selectedAlert.alertId.slice(-4)}`;
    onTransitionAlert({
      alertId: selectedAlert.alertId,
      toStage: targetStage,
      reason: reasonNote.trim(),
      evidenceId: finalEvd,
      mlFeedbackSubmitted: sendFeedback,
    });
    const nextAfter = ALLOWED_TRANSITIONS[targetStage];
    setTargetStage(nextAfter[0] ?? '');
    setReasonNote('');
    setErrorMsg(null);
    setSuccessMsg(
      `Transitioned ${selectedAlert.alertId}: ${currentStage} → ${targetStage} (evidence ${finalEvd}${sendFeedback ? ', queued for ML feedback FR-FD-014' : ''}).`
    );
  };

  return (
    <div className="space-y-4">
      {/* Filter Chips */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#E2E8F0]/70 dark:bg-[#162032] rounded-lg"
          role="tablist"
          aria-label="Filter fraud alerts by risk band"
        >
          {(['ALL', 'HIGH', 'MEDIUM', 'LOW', 'CLOSED'] as const).map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-[12px] font-medium rounded-md transition-colors cursor-pointer ${
                filter === f
                  ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white shadow-sm'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              {f === 'HIGH' ? 'High (71–100)' : f === 'MEDIUM' ? 'Medium (31–70)' : f === 'LOW' ? 'Low (0–30)' : f}
            </button>
          ))}
        </div>
        <span className="text-[12px] font-mono text-[#64748B] dark:text-[#94A3B8]">
          {visible.length} alerts · Workflow: New → Assigned → In Progress → Escalated → Outcome → Closed
        </span>
      </div>

      {/* Main Split Grid: Queue Table + Inspector Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Queue Table */}
        <div className="xl:col-span-7 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr className="bg-[#F8FAFC] dark:bg-[#162032] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                  <th className="py-2.5 px-4">Alert / Channel</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-3 text-right">Score</th>
                  <th className="py-2.5 px-3">Stage</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {visible.map((a) => {
                  const score = getAlertScore100(a);
                  const band = classifyRiskBand(score);
                  const st = stageOf(a);
                  const active = selectedAlertId === a.alertId;
                  return (
                    <tr
                      key={a.alertId}
                      onClick={() => openAlert(a)}
                      className={`cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#F0FDFA] dark:bg-[#134E4A]/20'
                          : 'hover:bg-[#F8FAFC] dark:hover:bg-[#162032]/50'
                      }`}
                    >
                      <td className="py-2.5 px-4">
                        <div className="font-mono font-semibold text-[#0F172A] dark:text-white">
                          {a.alertId}
                        </div>
                        <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                          {a.channel} · {a.branchId}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#0F172A] dark:text-white whitespace-nowrap">
                        {formatInr(a.amountInr)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            band === 'High'
                              ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                              : band === 'Medium'
                              ? 'text-[#B45309] dark:text-[#FBBF24]'
                              : 'text-[#0F766E] dark:text-[#5EEAD4]'
                          }`}
                        >
                          {score} ({band})
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11.5px] text-[#334155] dark:text-[#CBD5E1] whitespace-nowrap">
                        {st}
                        {a.mlFeedbackSubmitted && (
                          <span className="ml-1.5 text-[10px] text-[#0F766E] dark:text-[#5EEAD4]" title="Submitted to ML Feedback Loop (FR-FD-014)">
                            ML✓
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openAlert(a);
                          }}
                          className="text-[11.5px] font-medium text-[#1E3A5F] dark:text-[#60A5FA] hover:underline cursor-pointer"
                        >
                          Manage →
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Lifecycle Transition & Audit History Panel */}
        <div className="xl:col-span-5 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5 space-y-4">
          {!selectedAlert ? (
            <div className="text-[13px] text-[#64748B] dark:text-[#94A3B8]">
              Select any alert row to inspect details and execute workflow transitions.
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
                <div>
                  <h3 className="text-[14.5px] font-mono font-semibold text-[#0F172A] dark:text-white">
                    {selectedAlert.alertId}
                  </h3>
                  <div className="text-[11.5px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                    Stage: <strong className="text-[#0F766E] dark:text-[#5EEAD4]">{currentStage}</strong> · Actor: {actorId}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAlertId(null)}
                  aria-label="Close alert inspector"
                  className="p-1 rounded text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {selectedAlert.edgeCaseNote && (
                <div className="px-3 py-2 rounded bg-[#FFFBEB] dark:bg-[#78350F]/20 border border-[#FCD34D] dark:border-[#B45309] text-[12px] text-[#92400E] dark:text-[#FDE68A]">
                  {selectedAlert.edgeCaseNote}
                </div>
              )}

              {errorMsg && (
                <div className="px-3 py-2 rounded bg-[#FEF2F2] dark:bg-[#7F1D1D]/20 border border-[#FCA5A5] dark:border-[#991B1B] text-[12px] text-[#B91C1C] dark:text-[#FCA5A5]">
                  {errorMsg}
                </div>
              )}
              {successMsg && (
                <div className="px-3 py-2 rounded bg-[#F0FDFA] dark:bg-[#134E4A]/20 border border-[#99F6E4] dark:border-[#0F766E] text-[12px] text-[#0F172A] dark:text-[#E2E8F0]">
                  {successMsg}
                </div>
              )}

              {/* Transition Controls */}
              {allowedNext.length === 0 ? (
                <div className="flex items-center gap-2 text-[12.5px] text-[#0F766E] dark:text-[#5EEAD4] font-medium">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  Terminal state reached (Closed). Audit trail is sealed.
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label htmlFor="fraud-next-stage" className="block text-[12px] font-medium text-[#475569] dark:text-[#CBD5E1] mb-1">
                      Next Valid Stage ({currentStage} → …)
                    </label>
                    <select
                      id="fraud-next-stage"
                      value={targetStage}
                      onChange={(e) => {
                        const next = e.target.value as FraudWorkflowStage;
                        setTargetStage(next);
                        if (next === 'Confirmed Fraud' || next === 'False Positive' || next === 'Closed') {
                          setSendFeedback(true);
                        }
                      }}
                      className="w-full px-3 py-2 text-[12.5px] bg-[#F8FAFC] dark:bg-[#162032] border border-[#CBD5E1] dark:border-[#334155] rounded-md text-[#0F172A] dark:text-white"
                    >
                      {allowedNext.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="fraud-evidence-id" className="block text-[12px] font-medium text-[#475569] dark:text-[#CBD5E1] mb-1">
                      Evidence ID Reference
                    </label>
                    <input
                      id="fraud-evidence-id"
                      type="text"
                      value={evidenceInput}
                      onChange={(e) => setEvidenceInput(e.target.value)}
                      placeholder="EVD-202612-0419"
                      className="w-full px-3 py-1.5 text-[12px] font-mono bg-[#F8FAFC] dark:bg-[#162032] border border-[#CBD5E1] dark:border-[#334155] rounded-md text-[#0F172A] dark:text-white"
                    />
                  </div>

                  <div>
                    <label htmlFor="fraud-reason-note" className="block text-[12px] font-medium text-[#475569] dark:text-[#CBD5E1] mb-1">
                      Mandatory Reason Note <span className="text-[#B91C1C]">*</span>
                    </label>
                    <textarea
                      id="fraud-reason-note"
                      rows={2}
                      value={reasonNote}
                      onChange={(e) => setReasonNote(e.target.value)}
                      placeholder="Document analyst verification, customer callback, or evidence rationale…"
                      className="w-full px-3 py-2 text-[12px] bg-[#F8FAFC] dark:bg-[#162032] border border-[#CBD5E1] dark:border-[#334155] rounded-md text-[#0F172A] dark:text-white"
                    />
                  </div>

                  <label className="flex items-start gap-2 text-[12px] text-[#334155] dark:text-[#CBD5E1] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sendFeedback}
                      onChange={(e) => setSendFeedback(e.target.checked)}
                      className="w-4 h-4 mt-0.5 accent-[#1E3A5F] dark:accent-[#3B82F6]"
                    />
                    <span>
                      <strong>Submit Outcome to ML Feedback Loop (FR-FD-014)</strong>
                      <span className="block text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        Flags labeled disposition for next ML-001 / ML-002 retraining window.
                      </span>
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={handleSubmitTransition}
                    className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-[12.5px] font-medium rounded-md transition-colors cursor-pointer ${
                      canDispose
                        ? 'bg-[#1E3A5F] hover:bg-[#152C49] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-white'
                        : 'bg-[#E2E8F0] dark:bg-[#1E293B] text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    Execute Transition
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              {/* Transition Audit Timeline */}
              <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B] space-y-2.5">
                <h4 className="text-[12px] font-semibold text-[#0F172A] dark:text-white">
                  Alert Lifecycle Audit History ({selectedAlert.transitionHistory?.length ?? 0})
                </h4>
                <div className="space-y-2 max-h-[210px] overflow-y-auto pr-1">
                  {(selectedAlert.transitionHistory ?? []).slice().reverse().map((h) => (
                    <div
                      key={h.id}
                      className="p-2.5 rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#162032]/50 text-[11.5px] space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono">
                        <span className="font-semibold text-[#0F172A] dark:text-white">
                          {h.from} → {h.to}
                        </span>
                        <span className="text-[10.5px] text-[#0F766E] dark:text-[#5EEAD4]">
                          {h.evidenceId}
                        </span>
                      </div>
                      <div className="text-[#334155] dark:text-[#CBD5E1]">{h.reason}</div>
                      <div className="text-[10.5px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                        {h.actorId} · {h.timestamp}
                        {h.mlFeedbackSubmitted ? ' · ML Feedback ✓' : ''}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
