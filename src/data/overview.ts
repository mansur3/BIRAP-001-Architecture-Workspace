import type {
  ScaleMetric,
  SlaRequirement,
  RegulatoryAnchor,
  OutOfScopeItem,
  RbacRole,
} from '../types/blueprint';

export const PLATFORM_IDENTITY = {
  code: 'BIRAP-001',
  name: 'Banking Intelligence & Risk Analytics Platform',
  version: 'v1.0',
  targetProfile: 'Scheduled Private-Sector Bank · India',
  dataResidency: 'India Region (ap-south-1 / Mumbai Primary · Hyderabad DR)',
  architectureStyle: 'Event-Driven Lambda + Delta Lakehouse (Bronze / Silver / Gold)',
};

export const SCALE_METRICS: ScaleMetric[] = [
  {
    id: 'customers',
    label: 'Retail & SME Customers',
    value: '5,000,000',
    detail: 'Golden-record Customer 360 identities',
    basis: 'SCD Type 2 survivorship across CBS, LOS, Cards & Digital',
  },
  {
    id: 'accounts',
    label: 'Active Bank Accounts',
    value: '8,000,000',
    detail: 'Savings, Current, Term Deposit & OD',
    basis: '~1.6 active accounts per customer average',
  },
  {
    id: 'transactions',
    label: 'Transaction Events / Day',
    value: '10,000,000',
    detail: '~116 TPS average · ~1,200 TPS peak',
    basis: 'UPI, IMPS, NEFT, RTGS, POS, ATM, Card & Branch channels',
  },
  {
    id: 'branches',
    label: 'Branch Network',
    value: '500',
    detail: 'Pan-India physical & regional hubs',
    basis: 'Branch-level MIS, audit scoping & RM territory mapping',
  },
];

export const SLA_REQUIREMENTS: SlaRequirement[] = [
  {
    id: 'sla-ingest',
    category: 'Latency',
    metric: 'Streaming Ingestion',
    target: 'p95 <= 5s',
    measurementWindow: 'Rolling 5-minute window at peak 1,200 TPS',
    verificationMethod: 'Kafka producer ts to Delta Bronze commit lag via Prometheus',
  },
  {
    id: 'sla-fraud',
    category: 'Latency',
    metric: 'Real-Time Fraud Scoring',
    target: 'p95 <= 2s',
    measurementWindow: 'End-to-end API + feature lookup + rule/ML score',
    verificationMethod: 'Synthetic load test (k6) & OpenTelemetry trace spans',
  },
  {
    id: 'sla-api',
    category: 'Latency',
    metric: 'Standard Read APIs',
    target: 'p95 <= 500ms',
    measurementWindow: 'Paginated queries over indexed operational store',
    verificationMethod: 'API gateway percentile histograms at 500 concurrent users',
  },
  {
    id: 'sla-dash',
    category: 'Latency',
    metric: 'Executive Dashboard Load',
    target: 'p95 <= 3s',
    measurementWindow: 'Pre-aggregated Gold marts & cached KPI views',
    verificationMethod: 'Browser RUM timings + SQL warehouse query telemetry',
  },
  {
    id: 'sla-avail',
    category: 'Reliability',
    metric: 'Platform Availability',
    target: '99.9%',
    measurementWindow: 'Monthly calendar window (~43.8 min error budget)',
    verificationMethod: 'Multi-AZ active-active ingestion & API gateway probes',
  },
  {
    id: 'sla-rpo-rto',
    category: 'Recovery',
    metric: 'Disaster Recovery (RPO / RTO)',
    target: 'RPO 5 min · RTO 60 min',
    measurementWindow: 'Bi-annual DR drill across Mumbai & Hyderabad regions',
    verificationMethod: 'Cross-region WAL/Delta replication lag & runbook rehearsal',
  },
  {
    id: 'sla-concurrency',
    category: 'Concurrency',
    metric: 'Concurrent Users',
    target: '500 users',
    measurementWindow: 'Simultaneous analysts, ops, compliance & branch RM sessions',
    verificationMethod: 'Steady-state & burst stress testing with connection pooling',
  },
];

