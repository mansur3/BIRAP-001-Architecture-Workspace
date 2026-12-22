import { useState } from 'react';
import { Check, PlusCircle, RotateCcw, ShieldAlert } from 'lucide-react';
import { DLQ_EXCEPTION_CATALOG, type InjectableFaultKind } from '../../data/lakehouseData';
import type { SynthDlqEvent } from '../../types/platform';

interface DlqWorkbenchPanelProps {
  dlqEvents: SynthDlqEvent[];
  canManage: boolean;
  denyReason?: string;
  onInjectFault: (kind: InjectableFaultKind) => void;
  onReplayDlq: (dlqId: string) => void;
  onApproveCorrection: (dlqId: string) => void;
}

const FAULT_BUTTONS: Array<{ kind: InjectableFaultKind; label: string }> = [
  { kind: 'NEGATIVE_AMOUNT', label: 'Inject Negative Amount (EX-003)' },
  { kind: 'MISSING_CUSTOMER_ID', label: 'Inject Missing customer_id (EX-001)' },
  { kind: 'DUPLICATE_TXN_ID', label: 'Inject Duplicate txn_id (EX-004)' },
  { kind: 'INVALID_CURRENCY', label: 'Inject Bad Currency (EX-002)' },
];

export function DlqWorkbenchPanel({
  dlqEvents,
  canManage,
  denyReason,
  onInjectFault,
  onReplayDlq,
  onApproveCorrection,
}: DlqWorkbenchPanelProps) {
  const [filterCode, setFilterCode] = useState<string>('ALL');
  const [showCatalog, setShowCatalog] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);

  const visible =
    filterCode === 'ALL'
      ? dlqEvents
      : dlqEvents.filter((d) => d.exceptionCode === filterCode);

  const quarantinedCount = dlqEvents.filter((d) => d.status === 'QUARANTINED').length;

  const guard = (fn: () => void, successMsg: string) => {
    if (!canManage) {
      setNotice(denyReason ?? 'Blocked by RBAC middleware.');
      return;
    }
    fn();
    setNotice(successMsg);
  };

  return (
    <div className="space-y-5">
      {/* Fault Injection Toolbar */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
            <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
              Quarantine Fault-Injection Controls
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowCatalog((v) => !v)}
            className="text-[12px] font-medium text-[#1E3A5F] dark:text-[#60A5FA] hover:underline cursor-pointer"
          >
            {showCatalog ? 'Hide EX-001–EX-012 Catalog' : 'View Full EX-001–EX-012 Catalog'}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {FAULT_BUTTONS.map((btn) => (
            <button
              key={btn.kind}
              type="button"
              onClick={() =>
                guard(
                  () => onInjectFault(btn.kind),
                  `Injected ${btn.label.replace('Inject ', '')} — quarantined and recorded in Audit_Log.`
                )
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium rounded-md border transition-colors cursor-pointer ${
                canManage
                  ? 'bg-[#F8FAFC] dark:bg-[#162032] text-[#0F172A] dark:text-[#E2E8F0] border-[#CBD5E1] dark:border-[#334155] hover:border-[#1E3A5F] dark:hover:border-[#3B82F6]'
                  : 'bg-[#F8FAFC] dark:bg-[#162032] text-[#94A3B8] border-[#E2E8F0] dark:border-[#334155] opacity-70'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
              {btn.label}
            </button>
          ))}
        </div>

        {notice && (
          <div className="px-3.5 py-2 rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#162032] text-[12px] text-[#0F172A] dark:text-[#F1F5F9]">
            {notice}
          </div>
        )}
      </div>

      {/* Expandable EX-001..EX-012 Exception Catalog */}
      {showCatalog && (
        <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
          <div className="px-5 py-3 border-b border-[#E2E8F0] dark:border-[#1E293B]">
            <h3 className="text-[14px] font-semibold text-[#0F172A] dark:text-white">
              Standardized Exception Taxonomy (EX-001 to EX-012)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr className="bg-[#F8FAFC] dark:bg-[#162032] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                  <th className="py-2 px-4">Code</th>
                  <th className="py-2 px-3">Exception</th>
                  <th className="py-2 px-3">Layer</th>
                  <th className="py-2 px-3">Rule</th>
                  <th className="py-2 px-3">Retryable</th>
                  <th className="py-2 px-4">Remediation SOP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {DLQ_EXCEPTION_CATALOG.map((ex) => (
                  <tr key={ex.code}>
                    <td className="py-2 px-4 font-mono font-semibold text-[#0F172A] dark:text-white whitespace-nowrap">
                      {ex.code}
                    </td>
                    <td className="py-2 px-3 text-[#0F172A] dark:text-[#E2E8F0] font-medium">
                      {ex.title}
                    </td>
                    <td className="py-2 px-3 font-mono text-[#64748B] dark:text-[#94A3B8]">
                      {ex.layer}
                    </td>
                    <td className="py-2 px-3 font-mono text-[#0F766E] dark:text-[#5EEAD4]">
                      {ex.ruleRef}
                    </td>
                    <td className="py-2 px-3 font-mono text-[11px] text-[#334155] dark:text-[#CBD5E1]">
                      {ex.retryable ? 'YES' : 'NO'}
                    </td>
                    <td className="py-2 px-4 text-[#475569] dark:text-[#94A3B8]">
                      {ex.remediation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quarantine Table */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
              Dead-Letter Queue (DLQ) &amp; Quarantine Table
            </h2>
            <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
              {quarantinedCount} active quarantined · Every replay or approved correction appends to the immutable Audit_Log.
            </p>
          </div>
          <label htmlFor="dlq-code-filter" className="sr-only">
            Filter DLQ by exception code
          </label>
          <select
            id="dlq-code-filter"
            value={filterCode}
            onChange={(e) => setFilterCode(e.target.value)}
            className="px-2.5 py-1.5 text-[12px] bg-[#F8FAFC] dark:bg-[#162032] border border-[#CBD5E1] dark:border-[#334155] rounded-md text-[#0F172A] dark:text-white cursor-pointer"
          >
            <option value="ALL">All Codes ({dlqEvents.length})</option>
            <option value="EX-001">EX-001 · Missing customer_id</option>
            <option value="EX-002">EX-002 · Invalid currency</option>
            <option value="EX-003">EX-003 · Negative amount</option>
            <option value="EX-004">EX-004 · Duplicate txn_id</option>
            <option value="EX-007">EX-007 · Forbidden CVV</option>
          </select>
        </div>

        <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
          {visible.map((ev) => (
            <div key={ev.dlqId} className="px-5 py-4 space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] font-mono">
                    <span className="font-semibold text-[#0F172A] dark:text-white">{ev.dlqId}</span>
                    <span className="text-[#B45309] dark:text-[#FBBF24] font-semibold">
                      {ev.exceptionCode}
                    </span>
                    <span className="text-[#64748B] dark:text-[#94A3B8]">· {ev.ruleRef}</span>
                    <span
                      className={`text-[11px] font-semibold ${
                        ev.status === 'CORRECTED_APPROVED' || ev.status === 'REPLAYED'
                          ? 'text-[#0F766E] dark:text-[#5EEAD4]'
                          : ev.status === 'DROPPED'
                          ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                          : 'text-[#B45309] dark:text-[#FBBF24]'
                      }`}
                    >
                      [{ev.status}]
                    </span>
                  </div>
                  <div className="text-[11.5px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                    Corr: {ev.correlationId} · Retries: {ev.retryCount} · {ev.sourceSystem} · {ev.timestamp}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={!ev.retryable || ev.status !== 'QUARANTINED'}
                    onClick={() =>
                      guard(
                        () => onReplayDlq(ev.dlqId),
                        `Replayed ${ev.dlqId} (${ev.exceptionCode}) to Silver ingestion — recorded in Audit_Log.`
                      )
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-medium rounded border transition-colors ${
                      !ev.retryable || ev.status !== 'QUARANTINED'
                        ? 'opacity-45 cursor-not-allowed bg-[#F8FAFC] dark:bg-[#162032] border-[#E2E8F0] dark:border-[#334155] text-[#64748B]'
                        : canManage
                        ? 'cursor-pointer bg-[#F8FAFC] dark:bg-[#162032] border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-white hover:bg-[#E2E8F0] dark:hover:bg-[#1E293B]'
                        : 'cursor-pointer opacity-70 bg-[#F8FAFC] dark:bg-[#162032] border-[#E2E8F0] dark:border-[#334155] text-[#94A3B8]'
                    }`}
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    Replay Event
                  </button>
                  <button
                    type="button"
                    disabled={ev.status === 'CORRECTED_APPROVED' || ev.status === 'DROPPED'}
                    onClick={() =>
                      guard(
                        () => onApproveCorrection(ev.dlqId),
                        `Approved remediation correction for ${ev.dlqId} — recorded in Audit_Log.`
                      )
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-medium rounded border transition-colors ${
                      ev.status === 'CORRECTED_APPROVED' || ev.status === 'DROPPED'
                        ? 'opacity-45 cursor-not-allowed bg-[#F8FAFC] dark:bg-[#162032] border-[#E2E8F0] dark:border-[#334155] text-[#64748B]'
                        : canManage
                        ? 'cursor-pointer bg-[#1E3A5F] text-white border-[#1E3A5F] dark:bg-[#2563EB] dark:border-[#2563EB] hover:bg-[#152C49]'
                        : 'cursor-pointer opacity-70 bg-[#F8FAFC] dark:bg-[#162032] border-[#E2E8F0] dark:border-[#334155] text-[#94A3B8]'
                    }`}
                  >
                    <Check className="w-3 h-3" aria-hidden="true" />
                    Approve Correction
                  </button>
                </div>
              </div>

              <div className="text-[12.5px] text-[#334155] dark:text-[#CBD5E1]">{ev.reason}</div>
              <pre className="p-2.5 rounded bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] text-[11.5px] font-mono text-[#334155] dark:text-[#E2E8F0] overflow-x-auto">
                {ev.payloadPreview}
              </pre>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
