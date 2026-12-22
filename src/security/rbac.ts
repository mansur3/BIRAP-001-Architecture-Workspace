import type { RoleName, RolePolicy, RouteId } from '../types/platform';

export const DEFAULT_BRANCH_MANAGER_BRANCH = 'BRN-MUM-0042';

export const ROUTE_META: Array<{
  id: RouteId;
  path: string;
  label: string;
  shortGroup: 'Overview' | 'Data & Risk' | 'Intelligence' | 'Platform';
  description: string;
}> = [
  { id: 'overview', path: '/overview', label: 'Executive Overview', shortGroup: 'Overview', description: 'Bank-wide scale KPIs, throughput, risk posture, and alerts' },
  { id: 'lakehouse', path: '/lakehouse', label: 'Data Integration & Lakehouse', shortGroup: 'Data & Risk', description: 'Bronze / Silver / Gold layers, pipeline lag, and DLQ quarantine' },
  { id: 'fraud', path: '/fraud', label: 'Real-Time Fraud Detection', shortGroup: 'Data & Risk', description: 'Advisory scoring simulator, velocity alerts, and triage queue' },
  { id: 'credit-risk', path: '/credit-risk', label: 'Credit Risk & Prediction', shortGroup: 'Data & Risk', description: 'DPD aging, SMA/NPA buckets, PD/LGD/EAD, and SHAP drivers' },
  { id: 'aml', path: '/aml', label: 'AML Analytics & Cases', shortGroup: 'Data & Risk', description: 'PMLA structuring alerts, STR/CTR queue, and evidence' },
  { id: 'customers', path: '/customers', label: 'Customer 360 & Segments', shortGroup: 'Intelligence', description: 'Golden records, relationships, cohorts, and role-based PII masking' },
  { id: 'reconciliation', path: '/reconciliation', label: 'Financial Reconciliation', shortGroup: 'Intelligence', description: 'CBS vs UPI/IMPS/NEFT/Card switch match runs and breaks' },
  { id: 'regulatory', path: '/regulatory', label: 'Regulatory & Lineage', shortGroup: 'Intelligence', description: 'RBI & FIU-IND returns with Bronze-to-Gold lineage' },
  { id: 'mlops', path: '/mlops', label: 'AI/ML Ops & Registry', shortGroup: 'Intelligence', description: 'ML-001 to ML-005 metrics, PSI drift, and governance' },
  { id: 'finops', path: '/finops', label: 'Cloud & FinOps Estimator', shortGroup: 'Platform', description: 'Interactive INR / USD cost projection across lakehouse & DR' },
  { id: 'governance', path: '/governance', label: 'Governance & Audit Logs', shortGroup: 'Platform', description: '9-role RBAC matrix, DPDP masking, and SHA-256 Audit_Log' },
  { id: 'admin', path: '/admin', label: 'Platform Admin & Docs', shortGroup: 'Platform', description: 'Step 1 blueprint, SQL DDL, OpenAPI 3.1 explorer, and exports' },
];

export const ALL_ROUTES: RouteId[] = ROUTE_META.map((r) => r.id);

