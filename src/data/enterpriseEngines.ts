// ============================================================
// MODULE 08: Regulatory Reporting Packages & Maker-Checker
// ============================================================

export type RegApprovalStatus =
  | 'DRAFT'
  | 'MAKER_SUBMITTED'
  | 'CHECKER_APPROVED'
  | 'FILED';

export interface RegulatoryPackage {
  id: string;
  code: string;
  framework: 'RBI IT Governance (2023)' | 'PMLA (2002)' | 'DPDP Act (2023)' | 'CERT-In (2022)';
  title: string;
  authority: string;
  version: string;
  reportingPeriods: string[];
  defaultPeriod: string;
  recordCount: number;
  checksumSha256: string;
  makerId: string;
  checkerId: string | null;
  approvalStatus: RegApprovalStatus;
  dueSla: string;
  validationPassPct: number;
  lineage: {
    source: string;
    bronze: string;
    silver: string;
    gold: string;
  };
  sampleRows: Array<Record<string, string | number>>;
}

export const REPORTING_PERIODS = [
  'Dec 2026',
  'Nov 2026',
  'Q3 FY2026-27',
  'YTD FY2026-27',
] as const;

export const INITIAL_REGULATORY_PACKAGES: RegulatoryPackage[] = [
  {
    id: 'PKG-RBI-ITG-01',
    code: 'RBI-ITG-2023',
    framework: 'RBI IT Governance (2023)',
    title: 'IT Governance, Risk, Controls & Assurance Attestation Pack',
    authority: 'RBI DoS / CSITE',
    version: 'v2.1',
    reportingPeriods: [...REPORTING_PERIODS],
    defaultPeriod: 'Q3 FY2026-27',
    recordCount: 1428,
    checksumSha256: 'e7a9c1f40b82d615c0e44b19a2d558f91003bc77',
    makerId: 'usr_plat_admin_01',
    checkerId: 'usr_aud_int_03',
    approvalStatus: 'CHECKER_APPROVED',
    dueSla: 'Quarterly (15d post close)',
    validationPassPct: 100,
    lineage: {
      source: 'IAM_AUDIT + K8S_OPS + CBS_DR_DRILL',
      bronze: 'bronze.it_controls_raw',
      silver: 'silver.fact_control_evidence',
      gold: 'gold.rpt_rbi_it_gov_2023',
    },
    sampleRows: [
      { control_id: 'ITG-04.1', area: 'Access Segregation', status: 'PASS', exceptions: 0, dr_rto_min: 44 },
      { control_id: 'ITG-07.3', area: 'Change Mgmt Dual Control', status: 'PASS', exceptions: 0, dr_rto_min: 44 },
      { control_id: 'ITG-09.2', area: 'Model Risk Validation', status: 'WATCH', exceptions: 1, dr_rto_min: 44 },
    ],
  },
  {
    id: 'PKG-PMLA-02',
    code: 'FIU-PMLA-STR-CTR',
    framework: 'PMLA (2002)',
    title: 'FIU-IND Suspicious & Cash Transaction Reporting Bundle',
    authority: 'FIU-IND (FinNet 2.0)',
    version: 'v1.8',
    reportingPeriods: [...REPORTING_PERIODS],
    defaultPeriod: 'Dec 2026',
    recordCount: 8420,
    checksumSha256: '9b44d10e2f7ca8531b602f4d99e0aa1248dc3310',
    makerId: 'usr_aml_po_04',
    checkerId: null,
    approvalStatus: 'MAKER_SUBMITTED',
    dueSla: 'CTR: 15th next mo · STR: 7d',
    validationPassPct: 99.6,
    lineage: {
      source: 'CBS_CASH + UPI_SWITCH + CKYC',
      bronze: 'bronze.txns_stream_raw',
      silver: 'silver.fact_transaction + dim_customer',
      gold: 'gold.rpt_pmla_fiu_pack',
    },
    sampleRows: [
      { filing_type: 'STR', case_id: 'AML-2026-00831', amount_inr: 1355000, typology: 'CIRCULAR_MOVEMENT', status: 'PENDING_PO' },
      { filing_type: 'CTR', case_id: 'CTR-2026-12-0041', amount_inr: 1840000, typology: 'CASH_AGGREGATE', status: 'VALIDATED' },
      { filing_type: 'STR', case_id: 'AML-2026-00819', amount_inr: 1985000, typology: 'DORMANT_SPIKE', status: 'VALIDATED' },
    ],
  },
  {
    id: 'PKG-DPDP-03',
    code: 'DPDP-2023-CONSENT',
    framework: 'DPDP Act (2023)',
    title: 'Personal Data Consent, Masking & Erasure Compliance Ledger',
    authority: 'Data Protection Board of India',
    version: 'v1.3',
    reportingPeriods: [...REPORTING_PERIODS],
    defaultPeriod: 'Dec 2026',
    recordCount: 5000000,
    checksumSha256: '418f2b77c90e6a31d5b4e8f0021c97a63e1b4488',
    makerId: 'usr_data_eng_07',
    checkerId: null,
    approvalStatus: 'DRAFT',
    dueSla: 'Monthly internal + On-demand',
    validationPassPct: 99.94,
    lineage: {
      source: 'DPDP_CONSENT_SVC + CRM + CKYC',
      bronze: 'bronze.consent_events_raw',
      silver: 'silver.dim_customer_tokenized',
      gold: 'gold.rpt_dpdp_privacy_audit',
    },
    sampleRows: [
      { metric: 'Active Consent Coverage', pct: 99.94, pii_raw_stored: 0, masked_views_pct: 100 },
      { metric: 'Erasure Requests SLA <= 7d', pct: 100, pii_raw_stored: 0, masked_views_pct: 100 },
      { metric: 'PAN/Aadhaar Tokenization', pct: 100, pii_raw_stored: 0, masked_views_pct: 100 },
    ],
  },
  {
    id: 'PKG-CERTIN-04',
    code: 'CERTIN-2022-LOGS',
    framework: 'CERT-In (2022)',
    title: '180-Day India-Resident ICT Security & NTP-Synced Log Archive',
    authority: 'CERT-In',
    version: 'v3.0',
    reportingPeriods: [...REPORTING_PERIODS],
    defaultPeriod: 'Dec 2026',
    recordCount: 48200000,
    checksumSha256: '72dc90a411fe8b2369c4a75e003b81f2cd55e901',
    makerId: 'usr_plat_admin_01',
    checkerId: 'usr_aml_po_04',
    approvalStatus: 'FILED',
    dueSla: 'Continuous · 6h incident SLA',
    validationPassPct: 100,
    lineage: {
      source: 'API_GW + KAFKA_ACL + EKS_AUDIT',
      bronze: 'bronze.ict_security_logs_raw',
      silver: 'silver.fact_security_events_ist',
      gold: 'gold.rpt_certin_180d_archive',
    },
    sampleRows: [
      { region: 'ap-south-1 (Mumbai)', retention_days: 180, ntp_drift_ms: 1.4, hash_chain: 'VALID' },
      { region: 'ap-south-2 (Hyderabad DR)', retention_days: 180, ntp_drift_ms: 1.8, hash_chain: 'VALID' },
    ],
  },
];

