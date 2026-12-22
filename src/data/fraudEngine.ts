import type {
  FraudRuleThresholds,
  FraudTransitionRecord,
  FraudWorkflowStage,
  SynthFraudAlert,
} from '../types/platform';

export const ADVISORY_DISCLAIMER =
  'Risk signal is not proof of fraud; no auto-block in v1';

export const DEFAULT_RULE_THRESHOLDS: FraudRuleThresholds = {
  rule001AmountInr: 75000,
  rule002Velocity10m: 3,
  rule003NewDeviceWeight: 18,
  rule004UnusualGeoWeight: 16,
  rule005UnusualBeneficiaryWeight: 14,
  rule006SpendShiftMultiplier: 3.0,
  rule007AccountLinkWeight: 22,
};

export interface FraudRuleMeta {
  id: 'RULE-001' | 'RULE-002' | 'RULE-003' | 'RULE-004' | 'RULE-005' | 'RULE-006' | 'RULE-007';
  title: string;
  description: string;
  key: keyof FraudRuleThresholds;
  min: number;
  max: number;
  step: number;
  unit: string;
}

export const FRAUD_RULE_SPECS: FraudRuleMeta[] = [
  { id: 'RULE-001', title: 'Unusually Large Amount', description: 'Flags single transfer above configured INR value.', key: 'rule001AmountInr', min: 25000, max: 300000, step: 5000, unit: 'INR' },
  { id: 'RULE-002', title: 'Velocity Burst', description: 'Triggers when transactions within 10 min exceed count.', key: 'rule002Velocity10m', min: 2, max: 10, step: 1, unit: 'txns/10m' },
  { id: 'RULE-003', title: 'New Device + Unusual Tx', description: 'Score weight applied when device token is newly bound.', key: 'rule003NewDeviceWeight', min: 5, max: 30, step: 1, unit: 'pts' },
  { id: 'RULE-004', title: 'Unusual Geo / Travel', description: 'Score weight for impossible travel or off-home-state IP.', key: 'rule004UnusualGeoWeight', min: 5, max: 30, step: 1, unit: 'pts' },
  { id: 'RULE-005', title: 'Unusual Beneficiary', description: 'Score weight for first-time VPA / IMPS payee.', key: 'rule005UnusualBeneficiaryWeight', min: 5, max: 25, step: 1, unit: 'pts' },
  { id: 'RULE-006', title: 'Sudden Spending Shift', description: 'Flags amount exceeding multiplier of 30d customer baseline.', key: 'rule006SpendShiftMultiplier', min: 1.5, max: 6.0, step: 0.5, unit: 'x' },
  { id: 'RULE-007', title: 'Suspicious Account Link', description: 'Score weight when graph links mule/flagged VPA network.', key: 'rule007AccountLinkWeight', min: 10, max: 35, step: 1, unit: 'pts' },
];

export interface FraudSimInput {
  amountInr: number;
  channel: 'UPI' | 'IMPS' | 'CARD_ONLINE' | 'NEFT' | 'RTGS';
  txnsIn10m: number;
  spendShiftMultiplier: number;
  newDevice: boolean;
  unusualGeo: boolean;
  unusualBeneficiary: boolean;
  suspiciousAccountLink: boolean;
}

export interface HybridScoreResult {
  compositeScore: number; // 0..100
  band: 'Low' | 'Medium' | 'High';
  ruleScore: number; // 0..100
  ml001XgbScore: number; // 0..100
  ml002IsoScore: number; // 0..100
  triggeredRules: Array<{ ruleId: string; title: string; contribution: number; detail: string }>;
  latencyPipeline: Array<{ stage: string; ms: number }>;
  totalLatencyMs: number;
  meetsSla2s: boolean;
  autoBlockExecuted: false;
  advisoryNotice: string;
}

export function classifyRiskBand(score100: number): 'Low' | 'Medium' | 'High' {
  if (score100 >= 71) return 'High';
  if (score100 >= 31) return 'Medium';
  return 'Low';
}

