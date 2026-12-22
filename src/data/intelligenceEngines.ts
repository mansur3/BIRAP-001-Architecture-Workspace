import type { SynthAccount, SynthLoan, SynthTransaction } from '../types/platform';

// ============================================================
// MODULE 04: Credit Risk & Loan Default Prediction (ML-003)
// ============================================================

export const CREDIT_ML_DISCLAIMER =
  'No automated loan approval/rejection solely from ML output.';

export interface CreditPortfolioStats {
  totalOutstandingInr: number;
  totalSanctionedInr: number;
  avgPdPct: number;
  ewsCount: number;
  byProduct: Array<{ product: string; outstandingCr: number; count: number }>;
  byBranch: Array<{ branchId: string; outstandingCr: number; count: number }>;
  dpdBuckets: Array<{ bucket: string; count: number; outstandingCr: number }>;
  pdDistribution: Array<{ band: string; count: number }>;
}

export function computeCreditPortfolio(loans: SynthLoan[]): CreditPortfolioStats {
  const totalOutstandingInr = loans.reduce((s, l) => s + l.outstandingInr, 0);
  const totalSanctionedInr = loans.reduce((s, l) => s + l.sanctionedInr, 0);
  const avgPdPct =
    loans.length > 0
      ? Number(((loans.reduce((s, l) => s + l.pd12m, 0) / loans.length) * 100).toFixed(2))
      : 0;
  const ewsCount = loans.filter((l) => l.ewsFlag).length;

  const prodMap = new Map<string, { out: number; count: number }>();
  const brMap = new Map<string, { out: number; count: number }>();
  for (const l of loans) {
    const p = prodMap.get(l.productCode) ?? { out: 0, count: 0 };
    prodMap.set(l.productCode, { out: p.out + l.outstandingInr, count: p.count + 1 });

    const b = brMap.get(l.branchId) ?? { out: 0, count: 0 };
    brMap.set(l.branchId, { out: b.out + l.outstandingInr, count: b.count + 1 });
  }

  const byProduct = Array.from(prodMap.entries())
    .map(([product, v]) => ({
      product: product.replace('_', ' '),
      outstandingCr: Number((v.out / 1e7).toFixed(2)),
      count: v.count,
    }))
    .sort((a, b) => b.outstandingCr - a.outstandingCr);

  const byBranch = Array.from(brMap.entries())
    .map(([branchId, v]) => ({
      branchId,
      outstandingCr: Number((v.out / 1e7).toFixed(2)),
      count: v.count,
    }))
    .sort((a, b) => b.outstandingCr - a.outstandingCr)
    .slice(0, 6);

  const bucketDefs: Array<{ bucket: string; match: (dpd: number) => boolean }> = [
    { bucket: 'DPD 0', match: (d) => d === 0 },
    { bucket: 'DPD 1–30', match: (d) => d >= 1 && d <= 30 },
    { bucket: 'DPD 31–60', match: (d) => d >= 31 && d <= 60 },
    { bucket: 'DPD 61–90', match: (d) => d >= 61 && d <= 90 },
    { bucket: 'DPD 90+', match: (d) => d > 90 },
  ];
  const dpdBuckets = bucketDefs.map((bd) => {
    const matched = loans.filter((l) => bd.match(l.dpdDays));
    return {
      bucket: bd.bucket,
      count: matched.length,
      outstandingCr: Number((matched.reduce((s, l) => s + l.outstandingInr, 0) / 1e7).toFixed(2)),
    };
  });

  const pdDistribution = [
    { band: '0–2%', count: loans.filter((l) => l.pd12m * 100 < 2).length },
    { band: '2–5%', count: loans.filter((l) => l.pd12m * 100 >= 2 && l.pd12m * 100 < 5).length },
    { band: '5–10%', count: loans.filter((l) => l.pd12m * 100 >= 5 && l.pd12m * 100 < 10).length },
    { band: '10–25%', count: loans.filter((l) => l.pd12m * 100 >= 10 && l.pd12m * 100 < 25).length },
    { band: '25%+', count: loans.filter((l) => l.pd12m * 100 >= 25).length },
  ];

  return {
    totalOutstandingInr,
    totalSanctionedInr,
    avgPdPct,
    ewsCount,
    byProduct,
    byBranch,
    dpdBuckets,
    pdDistribution,
  };
}

