import { useState } from 'react';
import { Activity, CheckCircle2, AlertTriangle } from 'lucide-react';
import { PageHeader } from '../components/shell/PageHeader';
import { OverviewView } from '../components/OverviewView';
import { ProblemMatrixView } from '../components/ProblemMatrixView';
import { RoadmapView } from '../components/RoadmapView';
import { SchemaView } from '../components/SchemaView';
import { OpenApiView } from '../components/OpenApiView';
import { SpecExportView } from '../components/SpecExportView';
import { ReadinessVaultPanel } from '../components/admin/ReadinessVaultPanel';
import { SYSTEM_HEALTH_MATRIX } from '../data/enterpriseEngines';
import { SCHEMA_ENTITIES } from '../data/schemas';
import type { SectionId } from '../types/blueprint';

type AdminTab = 'health' | 'readiness' | SectionId;

const DOC_TABS: Array<{ id: AdminTab; label: string }> = [
  { id: 'health', label: 'System Health (M12)' },
  { id: 'readiness', label: 'Readiness & Deliverables Vault' },
  { id: 'overview', label: 'Architecture' },
  { id: 'problems', label: 'Problem Matrix' },
  { id: 'roadmap', label: 'Roadmap' },
  { id: 'schemas', label: 'SQL & Delta DDL' },
  { id: 'openapi', label: 'OpenAPI 3.1' },
  { id: 'export', label: 'Spec Bundle' },
];

export function AdminDocsPage() {
  const [section, setSection] = useState<AdminTab>('health');
  const [selectedEntityId, setSelectedEntityId] = useState('transaction');
  const [selectedEndpointId, setSelectedEndpointId] = useState('ep-post-fraud-score');

  const handleJumpToEntity = (name: string) => {
    const match = SCHEMA_ENTITIES.find((e) => e.name.toLowerCase() === name.toLowerCase());
    if (match) setSelectedEntityId(match.id);
    setSection('schemas');
  };

  const handleJumpToEndpoint = (epId: string) => {
    setSelectedEndpointId(epId);
    setSection('openapi');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Admin & System Health (Module 12)"
        subtitle="Live infrastructure monitoring matrix (Kafka, Spark, Flink, FastAPI, Airflow, K8s) plus integrated Step 1 architecture specs and OpenAPI 3.1 explorer."
      />

      <div
        className="flex flex-wrap items-center gap-1 p-1 bg-[#E2E8F0]/70 dark:bg-[#162032] rounded-lg w-fit"
        role="tablist"
        aria-label="Platform Admin and Blueprint tabs"
      >
        {DOC_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={section === t.id}
            onClick={() => setSection(t.id)}
            className={`px-3 py-1.5 text-[12.5px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              section === t.id
                ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white shadow-sm'
                : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {section === 'readiness' ? (
        <ReadinessVaultPanel />
      ) : section === 'health' ? (
        <div className="space-y-5">
          {/* Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0] dark:divide-[#1E293B]">
            <div className="p-4">
              <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">Platform Availability</div>
              <div className="text-[22px] font-bold font-display tabular-nums text-[#0F766E] dark:text-[#5EEAD4] mt-1">
                99.95%
              </div>
              <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">Target: &gt;= 99.9%</div>
            </div>
            <div className="p-4">
              <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">RPO / RTO Drill Status</div>
              <div className="text-[22px] font-bold font-display tabular-nums text-[#0F172A] dark:text-white mt-1">
                4m / 44m
              </div>
              <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">Target: 5m / 60m</div>
            </div>
            <div className="p-4">
              <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">Healthy Probes</div>
              <div className="text-[22px] font-bold font-display tabular-nums text-[#0F766E] dark:text-[#5EEAD4] mt-1">
                {SYSTEM_HEALTH_MATRIX.filter((s) => s.status === 'HEALTHY').length} / {SYSTEM_HEALTH_MATRIX.length}
              </div>
              <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">1 DAG watch alert</div>
            </div>
            <div className="p-4">
              <div className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">Active Capacity</div>
              <div className="text-[22px] font-bold font-display tabular-nums text-[#1E3A5F] dark:text-[#60A5FA] mt-1">
                64 Pods
              </div>
              <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">42% CPU headroom</div>
            </div>
          </div>

          {/* System Health Matrix Table */}
          <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#0F766E] dark:text-[#5EEAD4]" aria-hidden="true" />
              <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-white">
                System Health Monitoring Matrix
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="bg-[#F8FAFC] dark:bg-[#162032] border-b border-[#E2E8F0] dark:border-[#1E293B] text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                    <th className="py-2.5 px-4">Component</th>
                    <th className="py-2.5 px-3">Layer</th>
                    <th className="py-2.5 px-3 text-right">Current Metric</th>
                    <th className="py-2.5 px-3 text-right">SLA Target</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Uptime</th>
                    <th className="py-2.5 px-4">Operational Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                  {SYSTEM_HEALTH_MATRIX.map((probe) => (
                    <tr key={probe.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#162032]/50">
                      <td className="py-3 px-4 font-medium text-[#0F172A] dark:text-white whitespace-nowrap">
                        {probe.component}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        {probe.category}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-[#1E3A5F] dark:text-[#60A5FA] whitespace-nowrap">
                        {probe.currentMetric}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
                        {probe.slaTarget}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px]">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            probe.status === 'HEALTHY'
                              ? 'text-[#0F766E] dark:text-[#5EEAD4]'
                              : 'text-[#B45309] dark:text-[#FBBF24]'
                          }`}
                        >
                          {probe.status === 'HEALTHY' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          {probe.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#0F172A] dark:text-white">
                        {probe.uptimePct.toFixed(2)}%
                      </td>
                      <td className="py-3 px-4 text-[#475569] dark:text-[#94A3B8]">
                        <div>{probe.detail}</div>
                        <div className="font-mono text-[10px] text-[#64748B]">Heartbeat: {probe.lastHeartbeat}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Preserve crisp light contrast surface for embedded Step 1 documentation blueprints */
        <div className="bg-[#F6F8FA] text-[#0F172A] rounded-lg border border-[#E2E8F0] dark:border-[#334155] p-4 sm:p-6">
          {section === 'overview' && <OverviewView onNavigate={(s) => setSection(s)} />}
          {section === 'problems' && (
            <ProblemMatrixView
              onJumpToEndpoint={handleJumpToEndpoint}
              onJumpToEntity={handleJumpToEntity}
            />
          )}
          {section === 'roadmap' && <RoadmapView onJumpToEntity={handleJumpToEntity} />}
          {section === 'schemas' && (
            <SchemaView
              selectedEntityId={selectedEntityId}
              onSelectEntity={setSelectedEntityId}
            />
          )}
          {section === 'openapi' && (
            <OpenApiView
              selectedEndpointId={selectedEndpointId}
              onSelectEndpoint={setSelectedEndpointId}
            />
          )}
          {section === 'export' && <SpecExportView />}
        </div>
      )}
    </div>
  );
}