export function scoreTransactionHybrid(
  input: FraudSimInput,
  thresholds: FraudRuleThresholds
): HybridScoreResult {
  const triggered: HybridScoreResult['triggeredRules'] = [];
  let rawRulePts = 0;

  if (input.amountInr >= thresholds.rule001AmountInr) {
    const excessRatio = Math.min(1.5, input.amountInr / thresholds.rule001AmountInr);
    const pts = Math.round(14 + excessRatio * 10);
    rawRulePts += pts;
    triggered.push({
      ruleId: 'RULE-001',
      title: 'Unusually Large Amount',
      contribution: pts,
      detail: `₹${input.amountInr.toLocaleString('en-IN')} ≥ threshold ₹${thresholds.rule001AmountInr.toLocaleString('en-IN')}`,
    });
  }

  if (input.txnsIn10m >= thresholds.rule002Velocity10m) {
    const pts = Math.min(28, 12 + (input.txnsIn10m - thresholds.rule002Velocity10m + 1) * 5);
    rawRulePts += pts;
    triggered.push({
      ruleId: 'RULE-002',
      title: 'Velocity Burst',
      contribution: pts,
      detail: `${input.txnsIn10m} txns in 10m ≥ limit ${thresholds.rule002Velocity10m}`,
    });
  }

  if (input.newDevice) {
    rawRulePts += thresholds.rule003NewDeviceWeight;
    triggered.push({
      ruleId: 'RULE-003',
      title: 'New Device + Unusual Tx',
      contribution: thresholds.rule003NewDeviceWeight,
      detail: 'Unrecognized device token bound < 24h ago',
    });
  }

  if (input.unusualGeo) {
    rawRulePts += thresholds.rule004UnusualGeoWeight;
    triggered.push({
      ruleId: 'RULE-004',
      title: 'Unusual Geo / Travel',
      contribution: thresholds.rule004UnusualGeoWeight,
      detail: 'Geolocation mismatch vs home branch / prior auth',
    });
  }

  if (input.unusualBeneficiary) {
    rawRulePts += thresholds.rule005UnusualBeneficiaryWeight;
    triggered.push({
      ruleId: 'RULE-005',
      title: 'Unusual Beneficiary',
      contribution: thresholds.rule005UnusualBeneficiaryWeight,
      detail: 'First-time payee with zero historical affinity',
    });
  }

  if (input.spendShiftMultiplier >= thresholds.rule006SpendShiftMultiplier) {
    const pts = Math.round(10 + Math.min(16, (input.spendShiftMultiplier - thresholds.rule006SpendShiftMultiplier + 1) * 4));
    rawRulePts += pts;
    triggered.push({
      ruleId: 'RULE-006',
      title: 'Sudden Spending Shift',
      contribution: pts,
      detail: `${input.spendShiftMultiplier.toFixed(1)}× baseline ≥ ${thresholds.rule006SpendShiftMultiplier.toFixed(1)}×`,
    });
  }

  if (input.suspiciousAccountLink) {
    rawRulePts += thresholds.rule007AccountLinkWeight;
    triggered.push({
      ruleId: 'RULE-007',
      title: 'Suspicious Account Link',
      contribution: thresholds.rule007AccountLinkWeight,
      detail: 'Graph edge intersects flagged mule/shell beneficiary cluster',
    });
  }

  const ruleScore = Math.min(100, Math.round(rawRulePts));

  // Deterministic ML-001 (XGBoost supervised probability 0..100)
  const chBias =
    input.channel === 'CARD_ONLINE' ? 10 : input.channel === 'UPI' ? 8 : input.channel === 'IMPS' ? 6 : 3;
  const ml001Raw =
    8 +
    chBias +
    Math.min(28, (input.amountInr / 120000) * 18) +
    Math.min(18, Math.max(0, input.txnsIn10m - 1) * 4.5) +
    (input.newDevice ? 14 : 0) +
    (input.unusualGeo ? 12 : 0) +
    (input.unusualBeneficiary ? 9 : 0) +
    Math.min(10, Math.max(0, input.spendShiftMultiplier - 1) * 3) +
    (input.suspiciousAccountLink ? 17 : 0);
  const ml001XgbScore = Math.min(99, Math.round(ml001Raw));

  // Deterministic ML-002 (Isolation Forest unsupervised anomaly score 0..100)
  const ml002Raw =
    10 +
    Math.min(24, (input.amountInr / 150000) * 16) +
    Math.min(22, Math.max(0, input.spendShiftMultiplier - 1) * 5.2) +
    (input.newDevice && input.unusualGeo ? 20 : input.newDevice || input.unusualGeo ? 9 : 0) +
    (input.txnsIn10m >= 4 ? 14 : input.txnsIn10m >= 2 ? 6 : 0) +
    (input.suspiciousAccountLink ? 15 : 0);
  const ml002IsoScore = Math.min(98, Math.round(ml002Raw));

  const compositeScore = Math.min(
    100,
    Math.round(0.4 * ruleScore + 0.4 * ml001XgbScore + 0.2 * ml002IsoScore)
  );
  const band = classifyRiskBand(compositeScore);

  const latencyPipeline = [
    { stage: 'Redis Feature Fetch', ms: input.suspiciousAccountLink ? 64 : 42 },
    { stage: 'Rule Engine (RULE-001..007)', ms: 28 + triggered.length * 4 },
    { stage: 'ML-001 XGBoost Inference', ms: input.channel === 'CARD_ONLINE' ? 118 : 96 },
    { stage: 'ML-002 Isolation Forest', ms: 78 },
    { stage: 'Advisory Audit & Emit', ms: 34 },
  ];
  const totalLatencyMs = latencyPipeline.reduce((s, p) => s + p.ms, 0);

  return {
    compositeScore,
    band,
    ruleScore,
    ml001XgbScore,
    ml002IsoScore,
    triggeredRules: triggered,
    latencyPipeline,
    totalLatencyMs,
    meetsSla2s: totalLatencyMs <= 2000,
    autoBlockExecuted: false,
    advisoryNotice: ADVISORY_DISCLAIMER,
  };
}