export function formatPackageAsCsv(pkg: RegulatoryPackage, period: string): string {
  if (pkg.sampleRows.length === 0) return 'package_code,period,status\n';
  const keys = ['package_code', 'version', 'period', ...Object.keys(pkg.sampleRows[0])];
  const lines = [keys.join(',')];
  for (const row of pkg.sampleRows) {
    const vals = [
      pkg.code,
      pkg.version,
      period,
      ...Object.keys(pkg.sampleRows[0]).map((k) => `"${String(row[k]).replace(/"/g, '""')}"`),
    ];
    lines.push(vals.join(','));
  }
  return lines.join('\n');
}

export function formatPackageAsJson(pkg: RegulatoryPackage, period: string): string {
  return JSON.stringify(
    {
      packageId: pkg.id,
      code: pkg.code,
      framework: pkg.framework,
      authority: pkg.authority,
      version: pkg.version,
      reportingPeriod: period,
      recordCount: pkg.recordCount,
      checksumSha256: pkg.checksumSha256,
      approvalStatus: pkg.approvalStatus,
      makerId: pkg.makerId,
      checkerId: pkg.checkerId,
      lineage: pkg.lineage,
      sampleRows: pkg.sampleRows,
    },
    null,
    2
  );
}

// ============================================================
// MODULE 11: MLOps Extended Metadata & Safe Rollback (TC-012)
// ============================================================