export interface LoanMlScoreResult {
  modelLabel: string;
  pdPct: number;
  riskBand: 'Low' | 'Moderate' | 'Elevated' | 'High';
  dtiPct: number;
  repaymentOnTimePct: number;
  expectedLossInr: number;
  shapDrivers: Array<{ feature: string; impact: number }>;
  repaymentHistory: Array<{ month: string; status: 'ON_TIME' | 'LATE' | 'BOUNCE' }>;
}

export function scoreLoanMl003(
  loan: SynthLoan,
  modelVariant: 'LOGREG' | 'XGBOOST'
): LoanMlScoreResult {
  const varianceAdj = modelVariant === 'XGBOOST' ? 1.04 : 0.93;
  const pdPct = Number(Math.min(96, loan.pd12m * 100 * varianceAdj).toFixed(2));
  const riskBand: LoanMlScoreResult['riskBand'] =
    pdPct >= 25 ? 'High' : pdPct >= 10 ? 'Elevated' : pdPct >= 3 ? 'Moderate' : 'Low';

  const utilRatio = loan.sanctionedInr > 0 ? loan.outstandingInr / loan.sanctionedInr : 0.5;
  const dtiPct = Math.min(82, Math.round(24 + utilRatio * 34 + loan.bouncedEmis6m * 6));
  const repaymentOnTimePct = Math.max(40, Math.round(100 - loan.bouncedEmis6m * 12 - (loan.dpdDays > 0 ? 8 : 0)));
  const expectedLossInr = Math.round(loan.outstandingInr * (pdPct / 100) * loan.lgdPct);

  const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const repaymentHistory = months.map((month, idx) => {
    const bouncesFromEnd = loan.bouncedEmis6m;
    if (idx >= 6 - bouncesFromEnd) return { month, status: 'BOUNCE' as const };
    if (loan.dpdDays > 15 && idx === 5 - bouncesFromEnd) return { month, status: 'LATE' as const };
    return { month, status: 'ON_TIME' as const };
  });

  const extraDrivers = [
    { feature: 'dti_ratio_pct', impact: Number(((dtiPct - 35) / 100).toFixed(3)) },
    ...loan.topDrivers.map((d) => ({
      feature: d.feature,
      impact: Number((d.impact * (modelVariant === 'XGBOOST' ? 1.08 : 0.92)).toFixed(3)),
    })),
  ];

  const seen = new Set<string>();
  const shapDrivers = extraDrivers
    .filter((d) => {
      if (seen.has(d.feature)) return false;
      seen.add(d.feature);
      return true;
    })
    .sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact))
    .slice(0, 6);

  return {
    modelLabel: modelVariant === 'XGBOOST' ? 'ML-003 XGBoost v2.1' : 'ML-003 Logistic Reg v1.8',
    pdPct,
    riskBand,
    dtiPct,
    repaymentOnTimePct,
    expectedLossInr,
    shapDrivers,
    repaymentHistory,
  };
}

// ============================================================
// MODULE 05: AML Network Link Graph & Case Workbench
// ============================================================

export interface AmlGraphNode {
  id: string;
  label: string;
  role: 'SUBJECT' | 'MULE' | 'SHELL' | 'CASH' | 'OFFSHORE';
  riskLevel: 'HIGH' | 'MEDIUM' | 'LOW';
  x: number;
  y: number;
  volumeInr: number;
}

export interface AmlGraphEdge {
  from: string;
  to: string;
  amountInr: number;
  rail: string;
  circular?: boolean;
}

export interface AmlNetworkGraph {
  caseId: string;
  typology: string;
  nodes: AmlGraphNode[];
  edges: AmlGraphEdge[];
}