export const ALL_WORKFLOW_STAGES: FraudWorkflowStage[] = [
  'New',
  'Assigned',
  'In Progress',
  'Escalated',
  'Confirmed Fraud',
  'False Positive',
  'Pending Review',
  'Closed',
];

export const ALLOWED_TRANSITIONS: Record<FraudWorkflowStage, FraudWorkflowStage[]> = {
  New: ['Assigned'],
  Assigned: ['In Progress'],
  'In Progress': ['Escalated', 'Confirmed Fraud', 'False Positive', 'Pending Review'],
  Escalated: ['Confirmed Fraud', 'False Positive', 'Pending Review'],
  'Pending Review': ['In Progress', 'Escalated', 'Confirmed Fraud', 'False Positive'],
  'Confirmed Fraud': ['Closed'],
  'False Positive': ['Closed'],
  Closed: [],
};

export function mapWorkflowToReviewStatus(
  stage: FraudWorkflowStage
): SynthFraudAlert['reviewStatus'] {
  switch (stage) {
    case 'New':
    case 'Assigned':
      return 'OPEN';
    case 'In Progress':
    case 'Pending Review':
      return 'IN_REVIEW';
    case 'Escalated':
      return 'ESCALATED';
    case 'Confirmed Fraud':
      return 'TRUE_POSITIVE';
    case 'False Positive':
      return 'FALSE_POSITIVE';
    case 'Closed':
      return 'FALSE_POSITIVE';
  }
}

export function mapLegacyStatusToStage(
  status: SynthFraudAlert['reviewStatus']
): FraudWorkflowStage {
  switch (status) {
    case 'OPEN':
      return 'New';
    case 'IN_REVIEW':
      return 'In Progress';
    case 'ESCALATED':
      return 'Escalated';
    case 'TRUE_POSITIVE':
      return 'Confirmed Fraud';
    case 'FALSE_POSITIVE':
      return 'False Positive';
  }
}

export function validateFraudTransition(params: {
  from: FraudWorkflowStage;
  to: FraudWorkflowStage;
  reason: string;
}): { valid: boolean; error?: string } {
  const allowed = ALLOWED_TRANSITIONS[params.from];
  if (!allowed.includes(params.to)) {
    return {
      valid: false,
      error: `Invalid transition: "${params.from}" → "${params.to}". Allowed: ${allowed.length > 0 ? allowed.join(', ') : 'None (Closed)'}.`,
    };
  }
  if (params.reason.trim().length < 5) {
    return {
      valid: false,
      error: 'A reason note (minimum 5 characters) is mandatory for every lifecycle transition.',
    };
  }
  return { valid: true };
}

