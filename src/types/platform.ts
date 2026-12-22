export type RouteId =
  | 'overview'
  | 'lakehouse'
  | 'fraud'
  | 'credit-risk'
  | 'aml'
  | 'customers'
  | 'reconciliation'
  | 'regulatory'
  | 'mlops'
  | 'finops'
  | 'governance'
  | 'admin';

export type DateRangeKey = '24h' | '7d' | '30d' | '90d';

export type RoleName =
  | 'Platform Administrator'
  | 'Data Engineer'
  | 'Risk Analyst'
  | 'Fraud Analyst'
  | 'Compliance Officer'
  | 'Finance Analyst'
  | 'Executive'
  | 'Auditor'
  | 'Branch Manager';

export type PiiVisibility = 'FULL' | 'PARTIAL' | 'MASKED' | 'NONE';

export interface RolePolicy {
  role: RoleName;
  shortLabel: string;
  actorId: string;
  actorName: string;
  department: string;
  description: string;
  allowedRoutes: RouteId[];
  scopes: string[];
  piiVisibility: PiiVisibility;
  readOnly: boolean;
  assignedBranchId?: string;
  canRunRecon: boolean;
  canDisposeFraud: boolean;
  canUpdateAml: boolean;
  canPromoteModel: boolean;
  canManageDataOps: boolean;
}

export interface SynthBranch {
  branchId: string;
  ifscCode: string;
  name: string;
  city: string;
  state: string;
  stateCode: string;
  zone: 'NORTH' | 'SOUTH' | 'EAST' | 'WEST' | 'CENTRAL';
  tier: 'METRO' | 'URBAN' | 'SEMI_URBAN' | 'RURAL';
  customersCount: number;
  activeAccounts: number;
  dailyTxns: number;
}

export interface SynthCustomer {
  customerId: string;
  cbsCifRaw: string;
  cbsCifToken: string;
  fullNameRaw: string;
  panRaw: string;
  panToken: string;
  aadhaarRaw: string;
  mobileRaw: string;
  emailRaw: string;
  customerType: 'INDIVIDUAL' | 'SME' | 'CORPORATE' | 'NRI';
  kycStatus: 'VERIFIED' | 'DUE_REFRESH' | 'OVERDUE';
  kycRiskBand: 'LOW' | 'MEDIUM' | 'HIGH';
  segmentCode: string;
  branchId: string;
  aumInr: number;
  activeAccounts: number;
  activeLoans: number;
  dpdpConsentRef: string;
  creditScore: number;
  pd12m: number;
  lgdPct: number;
  dpdDays: number;
  assetClass: 'STANDARD' | 'SMA_0' | 'SMA_1' | 'SMA_2' | 'NPA';
  channelAffinity: 'UPI' | 'CARD' | 'NETBANKING' | 'BRANCH';
}

export interface SynthAccount {
  accountId: string;
  customerId: string;
  branchId: string;
  accountNumberRaw: string;
  productType: 'SAVINGS' | 'CURRENT' | 'TERM_DEPOSIT' | 'OVERDRAFT';
  balanceInr: number;
  status: 'ACTIVE' | 'DORMANT' | 'INACTIVE';
  openedDate: string;
}

export interface SynthTransaction {
  transactionId: string;
  customerId: string;
  accountId: string;
  branchId: string;
  amountInr: number;
  currency: string;
  transactionType: 'DEBIT' | 'CREDIT' | 'TRANSFER' | 'REVERSAL';
  channel: 'UPI' | 'IMPS' | 'NEFT' | 'RTGS' | 'POS' | 'ATM' | 'CARD_ONLINE' | 'BRANCH';
  timestamp: string;
  daysAgo: number;
  merchantId: string | null;
  beneficiaryToken: string;
  deviceToken: string | null;
  locationId: string;
  status: 'SETTLED' | 'AUTHORIZED' | 'FAILED' | 'REVERSED';
  sourceSystem: 'CBS_FINACLE' | 'UPI_SWITCH' | 'IMPS_SWITCH' | 'CARD_CMS' | 'PORTAL';
  edgeCaseTag?: 'FRAUD_VELOCITY' | 'IMPOSSIBLE_TRAVEL' | 'AML_STRUCTURING' | 'DUPLICATE_REPLAY' | null;
}