export function buildAmlNetworkGraph(caseId: string): AmlNetworkGraph {
  if (caseId === 'AML-2026-00831') {
    return {
      caseId,
      typology: 'Circular Round-Amount Fund Movement',
      nodes: [
        { id: 'A1', label: 'SME-1042 (Subject)', role: 'SUBJECT', riskLevel: 'HIGH', x: 130, y: 150, volumeInr: 860000 },
        { id: 'A2', label: 'Shell-Traders-01', role: 'SHELL', riskLevel: 'HIGH', x: 340, y: 65, volumeInr: 600000 },
        { id: 'A3', label: 'Shell-Exports-09', role: 'SHELL', riskLevel: 'HIGH', x: 540, y: 150, volumeInr: 550000 },
        { id: 'A4', label: 'Linked-Mule-44', role: 'MULE', riskLevel: 'MEDIUM', x: 340, y: 235, volumeInr: 450000 },
      ],
      edges: [
        { from: 'A1', to: 'A2', amountInr: 350000, rail: 'NEFT', circular: true },
        { from: 'A2', to: 'A3', amountInr: 340000, rail: 'IMPS', circular: true },
        { from: 'A3', to: 'A4', amountInr: 335000, rail: 'UPI', circular: true },
        { from: 'A4', to: 'A1', amountInr: 330000, rail: 'NEFT', circular: true },
      ],
    };
  }
  if (caseId === 'AML-2026-00819') {
    return {
      caseId,
      typology: 'Dormant Account Spike & Rapid Layering',
      nodes: [
        { id: 'D1', label: 'Dormant-SB-19m', role: 'SUBJECT', riskLevel: 'HIGH', x: 120, y: 150, volumeInr: 1985000 },
        { id: 'D2', label: 'Mule-Acct-B1', role: 'MULE', riskLevel: 'HIGH', x: 345, y: 55, volumeInr: 420000 },
        { id: 'D3', label: 'Mule-Acct-B2', role: 'MULE', riskLevel: 'HIGH', x: 345, y: 150, volumeInr: 580000 },
        { id: 'D4', label: 'Mule-Acct-B3', role: 'MULE', riskLevel: 'MEDIUM', x: 345, y: 245, volumeInr: 495000 },
        { id: 'D5', label: 'Offshore-FX-SG', role: 'OFFSHORE', riskLevel: 'HIGH', x: 565, y: 150, volumeInr: 1410000 },
      ],
      edges: [
        { from: 'D1', to: 'D2', amountInr: 420000, rail: 'IMPS' },
        { from: 'D1', to: 'D3', amountInr: 580000, rail: 'IMPS' },
        { from: 'D1', to: 'D4', amountInr: 495000, rail: 'UPI' },
        { from: 'D2', to: 'D5', amountInr: 410000, rail: 'WIRE' },
        { from: 'D3', to: 'D5', amountInr: 560000, rail: 'WIRE' },
      ],
    };
  }
  return {
    caseId,
    typology: 'Cash/UPI Structuring Below ₹50,000 Threshold',
    nodes: [
      { id: 'S1', label: 'Cash-Dep-BRN42', role: 'CASH', riskLevel: 'MEDIUM', x: 115, y: 75, volumeInr: 242000 },
      { id: 'S2', label: 'UPI-Cluster-11x', role: 'MULE', riskLevel: 'HIGH', x: 115, y: 225, volumeInr: 289400 },
      { id: 'S3', label: 'Subject-Pool-Acct', role: 'SUBJECT', riskLevel: 'HIGH', x: 345, y: 150, volumeInr: 531400 },
      { id: 'S4', label: 'Outward-RTGS-Dest', role: 'OFFSHORE', riskLevel: 'HIGH', x: 565, y: 150, volumeInr: 515000 },
    ],
    edges: [
      { from: 'S1', to: 'S3', amountInr: 242000, rail: 'CASH' },
      { from: 'S2', to: 'S3', amountInr: 289400, rail: 'UPI' },
      { from: 'S3', to: 'S4', amountInr: 515000, rail: 'RTGS' },
    ],
  };
}