export interface MlOpsExtendedMeta {
  modelId: string;
  datasetLineage: string;
  prAuc: number | null;
  rocAuc: number | null;
  precision: number | null;
  recall: number | null;
  fpr: number | null;
  silhouetteScore: number | null;
  fairnessStatus: 'PASS' | 'WATCH' | 'REVIEW';
  disparateImpactRatio: number;
  rollbackVersion: string;
  rollbackPsi: number;
  rollbackAlgorithm: string;
  experimentRunId: string;
}

export const MLOPS_EXTENDED_META: Record<string, MlOpsExtendedMeta> = {
  'ML-001': {
    modelId: 'ML-001',
    datasetLineage: 'gold.feat_fraud_txn_v4 (28.4M labeled txns)',
    prAuc: 0.892,
    rocAuc: 0.968,
    precision: 0.84,
    recall: 0.81,
    fpr: 0.018,
    silhouetteScore: null,
    fairnessStatus: 'PASS',
    disparateImpactRatio: 0.96,
    rollbackVersion: '2.3.1',
    rollbackPsi: 0.058,
    rollbackAlgorithm: 'XGBoost Classifier (Balanced Weights)',
    experimentRunId: 'mlf-run-88412-prod',
  },
  'ML-002': {
    modelId: 'ML-002',
    datasetLineage: 'gold.feat_anomaly_stream_v3 (140M unlabeled events)',
    prAuc: 0.764,
    rocAuc: 0.918,
    precision: 0.72,
    recall: 0.78,
    fpr: 0.031,
    silhouetteScore: null,
    fairnessStatus: 'PASS',
    disparateImpactRatio: 0.94,
    rollbackVersion: '1.5.0',
    rollbackPsi: 0.072,
    rollbackAlgorithm: 'Isolation Forest (n_estimators=250)',
    experimentRunId: 'mlf-run-87904-prod',
  },
  'ML-003': {
    modelId: 'ML-003',
    datasetLineage: 'gold.mart_credit_pd_features_v5 (1.2M loan-months)',
    prAuc: 0.814,
    rocAuc: 0.884,
    precision: 0.79,
    recall: 0.74,
    fpr: 0.042,
    silhouetteScore: null,
    fairnessStatus: 'WATCH',
    disparateImpactRatio: 0.86,
    rollbackVersion: '2.0.4',
    rollbackPsi: 0.064,
    rollbackAlgorithm: 'XGBoost / Calibrated LogReg Ensemble',
    experimentRunId: 'mlf-run-88205-chal',
  },
  'ML-004': {
    modelId: 'ML-004',
    datasetLineage: 'gold.dim_customer_360_behavior_v2 (5M profiles)',
    prAuc: null,
    rocAuc: null,
    precision: null,
    recall: null,
    fpr: null,
    silhouetteScore: 0.64,
    fairnessStatus: 'PASS',
    disparateImpactRatio: 0.98,
    rollbackVersion: '1.2.0',
    rollbackPsi: 0.041,
    rollbackAlgorithm: 'K-Means (k=6, StandardScaler)',
    experimentRunId: 'mlf-run-86531-prod',
  },
  'ML-005': {
    modelId: 'ML-005',
    datasetLineage: 'gold.feat_aml_network_graph_v3 (94K SAR/CTR labels)',
    prAuc: 0.741,
    rocAuc: 0.896,
    precision: 0.68,
    recall: 0.86,
    fpr: 0.055,
    silhouetteScore: null,
    fairnessStatus: 'REVIEW',
    disparateImpactRatio: 0.82,
    rollbackVersion: '1.9.2',
    rollbackPsi: 0.088,
    rollbackAlgorithm: 'Graph-Weighted Gradient Boosting',
    experimentRunId: 'mlf-run-88590-stage',
  },
};