export interface SynthLoan {
  loanId: string;
  customerId: string;
  branchId: string;
  productCode: 'HOME_LOAN' | 'PERSONAL' | 'AUTO' | 'SME_TERM' | 'GOLD_LOAN';
  sanctionedInr: number;
  outstandingInr: number;
  dpdDays: number;
  assetClass: 'STANDARD' | 'SMA_0' | 'SMA_1' | 'SMA_2' | 'NPA';
  interestRatePct: number;
  pd12m: number;
  lgdPct: number;
  ewsFlag: boolean;
  topDrivers: Array<{ feature: string; impact: number }>;
  nextEmiDue: string;
  bouncedEmis6m: number;
}

export type FraudWorkflowStage =
  | 'New'
  | 'Assigned'
  | 'In Progress'
  | 'Escalated'
  | 'Confirmed Fraud'
  | 'False Positive'
  | 'Pending Review'
  | 'Closed';

export interface FraudTransitionRecord {
  id: string;
  from: FraudWorkflowStage | 'SYSTEM';
  to: FraudWorkflowStage;
  actorId: string;
  actorRole: RoleName;
  timestamp: string;
  reason: string;
  evidenceId: string;
  mlFeedbackSubmitted: boolean;
}

export interface FraudRuleThresholds {
  rule001AmountInr: number;
  rule002Velocity10m: number;
  rule003NewDeviceWeight: number;
  rule004UnusualGeoWeight: number;
  rule005UnusualBeneficiaryWeight: number;
  rule006SpendShiftMultiplier: number;
  rule007AccountLinkWeight: number;
}

export interface SynthFraudAlert {
  alertId: string;
  transactionId: string;
  customerId: string;
  branchId: string;
  channel: SynthTransaction['channel'];
  amountInr: number;
  riskScore: number;
  riskTier: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  triggeredRules: string[];
  modelId: string;
  reviewStatus: 'OPEN' | 'IN_REVIEW' | 'TRUE_POSITIVE' | 'FALSE_POSITIVE' | 'ESCALATED';
  scoringLatencyMs: number;
  createdAt: string;
  daysAgo: number;
  edgeCaseNote?: string;
  workflowStage?: FraudWorkflowStage;
  assignedTo?: string;
  evidenceId?: string;
  mlFeedbackSubmitted?: boolean;
  transitionHistory?: FraudTransitionRecord[];
}

export interface SynthAmlCase {
  caseId: string;
  customerId: string;
  branchId: string;
  scenarioCode: string;
  scenarioName: string;
  filingType: 'STR' | 'CTR' | 'NTR' | 'NONE';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  aggregateAmountInr: number;
  linkedTxnCount: number;
  caseStatus: 'OPEN' | 'INVESTIGATING' | 'FIU_READY' | 'FILED' | 'CLOSED_NO_ACTION';
  assignedOfficer: string;
  openedAt: string;
  daysAgo: number;
  narrativeSummary: string;
}

export interface SynthReconBreak {
  reconRecordId: string;
  runId: string;
  transactionId: string;
  branchId: string;
  rail: 'UPI' | 'IMPS' | 'NEFT' | 'RTGS' | 'CARD_POS' | 'ATM';
  businessDate: string;
  daysAgo: number;
  cbsAmountInr: number | null;
  switchAmountInr: number | null;
  varianceInr: number;
  matchStatus: 'MATCHED' | 'MISSING_CBS' | 'MISSING_SWITCH' | 'AMOUNT_MISMATCH' | 'TIMING_BREAK';
  resolutionStatus: 'OPEN' | 'RESOLVED' | 'ESCALATED';
  note: string;
}

export type DlqErrorCode =
  | 'EX-001'
  | 'EX-002'
  | 'EX-003'
  | 'EX-004'
  | 'EX-005'
  | 'EX-006'
  | 'EX-007'
  | 'EX-008'
  | 'EX-009'
  | 'EX-010'
  | 'EX-011'
  | 'EX-012';

export type DlqStatus = 'QUARANTINED' | 'REPLAYED' | 'CORRECTED_APPROVED' | 'DROPPED';