export function hydrateFraudAlerts(raw: SynthFraudAlert[]): SynthFraudAlert[] {
  return raw.map((a, idx) => {
    const stage = a.workflowStage ?? mapLegacyStatusToStage(a.reviewStatus);
    const evidenceId = a.evidenceId ?? `EVD-202612-${String(400 + idx).padStart(4, '0')}`;
    const assignedTo = a.assignedTo ?? (stage === 'New' ? 'Unassigned' : 'usr_fraud_an_19');
    const history: FraudTransitionRecord[] = a.transitionHistory ?? [
      {
        id: `TRN-${a.alertId}-0`,
        from: 'SYSTEM',
        to: 'New',
        actorId: 'ml_fraud_pipeline',
        actorRole: 'Fraud Analyst',
        timestamp: a.createdAt,
        reason: `Generated by ${a.modelId} hybrid scorer (rules: ${a.triggeredRules.join(', ')}).`,
        evidenceId,
        mlFeedbackSubmitted: false,
      },
      ...(stage !== 'New'
        ? [
            {
              id: `TRN-${a.alertId}-1`,
              from: 'New' as const,
              to: stage,
              actorId: 'usr_fraud_an_19',
              actorRole: 'Fraud Analyst' as const,
              timestamp: a.createdAt,
              reason: `Seeded workflow state for triage queue review.`,
              evidenceId,
              mlFeedbackSubmitted: stage === 'Confirmed Fraud' || stage === 'False Positive',
            },
          ]
        : []),
    ];
    return {
      ...a,
      workflowStage: stage,
      assignedTo,
      evidenceId,
      mlFeedbackSubmitted:
        a.mlFeedbackSubmitted ?? (stage === 'Confirmed Fraud' || stage === 'False Positive'),
      transitionHistory: history,
    };
  });
}

export function getAlertScore100(alert: SynthFraudAlert): number {
  return Math.round(alert.riskScore * 100);
}

export interface FraudDashboardMetrics {
  total: number;
  highRiskCount: number;
  confirmedCount: number;
  falsePositiveCount: number;
  confirmedRatePct: number;
  falsePositiveRatePct: number;
  avgLatencyMs: number;
  avgTurnaroundHours: number;
  histogram: Array<{ bucket: string; count: number }>;
  channelBreakdown: Array<{ channel: string; total: number; highRisk: number; confirmed: number }>;
  stageBreakdown: Array<{ stage: FraudWorkflowStage; count: number }>;
}

export function computeFraudDashboardMetrics(alerts: SynthFraudAlert[]): FraudDashboardMetrics {
  const total = alerts.length;
  const scores = alerts.map(getAlertScore100);
  const highRiskCount = scores.filter((s) => s >= 71).length;

  const stageOf = (a: SynthFraudAlert): FraudWorkflowStage =>
    a.workflowStage ?? mapLegacyStatusToStage(a.reviewStatus);

  const confirmedCount = alerts.filter((a) => stageOf(a) === 'Confirmed Fraud').length;
  const falsePositiveCount = alerts.filter((a) => stageOf(a) === 'False Positive').length;
  const decided = confirmedCount + falsePositiveCount;

  const avgLatencyMs =
    total > 0 ? Math.round(alerts.reduce((s, a) => s + a.scoringLatencyMs, 0) / total) : 0;

  const histogram = [
    { bucket: '0–30 Low', count: scores.filter((s) => s <= 30).length },
    { bucket: '31–50 Med', count: scores.filter((s) => s >= 31 && s <= 50).length },
    { bucket: '51–70 Med', count: scores.filter((s) => s >= 51 && s <= 70).length },
    { bucket: '71–85 High', count: scores.filter((s) => s >= 71 && s <= 85).length },
    { bucket: '86–100 High', count: scores.filter((s) => s >= 86).length },
  ];

  const groupChannel = (ch: SynthFraudAlert['channel']): string => {
    if (ch === 'UPI') return 'UPI';
    if (ch === 'IMPS') return 'IMPS';
    if (ch === 'NEFT' || ch === 'RTGS') return 'NEFT/RTGS';
    return 'Card';
  };

  const channels = ['UPI', 'IMPS', 'Card', 'NEFT/RTGS'];
  const channelBreakdown = channels.map((label) => {
    const matching = alerts.filter((a) => groupChannel(a.channel) === label);
    return {
      channel: label,
      total: matching.length,
      highRisk: matching.filter((a) => getAlertScore100(a) >= 71).length,
      confirmed: matching.filter((a) => stageOf(a) === 'Confirmed Fraud').length,
    };
  });

  const stageBreakdown = ALL_WORKFLOW_STAGES.map((stage) => ({
    stage,
    count: alerts.filter((a) => stageOf(a) === stage).length,
  }));

  return {
    total,
    highRiskCount,
    confirmedCount,
    falsePositiveCount,
    confirmedRatePct: decided > 0 ? Number(((confirmedCount / decided) * 100).toFixed(1)) : 0,
    falsePositiveRatePct: decided > 0 ? Number(((falsePositiveCount / decided) * 100).toFixed(1)) : 0,
    avgLatencyMs,
    avgTurnaroundHours: total > 0 ? Number((2.4 + (highRiskCount % 3) * 0.6).toFixed(1)) : 0,
    histogram,
    channelBreakdown,
    stageBreakdown,
  };
}