// ============================================================
// CRITICAL: Multi-Cloud & Hybrid FinOps Cost & ROI Engine
// ============================================================

export interface MultiCloudInputs {
  dailyTxnMillions: number; // 1 to 50
  retentionYears: number;   // 1 to 7
  concurrentUsers: number;  // 100 to 1500
  finopsOptimized: boolean; // Spot/Preemptible + Lakehouse compaction + Bronze->Glacier + Flink right-sizing
  currency: 'INR' | 'USD';
}

export interface CloudServiceLine {
  service: string;
  role: string;
  monthlyInr: number;
}

export interface CloudProviderEstimate {
  provider: 'AWS' | 'Azure' | 'GCP' | 'On-Prem / Hybrid';
  shortName: string;
  regionNote: string;
  baselineMonthlyInr: number;
  effectiveMonthlyInr: number;
  effectiveAnnualInr: number;
  savingsPct: number;
  threeYearTcoBaselineInr: number;
  threeYearTcoOptimizedInr: number;
  services: CloudServiceLine[];
}

export interface RoiEstimate {
  annualPlatformTcoInr: number;
  annualFraudSavingsInr: number;
  annualReconSavingsInr: number;
  annualCompliancePenaltyAvoidedInr: number;
  annualReportingAutomationInr: number;
  totalAnnualBenefitInr: number;
  netAnnualValueInr: number;
  roiPct: number;
  paybackMonths: number;
}

export const FINOPS_FX_RATE = 84.5; // INR per USD

export const OPTIMIZATION_LEVERS = [
  { id: 'spot', label: 'Spot / Preemptible Spark & Flink Workers', savingLabel: '~28% compute' },
  { id: 'compaction', label: 'Delta / Iceberg Lakehouse Compaction & Z-Ordering', savingLabel: '~18% query scan' },
  { id: 'glacier', label: 'Bronze → Glacier / Cold Archive Lifecycle Tiering', savingLabel: '~45% cold storage' },
  { id: 'flink', label: 'Flink Stateful TaskManager Right-Sizing', savingLabel: '~22% streaming' },
];

