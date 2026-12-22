import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PlatformSidebar } from './components/shell/PlatformSidebar';
import { TopStatusBar } from './components/shell/TopStatusBar';
import { AccessDeniedView } from './components/shell/AccessDeniedView';
import { ExecutiveOverviewPage } from './pages/ExecutiveOverviewPage';
import { LakehousePage } from './pages/LakehousePage';
import { FraudPage } from './pages/FraudPage';
import { CreditRiskPage } from './pages/CreditRiskPage';
import { AmlPage, type AmlEvidenceItem } from './pages/AmlPage';
import { Customer360Page } from './pages/Customer360Page';
import { ReconciliationPage } from './pages/ReconciliationPage';
import { RegulatoryPage } from './pages/RegulatoryPage';
import { MlOpsPage } from './pages/MlOpsPage';
import { FinOpsPage } from './pages/FinOpsPage';
import { GovernanceAuditPage } from './pages/GovernanceAuditPage';
import { AdminDocsPage } from './pages/AdminDocsPage';
import { getSyntheticDataset } from './data/syntheticEngine';
import {
  INITIAL_SOURCE_SYSTEMS,
  buildInjectedDlqEvent,
  simulateStreamBatch,
  type InjectableFaultKind,
} from './data/lakehouseData';
import {
  DEFAULT_RULE_THRESHOLDS,
  hydrateFraudAlerts,
  mapLegacyStatusToStage,
  mapWorkflowToReviewStatus,
  validateFraudTransition,
  type FraudSimInput,
  type HybridScoreResult,
} from './data/fraudEngine';
import {
  INITIAL_THREE_WAY_RECON,
  type ThreeWayReconInput,
} from './data/intelligenceEngines';
import {
  INITIAL_REGULATORY_PACKAGES,
  type RegApprovalStatus,
  type RegulatoryPackage,
} from './data/enterpriseEngines';
import {
  ROLE_POLICIES,
  ROUTE_META,
  canAccessRoute,
  getEffectiveBranchFilter,
} from './security/rbac';
import {
  applyAccountMiddleware,
  applyAmlMiddleware,
  applyCustomerMiddleware,
  applyFraudMiddleware,
  applyLoanMiddleware,
  applyReconMiddleware,
  applyTransactionMiddleware,
  assertMutationAllowed,
} from './services/birapApi';
import { buildAuditEntry } from './utils/security';
import type {
  AuditLogEntry,
  DateRangeKey,
  FraudRuleThresholds,
  FraudWorkflowStage,
  RoleName,
  RouteId,
  SourceSystemItem,
  StreamBatchResult,
  SynthAmlCase,
  SynthDlqEvent,
  SynthFraudAlert,
  SynthModel,
  SynthReconBreak,
} from './types/platform';

const VALID_ROUTES = new Set<RouteId>(ROUTE_META.map((r) => r.id));

