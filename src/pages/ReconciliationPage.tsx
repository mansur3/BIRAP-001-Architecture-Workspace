import { useMemo, useState } from 'react';
import { CheckCircle2, Play, XCircle } from 'lucide-react';
import { PageHeader } from '../components/shell/PageHeader';
import {
  runThreeWayReconciliation,
  type ThreeWayReconBucket,
  type ThreeWayReconInput,
} from '../data/intelligenceEngines';
import { assertMutationAllowed } from '../services/birapApi';
import { formatInr } from '../utils/security';
import type { RoleName, SynthReconBreak } from '../types/platform';

interface ReconciliationPageProps {
  breaks: SynthReconBreak[];
  threeWayRecords?: ThreeWayReconInput[];
  role: RoleName;
  onRunReconciliation: (rail: SynthReconBreak['rail']) => void;
  onResolveThreeWay?: (id: string, note: string) => void;
}

const BUCKET_META: Array<{ key: ThreeWayReconBucket; label: string; colorClass: string }> = [
  { key: 'MATCHED', label: 'Matched', colorClass: 'text-[#0F766E] dark:text-[#5EEAD4]' },
  { key: 'UNMATCHED', label: 'Unmatched', colorClass: 'text-[#B45309] dark:text-[#FBBF24]' },
  { key: 'AMOUNT_MISMATCH', label: 'Amount Mismatch', colorClass: 'text-[#B91C1C] dark:text-[#FCA5A5]' },
  { key: 'DUPLICATE_SETTLEMENT', label: 'Duplicate Settlement', colorClass: 'text-[#7C3AED] dark:text-[#C4B5FD]' },
];

