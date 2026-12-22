import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { SourceSystemItem } from '../../types/platform';

interface SourceInventoryPanelProps {
  sources: SourceSystemItem[];
  canManage: boolean;
  denyReason?: string;
  onRetrySource: (sourceId: string) => void;
}

export function SourceInventoryPanel({
  sources,
  canManage,
  denyReason,
  onRetrySource,
}: SourceInventoryPanelProps) {
  const [protocolFilter, setProtocolFilter] = useState<'ALL' | 'CDC' | 'Kafka' | 'API'>('ALL');
  const [notice, setNotice] = useState<string | null>(null);

  const visible =
    protocolFilter === 'ALL'
      ? sources
      : sources.filter((s) => s.protocol === protocolFilter);

  const healthyCount = sources.filter((s) => s.status === 'HEALTHY').length;
  const degradedCount = sources.filter((s) => s.status === 'DEGRADED').length;
  const totalTps = sources.reduce((sum, s) => sum + s.throughputTps, 0);

  const handleRetry = (s: SourceSystemItem) => {
    if (!canManage) {
      setNotice(denyReason ?? 'Blocked by RBAC middleware.');
      return;
    }
    onRetrySource(s.id);
    setNotice(`Connector retry dispatched for ${s.name} (${s.topicOrJob}) — logged to Audit_Log.`);
  };

  return (
    <div className="space-y-4">
      {notice && (
        <div className="px-4 py-2.5 rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#162032] text-[12.5px] text-[#0F172A] dark:text-[#F1F5F9]">
          {notice}
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0] dark:divide-[#1E293B]">
        <div className="p-4">
          <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">Connected Banking Sources</div>
          <div className="text-[24px] font-bold font-display tabular-nums text-[#0F172A] dark:text-white mt-0.5">
            {healthyCount} / {sources.length} Healthy
          </div>
          <div className="text-[11.5px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            {degradedCount > 0 ? `${degradedCount} degraded (retry available)` : 'All connectors within p95 SLA'}
          </div>
        </div>
        <div className="p-4">
          <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">Combined Connector Rate</div>
          <div className="text-[24px] font-bold font-display tabular-nums text-[#0F766E] dark:text-[#5EEAD4] mt-0.5">
            {totalTps.toLocaleString('en-IN')} TPS
          </div>
          <div className="text-[11.5px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Peak-ready across CDC, Kafka &amp; API rails
          </div>
        </div>
        <div className="p-4">
          <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">Schema Registry Governance</div>
          <div className="text-[24px] font-bold font-display tabular-nums text-[#1E3A5F] dark:text-[#60A5FA] mt-0.5">
            Backward v+1
          </div>
          <div className="text-[11.5px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
            Zero unapproved breaking contracts allowed
          </div>
        </div>
      </div>

      {/* Filter Bar + Table */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#1E293B] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
              Source System Inventory (10 Banking Connectors)
            </h2>
            <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
              Real-time status, ingestion pattern, schema contract version, p95 lag, and RBAC-guarded retries.
            </p>
          </div>
          <div className="flex items-center gap-1 p-0.5 rounded-md bg-[#F1F5F9] dark:bg-[#162032] border border-[#E2E8F0] dark:border-[#334155]">
            {(['ALL', 'CDC', 'Kafka', 'API'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setProtocolFilter(p)}
                className={`px-2.5 py-1 text-[11.5px] font-medium rounded cursor-pointer transition-colors ${
                  protocolFilter === p
                    ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white shadow-sm'
                    : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {p === 'ALL' ? `All (${sources.length})` : p}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead>
              <tr className="bg-[#F8FAFC] dark:bg-[#162032] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[11.5px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                <th className="py-2.5 px-4">Source System</th>
                <th className="py-2.5 px-3">Mode</th>
                <th className="py-2.5 px-3">Schema</th>
                <th className="py-2.5 px-3 text-right">Throughput</th>
                <th className="py-2.5 px-3 text-right">p95 Lag</th>
                <th className="py-2.5 px-3 text-right">DQ Pass</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {visible.map((s) => (
                <tr key={s.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#162032]/50">
                  <td className="py-2.5 px-4">
                    <div className="font-semibold text-[#0F172A] dark:text-white">{s.name}</div>
                    <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
                      {s.topicOrJob} · {s.owner}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11.5px] text-[#334155] dark:text-[#CBD5E1] whitespace-nowrap">
                    {s.ingestionMode}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11.5px] text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
                    {s.schemaVersion}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#0F172A] dark:text-white whitespace-nowrap">
                    {s.throughputTps} TPS
                    <div className="text-[10.5px] text-[#64748B] dark:text-[#94A3B8]">{s.dailyVolume}</div>
                  </td>
                  <td
                    className={`py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap ${
                      s.p95LagSec > 5
                        ? 'text-[#B45309] dark:text-[#FBBF24] font-semibold'
                        : 'text-[#0F766E] dark:text-[#5EEAD4]'
                    }`}
                  >
                    {s.p95LagSec.toFixed(1)}s
                    <div className="text-[10.5px] font-normal text-[#64748B] dark:text-[#94A3B8]">{s.lastSync}</div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#334155] dark:text-[#CBD5E1] whitespace-nowrap">
                    {s.dqPassPct.toFixed(2)}%
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11.5px] font-semibold ${
                        s.status === 'HEALTHY'
                          ? 'text-[#0F766E] dark:text-[#5EEAD4]'
                          : s.status === 'RETRYING'
                          ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                          : 'text-[#B45309] dark:text-[#FBBF24]'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          s.status === 'HEALTHY'
                            ? 'bg-[#16A34A]'
                            : s.status === 'RETRYING'
                            ? 'bg-[#2563EB] animate-pulse'
                            : 'bg-[#D97706]'
                        }`}
                        aria-hidden="true"
                      />
                      {s.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleRetry(s)}
                      disabled={s.status === 'RETRYING'}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-medium rounded border transition-colors cursor-pointer ${
                        canManage
                          ? s.status === 'DEGRADED'
                            ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] dark:bg-[#2563EB] dark:border-[#2563EB] hover:bg-[#152C49]'
                            : 'bg-[#F8FAFC] dark:bg-[#162032] text-[#334155] dark:text-[#E2E8F0] border-[#CBD5E1] dark:border-[#334155] hover:bg-[#E2E8F0] dark:hover:bg-[#1E293B]'
                          : 'bg-[#F8FAFC] dark:bg-[#162032] text-[#94A3B8] border-[#E2E8F0] dark:border-[#334155] opacity-70'
                      }`}
                    >
                      <RefreshCw
                        className={`w-3 h-3 ${s.status === 'RETRYING' ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      {s.status === 'RETRYING' ? 'Retrying…' : 'Retry'}
                    </button>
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