export function calculateMultiCloudFinOps(inputs: MultiCloudInputs): {
  providers: CloudProviderEstimate[];
  cheapestProvider: CloudProviderEstimate['provider'];
  avgMonthlySavingsInr: number;
  threeYearComparison: Array<{ year: string; baselineCr: number; optimizedCr: number; baselineUsdK: number; optimizedUsdK: number }>;
  roi: RoiEstimate;
} {
  const txFactor = inputs.dailyTxnMillions / 10; // anchored to 10M tx/day baseline
  const retFactor = inputs.retentionYears / 7;   // anchored to 7y baseline
  const usrFactor = inputs.concurrentUsers / 500; // anchored to 500 users

  const opt = inputs.finopsOptimized;
  const computeMult = opt ? 0.72 : 1.0;
  const streamMult = opt ? 0.78 : 1.0;
  const storageMult = opt ? 0.64 : 1.0;
  const warehouseMult = opt ? 0.82 : 1.0;

  const mkLines = (raw: Array<[string, string, number, number]>) => {
    const baseline = raw.reduce((s, r) => s + r[2], 0);
    const services = raw.map(([service, role, baseVal, optMult]) => ({
      service,
      role,
      monthlyInr: Math.round(opt ? baseVal * optMult : baseVal),
    }));
    const effective = services.reduce((s, x) => s + x.monthlyInr, 0);
    return { baseline: Math.round(baseline), effective, services };
  };

  // 1. AWS (ap-south-1 Mumbai + ap-south-2 DR)
  const aws = mkLines([
    ['Amazon S3 + Glacier', 'Bronze/Silver/Gold + PMLA archive', 420000 * txFactor * retFactor, storageMult],
    ['Amazon MSK (Kafka)', '10M/d event ingestion bus', 560000 * txFactor, streamMult],
    ['AWS Glue / EMR Spark', 'ETL, DQ & Medallion jobs', 740000 * txFactor, computeMult],
    ['Amazon EKS (K8s)', 'Flink scoring + FastAPI services', 620000 * (0.65 + 0.35 * txFactor), computeMult],
    ['Amazon RDS PostgreSQL', 'Metadata, alerts & Audit_Log', 290000 * (0.7 + 0.3 * usrFactor), 0.92],
    ['AWS KMS', 'DPDP encryption keys & CMK rotation', 110000, 1.0],
    ['Amazon CloudWatch', 'CERT-In 180d logs & telemetry', 180000 * (0.6 + 0.4 * txFactor), 0.84],
    ['Redshift / Databricks', 'BI marts & ML feature serving', 810000 * (0.55 + 0.45 * usrFactor), warehouseMult],
  ]);

  // 2. Azure (Central India + South India DR)
  const azure = mkLines([
    ['ADLS Gen2 + Cool/Archive', 'Medallion lakehouse storage', 405000 * txFactor * retFactor, storageMult],
    ['Azure Event Hubs', 'Kafka-compatible event streaming', 540000 * txFactor, streamMult],
    ['Azure Databricks', 'Spark ETL, Unity Catalog & MLflow', 1180000 * (0.5 + 0.5 * txFactor), computeMult],
    ['Azure AKS', 'Scoring APIs & case workbench', 585000 * (0.65 + 0.35 * txFactor), computeMult],
    ['Azure Key Vault', 'HSM-backed CMK & secrets', 105000, 1.0],
    ['Azure Monitor', '180d logs, metrics & alerting', 195000 * (0.6 + 0.4 * txFactor), 0.85],
    ['Azure PostgreSQL Flex', 'OLTP workflow & audit store', 280000 * (0.7 + 0.3 * usrFactor), 0.92],
  ]);

  // 3. GCP (asia-south1 Mumbai + asia-south2 Delhi DR)
  const gcp = mkLines([
    ['Cloud Storage (GCS)', 'Medallion + Coldline/Archive', 385000 * txFactor * retFactor, storageMult],
    ['Cloud Pub/Sub', 'Global-scale event streaming', 480000 * txFactor, streamMult],
    ['Cloud Dataproc', 'Managed Spark & Flink clusters', 640000 * txFactor, computeMult],
    ['BigQuery', 'Serverless analytics & Gold marts', 760000 * (0.55 + 0.45 * usrFactor), warehouseMult],
    ['Google GKE', 'FastAPI, ML serving & React UI', 555000 * (0.65 + 0.35 * txFactor), computeMult],
    ['Cloud IAM & KMS', 'RBAC, tokenization & CMEK', 98000, 1.0],
    ['Cloud Monitoring', 'Logs, SLIs & uptime probes', 165000 * (0.6 + 0.4 * txFactor), 0.85],
  ]);

  // 4. On-Premises / Hybrid (Amortized 3-yr hardware CapEx + Colo + FTE Ops)
  const onPrem = mkLines([
    ['Apache Kafka (Bare Metal)', '3-AZ broker cluster + ZooKeeper/KRaft', 310000 * (0.6 + 0.4 * txFactor), 0.88],
    ['Apache Spark & Flink', 'Compute blades (CapEx amortized)', 520000 * (0.55 + 0.45 * txFactor), 0.84],
    ['MinIO Object Storage', 'S3-compatible NVMe + erasure coding', 280000 * (0.5 + 0.5 * txFactor * retFactor), 0.82],
    ['Kubernetes (RKE2 / OpenShift)', 'Control plane + worker nodes', 460000 * (0.65 + 0.35 * txFactor), 0.9],
    ['PostgreSQL HA Cluster', 'Metadata, cases & hash-chained audit', 240000 * (0.7 + 0.3 * usrFactor), 0.95],
    ['India Colo Power & Ops FTE', 'DC rack, cooling, SRE & DR site', 980000, 0.96],
  ]);

  const toProvider = (
    provider: CloudProviderEstimate['provider'],
    shortName: string,
    regionNote: string,
    res: ReturnType<typeof mkLines>
  ): CloudProviderEstimate => {
    const savingsPct =
      res.baseline > 0 ? Number((((res.baseline - res.effective) / res.baseline) * 100).toFixed(1)) : 0;
    return {
      provider,
      shortName,
      regionNote,
      baselineMonthlyInr: res.baseline,
      effectiveMonthlyInr: res.effective,
      effectiveAnnualInr: res.effective * 12,
      savingsPct,
      // Slight 8% annual data volume compounding over 3 years
      threeYearTcoBaselineInr: Math.round(res.baseline * 12 * (1 + 1.08 + 1.166)),
      threeYearTcoOptimizedInr: Math.round(res.effective * 12 * (1 + 1.08 + 1.166)),
      services: res.services,
    };
  };

  const providers: CloudProviderEstimate[] = [
    toProvider('AWS', 'AWS', 'ap-south-1 (Mumbai) / ap-south-2 DR', aws),
    toProvider('Azure', 'Azure', 'Central India / South India DR', azure),
    toProvider('GCP', 'GCP', 'asia-south1 (Mumbai) / asia-south2 DR', gcp),
    toProvider('On-Prem / Hybrid', 'On-Prem', 'Mumbai DC + Hyderabad DR Colo', onPrem),
  ];

  const sorted = [...providers].sort((a, b) => a.effectiveMonthlyInr - b.effectiveMonthlyInr);
  const cheapestProvider = sorted[0].provider;
  const bestAws = providers[0];
  const avgMonthlySavingsInr = Math.round(
    providers.reduce((s, p) => s + (p.baselineMonthlyInr - p.effectiveMonthlyInr), 0) / providers.length
  );

  // 3-Year TCO comparison anchored to AWS reference (shows dramatic FinOps gap)
  const threeYearComparison = [1, 2, 3].map((yr) => {
    const mult = Math.pow(1.08, yr - 1);
    const baseYr = bestAws.baselineMonthlyInr * 12 * mult;
    const optYr = (bestAws.effectiveMonthlyInr * (opt ? 1 : 0.74)) * 12 * mult;
    return {
      year: `Year ${yr}`,
      baselineCr: Number((baseYr / 1e7).toFixed(2)),
      optimizedCr: Number((optYr / 1e7).toFixed(2)),
      baselineUsdK: Math.round(baseYr / FINOPS_FX_RATE / 1000),
      optimizedUsdK: Math.round(optYr / FINOPS_FX_RATE / 1000),
    };
  });

  // Cost of Inaction / Business ROI Calculator (anchored to 5M cust, 10M tx/day private bank in India)
  const annualPlatformTcoInr = providers[2].effectiveAnnualInr; // reference cloud TCO (GCP optimized/baseline)
  const annualFraudSavingsInr = Math.round(48000000 * Math.pow(txFactor, 0.75));        // ₹4.8 Cr/yr at 10M/d
  const annualReconSavingsInr = Math.round(21500000 * (0.6 + 0.4 * txFactor));          // ₹2.15 Cr/yr faster manual recon
  const annualCompliancePenaltyAvoidedInr = Math.round(26000000 * (0.7 + 0.3 * retFactor)); // ₹2.6 Cr/yr RBI/PMLA/CERT-In risk reduction
  const annualReportingAutomationInr = Math.round(14500000 * (0.75 + 0.25 * usrFactor));     // ₹1.45 Cr/yr automated reporting
  const totalAnnualBenefitInr =
    annualFraudSavingsInr +
    annualReconSavingsInr +
    annualCompliancePenaltyAvoidedInr +
    annualReportingAutomationInr;
  const netAnnualValueInr = totalAnnualBenefitInr - annualPlatformTcoInr;
  const roiPct =
    annualPlatformTcoInr > 0
      ? Number(((netAnnualValueInr / annualPlatformTcoInr) * 100).toFixed(1))
      : 0;
  const paybackMonths =
    totalAnnualBenefitInr > 0
      ? Number(((annualPlatformTcoInr / totalAnnualBenefitInr) * 12).toFixed(1))
      : 0;

  return {
    providers,
    cheapestProvider,
    avgMonthlySavingsInr,
    threeYearComparison,
    roi: {
      annualPlatformTcoInr,
      annualFraudSavingsInr,
      annualReconSavingsInr,
      annualCompliancePenaltyAvoidedInr,
      annualReportingAutomationInr,
      totalAnnualBenefitInr,
      netAnnualValueInr,
      roiPct,
      paybackMonths,
    },
  };
}