// ============================================================
// MODULE 06: Customer 360 & ML-004 K-Means Segmentation
// ============================================================

export interface Customer360ProfileDetail<TAccount = SynthAccount> {
  duplicateMatchScorePct: number;
  matchedSources: string[];
  ml004ClusterId: string;
  ml004SegmentLabel: string;
  ml004Traits: string[];
  cards: Array<{ cardToken: string; network: string; variant: string; status: string; limitInr: number }>;
  accounts: TAccount[];
  loans: SynthLoan[];
  recentTxns: SynthTransaction[];
}

export function buildCustomer360Detail<TAccount extends { customerId: string }>(
  customerId: string,
  segmentCode: string,
  accounts: TAccount[],
  loans: SynthLoan[],
  transactions: SynthTransaction[]
): Customer360ProfileDetail<TAccount> {
  const hashNum = customerId.split('').reduce((s, ch) => s + ch.charCodeAt(0), 0);
  const duplicateMatchScorePct = Number((95.2 + (hashNum % 46) * 0.1).toFixed(1));
  const matchedSources = ['CBS_FINACLE', 'CRM_SFDC', 'CKYC_REGISTRY', ...(hashNum % 2 === 0 ? ['CARD_CMS'] : ['LMS_FINONE'])];

  const clusterMap: Record<string, { id: string; label: string; traits: string[] }> = {
    HNI_WEALTH: { id: 'K4-C01', label: 'High-Value Wealth Builders', traits: ['High CASA balance', 'Low DPD propensity', 'Digital + RM hybrid'] },
    AFFLUENT_SALARIED: { id: 'K4-C02', label: 'Digital-First Affluent', traits: ['Heavy UPI / Card usage', 'Recurring SIP outflow', 'Strong cross-sell score'] },
    SME_TRADER: { id: 'K4-C03', label: 'Active SME Cashflow', traits: ['High NEFT/RTGS velocity', 'Seasonal WC demand', 'Invoice-linked cycles'] },
    MASS_RETAIL: { id: 'K4-C04', label: 'Core Retail Transactors', traits: ['Salary credit cycle', 'UPI-dominant small ticket', 'Moderate credit demand'] },
    EMERGING_YOUTH: { id: 'K4-C05', label: 'Emerging Mobile Cohort', traits: ['Mobile-only sessions', 'Fast merchant adoption', 'Entry credit card fit'] },
    SENIOR_PENSION: { id: 'K4-C06', label: 'Stable Yield Depositors', traits: ['Term deposit focus', 'Low digital risk profile', 'Branch-assisted service'] },
  };
  const cluster = clusterMap[segmentCode] ?? {
    id: 'K4-C04',
    label: 'Core Retail Transactors',
    traits: ['Standard digital usage', 'Verified KYC profile'],
  };

  const custAccounts = accounts.filter((a) => a.customerId === customerId);
  const custLoans = loans.filter((l) => l.customerId === customerId);
  const custTxns = transactions.filter((t) => t.customerId === customerId).slice(0, 6);

  const cards = [
    {
      cardToken: `tok_${(hashNum * 7919).toString(16).slice(0, 6)}`,
      network: hashNum % 2 === 0 ? 'RuPay' : 'Visa',
      variant: segmentCode === 'HNI_WEALTH' ? 'Signature Select' : segmentCode === 'SME_TRADER' ? 'Business Platinum' : 'Classic Rewards',
      status: 'ACTIVE',
      limitInr: segmentCode === 'HNI_WEALTH' ? 500000 : segmentCode === 'SME_TRADER' ? 350000 : 120000,
    },
  ];

  return {
    duplicateMatchScorePct,
    matchedSources,
    ml004ClusterId: cluster.id,
    ml004SegmentLabel: cluster.label,
    ml004Traits: cluster.traits,
    cards,
    accounts: custAccounts,
    loans: custLoans,
    recentTxns: custTxns,
  };
}

// ============================================================
// MODULE 07: 3-Way Financial Reconciliation Engine
// ============================================================

