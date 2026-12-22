import { useState } from 'react';
import { ArrowRight, Play, CheckCircle2 } from 'lucide-react';
import { formatInr } from '../../utils/security';
import type { StreamBatchResult } from '../../types/platform';

interface MedallionSimulatorPanelProps {
  latestBatch: StreamBatchResult | null;
  totalBatchesRun: number;
  isSimulating: boolean;
  simStage: 0 | 1 | 2 | 3;
  canManage: boolean;
  denyReason?: string;
  onSimulateBatch: () => void;
  onJumpToDlq: () => void;
}

export function MedallionSimulatorPanel({
  latestBatch,
  totalBatchesRun,
  isSimulating,
  simStage,
  canManage,
  denyReason,
  onSimulateBatch,
  onJumpToDlq,
}: MedallionSimulatorPanelProps) {
  const [notice, setNotice] = useState<string | null>(null);

  const handleRun = () => {
    if (!canManage) {
      setNotice(denyReason ?? 'Blocked by RBAC middleware.');
      return;
    }
    setNotice(null);
    onSimulateBatch();
  };

  const stages = [
    {
      num: 1 as const,
      title: 'Bronze Layer',
      subtitle: 'Raw Immutable JSON + Idempotency Key',
      active: simStage >= 1,
      stats: latestBatch
        ? [
            { label: 'Accepted (Raw)', val: latestBatch.bronze.rawAccepted.toLocaleString('en-IN') },
            { label: 'CVV Blocked (EX-007)', val: String(latestBatch.bronze.rawRejectedForbiddenAuth) },
            { label: 'Keys Checked', val: latestBatch.bronze.idempotencyKeysChecked.toLocaleString('en-IN') },
            { label: 'Avg Ingest', val: `${latestBatch.bronze.avgIngestMs} ms` },
          ]
        : [
            { label: 'Retention', val: '7 yrs WORM' },
            { label: 'Freshness', val: '2.8s p95' },
            { label: 'Tables', val: '12 Delta' },
            { label: 'Secret Guard', val: 'PIN/CVV Drop' },
          ],
      note: 'Append-only Delta landing partitioned by ingestion_date with immutable source timestamp and idempotency_key header.',
    },
    {
      num: 2 as const,
      title: 'Silver Layer',
      subtitle: 'FR-DQ-001–005 + Dedupe + Watermark',
      active: simStage >= 2,
      stats: latestBatch
        ? [
            { label: 'Validated', val: latestBatch.silver.validated.toLocaleString('en-IN') },
            { label: 'Deduplicated', val: String(latestBatch.silver.deduplicated) },
            { label: 'Late Watermark', val: String(latestBatch.silver.lateWatermarkHandled) },
            { label: 'Quarantined DLQ', val: String(latestBatch.silver.quarantinedCount) },
          ]
        : [
            { label: 'Rule Engine', val: 'FR-DQ-001..005' },
            { label: 'Deduplication', val: 'Delta MERGE' },
            { label: 'Currency / Date', val: 'INR / UTC ISO' },
            { label: 'Watermark', val: '15 min window' },
          ],
      note: 'Standardizes ISO-4217 currency & UTC timestamps, runs 5 DQ rules, removes duplicate replays, and routes failures to DLQ.',
    },
    {
      num: 3 as const,
      title: 'Gold Layer',
      subtitle: 'Aggregates + Customer 360 + Feature Store',
      active: simStage >= 3,
      stats: latestBatch
        ? [
            { label: 'Aggregates Written', val: `${latestBatch.gold.aggregatedRows} marts` },
            { label: 'Customer 360 Sync', val: latestBatch.gold.customer360Synced.toLocaleString('en-IN') },
            { label: 'Feature Store Push', val: latestBatch.gold.fraudFeatureStorePushed.toLocaleString('en-IN') },
            { label: 'End-to-End p95', val: `${latestBatch.gold.p95EndToEndSec}s` },
          ]
        : [
            { label: 'Gold Marts', val: '9 curated' },
            { label: 'Fraud Features', val: '<= 2s Redis' },
            { label: 'Customer 360', val: 'SCD Type 2' },
            { label: 'BI Refresh', val: 'T+0 / T+1' },
          ],
      note: 'Publishes business-ready risk marts, synchronizes Customer 360 golden records, and pushes online fraud features to Redis.',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Control Banner */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-[15.5px] font-semibold text-[#0F172A] dark:text-white">
            Medallion Lakehouse Flow Simulator (Bronze → Silver → Gold)
          </h2>
          <p className="text-[12.5px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Run a deterministic 1,000-event batch through raw landing, FR-DQ validation, deduplication, late-event watermarking, and Gold sync.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {totalBatchesRun > 0 && (
            <span className="text-[11.5px] font-mono text-[#0F766E] dark:text-[#5EEAD4]">
              {totalBatchesRun} {totalBatchesRun === 1 ? 'batch' : 'batches'} processed
            </span>
          )}
          <button
            type="button"
            onClick={handleRun}
            disabled={isSimulating}
            className="inline-flex items-center gap-2 px-4 py-2 text-[12.5px] font-medium text-white bg-[#1E3A5F] hover:bg-[#152C49] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-md transition-colors disabled:opacity-70 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            {isSimulating ? 'Processing Batch…' : 'Simulate 1,000-Event Stream Batch'}
          </button>
        </div>
      </div>

      {notice && (
        <div className="px-4 py-2.5 rounded-md border border-[#FECACA] dark:border-[#991B1B] bg-[#FEF2F2] dark:bg-[#7F1D1D]/20 text-[12.5px] text-[#B91C1C] dark:text-[#FCA5A5]">
          {notice}
        </div>
      )}

      {/* Visual 3-Stage Pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-7 items-stretch relative">
        {stages.map((stage, idx) => (
          <div key={stage.title} className="relative flex items-stretch">
            <div
              className={`w-full rounded-lg border p-5 flex flex-col justify-between transition-all ${
                stage.active
                  ? 'bg-white dark:bg-[#0F172A] border-[#0F766E] dark:border-[#2DD4BF]'
                  : 'bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#1E293B]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-mono font-semibold text-[#64748B] dark:text-[#94A3B8]">
                      Stage 0{stage.num}
                    </div>
                    <h3 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
                      {stage.title}
                    </h3>
                  </div>
                  {stage.active && (
                    <CheckCircle2
                      className="w-5 h-5 text-[#0F766E] dark:text-[#5EEAD4] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <div className="text-[12px] text-[#0F766E] dark:text-[#5EEAD4] font-medium mt-0.5">
                  {stage.subtitle}
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 mt-3 border-t border-[#E2E8F0] dark:border-[#1E293B] text-[12px] font-mono tabular-nums">
                  {stage.stats.map((st) => (
                    <div key={st.label}>
                      <div className="text-[10.5px] font-sans text-[#64748B] dark:text-[#94A3B8]">
                        {st.label}
                      </div>
                      <div className="font-semibold text-[#0F172A] dark:text-white mt-0.5">
                        {st.val}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <p className="text-[12px] text-[#475569] dark:text-[#94A3B8] leading-relaxed mt-3 pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                {stage.note}
              </p>
            </div>
            {idx < 2 && (
              <div
                className="hidden lg:flex items-center justify-center w-6 h-6 rounded-full border border-[#CBD5E1] dark:border-[#334155] bg-[#F6F8FA] dark:bg-[#020617] absolute -right-[26px] top-1/2 -translate-y-1/2 z-20"
                aria-hidden="true"
              >
                <ArrowRight className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#5EEAD4]" />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Latest Batch Results */}
      {latestBatch && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* FR-DQ-001 to FR-DQ-005 Breakdown */}
          <div className="xl:col-span-7 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-[14.5px] font-semibold text-[#0F172A] dark:text-white">
                  Silver Validation Gate ({latestBatch.batchId})
                </h3>
                <p className="text-[11.5px] text-[#64748B] dark:text-[#94A3B8]">
                  Total Gold Value Settled: {formatInr(latestBatch.gold.totalValueInr, true)} ·{' '}
                  {latestBatch.injectedDlqEvents.length} sample faults routed to Quarantine
                </p>
              </div>
              <button
                type="button"
                onClick={onJumpToDlq}
                className="text-[12px] font-medium text-[#1E3A5F] dark:text-[#60A5FA] hover:underline cursor-pointer"
              >
                Inspect in DLQ →
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="bg-[#F8FAFC] dark:bg-[#162032] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                    <th className="py-2 px-4">Rule</th>
                    <th className="py-2 px-3">Check</th>
                    <th className="py-2 px-3 text-right">Passed</th>
                    <th className="py-2 px-3 text-right">Flagged</th>
                    <th className="py-2 px-4">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                  {latestBatch.silver.ruleChecks.map((r) => (
                    <tr key={r.ruleId}>
                      <td className="py-2 px-4 font-mono font-semibold text-[#0F172A] dark:text-white whitespace-nowrap">
                        {r.ruleId}
                      </td>
                      <td className="py-2 px-3 text-[#334155] dark:text-[#CBD5E1]">{r.name}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-[#0F766E] dark:text-[#5EEAD4]">
                        {r.passed}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-[#B45309] dark:text-[#FBBF24]">
                        {r.failed}
                      </td>
                      <td className="py-2 px-4 text-[11.5px] text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
                        {r.action}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bronze Raw Immutable JSON Sample */}
          <div className="xl:col-span-5 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-4 flex flex-col">
            <div className="text-[13.5px] font-semibold text-[#0F172A] dark:text-white">
              Bronze Immutable Raw Payload Sample
            </div>
            <div className="text-[11.5px] text-[#64748B] dark:text-[#94A3B8] mb-2.5">
              Includes stamped ingestion_timestamp &amp; idempotency_key header (zero raw PIN/CVV).
            </div>
            <pre className="flex-1 p-3 rounded bg-[#F8FAFC] dark:bg-[#020617] border border-[#E2E8F0] dark:border-[#1E293B] text-[11.5px] font-mono text-[#0F172A] dark:text-[#CBD5E1] overflow-x-auto leading-relaxed">
              {latestBatch.bronze.sampleRawJson}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
