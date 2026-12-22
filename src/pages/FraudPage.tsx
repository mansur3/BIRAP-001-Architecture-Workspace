import { useState } from 'react';
import { PageHeader } from '../components/shell/PageHeader';
import { FraudSimulatorPanel } from '../components/fraud/FraudSimulatorPanel';
import { FraudLifecycleQueuePanel } from '../components/fraud/FraudLifecycleQueuePanel';
import { FraudDashboardPanel } from '../components/fraud/FraudDashboardPanel';
import { assertMutationAllowed } from '../services/birapApi';
import { ROLE_POLICIES } from '../security/rbac';
import type { FraudSimInput, HybridScoreResult } from '../data/fraudEngine';
import type {
  FraudRuleThresholds,
  FraudWorkflowStage,
  RoleName,
  SynthFraudAlert,
} from '../types/platform';

type FraudTab = 'simulator' | 'queue' | 'dashboard';

interface FraudPageProps {
  alerts: SynthFraudAlert[];
  role: RoleName;
  darkMode: boolean;
  thresholds: FraudRuleThresholds;
  onChangeThresholds: (next: FraudRuleThresholds) => void;
  onEnqueueAlert: (input: FraudSimInput, result: HybridScoreResult) => void;
  onTransitionAlert: (params: {
    alertId: string;
    toStage: FraudWorkflowStage;
    reason: string;
    evidenceId: string;
    mlFeedbackSubmitted: boolean;
  }) => void;
}

export function FraudPage({
  alerts,
  role,
  darkMode,
  thresholds,
  onChangeThresholds,
  onEnqueueAlert,
  onTransitionAlert,
}: FraudPageProps) {
  const [activeTab, setActiveTab] = useState<FraudTab>('simulator');
  const canDispose = assertMutationAllowed(role, 'DISPOSE_FRAUD');
  const policy = ROLE_POLICIES[role];

  const tabs: Array<{ id: FraudTab; label: string }> = [
    { id: 'simulator', label: 'Rule Engine & ML Simulator' },
    { id: 'queue', label: `Alert Lifecycle Queue (${alerts.length})` },
    { id: 'dashboard', label: 'Monitoring Dashboard' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Real-Time Fraud Detection"
        subtitle="Module 03 — RULE-001–007 + ML-001 XGBoost / ML-002 Isolation Forest hybrid scorer, complete alert lifecycle state machine, and FR-FD-014 feedback."
        rightMeta={
          <span className="text-[12px] font-mono text-[#0F766E] dark:text-[#5EEAD4]">
            {canDispose.allowed ? 'Disposition RW Enabled' : `${role}: Read-Only`}
          </span>
        }
      />

      {/* Tab Bar */}
      <div
        className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#E2E8F0]/70 dark:bg-[#162032] w-fit"
        role="tablist"
        aria-label="Fraud detection views"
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

      {activeTab === 'simulator' && (
        <FraudSimulatorPanel
          thresholds={thresholds}
          onChangeThresholds={onChangeThresholds}
          canEnqueue={canDispose.allowed}
          onEnqueueAlert={onEnqueueAlert}
        />
      )}

      {activeTab === 'queue' && (
        <FraudLifecycleQueuePanel
          alerts={alerts}
          canDispose={canDispose.allowed}
          denyReason={canDispose.reason}
          actorId={policy.actorId}
          onTransitionAlert={onTransitionAlert}
        />
      )}

      {activeTab === 'dashboard' && (
        <FraudDashboardPanel alerts={alerts} darkMode={darkMode} />
      )}
    </div>
  );
}