export function ReconciliationPage({
  breaks,
  threeWayRecords = [],
  role,
  onRunReconciliation,
  onResolveThreeWay,
}: ReconciliationPageProps) {
  const [selectedRail, setSelectedRail] = useState<SynthReconBreak['rail']>('UPI');
  const [timingToleranceDays, setTimingToleranceDays] = useState<number>(0);
  const [bucketFilter, setBucketFilter] = useState<'ALL' | ThreeWayReconBucket>('ALL');
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [resolutionNote, setResolutionNote] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const canRun = assertMutationAllowed(role, 'RUN_RECON');

  const evaluated = useMemo(
    () => runThreeWayReconciliation(threeWayRecords, timingToleranceDays),
    [threeWayRecords, timingToleranceDays]
  );

  const visibleRows = useMemo(
    () =>
      bucketFilter === 'ALL'
        ? evaluated.rows
        : evaluated.rows.filter((r) => r.bucket === bucketFilter),
    [evaluated.rows, bucketFilter]
  );

  const handleRun = () => {
    if (!canRun.allowed) {
      setStatusMsg(canRun.reason ?? 'Blocked by RBAC.');
      return;
    }
    onRunReconciliation(selectedRail);
    setStatusMsg(`Idempotent reconciliation batch dispatched for ${selectedRail} rail (logged to Audit_Log).`);
  };

  const handleConfirmResolve = (id: string) => {
    if (!canRun.allowed) {
      setStatusMsg(canRun.reason ?? 'Blocked by RBAC.');
      return;
    }
    const clean = resolutionNote.trim();
    if (!clean) {
      setStatusMsg('Enter a resolution note before closing the reconciliation exception.');
      return;
    }
    if (onResolveThreeWay) {
      onResolveThreeWay(id, clean);
    }
    setResolvingId(null);
    setResolutionNote('');
    setStatusMsg(`Exception ${id} manually resolved with note and sealed in SHA-256 Audit_Log.`);
  };

  const bucketCount = (b: ThreeWayReconBucket) => {
    if (b === 'MATCHED') return evaluated.summary.matched;
    if (b === 'UNMATCHED') return evaluated.summary.unmatched;
    if (b === 'AMOUNT_MISMATCH') return evaluated.summary.amountMismatch;
    return evaluated.summary.duplicateSettlement;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Reconciliation & Exceptions"
        subtitle="3-way matching engine across Bank General Ledger (GL), Payment Gateway Settlement (PGW), and Core Banking (CBS)."
        rightMeta={
          <div className="flex items-center gap-2">
            <label htmlFor="recon-rail" className="sr-only">
              Select payment rail
            </label>
            <select
              id="recon-rail"
              value={selectedRail}
              onChange={(e) => setSelectedRail(e.target.value as SynthReconBreak['rail'])}
              className="px-2.5 py-1.5 text-[12.5px] bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-md text-[#0F172A] dark:text-white"
            >
              <option value="UPI">UPI</option>
              <option value="IMPS">IMPS</option>
              <option value="NEFT">NEFT</option>
              <option value="RTGS">RTGS</option>
              <option value="CARD_POS">CARD_POS</option>
              <option value="ATM">ATM</option>
            </select>
            <button
              type="button"
              disabled={!canRun.allowed}
              onClick={handleRun}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12.5px] font-medium rounded-md text-white bg-[#1E3A5F] hover:bg-[#152C49] dark:bg-[#2563EB] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
              title={canRun.allowed ? 'Run idempotent reconciliation batch' : canRun.reason}
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              Run Recon
            </button>
          </div>
        }
      />

      {statusMsg && (
        <div className="px-4 py-2.5 rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#162032] text-[12.5px] text-[#0F172A] dark:text-[#F1F5F9]">
          {statusMsg}
        </div>
      )}

      {/* Configurable Timing Tolerance Control */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="text-[13.5px] font-semibold text-[#0F172A] dark:text-white">
            Settlement Timing Tolerance Window
          </div>
          <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
            Adjust allowed date drift between GL, PGW, and CBS postings (exact reference + amount/currency always enforced).
          </p>
        </div>
        <div className="flex items-center gap-4 min-w-[260px]">
          <label htmlFor="recon-tol-slider" className="text-[12px] font-mono text-[#334155] dark:text-[#CBD5E1] whitespace-nowrap">
            Tolerance: <strong className="text-[#1E3A5F] dark:text-[#60A5FA]">{timingToleranceDays}d</strong>
          </label>
          <input
            id="recon-tol-slider"
            type="range"
            min={0}
            max={3}
            step={1}
            value={timingToleranceDays}
            onChange={(e) => setTimingToleranceDays(Number(e.target.value))}
            className="w-full h-1.5 rounded-lg appearance-none bg-[#CBD5E1] dark:bg-[#334155] accent-[#1E3A5F] dark:accent-[#3B82F6] cursor-pointer"
          />
          <span className="text-[12px] font-mono font-semibold text-[#0F766E] dark:text-[#5EEAD4] whitespace-nowrap tabular-nums">
            Match: {evaluated.summary.matchRatePct}%
          </span>
        </div>
      </div>

      {/* 4 Bucket Filter Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {BUCKET_META.map((b) => {
          const active = bucketFilter === b.key;
          return (
            <button
              key={b.key}
              type="button"
              onClick={() => setBucketFilter(active ? 'ALL' : b.key)}
              className={`text-left bg-white dark:bg-[#0F172A] border rounded-lg p-4 transition-colors cursor-pointer ${
                active
                  ? 'border-[#1E3A5F] dark:border-[#3B82F6] ring-1 ring-[#1E3A5F]/20 dark:ring-[#3B82F6]/30'
                  : 'border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
              }`}
            >
              <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">{b.label}</div>
              <div className={`text-[24px] font-bold font-display tabular-nums mt-1 ${b.colorClass}`}>
                {bucketCount(b.key)}
              </div>
              <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                {active ? 'Showing filtered · Click to reset' : 'Click to filter bucket'}
              </div>
            </button>
          );
        })}
      </div>

      {/* 3-Way Reconciliation Ledger Table */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[14px] font-semibold text-[#0F172A] dark:text-white">
            3-Way Ledger Matching: GL vs PGW vs CBS
          </h2>
          <span className="text-[12px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
            Gross open variance: {formatInr(evaluated.summary.grossVarianceInr)} · {visibleRows.length} rows
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#F8FAFC] dark:bg-[#162032] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                <th className="py-2.5 px-4">Ref / Rail</th>
                <th className="py-2.5 px-3 text-right">GL Leg</th>
                <th className="py-2.5 px-3 text-right">PGW Leg</th>
                <th className="py-2.5 px-3 text-right">CBS Leg</th>
                <th className="py-2.5 px-3 text-center">Checks (Ref/Amt/Dt)</th>
                <th className="py-2.5 px-3">Bucket</th>
                <th className="py-2.5 px-4">Resolution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {visibleRows.map((r) => (
                <tr key={r.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#162032]/50">
                  <td className="py-3 px-4 align-top">
                    <div className="font-mono font-medium text-[#0F172A] dark:text-white">{r.txRef}</div>
                    <div className="font-mono text-[10.5px] text-[#64748B] dark:text-[#94A3B8]">
                      {r.id} · {r.rail} · {r.currency}
                    </div>
                  </td>
                  <td className="py-3 px-3 align-top text-right font-mono tabular-nums text-[#334155] dark:text-[#CBD5E1]">
                    <div>{r.glAmount !== null ? formatInr(r.glAmount) : 'MISSING'}</div>
                    <div className="text-[10px] text-[#64748B]">{r.glDate ?? '—'}</div>
                  </td>
                  <td className="py-3 px-3 align-top text-right font-mono tabular-nums text-[#334155] dark:text-[#CBD5E1]">
                    <div>{r.pgwAmount !== null ? formatInr(r.pgwAmount) : 'MISSING'}</div>
                    <div className="text-[10px] text-[#64748B]">{r.pgwDate ?? '—'}</div>
                  </td>
                  <td className="py-3 px-3 align-top text-right font-mono tabular-nums text-[#334155] dark:text-[#CBD5E1]">
                    <div>{r.cbsAmount !== null ? formatInr(r.cbsAmount) : 'MISSING'}</div>
                    <div className="text-[10px] text-[#64748B]">{r.cbsDate ?? '—'}</div>
                  </td>
                  <td className="py-3 px-3 align-top text-center">
                    <div className="inline-flex items-center gap-1.5">
                      {[
                        { ok: r.refMatched, lbl: 'Ref' },
                        { ok: r.amountCurrencyMatched, lbl: 'Amt' },
                        { ok: r.dateMatched, lbl: `Dt(${r.dateDiffDays}d)` },
                      ].map((chk) => (
                        <span
                          key={chk.lbl}
                          className={`inline-flex items-center gap-0.5 text-[10.5px] font-mono ${
                            chk.ok
                              ? 'text-[#0F766E] dark:text-[#5EEAD4]'
                              : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                          }`}
                        >
                          {chk.ok ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          {chk.lbl}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-3 align-top">
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        r.bucket === 'MATCHED'
                          ? 'text-[#0F766E] dark:text-[#5EEAD4]'
                          : r.bucket === 'DUPLICATE_SETTLEMENT'
                          ? 'text-[#7C3AED] dark:text-[#C4B5FD]'
                          : r.bucket === 'AMOUNT_MISMATCH'
                          ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                          : 'text-[#B45309] dark:text-[#FBBF24]'
                      }`}
                    >
                      {r.bucket}
                    </span>
                    <div className="text-[10.5px] text-[#64748B] dark:text-[#94A3B8] max-w-[210px] mt-0.5">
                      {r.reason}
                    </div>
                  </td>
                  <td className="py-3 px-4 align-top min-w-[200px]">
                    {r.resolutionStatus === 'RESOLVED' ? (
                      <div className="text-[11px] font-mono text-[#0F766E] dark:text-[#5EEAD4]">
                        RESOLVED
                        {r.resolutionNote && (
                          <div className="text-[#475569] dark:text-[#94A3B8] font-sans mt-0.5">
                            {r.resolutionNote}
                          </div>
                        )}
                      </div>
                    ) : resolvingId === r.id ? (
                      <div className="space-y-1.5">
                        <input
                          type="text"
                          value={resolutionNote}
                          onChange={(e) => setResolutionNote(e.target.value)}
                          placeholder="Audit resolution note..."
                          aria-label={`Resolution note for ${r.id}`}
                          className="w-full px-2 py-1 text-[11.5px] bg-white dark:bg-[#020617] border border-[#CBD5E1] dark:border-[#334155] rounded text-[#0F172A] dark:text-white"
                        />
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleConfirmResolve(r.id)}
                            className="px-2 py-1 text-[11px] font-medium rounded bg-[#0F766E] text-white cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResolvingId(null);
                              setResolutionNote('');
                            }}
                            className="px-2 py-1 text-[11px] rounded border border-[#CBD5E1] dark:border-[#334155] text-[#475569] dark:text-[#CBD5E1] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!canRun.allowed}
                        onClick={() => {
                          setResolvingId(r.id);
                          setResolutionNote('');
                        }}
                        className="px-2.5 py-1 text-[11.5px] font-medium rounded border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        title={canRun.allowed ? 'Manually resolve exception (logged to Audit_Log)' : canRun.reason}
                      >
                        Resolve Exception
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Legacy Rail Batch Log */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between">
          <h3 className="text-[13.5px] font-semibold text-[#0F172A] dark:text-white">
            Batch Switch Exception History ({breaks.length})
          </h3>
          <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
            NPCI / CBS / Switch
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12px]">
            <thead>
              <tr className="bg-[#F8FAFC] dark:bg-[#162032] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                <th className="py-2 px-4">Record / Rail</th>
                <th className="py-2 px-3 text-right">CBS</th>
                <th className="py-2 px-3 text-right">Switch</th>
                <th className="py-2 px-3 text-right">Variance</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-4">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {breaks.slice(0, 6).map((b) => (
                <tr key={b.reconRecordId}>
                  <td className="py-2 px-4 font-mono text-[#0F172A] dark:text-white">
                    {b.reconRecordId} <span className="text-[#64748B]">· {b.rail}</span>
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-[#334155] dark:text-[#CBD5E1]">
                    {b.cbsAmountInr !== null ? formatInr(b.cbsAmountInr) : '—'}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-[#334155] dark:text-[#CBD5E1]">
                    {b.switchAmountInr !== null ? formatInr(b.switchAmountInr) : '—'}
                  </td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-[#B91C1C] dark:text-[#FCA5A5]">
                    {formatInr(b.varianceInr)}
                  </td>
                  <td className="py-2 px-3 font-mono text-[11px] text-[#0F766E] dark:text-[#5EEAD4]">
                    {b.matchStatus}
                  </td>
                  <td className="py-2 px-4 text-[#475569] dark:text-[#94A3B8] max-w-[260px] truncate">
                    {b.note}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