export interface ThreeWayReconInput {
  id: string;
  txRef: string;
  rail: 'UPI' | 'IMPS' | 'NEFT' | 'RTGS' | 'CARD_PGW';
  currency: string;
  glAmount: number | null;
  glDate: string | null;
  pgwAmount: number | null;
  pgwDate: string | null;
  cbsAmount: number | null;
  cbsDate: string | null;
  isDuplicateSettlement?: boolean;
  resolutionStatus: 'OPEN' | 'RESOLVED';
  resolutionNote?: string;
}

export type ThreeWayReconBucket =
  | 'MATCHED'
  | 'UNMATCHED'
  | 'AMOUNT_MISMATCH'
  | 'DUPLICATE_SETTLEMENT';

export interface ThreeWayReconEvaluated extends ThreeWayReconInput {
  bucket: ThreeWayReconBucket;
  dateDiffDays: number;
  varianceInr: number;
  refMatched: boolean;
  amountCurrencyMatched: boolean;
  dateMatched: boolean;
  reason: string;
}

export const INITIAL_THREE_WAY_RECON: ThreeWayReconInput[] = [
  { id: '3W-001', txRef: 'UTR2026122200101', rail: 'UPI', currency: 'INR', glAmount: 45200, glDate: '2026-12-22', pgwAmount: 45200, pgwDate: '2026-12-22', cbsAmount: 45200, cbsDate: '2026-12-22', resolutionStatus: 'RESOLVED' },
  { id: '3W-002', txRef: 'UTR2026122200102', rail: 'CARD_PGW', currency: 'INR', glAmount: 18500, glDate: '2026-12-22', pgwAmount: 18500, pgwDate: '2026-12-21', cbsAmount: 18500, cbsDate: '2026-12-22', resolutionStatus: 'OPEN' },
  { id: '3W-003', txRef: 'UTR2026122200103', rail: 'NEFT', currency: 'INR', glAmount: 412000, glDate: '2026-12-22', pgwAmount: 412000, pgwDate: '2026-12-20', cbsAmount: 412000, cbsDate: '2026-12-22', resolutionStatus: 'OPEN' },
  { id: '3W-004', txRef: 'UTR2026122200104', rail: 'UPI', currency: 'INR', glAmount: 12450, glDate: '2026-12-22', pgwAmount: 12400, pgwDate: '2026-12-22', cbsAmount: 12450, cbsDate: '2026-12-22', resolutionStatus: 'OPEN' },
  { id: '3W-005', txRef: 'UTR2026122200105', rail: 'IMPS', currency: 'INR', glAmount: 24900, glDate: '2026-12-22', pgwAmount: 24900, pgwDate: '2026-12-22', cbsAmount: null, cbsDate: null, resolutionStatus: 'OPEN' },
  { id: '3W-006', txRef: 'UTR2026122200106', rail: 'CARD_PGW', currency: 'INR', glAmount: 6400, glDate: '2026-12-22', pgwAmount: 6400, pgwDate: '2026-12-22', cbsAmount: 6400, cbsDate: '2026-12-22', isDuplicateSettlement: true, resolutionStatus: 'OPEN' },
  { id: '3W-007', txRef: 'UTR2026122200107', rail: 'RTGS', currency: 'INR', glAmount: 1250000, glDate: '2026-12-22', pgwAmount: 1250000, pgwDate: '2026-12-22', cbsAmount: 1250000, cbsDate: '2026-12-22', resolutionStatus: 'RESOLVED' },
  { id: '3W-008', txRef: 'UTR2026122200108', rail: 'UPI', currency: 'INR', glAmount: 9800, glDate: '2026-12-22', pgwAmount: 9780, pgwDate: '2026-12-22', cbsAmount: 9800, cbsDate: '2026-12-22', resolutionStatus: 'OPEN' },
  { id: '3W-009', txRef: 'UTR2026122200109', rail: 'IMPS', currency: 'INR', glAmount: 31500, glDate: '2026-12-22', pgwAmount: null, pgwDate: null, cbsAmount: 31500, cbsDate: '2026-12-22', resolutionStatus: 'OPEN' },
];