export interface SynthDlqEvent {
  dlqId: string;
  exceptionCode: DlqErrorCode;
  correlationId: string;
  sourceSystem: string;
  topic: string;
  errorType:
    | 'DUPLICATE_IDEMPOTENCY'
    | 'SCHEMA_VALIDATION'
    | 'FORBIDDEN_AUTH_FIELD'
    | 'NEGATIVE_AMOUNT'
    | 'MISSING_CUSTOMER_ID';
  ruleRef: string;
  payloadPreview: string;
  reason: string;
  timestamp: string;
  retryable: boolean;
  retryCount: number;
  status: DlqStatus;
}

export interface SourceSystemItem {
  id: string;
  name: string;
  category: 'Core' | 'Payments' | 'Lending & Cards' | 'Customer' | 'Digital Channels';
  ingestionMode: string;
  protocol: 'CDC' | 'Kafka' | 'API';
  status: 'HEALTHY' | 'DEGRADED' | 'RETRYING';
  throughputTps: number;
  dailyVolume: string;
  schemaVersion: string;
  p95LagSec: number;
  lastSync: string;
  topicOrJob: string;
  dqPassPct: number;
  owner: string;
}

export interface DlqExceptionSpec {
  code: DlqErrorCode;
  title: string;
  layer: 'Ingress' | 'Bronze' | 'Silver' | 'Gold';
  ruleRef: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  retryable: boolean;
  remediation: string;
}

export interface DqRuleCheck {
  ruleId: 'FR-DQ-001' | 'FR-DQ-002' | 'FR-DQ-003' | 'FR-DQ-004' | 'FR-DQ-005';
  name: string;
  layer: string;
  checked: number;
  passed: number;
  failed: number;
  action: string;
}

export interface StreamBatchResult {
  batchId: string;
  startedAt: string;
  totalEvents: number;
  bronze: {
    rawAccepted: number;
    rawRejectedForbiddenAuth: number;
    idempotencyKeysChecked: number;
    avgIngestMs: number;
    sampleRawJson: string;
  };
  silver: {
    validated: number;
    standardizedCurrency: number;
    standardizedDates: number;
    deduplicated: number;
    lateWatermarkHandled: number;
    quarantinedCount: number;
    ruleChecks: DqRuleCheck[];
  };
  gold: {
    aggregatedRows: number;
    customer360Synced: number;
    fraudFeatureStorePushed: number;
    totalValueInr: number;
    p95EndToEndSec: number;
  };
  injectedDlqEvents: SynthDlqEvent[];
}

export interface DqScorecardItem {
  dataset: string;
  layer: 'BRONZE' | 'SILVER' | 'GOLD';
  owner: string;
  steward: string;
  freshnessSla: string;
  completeness: number;
  uniqueness: number;
  validity: number;
  referentialIntegrity: number;
  volumeDriftPct: number;
  status: 'PASS' | 'WATCH' | 'FAIL';
}

export interface ColumnLineageEdge {
  id: string;
  metric: string;
  sourceSystem: string;
  sourceColumn: string;
  bronzeTable: string;
  bronzeColumn: string;
  silverTable: string;
  silverColumn: string;
  transformationRule: string;
  goldTable: string;
  goldColumn: string;
  dashboardWidget: string;
}

export interface SynthModel {
  modelId: string;
  modelName: string;
  domain: 'FRAUD' | 'CREDIT_RISK' | 'AML' | 'SEGMENTATION';
  version: string;
  stage: 'PRODUCTION' | 'CHALLENGER' | 'STAGING' | 'ARCHIVED';
  algorithm: string;
  aucRoc: number;
  ksStat: number;
  precisionAtK: number;
  psiDrift: number;
  driftStatus: 'NOMINAL' | 'WATCH' | 'ALERT';
  trainingWindow: string;
  approvedBy: string | null;
  promotedAt: string | null;
  owner: string;
  notes: string;
}

export interface AuditLogEntry {
  index: number;
  auditId: string;
  timestamp: string;
  actorId: string;
  actorRole: RoleName;
  action: string;
  resourceType: string;
  resourceId: string;
  outcome: 'ALLOWED' | 'DENIED';
  branchScope: string;
  detail: string;
  prevHash: string;
  recordHash: string;
}

export interface FinOpsInputs {
  dailyTxnMillions: number;
  peakTps: number;
  hotRetentionDays: number;
  archiveYears: number;
  concurrentUsers: number;
  drStrategy: 'WARM_STANDBY' | 'PILOT_LIGHT';
  currency: 'INR' | 'USD';
}
