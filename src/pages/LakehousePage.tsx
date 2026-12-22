import { useState } from 'react';
import { PageHeader } from '../components/shell/PageHeader';
import { SourceInventoryPanel } from '../components/lakehouse/SourceInventoryPanel';
import { MedallionSimulatorPanel } from '../components/lakehouse/MedallionSimulatorPanel';
import { DlqWorkbenchPanel } from '../components/lakehouse/DlqWorkbenchPanel';
import { QualityLineagePanel } from '../components/lakehouse/QualityLineagePanel';
import { assertMutationAllowed } from '../services/birapApi';
import type { InjectableFaultKind } from '../data/lakehouseData';
import type {
  RoleName,
  SourceSystemItem,
  StreamBatchResult,
  SynthDlqEvent,
} from '../types/platform';

type LakehouseTab = 'sources' | 'medallion' | 'dlq' | 'quality';

interface LakehousePageProps {
  role: RoleName;
  darkMode: boolean;
  sources: SourceSystemItem[];
  dlqEvents: SynthDlqEvent[];
  latestBatch: StreamBatchResult | null;
  totalBatchesRun: number;
  isSimulating: boolean;
  simStage: 0 | 1 | 2 | 3;
  onRetrySource: (sourceId: string) => void;
  onSimulateBatch: () => void;
  onInjectFault: (kind: InjectableFaultKind) => void;
  onReplayDlq: (dlqId: string) => void;
  onApproveCorrection: (dlqId: string) => void;
}

export function LakehousePage({
  role,
  darkMode,
  sources,
  dlqEvents,
  latestBatch,
  totalBatchesRun,
  isSimulating,
  simStage,
  onRetrySource,
  onSimulateBatch,
  onInjectFault,
  onReplayDlq,
  onApproveCorrection,
}: LakehousePageProps) {
  const [activeTab, setActiveTab] = useState<LakehouseTab>('sources');
  const perm = assertMutationAllowed(role, 'REPLAY_DLQ');
  const quarantinedCount = dlqEvents.filter((d) => d.status === 'QUARANTINED').length;

  const tabs: Array<{ id: LakehouseTab; label: string }> = [
    { id: 'sources', label: `Source Inventory (${sources.length})` },
    { id: 'medallion', label: 'Bronze → Silver → Gold' },
    { id: 'dlq', label: `DLQ Workbench (${quarantinedCount})` },
    { id: 'quality', label: 'DQ Scorecard & Lineage' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Data Integration, Lakehouse & Governance"
        subtitle="Modules 01, 02 & 09 — 10 banking source connectors, live 1,000-event Medallion simulator, EX-001–EX-012 DLQ workbench, and DQ lineage."
        rightMeta={
          <span className="text-[12px] font-mono text-[#0F766E] dark:text-[#5EEAD4]">
            {perm.allowed ? 'Data Ops RW Enabled' : `${role}: Read-Only`}
          </span>
        }
      />

      {/* Tab Bar */}
      <div
        className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#E2E8F0]/70 dark:bg-[#162032] w-fit"
        role="tablist"
        aria-label="Lakehouse modules"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={activeTab === t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-3.5 py-1.5 text-[12.5px] font-medium rounded-md transition-colors cursor-pointer ${
              activeTab === t.id
                ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white shadow-sm'
                : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Body */}
      {activeTab === 'sources' && (
        <SourceInventoryPanel
          sources={sources}
          canManage={perm.allowed}
          denyReason={perm.reason}
          onRetrySource={onRetrySource}
        />
      )}

      {activeTab === 'medallion' && (
        <MedallionSimulatorPanel
          latestBatch={latestBatch}
          totalBatchesRun={totalBatchesRun}
          isSimulating={isSimulating}
          simStage={simStage}
          canManage={perm.allowed}
          denyReason={perm.reason}
          onSimulateBatch={onSimulateBatch}
          onJumpToDlq={() => setActiveTab('dlq')}
        />
      )}

      {activeTab === 'dlq' && (
        <DlqWorkbenchPanel
          dlqEvents={dlqEvents}
          canManage={perm.allowed}
          denyReason={perm.reason}
          onInjectFault={onInjectFault}
          onReplayDlq={onReplayDlq}
          onApproveCorrection={onApproveCorrection}
        />
      )}

      {activeTab === 'quality' && <QualityLineagePanel darkMode={darkMode} />}
    </div>
  );
}