// ============================================================
// MODULE 12: System Health & Platform Ops Monitoring Matrix
// ============================================================

export interface SystemHealthProbe {
  id: string;
  component: string;
  category: 'Streaming' | 'Compute' | 'API & Serving' | 'Orchestration' | 'Infrastructure';
  currentMetric: string;
  slaTarget: string;
  status: 'HEALTHY' | 'WATCH' | 'DEGRADED';
  uptimePct: number;
  lastHeartbeat: string;
  detail: string;
}

export const SYSTEM_HEALTH_MATRIX: SystemHealthProbe[] = [
  {
    id: 'OPS-KAFKA',
    component: 'Kafka Consumer Lag (UPI + CBS)',
    category: 'Streaming',
    currentMetric: '412 msgs',
    slaTarget: '< 5,000 msgs',
    status: 'HEALTHY',
    uptimePct: 99.98,
    lastHeartbeat: '2s ago',
    detail: '12 partitions balanced across 3 AZ brokers (ap-south-1).',
  },
  {
    id: 'OPS-SPARK',
    component: 'Spark Structured ETL Jobs',
    category: 'Compute',
    currentMetric: '18 / 18 active',
    slaTarget: '100% green',
    status: 'HEALTHY',
    uptimePct: 99.94,
    lastHeartbeat: '8s ago',
    detail: 'Bronze→Silver compaction completed in 42s; zero executor OOMs.',
  },
  {
    id: 'OPS-FLINK',
    component: 'Flink Checkpoints (Fraud Scorer)',
    category: 'Streaming',
    currentMetric: 'p95 1.42s',
    slaTarget: '<= 2.00s',
    status: 'HEALTHY',
    uptimePct: 99.96,
    lastHeartbeat: '1s ago',
    detail: 'Incremental RocksDB checkpoints aligned; 0 missed barriers in 24h.',
  },
  {
    id: 'OPS-FASTAPI',
    component: 'FastAPI Gateway & Scoring API p95',
    category: 'API & Serving',
    currentMetric: '284 ms',
    slaTarget: '<= 500 ms',
    status: 'HEALTHY',
    uptimePct: 99.99,
    lastHeartbeat: '1s ago',
    detail: '500 concurrent session load test passed with 0.01% 5xx rate.',
  },
  {
    id: 'OPS-AIRFLOW',
    component: 'Airflow DAGs (Recon & Reg Packs)',
    category: 'Orchestration',
    currentMetric: '1 delayed',
    slaTarget: '0 missed SLA',
    status: 'WATCH',
    uptimePct: 99.82,
    lastHeartbeat: '19s ago',
    detail: 'dag_neft_t1_settlement_check waiting on upstream batch ack (auto-retry 1/3).',
  },
  {
    id: 'OPS-K8S',
    component: 'Kubernetes (EKS/GKE) Pods',
    category: 'Infrastructure',
    currentMetric: '64 / 64 ready',
    slaTarget: '>= 99.9% avail',
    status: 'HEALTHY',
    uptimePct: 99.99,
    lastHeartbeat: '3s ago',
    detail: 'HPA headroom 42% CPU; zero CrashLoopBackOff pods.',
  },
];