export const REGULATORY_ANCHORS: RegulatoryAnchor[] = [
  {
    id: 'reg-rbi-it',
    framework: 'RBI IT Governance, Risk, Controls and Assurance Practices Directions',
    shortCode: 'RBI IT Gov 2023',
    authority: 'Reserve Bank of India (Nov 2023)',
    controlsEnforced: 'Change governance, segregation of duties, DR drills, independent model validation, and immutable audit trails.',
    platformMapping: 'Modules 09 (Governance), 11 (MLOps), 12 (Admin) · Audit_Log entity',
    retentionNote: 'Min. 7 years audit & change history',
  },
  {
    id: 'reg-rbi-dpsc',
    framework: 'RBI Digital Payment Security Controls Directions',
    shortCode: 'RBI DPSC 2021',
    authority: 'Reserve Bank of India (Feb 2021)',
    controlsEnforced: 'Real-time transaction anomaly scoring, device & velocity monitoring, zero storage of raw authentication secrets.',
    platformMapping: 'Module 03 (Fraud Detection) · POST /api/v1/fraud/score',
    retentionNote: 'Tokenized card/PAN references only',
  },
  {
    id: 'reg-rbi-kyc',
    framework: 'RBI Master Direction – Know Your Customer (KYC)',
    shortCode: 'RBI KYC MD',
    authority: 'Reserve Bank of India (Updated)',
    controlsEnforced: 'Periodic KYC refresh tracking, CKYC linkage, risk categorization (Low/Medium/High), beneficial ownership checks.',
    platformMapping: 'Module 06 (Customer 360) · Customer & AML_Case entities',
    retentionNote: 'Min. 5 years after relationship ends',
  },
  {
    id: 'reg-pmla',
    framework: 'Prevention of Money Laundering Act (PMLA) 2002 & Rules',
    shortCode: 'PMLA 2002',
    authority: 'FIU-IND / Ministry of Finance',
    controlsEnforced: 'CTR/STR/NTR candidate detection, structuring & rapid-movement rules, tamper-evident case narrative logs.',
    platformMapping: 'Modules 05 (AML), 08 (Regulatory Reporting) · AML_Case entity',
    retentionNote: 'Min. 5–10 years statutory archive',
  },
  {
    id: 'reg-dpdp',
    framework: 'Digital Personal Data Protection (DPDP) Act 2023',
    shortCode: 'DPDP Act 2023',
    authority: 'Ministry of Electronics & IT (India)',
    controlsEnforced: 'Purpose limitation, column-level PII masking, tokenization, India-only data residency, consent reference lineage.',
    platformMapping: 'Module 09 (Governance) · Dynamic masking policies across Silver/Gold',
    retentionNote: 'Erase on purpose expiry except statutory holds',
  },
  {
    id: 'reg-certin',
    framework: 'CERT-In Cybersecurity Directions',
    shortCode: 'CERT-In 2022',
    authority: 'CERT-In (Apr 2022)',
    controlsEnforced: 'Synchronized NTP/IST timestamps, rolling 180-day ICT log retention in India, 6-hour incident reporting readiness.',
    platformMapping: 'Module 12 (Platform Admin) · Audit_Log & SIEM export feed',
    retentionNote: '180 days hot ICT logs in India',
  },
];

export const OUT_OF_SCOPE_ITEMS: OutOfScopeItem[] = [
  {
    id: 'oos-01',
    boundary: 'No Replacing Core Banking System (CBS)',
    rationale: 'CBS remains the authoritative system of record for ledgers, balances, and GL posting.',
    v1Control: 'Read-only CDC / batch ingestion only; zero write-back to CBS ledgers.',
  },
  {
    id: 'oos-02',
    boundary: 'No Executing Payments or Fund Transfers',
    rationale: 'Payment switches (NPCI/UPI/NEFT/RTGS) and treasury rails stay outside analytics blast radius.',
    v1Control: 'No payment initiation endpoints, switch credentials, or settlement instructions.',
  },
  {
    id: 'oos-03',
    boundary: 'No Auto-Freezing Accounts or Blocking Transactions',
    rationale: 'Preventing false-positive customer lockouts and complying with human-in-the-loop governance.',
    v1Control: 'Advisory risk scores and alerts only; human analyst action required in downstream case tools.',
  },
  {
    id: 'oos-04',
    boundary: 'No Auto-Approving / Rejecting Loans Solely via ML',
    rationale: 'RBI Fair Practices Code & model explainability mandates require credit officer oversight.',
    v1Control: 'PD/LGD/EAD scores exposed as decision-support inputs with SHAP feature attributions.',
  },
  {
    id: 'oos-05',
    boundary: 'No Storing Raw PINs, CVVs, or Passwords',
    rationale: 'PCI-DSS & RBI DPSC strictly forbid persisting sensitive authentication data post-authorization.',
    v1Control: 'Ingestion schema validator rejects/strips restricted fields before Bronze persistence.',
  },
];

export const RBAC_ROLES: RbacRole[] = [
  {
    role: 'data_engineer',
    description: 'Operates ingestion pipelines, Lakehouse jobs, and schema contracts.',
    scopes: ['pipelines:read', 'dq:read', 'txns:write', 'recon:read'],
    dataMasking: 'Masked PII (hashed PAN, Aadhaar last-4, masked mobile)',
  },
  {
    role: 'fraud_analyst',
    description: 'Triages real-time alerts, reviews velocity rules, and escalates incidents.',
    scopes: ['fraud:read', 'fraud:score', 'txns:read', 'customers:read'],
    dataMasking: 'Partial PII on assigned alert cases; full PAN/account tokenized',
  },
  {
    role: 'credit_risk_officer',
    description: 'Evaluates borrower PD/EAD exposure, DPD migration, and portfolio stress.',
    scopes: ['credit:read', 'customers:read', 'models:read'],
    dataMasking: 'Scoped to assigned portfolio segment; audit-logged access',
  },
  {
    role: 'aml_compliance_officer',
    description: 'Investigates PMLA structuring alerts and prepares STR/CTR filings.',
    scopes: ['aml:read', 'customers:read', 'txns:read', 'recon:read'],
    dataMasking: 'Unmasked KYC metadata solely on open statutory cases (break-glass)',
  },
  {
    role: 'finance_recon_ops',
    description: 'Triggers T+0 / T+1 settlement reconciliation runs and clears breaks.',
    scopes: ['recon:run', 'recon:read', 'txns:read'],
    dataMasking: 'Account numbers masked except break reference IDs',
  },
  {
    role: 'mlops_platform_admin',
    description: 'Governs model lifecycle, drift telemetry, RBAC policies, and audit logs.',
    scopes: ['models:read', 'pipelines:read', 'dq:read', 'audit:read'],
    dataMasking: 'No raw customer PII access; aggregate metrics and schema metadata only',
  },
];