function parseRouteFromHash(): RouteId {
  if (typeof window === 'undefined') return 'overview';
  const cleaned = window.location.hash.replace(/^#\/?/, '').split('?')[0] as RouteId;
  return VALID_ROUTES.has(cleaned) ? cleaned : 'overview';
}

export default function App() {
  const dataset = useMemo(() => getSyntheticDataset(), []);

  const [activeRoute, setActiveRoute] = useState<RouteId>(() => parseRouteFromHash());
  const [activeRole, setActiveRole] = useState<RoleName>('Platform Administrator');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('ALL');
  const [dateRange, setDateRange] = useState<DateRangeKey>('30d');
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);

  // Stateful domain records backed by deterministic synthetic engine
  const [fraudAlerts, setFraudAlerts] = useState<SynthFraudAlert[]>(() =>
    hydrateFraudAlerts(dataset.fraudAlerts)
  );
  const [ruleThresholds, setRuleThresholds] = useState<FraudRuleThresholds>(
    DEFAULT_RULE_THRESHOLDS
  );
  const [amlCases, setAmlCases] = useState<SynthAmlCase[]>(() => dataset.amlCases);
  const [amlEvidenceMap, setAmlEvidenceMap] = useState<Record<string, AmlEvidenceItem[]>>({});
  const [reconBreaks, setReconBreaks] = useState<SynthReconBreak[]>(() => dataset.reconBreaks);
  const [threeWayRecords, setThreeWayRecords] = useState<ThreeWayReconInput[]>(
    () => INITIAL_THREE_WAY_RECON
  );
  const [models, setModels] = useState<SynthModel[]>(() => dataset.models);
  const [regPackages, setRegPackages] = useState<RegulatoryPackage[]>(() => INITIAL_REGULATORY_PACKAGES);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>(() => dataset.initialAuditLog);

  // Module 01, 02 & 09 stateful sources, DLQ quarantine, and Medallion stream simulator
  const [sources, setSources] = useState<SourceSystemItem[]>(() => INITIAL_SOURCE_SYSTEMS);
  const [dlqEvents, setDlqEvents] = useState<SynthDlqEvent[]>(() => dataset.dlqEvents);
  const [latestBatch, setLatestBatch] = useState<StreamBatchResult | null>(null);
  const [totalBatchesRun, setTotalBatchesRun] = useState<number>(0);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [simStage, setSimStage] = useState<0 | 1 | 2 | 3>(0);

  // Counter for deterministic sequential audit IDs, recon runs, DLQ events, batches, and fraud alerts
  const auditCounterRef = useRef<number>(dataset.initialAuditLog.length + 1);
  const reconCounterRef = useRef<number>(10);
  const dlqCounterRef = useRef<number>(dataset.dlqEvents.length + 1);
  const batchCounterRef = useRef<number>(1);
  const fraudCounterRef = useRef<number>(500);
  const simTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      simTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Live simulated telemetry (10M events/day scaled rate)
  const [telemetry, setTelemetry] = useState({
    tps: 118,
    kafkaLag: 412,
    p95Ms: 284,
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    const onHashChange = () => {
      setActiveRoute(parseRouteFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    let tick = 0;
    const timer = window.setInterval(() => {
      tick += 1;
      const wave = Math.sin(tick * 0.7);
      const wave2 = Math.cos(tick * 0.45);
      setTelemetry({
        tps: Math.round(116 + wave * 34 + (tick % 5 === 0 ? 186 : 0)),
        kafkaLag: Math.max(120, Math.round(420 + wave2 * 185 + (tick % 7 === 0 ? 540 : 0))),
        p95Ms: Math.max(185, Math.round(288 + wave * 42 + (tick % 5 === 0 ? 110 : 0))),
      });
    }, 2800);
    return () => window.clearInterval(timer);
  }, []);

  const appendAudit = useCallback(
    (
      action: string,
      resourceType: string,
      resourceId: string,
      outcome: 'ALLOWED' | 'DENIED',
      detail: string,
      actorRoleOverride?: RoleName
    ) => {
      const roleToLog = actorRoleOverride ?? activeRole;
      const policy = ROLE_POLICIES[roleToLog];
      const seq = auditCounterRef.current;
      auditCounterRef.current += 1;
      const branchScope = getEffectiveBranchFilter(roleToLog, selectedBranchId);

      setAuditLog((prev) => {
        const last = prev.length > 0 ? prev[prev.length - 1] : null;
        const entry = buildAuditEntry(last, {
          auditId: `AUD-20261222-${String(seq).padStart(4, '0')}`,
          timestamp: new Date().toISOString(),
          actorId: policy.actorId,
          actorRole: roleToLog,
          action,
          resourceType,
          resourceId,
          outcome,
          branchScope,
          detail,
        });
        return [...prev, entry];
      });
    },
    [activeRole, selectedBranchId]
  );

  const navigateTo = useCallback(
    (route: RouteId) => {
      setActiveRoute(route);
      if (window.location.hash !== `#/${route}`) {
        window.location.hash = `#/${route}`;
      }
      if (!canAccessRoute(activeRole, route)) {
        appendAudit(
          'ROUTE_ACCESS_DENIED',
          'Route',
          `/${route}`,
          'DENIED',
          `Role "${activeRole}" attempted unauthorized navigation to /${route}.`
        );
      }
    },
    [activeRole, appendAudit]
  );

  const prevBranchRef = useRef<string>('ALL');

  const handleChangeRole = useCallback(
    (nextRole: RoleName) => {
      const prevPolicy = ROLE_POLICIES[activeRole];
      const nextPolicy = ROLE_POLICIES[nextRole];
      setActiveRole(nextRole);
      if (nextPolicy.assignedBranchId) {
        if (!prevPolicy.assignedBranchId) {
          prevBranchRef.current = selectedBranchId;
        }
        setSelectedBranchId(nextPolicy.assignedBranchId);
      } else if (prevPolicy.assignedBranchId) {
        setSelectedBranchId(prevBranchRef.current || 'ALL');
      }
      appendAudit(
        'ROLE_SESSION_SWITCH',
        'RBAC_Session',
        nextPolicy.actorId,
        'ALLOWED',
        `Switched session to ${nextRole} (PII: ${nextPolicy.piiVisibility}${nextPolicy.assignedBranchId ? `, RLS: ${nextPolicy.assignedBranchId}` : ''}).`,
        nextRole
      );
      if (!canAccessRoute(nextRole, activeRoute)) {
        appendAudit(
          'ROUTE_ACCESS_DENIED',
          'Route',
          `/${activeRoute}`,
          'DENIED',
          `Role "${nextRole}" lacks access to active route /${activeRoute} after switch.`,
          nextRole
        );
      }
    },
    [activeRole, activeRoute, appendAudit, selectedBranchId]
  );

  const handleChangeBranch = useCallback(
    (branchId: string) => {
      const policy = ROLE_POLICIES[activeRole];
      if (policy.assignedBranchId) {
        appendAudit(
          'BRANCH_RLS_OVERRIDE_BLOCKED',
          'Branch',
          branchId,
          'DENIED',
          `Branch Manager RLS locked to ${policy.assignedBranchId}; rejected switch to ${branchId}.`
        );
        return;
      }
      setSelectedBranchId(branchId);
    },
    [activeRole, appendAudit]
  );

  // Simulated API / Data-Layer RBAC + Branch RLS + PII Masking Middleware
  const reqCtx = useMemo(
    () => ({
      role: activeRole,
      selectedBranchId,
      dateRange,
    }),
    [activeRole, selectedBranchId, dateRange]
  );

  const customerResult = useMemo(
    () => applyCustomerMiddleware(dataset.customers, reqCtx),
    [dataset.customers, reqCtx]
  );
  const filteredAccounts = useMemo(
    () => applyAccountMiddleware(dataset.accounts, reqCtx),
    [dataset.accounts, reqCtx]
  );
  const filteredTransactions = useMemo(
    () => applyTransactionMiddleware(dataset.transactions, reqCtx),
    [dataset.transactions, reqCtx]
  );
  const filteredLoans = useMemo(
    () => applyLoanMiddleware(dataset.loans, reqCtx),
    [dataset.loans, reqCtx]
  );
  const filteredFraud = useMemo(
    () => applyFraudMiddleware(fraudAlerts, reqCtx),
    [fraudAlerts, reqCtx]
  );
  const filteredAml = useMemo(
    () => applyAmlMiddleware(amlCases, reqCtx),
    [amlCases, reqCtx]
  );
  const filteredRecon = useMemo(
    () => applyReconMiddleware(reconBreaks, reqCtx),
    [reconBreaks, reqCtx]
  );

  // Domain mutation handlers guarded by middleware assertions
  const handleEnqueueFraudAlert = useCallback(
    (input: FraudSimInput, result: HybridScoreResult) => {
      const check = assertMutationAllowed(activeRole, 'DISPOSE_FRAUD');
      if (!check.allowed) {
        appendAudit('ENQUEUE_FRAUD_ALERT', 'Fraud_Alert', 'SIMULATED', 'DENIED', check.reason ?? 'Unauthorized.');
        return;
      }
      const seq = fraudCounterRef.current;
      fraudCounterRef.current += 1;
      const nowIso = new Date().toISOString();
      const alertId = `FRD-20261222-${String(seq).padStart(5, '0')}`;
      const evdId = `EVD-202612-${String(seq).padStart(4, '0')}`;
      const policy = ROLE_POLICIES[activeRole];
      const riskTier: SynthFraudAlert['riskTier'] =
        result.compositeScore >= 85
          ? 'CRITICAL'
          : result.compositeScore >= 71
          ? 'HIGH'
          : result.compositeScore >= 31
          ? 'MEDIUM'
          : 'LOW';

      const branchId =
        getEffectiveBranchFilter(activeRole, selectedBranchId) === 'ALL'
          ? 'BRN-MUM-0042'
          : getEffectiveBranchFilter(activeRole, selectedBranchId);

      const newAlert: SynthFraudAlert = {
        alertId,
        transactionId: `TXN-SIM-${seq}`,
        customerId: dataset.customers[0]?.customerId ?? 'CUST-8F0001A1007',
        branchId,
        channel: input.channel,
        amountInr: input.amountInr,
        riskScore: Number((result.compositeScore / 100).toFixed(4)),
        riskTier,
        triggeredRules:
          result.triggeredRules.length > 0
            ? result.triggeredRules.map((r) => r.ruleId)
            : ['BASELINE_ML'],
        modelId: 'ML-001+ML-002',
        reviewStatus: 'OPEN',
        scoringLatencyMs: result.totalLatencyMs,
        createdAt: nowIso,
        daysAgo: 0,
        edgeCaseNote: 'Live simulated event enqueued from Rule Engine + Hybrid ML Simulator (advisory only).',
        workflowStage: 'New',
        assignedTo: 'Unassigned',
        evidenceId: evdId,
        mlFeedbackSubmitted: false,
        transitionHistory: [
          {
            id: `TRN-${alertId}-0`,
            from: 'SYSTEM',
            to: 'New',
            actorId: policy.actorId,
            actorRole: activeRole,
            timestamp: nowIso,
            reason: `Hybrid score ${result.compositeScore}/100 (${result.band}) — no auto-block executed.`,
            evidenceId: evdId,
            mlFeedbackSubmitted: false,
          },
        ],
      };

      setFraudAlerts((prev) => [newAlert, ...prev]);
      appendAudit(
        'ENQUEUE_FRAUD_ALERT',
        'Fraud_Alert',
        alertId,
        'ALLOWED',
        `Enqueued simulated ${input.channel} event (score ${result.compositeScore}/100, ${result.band}) into lifecycle queue.`
      );
    },
    [activeRole, appendAudit, dataset.customers, selectedBranchId]
  );

  const handleTransitionFraudAlert = useCallback(
    (params: {
      alertId: string;
      toStage: FraudWorkflowStage;
      reason: string;
      evidenceId: string;
      mlFeedbackSubmitted: boolean;
    }) => {
      const check = assertMutationAllowed(activeRole, 'DISPOSE_FRAUD');
      if (!check.allowed) {
        appendAudit('TRANSITION_FRAUD_ALERT', 'Fraud_Alert', params.alertId, 'DENIED', check.reason ?? 'Unauthorized.');
        return;
      }
      const target = fraudAlerts.find((a) => a.alertId === params.alertId);
      if (!target) return;
      const fromStage = target.workflowStage ?? mapLegacyStatusToStage(target.reviewStatus);
      const valid = validateFraudTransition({
        from: fromStage,
        to: params.toStage,
        reason: params.reason,
      });
      if (!valid.valid) {
        appendAudit('TRANSITION_FRAUD_ALERT', 'Fraud_Alert', params.alertId, 'DENIED', valid.error ?? 'Invalid state transition.');
        return;
      }
      const policy = ROLE_POLICIES[activeRole];
      const nowIso = new Date().toISOString();

      setFraudAlerts((prev) =>
        prev.map((a) => {
          if (a.alertId !== params.alertId) return a;
          const prevHist = a.transitionHistory ?? [];
          return {
            ...a,
            workflowStage: params.toStage,
            reviewStatus: mapWorkflowToReviewStatus(params.toStage),
            assignedTo: params.toStage === 'Assigned' ? policy.actorId : a.assignedTo ?? policy.actorId,
            evidenceId: params.evidenceId,
            mlFeedbackSubmitted: a.mlFeedbackSubmitted || params.mlFeedbackSubmitted,
            transitionHistory: [
              ...prevHist,
              {
                id: `TRN-${params.alertId}-${prevHist.length}`,
                from: fromStage,
                to: params.toStage,
                actorId: policy.actorId,
                actorRole: activeRole,
                timestamp: nowIso,
                reason: params.reason,
                evidenceId: params.evidenceId,
                mlFeedbackSubmitted: params.mlFeedbackSubmitted,
              },
            ],
          };
        })
      );

      appendAudit(
        'TRANSITION_FRAUD_ALERT',
        'Fraud_Alert',
        params.alertId,
        'ALLOWED',
        `${fromStage} -> ${params.toStage} | Evidence: ${params.evidenceId} | Reason: ${params.reason}${params.mlFeedbackSubmitted ? ' | ML Feedback (FR-FD-014)' : ''}`
      );
    },
    [activeRole, appendAudit, fraudAlerts]
  );

  const handleUpdateAmlStatus = useCallback(
    (caseId: string, status: SynthAmlCase['caseStatus']) => {
      const check = assertMutationAllowed(activeRole, 'UPDATE_AML');
      if (!check.allowed) {
        appendAudit('UPDATE_AML_CASE', 'AML_Case', caseId, 'DENIED', check.reason ?? 'Unauthorized.');
        return;
      }
      setAmlCases((prev) =>
        prev.map((c) => (c.caseId === caseId ? { ...c, caseStatus: status } : c))
      );
      appendAudit(
        'UPDATE_AML_CASE',
        'AML_Case',
        caseId,
        'ALLOWED',
        `PMLA case status transitioned to ${status}.`
      );
    },
    [activeRole, appendAudit]
  );

  const handleAttachAmlEvidence = useCallback(
    (caseId: string, ref: string, category: string) => {
      const check = assertMutationAllowed(activeRole, 'UPDATE_AML');
      if (!check.allowed) {
        appendAudit('ATTACH_AML_EVIDENCE', 'AML_Case', caseId, 'DENIED', check.reason ?? 'Unauthorized.');
        return;
      }
      const policy = ROLE_POLICIES[activeRole];
      const nowIso = new Date().toISOString();
      const item: AmlEvidenceItem = {
        id: `EVD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        ref,
        category,
        actor: policy.actorId,
        timestamp: nowIso,
      };
      setAmlEvidenceMap((prev) => ({
        ...prev,
        [caseId]: [item, ...(prev[caseId] ?? [])],
      }));
      appendAudit(
        'ATTACH_AML_EVIDENCE',
        'AML_Case',
        caseId,
        'ALLOWED',
        `Attached evidence "${ref}" under category "${category}".`
      );
    },
    [activeRole, appendAudit]
  );

  const handleResolveThreeWay = useCallback(
    (id: string, note: string) => {
      const check = assertMutationAllowed(activeRole, 'RUN_RECON');
      if (!check.allowed) {
        appendAudit('RESOLVE_RECON_EXCEPTION', 'Reconciliation', id, 'DENIED', check.reason ?? 'Unauthorized.');
        return;
      }
      setThreeWayRecords((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, resolutionStatus: 'RESOLVED', resolutionNote: note } : r
        )
      );
      appendAudit(
        'RESOLVE_RECON_EXCEPTION',
        'Reconciliation',
        id,
        'ALLOWED',
        `Manually resolved 3-way exception ${id} | Note: ${note}`
      );
    },
    [activeRole, appendAudit]
  );

  const handleRunReconciliation = useCallback(
    (rail: SynthReconBreak['rail']) => {
      const check = assertMutationAllowed(activeRole, 'RUN_RECON');
      if (!check.allowed) {
        appendAudit('RUN_RECONCILIATION', 'Reconciliation', rail, 'DENIED', check.reason ?? 'Unauthorized.');
        return;
      }
      const seq = reconCounterRef.current;
      reconCounterRef.current += 1;
      const runId = `RUN-20261222-${rail}-${String(seq).padStart(2, '0')}`;
      const branchScope =
        getEffectiveBranchFilter(activeRole, selectedBranchId) === 'ALL'
          ? 'BRN-MUM-0042'
          : getEffectiveBranchFilter(activeRole, selectedBranchId);
      const newRecord: SynthReconBreak = {
        reconRecordId: `REC-20261222-${String(seq).padStart(3, '0')}`,
        runId,
        transactionId: `BATCH-${rail}-${seq}`,
        branchId: branchScope,
        rail,
        businessDate: '2026-12-22',
        daysAgo: 0,
        cbsAmountInr: 48250000,
        switchAmountInr: 48250000,
        varianceInr: 0,
        matchStatus: 'MATCHED',
        resolutionStatus: 'RESOLVED',
        note: `On-demand idempotent ${rail} hash-join batch completed with zero variance.`,
      };
      setReconBreaks((prev) => [newRecord, ...prev]);
      appendAudit(
        'RUN_RECONCILIATION',
        'Reconciliation',
        runId,
        'ALLOWED',
        `Triggered idempotent ${rail} reconciliation batch (0 variance).`
      );
    },
    [activeRole, selectedBranchId, appendAudit]
  );

  const handlePromoteModel = useCallback(
    (modelId: string) => {
      const check = assertMutationAllowed(activeRole, 'PROMOTE_MODEL');
      if (!check.allowed) {
        appendAudit('PROMOTE_MODEL', 'Model_Registry', modelId, 'DENIED', check.reason ?? 'Unauthorized.');
        return;
      }
      const target = models.find((m) => m.modelId === modelId);
      if (!target || target.driftStatus === 'ALERT') {
        appendAudit(
          'PROMOTE_MODEL',
          'Model_Registry',
          modelId,
          'DENIED',
          `Promotion blocked due to PSI drift threshold breach.`
        );
        return;
      }
      const policy = ROLE_POLICIES[activeRole];
      setModels((prev) =>
        prev.map((m) =>
          m.modelId === modelId
            ? {
                ...m,
                stage: 'PRODUCTION',
                approvedBy: policy.actorId,
                promotedAt: new Date().toISOString(),
              }
            : m
        )
      );
      appendAudit(
        'PROMOTE_MODEL',
        'Model_Registry',
        modelId,
        'ALLOWED',
        `Promoted ${target.modelName} v${target.version} to PRODUCTION.`
      );
    },
    [activeRole, appendAudit, models]
  );

  const handleRollbackModel = useCallback(
    (modelId: string, targetVersion: string, restoredPsi: number) => {
      const check = assertMutationAllowed(activeRole, 'PROMOTE_MODEL');
      if (!check.allowed) {
        appendAudit('ROLLBACK_MODEL_TC012', 'Model_Registry', modelId, 'DENIED', check.reason ?? 'Unauthorized.');
        return;
      }
      const policy = ROLE_POLICIES[activeRole];
      setModels((prev) =>
        prev.map((m) =>
          m.modelId === modelId
            ? {
                ...m,
                version: targetVersion,
                psiDrift: restoredPsi,
                driftStatus: 'NOMINAL',
                stage: 'PRODUCTION',
                approvedBy: policy.actorId,
                promotedAt: new Date().toISOString(),
              }
            : m
        )
      );
      appendAudit(
        'ROLLBACK_MODEL_TC012',
        'Model_Registry',
        modelId,
        'ALLOWED',
        `TC-012 Safe Rollback restored ${modelId} to approved v${targetVersion} (PSI ${restoredPsi.toFixed(3)}, NOMINAL).`
      );
    },
    [activeRole, appendAudit]
  );

  const handleUpdateRegApproval = useCallback(
    (pkgId: string, nextStatus: RegApprovalStatus) => {
      const check = assertMutationAllowed(activeRole, 'REGULATORY_APPROVE');
      if (!check.allowed) {
        appendAudit('REGULATORY_APPROVAL', 'RegulatoryPackage', pkgId, 'DENIED', check.reason ?? 'Unauthorized.');
        return;
      }
      const policy = ROLE_POLICIES[activeRole];
      setRegPackages((prev) =>
        prev.map((p) =>
          p.id === pkgId
            ? {
                ...p,
                approvalStatus: nextStatus,
                makerId: nextStatus === 'MAKER_SUBMITTED' ? policy.actorId : p.makerId,
                checkerId:
                  nextStatus === 'CHECKER_APPROVED' || nextStatus === 'FILED'
                    ? policy.actorId
                    : p.checkerId,
              }
            : p
        )
      );
      appendAudit(
        'REGULATORY_APPROVAL',
        'RegulatoryPackage',
        pkgId,
        'ALLOWED',
        `Maker-checker transition to ${nextStatus} by ${policy.actorId}.`
      );
    },
    [activeRole, appendAudit]
  );

  const handleLogRegExport = useCallback(
    (pkgId: string, format: 'CSV' | 'JSON', period: string) => {
      const check = assertMutationAllowed(activeRole, 'REGULATORY_EXPORT');
      appendAudit(
        'REGULATORY_EXPORT',
        'RegulatoryPackage',
        pkgId,
        check.allowed ? 'ALLOWED' : 'DENIED',
        check.allowed
          ? `Exported statutory package ${pkgId} (${period}) as ${format}.`
          : check.reason ?? 'Unauthorized export attempt.'
      );
    },
    [activeRole, appendAudit]
  );

  // Module 01, 02 & 09 RBAC-guarded mutation handlers
  const handleRetrySource = useCallback(
    (sourceId: string) => {
      const check = assertMutationAllowed(activeRole, 'RETRY_SOURCE');
      if (!check.allowed) {
        appendAudit('RETRY_SOURCE_CONNECTOR', 'SourceSystem', sourceId, 'DENIED', check.reason ?? 'Unauthorized.');
        return;
      }
      const target = sources.find((s) => s.id === sourceId);
      setSources((prev) =>
        prev.map((s) =>
          s.id === sourceId ? { ...s, status: 'RETRYING', lastSync: 'syncing…' } : s
        )
      );
      appendAudit(
        'RETRY_SOURCE_CONNECTOR',
        'SourceSystem',
        sourceId,
        'ALLOWED',
        `Triggered connector retry for ${target?.name ?? sourceId} (${target?.topicOrJob ?? 'stream'}).`
      );
      const t = window.setTimeout(() => {
        setSources((prev) =>
          prev.map((s) =>
            s.id === sourceId
              ? {
                  ...s,
                  status: 'HEALTHY',
                  p95LagSec: Math.min(s.p95LagSec, 2.8),
                  lastSync: 'just now',
                }
              : s
          )
        );
      }, 900);
      simTimersRef.current.push(t);
    },
    [activeRole, appendAudit, sources]
  );

  const handleSimulateBatch = useCallback(() => {
    const check = assertMutationAllowed(activeRole, 'SIMULATE_BATCH');
    if (!check.allowed) {
      appendAudit('SIMULATE_STREAM_BATCH', 'Lakehouse', '1000-events', 'DENIED', check.reason ?? 'Unauthorized.');
      return;
    }
    const bSeq = batchCounterRef.current;
    batchCounterRef.current += 1;
    const dSeq = dlqCounterRef.current;
    dlqCounterRef.current += 3;

    setIsSimulating(true);
    setSimStage(1);
    const result = simulateStreamBatch(bSeq, dSeq);

    const t1 = window.setTimeout(() => setSimStage(2), 240);
    const t2 = window.setTimeout(() => {
      setSimStage(3);
      setLatestBatch(result);
      setTotalBatchesRun((c) => c + 1);
      setDlqEvents((prev) => [...result.injectedDlqEvents, ...prev]);
      setIsSimulating(false);
      appendAudit(
        'SIMULATE_STREAM_BATCH',
        'Lakehouse',
        result.batchId,
        'ALLOWED',
        `Processed 1,000 events: ${result.bronze.rawAccepted} Bronze, ${result.silver.validated} Silver valid, ${result.silver.deduplicated} deduped, ${result.silver.quarantinedCount} quarantined.`
      );
    }, 520);
    simTimersRef.current.push(t1, t2);
  }, [activeRole, appendAudit]);

  const handleInjectFault = useCallback(
    (kind: InjectableFaultKind) => {
      const check = assertMutationAllowed(activeRole, 'INJECT_DLQ');
      if (!check.allowed) {
        appendAudit('INJECT_DLQ_FAULT', 'DLQ', kind, 'DENIED', check.reason ?? 'Unauthorized.');
        return;
      }
      const seq = dlqCounterRef.current;
      dlqCounterRef.current += 1;
      const ev = buildInjectedDlqEvent(kind, seq);
      setDlqEvents((prev) => [ev, ...prev]);
      appendAudit(
        'INJECT_DLQ_FAULT',
        'DLQ',
        ev.dlqId,
        'ALLOWED',
        `Deliberately injected ${ev.exceptionCode} (${kind}) into quarantine; corr=${ev.correlationId}.`
      );
    },
    [activeRole, appendAudit]
  );

  const handleReplayDlq = useCallback(
    (dlqId: string) => {
      const check = assertMutationAllowed(activeRole, 'REPLAY_DLQ');
      if (!check.allowed) {
        appendAudit('REPLAY_DLQ_EVENT', 'DLQ', dlqId, 'DENIED', check.reason ?? 'Unauthorized.');
        return;
      }
      setDlqEvents((prev) =>
        prev.map((d) =>
          d.dlqId === dlqId && d.retryable
            ? { ...d, retryCount: d.retryCount + 1, status: 'REPLAYED' }
            : d
        )
      );
      appendAudit(
        'REPLAY_DLQ_EVENT',
        'DLQ',
        dlqId,
        'ALLOWED',
        `Replayed quarantined event ${dlqId} back into Silver validation pipeline.`
      );
    },
    [activeRole, appendAudit]
  );

  const handleApproveCorrection = useCallback(
    (dlqId: string) => {
      const check = assertMutationAllowed(activeRole, 'APPROVE_DLQ_CORRECTION');
      if (!check.allowed) {
        appendAudit('APPROVE_DLQ_CORRECTION', 'DLQ', dlqId, 'DENIED', check.reason ?? 'Unauthorized.');
        return;
      }
      setDlqEvents((prev) =>
        prev.map((d) =>
          d.dlqId === dlqId ? { ...d, status: 'CORRECTED_APPROVED' } : d
        )
      );
      appendAudit(
        'APPROVE_DLQ_CORRECTION',
        'DLQ',
        dlqId,
        'ALLOWED',
        `Approved schema remediation correction for quarantined event ${dlqId}.`
      );
    },
    [activeRole, appendAudit]
  );

  const routeAllowed = canAccessRoute(activeRole, activeRoute);

  const renderPage = () => {
    if (!routeAllowed) {
      return (
        <AccessDeniedView
          role={activeRole}
          route={activeRoute}
          onReturnOverview={() => navigateTo('overview')}
        />
      );
    }

    switch (activeRoute) {
      case 'overview':
        return (
          <ExecutiveOverviewPage
            dataset={dataset}
            role={activeRole}
            selectedBranchId={selectedBranchId}
            dateRange={dateRange}
            fraudAlerts={filteredFraud}
            amlCases={filteredAml}
            reconBreaks={filteredRecon}
            loans={filteredLoans}
            darkMode={darkMode}
            onNavigate={navigateTo}
          />
        );
      case 'lakehouse':
        return (
          <LakehousePage
            role={activeRole}
            darkMode={darkMode}
            sources={sources}
            dlqEvents={dlqEvents}
            latestBatch={latestBatch}
            totalBatchesRun={totalBatchesRun}
            isSimulating={isSimulating}
            simStage={simStage}
            onRetrySource={handleRetrySource}
            onSimulateBatch={handleSimulateBatch}
            onInjectFault={handleInjectFault}
            onReplayDlq={handleReplayDlq}
            onApproveCorrection={handleApproveCorrection}
          />
        );
      case 'fraud':
        return (
          <FraudPage
            alerts={filteredFraud}
            role={activeRole}
            darkMode={darkMode}
            thresholds={ruleThresholds}
            onChangeThresholds={setRuleThresholds}
            onEnqueueAlert={handleEnqueueFraudAlert}
            onTransitionAlert={handleTransitionFraudAlert}
          />
        );
      case 'credit-risk':
        return (
          <CreditRiskPage
            loans={filteredLoans}
            dpdRollSeries={dataset.dpdRollSeries}
            darkMode={darkMode}
          />
        );
      case 'aml':
        return (
          <AmlPage
            cases={filteredAml}
            role={activeRole}
            auditLog={auditLog}
            evidenceMap={amlEvidenceMap}
            onUpdateStatus={handleUpdateAmlStatus}
            onAttachEvidence={handleAttachAmlEvidence}
          />
        );
      case 'customers':
        return (
          <Customer360Page
            customers={customerResult.rows}
            accounts={filteredAccounts}
            loans={filteredLoans}
            transactions={filteredTransactions}
            role={activeRole}
            effectiveBranch={customerResult.effectiveBranch}
            piiMode={customerResult.piiMode}
            darkMode={darkMode}
          />
        );
      case 'reconciliation':
        return (
          <ReconciliationPage
            breaks={filteredRecon}
            threeWayRecords={threeWayRecords}
            role={activeRole}
            onRunReconciliation={handleRunReconciliation}
            onResolveThreeWay={handleResolveThreeWay}
          />
        );
      case 'regulatory':
        return (
          <RegulatoryPage
            packages={regPackages}
            role={activeRole}
            onUpdateApproval={handleUpdateRegApproval}
            onLogExport={handleLogRegExport}
          />
        );
      case 'mlops':
        return (
          <MlOpsPage
            models={models}
            role={activeRole}
            darkMode={darkMode}
            onPromoteModel={handlePromoteModel}
            onRollbackModel={handleRollbackModel}
          />
        );
      case 'finops':
        return <FinOpsPage darkMode={darkMode} />;
      case 'governance':
        return <GovernanceAuditPage auditLog={auditLog} />;
      case 'admin':
        return <AdminDocsPage />;
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F6F8FA] dark:bg-[#020617] text-[#0F172A] dark:text-[#F1F5F9]">
      <PlatformSidebar
        activeRoute={activeRoute}
        activeRole={activeRole}
        onSelectRoute={navigateTo}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopStatusBar
          activeRole={activeRole}
          onChangeRole={handleChangeRole}
          selectedBranchId={selectedBranchId}
          onChangeBranch={handleChangeBranch}
          branches={dataset.branches}
          dateRange={dateRange}
          onChangeDateRange={setDateRange}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((d) => !d)}
          onOpenMobile={() => setMobileOpen(true)}
          telemetry={telemetry}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}