function diffDaysIso(dates: Array<string | null>): number {
  const valid = dates.filter((d): d is string => Boolean(d)).map((d) => new Date(d).getTime());
  if (valid.length < 2) return 999;
  const max = Math.max(...valid);
  const min = Math.min(...valid);
  return Math.round((max - min) / (1000 * 60 * 60 * 24));
}

export function runThreeWayReconciliation(
  records: ThreeWayReconInput[],
  timingToleranceDays: number
): {
  rows: ThreeWayReconEvaluated[];
  summary: {
    total: number;
    matched: number;
    unmatched: number;
    amountMismatch: number;
    duplicateSettlement: number;
    matchRatePct: number;
    grossVarianceInr: number;
  };
} {
  const rows: ThreeWayReconEvaluated[] = records.map((r) => {
    const hasAllThree = r.glAmount !== null && r.pgwAmount !== null && r.cbsAmount !== null;
    const refMatched = hasAllThree;
    const amounts = [r.glAmount, r.pgwAmount, r.cbsAmount].filter((a): a is number => a !== null);
    const maxAmt = amounts.length > 0 ? Math.max(...amounts) : 0;
    const minAmt = amounts.length > 0 ? Math.min(...amounts) : 0;
    const varianceInr = hasAllThree ? maxAmt - minAmt : maxAmt;
    const amountCurrencyMatched = hasAllThree && varianceInr === 0;
    const dateDiffDays = diffDaysIso([r.glDate, r.pgwDate, r.cbsDate]);
    const dateMatched = hasAllThree && dateDiffDays <= timingToleranceDays;

    let bucket: ThreeWayReconBucket;
    let reason: string;

    if (r.isDuplicateSettlement) {
      bucket = 'DUPLICATE_SETTLEMENT';
      reason = 'Duplicate PGW settlement batch reference detected against single GL/CBS posting.';
    } else if (!hasAllThree) {
      bucket = 'UNMATCHED';
      const missing = [
        r.glAmount === null ? 'GL' : null,
        r.pgwAmount === null ? 'PGW' : null,
        r.cbsAmount === null ? 'CBS' : null,
      ].filter(Boolean);
      reason = `Missing ledger leg (${missing.join(', ')}) for tx reference ${r.txRef}.`;
    } else if (!amountCurrencyMatched) {
      bucket = 'AMOUNT_MISMATCH';
      reason = `3-way amount delta of ₹${varianceInr.toLocaleString('en-IN')} across GL / PGW / CBS.`;
    } else if (!dateMatched) {
      bucket = 'UNMATCHED';
      reason = `Settlement date drift (${dateDiffDays}d) exceeds configured tolerance (${timingToleranceDays}d).`;
    } else {
      bucket = 'MATCHED';
      reason = `Exact tx ref, amount/currency, and date match within ${timingToleranceDays}d tolerance.`;
    }

    return {
      ...r,
      bucket,
      dateDiffDays: dateDiffDays === 999 ? 0 : dateDiffDays,
      varianceInr,
      refMatched,
      amountCurrencyMatched,
      dateMatched,
      reason,
    };
  });

  const matched = rows.filter((r) => r.bucket === 'MATCHED').length;
  const unmatched = rows.filter((r) => r.bucket === 'UNMATCHED').length;
  const amountMismatch = rows.filter((r) => r.bucket === 'AMOUNT_MISMATCH').length;
  const duplicateSettlement = rows.filter((r) => r.bucket === 'DUPLICATE_SETTLEMENT').length;
  const grossVarianceInr = rows
    .filter((r) => r.bucket !== 'MATCHED')
    .reduce((s, r) => s + r.varianceInr, 0);

  return {
    rows,
    summary: {
      total: rows.length,
      matched,
      unmatched,
      amountMismatch,
      duplicateSettlement,
      matchRatePct: rows.length > 0 ? Number(((matched / rows.length) * 100).toFixed(1)) : 0,
      grossVarianceInr,
    },
  };
}