export const ROLE_POLICIES: Record<RoleName, RolePolicy> = {
  'Platform Administrator': {
    role: 'Platform Administrator',
    shortLabel: 'Platform Admin',
    actorId: 'usr_plat_admin_01',
    actorName: 'Rohan Kulkarni',
    department: 'Platform Engineering',
    description: 'Full operational access across modules, pipelines, FinOps, schemas, and governance configuration. Sensitive PII stays masked by default.',
    allowedRoutes: ALL_ROUTES,
    scopes: ['*', 'admin:write', 'pipelines:read', 'models:read', 'audit:read'],
    piiVisibility: 'MASKED',
    readOnly: false,
    canRunRecon: true,
    canDisposeFraud: false,
    canUpdateAml: false,
    canPromoteModel: true,
    canManageDataOps: true,
  },
  'Data Engineer': {
    role: 'Data Engineer',
    shortLabel: 'Data Engineer',
    actorId: 'usr_data_eng_07',
    actorName: 'Ananya Deshmukh',
    department: 'Data Platform',
    description: 'Operates Kafka ingestion, Bronze/Silver/Gold Delta jobs, DLQ replays, and lineage. Zero raw PII exposure.',
    allowedRoutes: ['overview', 'lakehouse', 'regulatory', 'mlops', 'finops', 'governance', 'admin'],
    scopes: ['pipelines:read', 'dq:read', 'txns:write', 'lineage:read', 'dlq:replay'],
    piiVisibility: 'MASKED',
    readOnly: false,
    canRunRecon: false,
    canDisposeFraud: false,
    canUpdateAml: false,
    canPromoteModel: false,
    canManageDataOps: true,
  },
  'Risk Analyst': {
    role: 'Risk Analyst',
    shortLabel: 'Risk Analyst',
    actorId: 'usr_risk_an_12',
    actorName: 'Siddharth Nair',
    department: 'Enterprise Risk Management',
    description: 'Evaluates credit portfolio PD/LGD/EAD exposures, DPD roll-rates, customer cohorts, and model drift.',
    allowedRoutes: ['overview', 'credit-risk', 'customers', 'fraud', 'mlops', 'regulatory'],
    scopes: ['credit:read', 'customers:read', 'fraud:read', 'models:read'],
    piiVisibility: 'PARTIAL',
    readOnly: false,
    canRunRecon: false,
    canDisposeFraud: false,
    canUpdateAml: false,
    canPromoteModel: false,
    canManageDataOps: false,
  },
  'Fraud Analyst': {
    role: 'Fraud Analyst',
    shortLabel: 'Fraud Analyst',
    actorId: 'usr_fraud_an_19',
    actorName: 'Meera Iyer',
    department: 'Fraud Risk Operations',
    description: 'Triages real-time advisory fraud alerts, simulates scoring, and records human disposition. Cannot auto-freeze accounts.',
    allowedRoutes: ['overview', 'fraud', 'customers', 'lakehouse', 'mlops'],
    scopes: ['fraud:read', 'fraud:score', 'fraud:dispose', 'txns:read', 'customers:read'],
    piiVisibility: 'PARTIAL',
    readOnly: false,
    canRunRecon: false,
    canDisposeFraud: true,
    canUpdateAml: false,
    canPromoteModel: false,
    canManageDataOps: false,
  },
  'Compliance Officer': {
    role: 'Compliance Officer',
    shortLabel: 'Compliance',
    actorId: 'usr_aml_po_04',
    actorName: 'Vikramaditya Menon',
    department: 'AML & Regulatory Compliance',
    description: 'Principal Officer scope for PMLA investigations, STR/CTR packs, and break-glass Customer 360 KYC verification.',
    allowedRoutes: ['overview', 'aml', 'customers', 'regulatory', 'governance', 'fraud'],
    scopes: ['aml:read', 'aml:update', 'customers:read', 'kyc:unmasked', 'regulatory:read', 'audit:read'],
    piiVisibility: 'FULL',
    readOnly: false,
    canRunRecon: false,
    canDisposeFraud: false,
    canUpdateAml: true,
    canPromoteModel: false,
    canManageDataOps: false,
  },
  'Finance Analyst': {
    role: 'Finance Analyst',
    shortLabel: 'Finance',
    actorId: 'usr_fin_ops_09',
    actorName: 'Priya Chatterjee',
    department: 'Finance & Settlement Ops',
    description: 'Runs idempotent T+0 / T+1 multi-rail reconciliations, clears settlement breaks, and tracks FinOps cloud spend.',
    allowedRoutes: ['overview', 'reconciliation', 'finops', 'regulatory', 'customers'],
    scopes: ['recon:run', 'recon:read', 'finops:read', 'txns:read'],
    piiVisibility: 'MASKED',
    readOnly: false,
    canRunRecon: true,
    canDisposeFraud: false,
    canUpdateAml: false,
    canPromoteModel: false,
    canManageDataOps: false,
  },
  Executive: {
    role: 'Executive',
    shortLabel: 'Executive',
    actorId: 'usr_exec_cro_02',
    actorName: 'Arjun Malhotra',
    department: 'Executive Committee',
    description: 'Board and CXO portfolio visibility across risk, revenue, reconciliation health, regulatory readiness, and FinOps.',
    allowedRoutes: ['overview', 'credit-risk', 'fraud', 'aml', 'reconciliation', 'regulatory', 'finops', 'mlops'],
    scopes: ['exec:read', 'credit:read', 'fraud:read', 'aml:read', 'finops:read'],
    piiVisibility: 'NONE',
    readOnly: true,
    canRunRecon: false,
    canDisposeFraud: false,
    canUpdateAml: false,
    canPromoteModel: false,
    canManageDataOps: false,
  },
  Auditor: {
    role: 'Auditor',
    shortLabel: 'Auditor (RO)',
    actorId: 'usr_aud_int_03',
    actorName: 'Kavita Subramanian',
    department: 'Internal Audit & Assurance',
    description: 'Strictly read-only assurance mode with tamper-evident SHA-256 hash-chained Audit_Log verification and lineage inspection.',
    allowedRoutes: ['overview', 'governance', 'regulatory', 'lakehouse', 'reconciliation', 'aml', 'mlops', 'admin'],
    scopes: ['audit:read', 'lineage:read', 'recon:read', 'regulatory:read', 'models:read'],
    piiVisibility: 'MASKED',
    readOnly: true,
    canRunRecon: false,
    canDisposeFraud: false,
    canUpdateAml: false,
    canPromoteModel: false,
    canManageDataOps: false,
  },
  'Branch Manager': {
    role: 'Branch Manager',
    shortLabel: 'Branch Manager',
    actorId: 'usr_bm_0042',
    actorName: 'Sandeep Joshi',
    department: 'Branch Banking · BKC Mumbai',
    description: 'Row-level security (RLS) locked strictly to assigned branch BRN-MUM-0042 out of 500 pan-India branches.',
    allowedRoutes: ['overview', 'customers', 'credit-risk', 'fraud'],
    scopes: ['branch:rls', 'customers:read', 'credit:read', 'fraud:read'],
    piiVisibility: 'PARTIAL',
    readOnly: true,
    assignedBranchId: DEFAULT_BRANCH_MANAGER_BRANCH,
    canRunRecon: false,
    canDisposeFraud: false,
    canUpdateAml: false,
    canPromoteModel: false,
    canManageDataOps: false,
  },
};

export const ROLE_ORDER: RoleName[] = [
  'Platform Administrator',
  'Executive',
  'Fraud Analyst',
  'Risk Analyst',
  'Compliance Officer',
  'Finance Analyst',
  'Data Engineer',
  'Auditor',
  'Branch Manager',
];

export function canAccessRoute(role: RoleName, route: RouteId): boolean {
  return ROLE_POLICIES[role].allowedRoutes.includes(route);
}

export function getEffectiveBranchFilter(role: RoleName, selectedBranchId: string): string {
  const policy = ROLE_POLICIES[role];
  if (policy.assignedBranchId) {
    return policy.assignedBranchId;
  }
  return selectedBranchId;
}

export function isRoleReadOnly(role: RoleName): boolean {
  return ROLE_POLICIES[role].readOnly;
}
