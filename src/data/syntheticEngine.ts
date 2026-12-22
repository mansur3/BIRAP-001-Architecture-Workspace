import type {
  AuditLogEntry,
  SynthAccount,
  SynthAmlCase,
  SynthBranch,
  SynthCustomer,
  SynthDlqEvent,
  SynthFraudAlert,
  SynthLoan,
  SynthModel,
  SynthReconBreak,
  SynthTransaction,
} from '../types/platform';
import { buildAuditEntry } from '../utils/security';

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const CITY_SEEDS: Array<{
  city: string;
  state: string;
  stateCode: string;
  code: string;
  zone: SynthBranch['zone'];
  tier: SynthBranch['tier'];
}> = [
  { city: 'Mumbai', state: 'Maharashtra', stateCode: 'MH', code: 'MUM', zone: 'WEST', tier: 'METRO' },
  { city: 'Bengaluru', state: 'Karnataka', stateCode: 'KA', code: 'BLR', zone: 'SOUTH', tier: 'METRO' },
  { city: 'New Delhi', state: 'Delhi', stateCode: 'DL', code: 'DEL', zone: 'NORTH', tier: 'METRO' },
  { city: 'Chennai', state: 'Tamil Nadu', stateCode: 'TN', code: 'CHN', zone: 'SOUTH', tier: 'METRO' },
  { city: 'Hyderabad', state: 'Telangana', stateCode: 'TS', code: 'HYD', zone: 'SOUTH', tier: 'METRO' },
  { city: 'Pune', state: 'Maharashtra', stateCode: 'MH', code: 'PUN', zone: 'WEST', tier: 'METRO' },
  { city: 'Kolkata', state: 'West Bengal', stateCode: 'WB', code: 'CCU', zone: 'EAST', tier: 'METRO' },
  { city: 'Ahmedabad', state: 'Gujarat', stateCode: 'GJ', code: 'AMD', zone: 'WEST', tier: 'URBAN' },
  { city: 'Jaipur', state: 'Rajasthan', stateCode: 'RJ', code: 'JAI', zone: 'NORTH', tier: 'URBAN' },
  { city: 'Kochi', state: 'Kerala', stateCode: 'KL', code: 'COK', zone: 'SOUTH', tier: 'URBAN' },
  { city: 'Indore', state: 'Madhya Pradesh', stateCode: 'MP', code: 'IDR', zone: 'CENTRAL', tier: 'URBAN' },
  { city: 'Lucknow', state: 'Uttar Pradesh', stateCode: 'UP', code: 'LKO', zone: 'CENTRAL', tier: 'URBAN' },
  { city: 'Bhubaneswar', state: 'Odisha', stateCode: 'OD', code: 'BBI', zone: 'EAST', tier: 'SEMI_URBAN' },
  { city: 'Surat', state: 'Gujarat', stateCode: 'GJ', code: 'STV', zone: 'WEST', tier: 'URBAN' },
  { city: 'Nagpur', state: 'Maharashtra', stateCode: 'MH', code: 'NAG', zone: 'CENTRAL', tier: 'SEMI_URBAN' },
  { city: 'Coimbatore', state: 'Tamil Nadu', stateCode: 'TN', code: 'CJB', zone: 'SOUTH', tier: 'SEMI_URBAN' },
  { city: 'Nashik', state: 'Maharashtra', stateCode: 'MH', code: 'ISK', zone: 'WEST', tier: 'SEMI_URBAN' },
  { city: 'Guwahati', state: 'Assam', stateCode: 'AS', code: 'GAU', zone: 'EAST', tier: 'SEMI_URBAN' },
  { city: 'Varanasi', state: 'Uttar Pradesh', stateCode: 'UP', code: 'VNS', zone: 'CENTRAL', tier: 'RURAL' },
  { city: 'Mysuru', state: 'Karnataka', stateCode: 'KA', code: 'MYQ', zone: 'SOUTH', tier: 'RURAL' },
];

const LOCALITIES = [
  'Bandra Kurla Complex Main',
  'MG Road',
  'Connaught Place',
  'Indiranagar',
  'Hitec City',
  'Anna Nagar',
  'Salt Lake Sector V',
  'Navrangpura',
  'Koramangala',
  'Powai Plaza',
  'Civil Lines',
  'Baner Road',
];

const FIRST_NAMES = [
  'Aarav', 'Aditi', 'Rohan', 'Priya', 'Vikram', 'Neha', 'Karthik', 'Ananya',
  'Siddharth', 'Meera', 'Arjun', 'Kavita', 'Rahul', 'Sneha', 'Rajesh', 'Divya',
  'Suresh', 'Pooja', 'Harish', 'Shreya', 'Manish', 'Nandini', 'Kiran', 'Swati',
];

const LAST_NAMES = [
  'Sharma', 'Verma', 'Iyer', 'Nair', 'Kulkarni', 'Patel', 'Reddy', 'Chatterjee',
  'Deshmukh', 'Menon', 'Gupta', 'Joshi', 'Rao', 'Bhat', 'Kapoor', 'Malhotra',
];

const SEGMENTS = [
  'AFFLUENT_SALARIED',
  'MASS_RETAIL',
  'SME_TRADER',
  'EMERGING_YOUTH',
  'SENIOR_PENSION',
  'HNI_WEALTH',
];

function padNum(n: number, len: number): string {
  return String(n).padStart(len, '0');
}

function makePan(rng: () => number): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const pick = () => letters[Math.floor(rng() * letters.length)];
  return `${pick()}${pick()}${pick()}P${pick()}${padNum(Math.floor(rng() * 9999), 4)}${pick()}`;
}

export interface SyntheticDataset {
  branches: SynthBranch[];
  customers: SynthCustomer[];
  accounts: SynthAccount[];
  transactions: SynthTransaction[];
  loans: SynthLoan[];
  fraudAlerts: SynthFraudAlert[];
  amlCases: SynthAmlCase[];
  reconBreaks: SynthReconBreak[];
  dlqEvents: SynthDlqEvent[];
  models: SynthModel[];
  initialAuditLog: AuditLogEntry[];
  throughputSeries: Array<{ time: string; tps: number; p95IngestSec: number; p95FraudMs: number }>;
  channelVolumeSeries: Array<{ channel: string; volumeLakh: number; valueCr: number }>;
  dpdRollSeries: Array<{ month: string; standardPct: number; smaPct: number; npaPct: number }>;
}

let cachedDataset: SyntheticDataset | null = null;

export function getSyntheticDataset(): SyntheticDataset {
  if (cachedDataset) return cachedDataset;

  const rng = mulberry32(20261222);

  // 1. 500 deterministic Indian branches (guarantee BRN-MUM-0042 for Branch Manager RLS)
  const branches: SynthBranch[] = [];
  for (let i = 1; i <= 500; i++) {
    if (i === 42) {
      branches.push({
        branchId: 'BRN-MUM-0042',
        ifscCode: 'BIRB0000042',
        name: 'Bandra Kurla Complex Main',
        city: 'Mumbai',
        state: 'Maharashtra',
        stateCode: 'MH',
        zone: 'WEST',
        tier: 'METRO',
        customersCount: 18420,
        activeAccounts: 30110,
        dailyTxns: 46800,
      });
      continue;
    }
    const loc = CITY_SEEDS[(i - 1) % CITY_SEEDS.length];
    const street = LOCALITIES[i % LOCALITIES.length];
    const id = `BRN-${loc.code}-${padNum(i, 4)}`;
    branches.push({
      branchId: id,
      ifscCode: `BIRB000${padNum(i, 4)}`,
      name: `${loc.city} ${street}`,
      city: loc.city,
      state: loc.state,
      stateCode: loc.stateCode,
      zone: loc.zone,
      tier: loc.tier,
      customersCount: Math.round(6200 + rng() * 14500),
      activeAccounts: Math.round(9800 + rng() * 24000),
      dailyTxns: Math.round(12000 + rng() * 32000),
    });
  }

  // Highlighted sample branch IDs for rich cross-filtering (always including BRN-MUM-0042)
  const featuredBranches = [
    'BRN-MUM-0042',
    'BRN-BLR-0002',
    'BRN-DEL-0003',
    'BRN-CHN-0004',
    'BRN-HYD-0005',
    'BRN-PUN-0006',
    'BRN-CCU-0007',
    'BRN-AMD-0008',
  ];

  // 2. 64 Realistic Customers (concentrated across featured branches so Branch Manager sees dense rows)
  const customers: SynthCustomer[] = [];
  const accounts: SynthAccount[] = [];
  for (let i = 1; i <= 64; i++) {
    const branchId =
      i <= 18
        ? 'BRN-MUM-0042'
        : featuredBranches[(i % featuredBranches.length)];
    const first = FIRST_NAMES[i % FIRST_NAMES.length];
    const last = LAST_NAMES[Math.floor(i * 3 + rng() * 5) % LAST_NAMES.length];
    const pan = makePan(rng);
    const pd12m = Number((0.008 + rng() * 0.22).toFixed(4));
    const dpdDays = i % 19 === 0 ? 94 : i % 11 === 0 ? 63 : i % 7 === 0 ? 34 : i % 5 === 0 ? 12 : 0;
    const assetClass: SynthCustomer['assetClass'] =
      dpdDays >= 90 ? 'NPA' : dpdDays >= 60 ? 'SMA_2' : dpdDays >= 30 ? 'SMA_1' : dpdDays > 0 ? 'SMA_0' : 'STANDARD';
    const customerId = `CUST-8F${padNum(i, 4)}A${padNum(1000 + i * 7, 4)}`;
    const activeAccounts = 1 + (i % 3);
    const aumInr = Math.round((i % 6 === 0 ? 4800000 : 120000) + rng() * (i % 6 === 0 ? 9200000 : 1850000));

    customers.push({
      customerId,
      cbsCifRaw: `CIF${padNum(40000000 + i * 137, 9)}`,
      cbsCifToken: `tok_cif_${padNum(i, 4)}a91e${padNum(i * 19, 4)}`,
      fullNameRaw: `${first} ${last}`,
      panRaw: pan,
      panToken: `tok_pan_${padNum(i, 3)}f${padNum(7200 + i * 31, 4)}`,
      aadhaarRaw: `${padNum(2000 + i * 13, 4)} ${padNum(4100 + i * 17, 4)} ${padNum(1000 + (i * 73) % 8999, 4)}`,
      mobileRaw: `+91 98${padNum(10000000 + ((i * 841293) % 89999999), 8)}`,
      emailRaw: `${first.toLowerCase()}.${last.toLowerCase()}${i}@example.in`,
      customerType: i % 9 === 0 ? 'SME' : i % 15 === 0 ? 'CORPORATE' : i % 13 === 0 ? 'NRI' : 'INDIVIDUAL',
      kycStatus: i % 17 === 0 ? 'OVERDUE' : i % 9 === 0 ? 'DUE_REFRESH' : 'VERIFIED',
      kycRiskBand: i === 2 || i === 19 || i % 14 === 0 ? 'HIGH' : i % 4 === 0 ? 'MEDIUM' : 'LOW',
      segmentCode: SEGMENTS[i % SEGMENTS.length],
      branchId,
      aumInr,
      activeAccounts,
      activeLoans: i % 2 === 0 ? 1 : i % 5 === 0 ? 2 : 0,
      dpdpConsentRef: `CNS-2026-${padNum(990000 + i * 41, 6)}`,
      creditScore: Math.round(590 + rng() * 260),
      pd12m,
      lgdPct: Number((0.18 + rng() * 0.42).toFixed(2)),
      dpdDays,
      assetClass,
      channelAffinity: (['UPI', 'CARD', 'NETBANKING', 'BRANCH'] as const)[i % 4],
    });

    for (let a = 0; a < activeAccounts; a++) {
      accounts.push({
        accountId: `ACC-2026-${padNum(88400000 + i * 10 + a, 8)}`,
        customerId,
        branchId,
        accountNumberRaw: `004201${padNum(550000 + i * 17 + a, 6)}${padNum((i * 9 + a) % 99, 2)}`,
        productType: a === 0 ? 'SAVINGS' : a === 1 ? 'CURRENT' : 'TERM_DEPOSIT',
        balanceInr: Math.round(28000 + rng() * (a === 2 ? 1200000 : 420000)),
        status: i === 19 && a === 0 ? 'DORMANT' : 'ACTIVE',
        openedDate: `202${1 + (i % 4)}-${padNum(1 + (i % 12), 2)}-${padNum(1 + (i % 27), 2)}`,
      });
    }
  }

  // 3. Transactions including injected Fraud Velocity, Impossible Travel, AML Structuring & Duplicate Replay
  const channels: SynthTransaction['channel'][] = ['UPI', 'IMPS', 'NEFT', 'RTGS', 'POS', 'ATM', 'CARD_ONLINE', 'BRANCH'];
  const transactions: SynthTransaction[] = [];

  // Injected Edge Case A: Fraud velocity burst on customer #1 in BRN-MUM-0042
  const fraudCust = customers[0];
  transactions.push(
    {
      transactionId: 'TXN-20261222-UPI-99401822',
      customerId: fraudCust.customerId,
      accountId: accounts[0].accountId,
      branchId: fraudCust.branchId,
      amountInr: 98500,
      currency: 'INR',
      transactionType: 'DEBIT',
      channel: 'UPI',
      timestamp: '2026-12-22T09:14:22Z',
      daysAgo: 0,
      merchantId: null,
      beneficiaryToken: 'tok_ben_mule_01a',
      deviceToken: 'dev_sha_new_99f1',
      locationId: 'IN-MH-BOM-400051',
      status: 'SETTLED',
      sourceSystem: 'UPI_SWITCH',
      edgeCaseTag: 'FRAUD_VELOCITY',
    },
    {
      transactionId: 'TXN-20261222-UPI-99401841',
      customerId: fraudCust.customerId,
      accountId: accounts[0].accountId,
      branchId: fraudCust.branchId,
      amountInr: 95000,
      currency: 'INR',
      transactionType: 'DEBIT',
      channel: 'UPI',
      timestamp: '2026-12-22T09:16:08Z',
      daysAgo: 0,
      merchantId: null,
      beneficiaryToken: 'tok_ben_mule_02b',
      deviceToken: 'dev_sha_new_99f1',
      locationId: 'IN-MH-BOM-400051',
      status: 'AUTHORIZED',
      sourceSystem: 'UPI_SWITCH',
      edgeCaseTag: 'FRAUD_VELOCITY',
    },
    // Injected Edge Case B: Impossible travel card spend
    {
      transactionId: 'TXN-20261222-CRD-88102944',
      customerId: customers[2].customerId,
      accountId: accounts.find((a) => a.customerId === customers[2].customerId)?.accountId ?? accounts[0].accountId,
      branchId: customers[2].branchId,
      amountInr: 142800,
      currency: 'INR',
      transactionType: 'DEBIT',
      channel: 'CARD_ONLINE',
      timestamp: '2026-12-22T08:42:10Z',
      daysAgo: 0,
      merchantId: 'MRC-SG-LUX-7712',
      beneficiaryToken: 'tok_ben_sg_retail',
      deviceToken: 'dev_pos_sg_44d1',
      locationId: 'SG-CENTRAL-01',
      status: 'SETTLED',
      sourceSystem: 'CARD_CMS',
      edgeCaseTag: 'IMPOSSIBLE_TRAVEL',
    },
    // Injected Edge Case C: AML Structuring deposits (just below ₹50,000 PAN threshold)
    {
      transactionId: 'TXN-20261221-BRN-77019201',
      customerId: customers[1].customerId,
      accountId: accounts.find((a) => a.customerId === customers[1].customerId)?.accountId ?? accounts[0].accountId,
      branchId: customers[1].branchId,
      amountInr: 49200,
      currency: 'INR',
      transactionType: 'CREDIT',
      channel: 'BRANCH',
      timestamp: '2026-12-21T11:05:14Z',
      daysAgo: 1,
      merchantId: null,
      beneficiaryToken: 'tok_self_cash_01',
      deviceToken: null,
      locationId: 'IN-MH-BOM-400051',
      status: 'SETTLED',
      sourceSystem: 'CBS_FINACLE',
      edgeCaseTag: 'AML_STRUCTURING',
    },
    // Injected Edge Case D: Duplicate replay event flagged at Silver MERGE
    {
      transactionId: 'TXN-20261222-UPI-99401822-DUP',
      customerId: fraudCust.customerId,
      accountId: accounts[0].accountId,
      branchId: fraudCust.branchId,
      amountInr: 98500,
      currency: 'INR',
      transactionType: 'DEBIT',
      channel: 'UPI',
      timestamp: '2026-12-22T09:14:25Z',
      daysAgo: 0,
      merchantId: null,
      beneficiaryToken: 'tok_ben_mule_01a',
      deviceToken: 'dev_sha_new_99f1',
      locationId: 'IN-MH-BOM-400051',
      status: 'REVERSED',
      sourceSystem: 'UPI_SWITCH',
      edgeCaseTag: 'DUPLICATE_REPLAY',
    }
  );

  for (let i = 1; i <= 55; i++) {
    const cust = customers[i % customers.length];
    const acct = accounts.find((a) => a.customerId === cust.customerId) ?? accounts[0];
    const ch = channels[Math.floor(rng() * channels.length)];
    const daysAgo = Math.floor(rng() * 75);
    const d = new Date(Date.UTC(2026, 11, 22 - daysAgo, Math.floor(rng() * 23), Math.floor(rng() * 59), Math.floor(rng() * 59)));
    transactions.push({
      transactionId: `TXN-2026-${ch}-${padNum(700000 + i * 37, 6)}`,
      customerId: cust.customerId,
      accountId: acct.accountId,
      branchId: cust.branchId,
      amountInr: Math.round((ch === 'RTGS' ? 320000 : ch === 'UPI' ? 850 : 6500) + rng() * (ch === 'RTGS' ? 1400000 : ch === 'UPI' ? 42000 : 120000)),
      currency: 'INR',
      transactionType: i % 3 === 0 ? 'CREDIT' : 'DEBIT',
      channel: ch,
      timestamp: d.toISOString(),
      daysAgo,
      merchantId: ch === 'POS' || ch === 'CARD_ONLINE' ? `MRC-IND-${padNum(1000 + i, 4)}` : null,
      beneficiaryToken: `tok_ben_${padNum(i * 13, 5)}`,
      deviceToken: ch === 'BRANCH' ? null : `dev_sha_${padNum(i * 91, 5)}`,
      locationId: `IN-${branches.find((b) => b.branchId === cust.branchId)?.stateCode ?? 'MH'}-${padNum(400001 + (i % 90), 6)}`,
      status: i % 16 === 0 ? 'FAILED' : 'SETTLED',
      sourceSystem: ch === 'UPI' ? 'UPI_SWITCH' : ch === 'IMPS' ? 'IMPS_SWITCH' : ch === 'POS' || ch === 'CARD_ONLINE' ? 'CARD_CMS' : 'CBS_FINACLE',
      edgeCaseTag: null,
    });
  }

  // 4. Loans with SHAP drivers
  const loans: SynthLoan[] = customers
    .filter((c) => c.activeLoans > 0)
    .map((c, idx) => {
      const productPool: SynthLoan['productCode'][] = ['HOME_LOAN', 'PERSONAL', 'AUTO', 'SME_TERM', 'GOLD_LOAN'];
      const productCode = productPool[idx % productPool.length];
      const sanctioned = productCode === 'HOME_LOAN' ? 4500000 : productCode === 'SME_TERM' ? 3200000 : 650000 + (idx % 5) * 180000;
      const outstanding = Math.round(sanctioned * (0.45 + rng() * 0.48));
      const ewsFlag = c.dpdDays >= 30 || c.pd12m >= 0.14;
      return {
        loanId: `LN-${productCode.slice(0, 2)}-202${2 + (idx % 4)}-${padNum(110000 + idx * 19, 6)}`,
        customerId: c.customerId,
        branchId: c.branchId,
        productCode,
        sanctionedInr: sanctioned,
        outstandingInr: outstanding,
        dpdDays: c.dpdDays,
        assetClass: c.assetClass,
        interestRatePct: Number((productCode === 'HOME_LOAN' ? 8.65 : productCode === 'PERSONAL' ? 12.9 : 9.85 + (idx % 4) * 0.35).toFixed(2)),
        pd12m: c.pd12m,
        lgdPct: c.lgdPct,
        ewsFlag,
        topDrivers: [
          { feature: 'emi_bounce_count_6m', impact: c.dpdDays > 0 ? 0.31 : -0.22 },
          { feature: 'salary_credit_regularity', impact: c.dpdDays > 30 ? 0.19 : -0.34 },
          { feature: 'credit_utilization_ratio', impact: Number((0.05 + rng() * 0.2).toFixed(2)) },
          { feature: 'bureau_enquiry_velocity', impact: Number((-0.08 + rng() * 0.18).toFixed(2)) },
        ],
        nextEmiDue: '2027-01-05',
        bouncedEmis6m: c.dpdDays >= 60 ? 3 : c.dpdDays >= 30 ? 1 : 0,
      };
    });

  // 5. Fraud Alerts (including critical edge cases)
  const fraudAlerts: SynthFraudAlert[] = [
    {
      alertId: 'FRD-20261222-00419',
      transactionId: 'TXN-20261222-UPI-99401822',
      customerId: fraudCust.customerId,
      branchId: fraudCust.branchId,
      channel: 'UPI',
      amountInr: 98500,
      riskScore: 0.9412,
      riskTier: 'CRITICAL',
      triggeredRules: ['VEL_1H_SPIKE', 'NEW_DEVICE_HIGH_AMT', 'MULE_VPA_MATCH'],
      modelId: 'ML-001',
      reviewStatus: 'OPEN',
      scoringLatencyMs: 284,
      createdAt: '2026-12-22T09:14:23Z',
      daysAgo: 0,
      edgeCaseNote: 'Injected Edge Case: 3 rapid UPI debits totaling ₹2.85L within 6 minutes from newly bound device token.',
    },
    {
      alertId: 'FRD-20261222-00422',
      transactionId: 'TXN-20261222-CRD-88102944',
      customerId: customers[2].customerId,
      branchId: customers[2].branchId,
      channel: 'CARD_ONLINE',
      amountInr: 142800,
      riskScore: 0.8924,
      riskTier: 'CRITICAL',
      triggeredRules: ['IMPOSSIBLE_TRAVEL_28M', 'CROSS_BORDER_CNP'],
      modelId: 'ML-001',
      reviewStatus: 'OPEN',
      scoringLatencyMs: 318,
      createdAt: '2026-12-22T08:42:11Z',
      daysAgo: 0,
      edgeCaseNote: 'Injected Edge Case: Mumbai ATM withdrawal followed 28 minutes later by Singapore card-not-present spend.',
    },
    ...Array.from({ length: 16 }, (_, idx) => {
      const cust = customers[(idx * 3 + 4) % customers.length];
      const score = Number((0.42 + rng() * 0.49).toFixed(4));
      const tier: SynthFraudAlert['riskTier'] = score >= 0.82 ? 'CRITICAL' : score >= 0.68 ? 'HIGH' : score >= 0.52 ? 'MEDIUM' : 'LOW';
      const daysAgo = idx < 4 ? 0 : idx < 9 ? 3 : idx < 13 ? 14 : 45;
      return {
        alertId: `FRD-202612-${padNum(430 + idx, 5)}`,
        transactionId: transactions[(idx + 5) % transactions.length].transactionId,
        customerId: cust.customerId,
        branchId: cust.branchId,
        channel: (['UPI', 'IMPS', 'CARD_ONLINE', 'POS', 'ATM'] as const)[idx % 5],
        amountInr: Math.round(12500 + rng() * 145000),
        riskScore: score,
        riskTier: tier,
        triggeredRules: idx % 2 === 0 ? ['AMT_ABOVE_BASELINE', 'GEO_DEVIATION'] : ['ODD_HOUR_TRANSFER', 'BENEFICIARY_NEW'],
        modelId: idx % 4 === 0 ? 'ML-002' : 'ML-001',
        reviewStatus: (['OPEN', 'IN_REVIEW', 'FALSE_POSITIVE', 'TRUE_POSITIVE', 'ESCALATED'] as const)[idx % 5],
        scoringLatencyMs: Math.round(180 + rng() * 440),
        createdAt: `2026-12-${padNum(Math.max(1, 22 - daysAgo), 2)}T0${idx % 9}:18:00Z`,
        daysAgo,
      };
    }),
  ];

  // 6. AML Cases (with structuring & dormant spike edge cases)
  const amlCases: SynthAmlCase[] = [
    {
      caseId: 'AML-2026-00814',
      customerId: customers[1].customerId,
      branchId: customers[1].branchId,
      scenarioCode: 'PMLA_STRUCTURING_50K',
      scenarioName: 'Cash/UPI Structuring Below ₹50,000 PAN Threshold',
      filingType: 'STR',
      severity: 'CRITICAL',
      aggregateAmountInr: 531400,
      linkedTxnCount: 11,
      caseStatus: 'INVESTIGATING',
      assignedOfficer: 'usr_aml_po_04',
      openedAt: '2026-12-21T12:15:00Z',
      daysAgo: 1,
      narrativeSummary: 'Injected Edge Case: 11 consecutive deposits between ₹47,500 and ₹49,200 over 48 hours followed by single RTGS outward transfer.',
    },
    {
      caseId: 'AML-2026-00819',
      customerId: customers[18].customerId,
      branchId: customers[18].branchId,
      scenarioCode: 'PMLA_DORMANT_SPIKE',
      scenarioName: 'Dormant Account Reactivation & Rapid Layering',
      filingType: 'STR',
      severity: 'HIGH',
      aggregateAmountInr: 1985000,
      linkedTxnCount: 7,
      caseStatus: 'FIU_READY',
      assignedOfficer: 'usr_aml_po_04',
      openedAt: '2026-12-19T09:40:00Z',
      daysAgo: 3,
      narrativeSummary: 'Injected Edge Case: Savings account dormant for 19 months received ₹19.85L and dispersed 96% to 5 unrelated beneficiaries within 3 hours.',
    },
    {
      caseId: 'AML-2026-00825',
      customerId: customers[8].customerId,
      branchId: customers[8].branchId,
      scenarioCode: 'PMLA_CTR_AGG',
      scenarioName: 'Monthly Cash Aggregate > ₹10,00,000 (CTR)',
      filingType: 'CTR',
      severity: 'MEDIUM',
      aggregateAmountInr: 1240000,
      linkedTxnCount: 14,
      caseStatus: 'OPEN',
      assignedOfficer: 'usr_aml_po_04',
      openedAt: '2026-12-15T14:20:00Z',
      daysAgo: 7,
      narrativeSummary: 'SME cash deposits exceeded statutory CTR reporting threshold during peak festival settlement week.',
    },
    {
      caseId: 'AML-2026-00831',
      customerId: customers[13].customerId,
      branchId: customers[13].branchId,
      scenarioCode: 'PMLA_ROUND_TRIP',
      scenarioName: 'Circular Round-Amount NEFT Layering',
      filingType: 'STR',
      severity: 'HIGH',
      aggregateAmountInr: 860000,
      linkedTxnCount: 6,
      caseStatus: 'OPEN',
      assignedOfficer: 'usr_aml_po_04',
      openedAt: '2026-12-11T10:05:00Z',
      daysAgo: 11,
      narrativeSummary: 'Exact round-sum ₹2,00,000 / ₹1,50,000 transfers cycling through 3 newly onboarded SME accounts.',
    },
    {
      caseId: 'AML-2026-00798',
      customerId: customers[22].customerId,
      branchId: customers[22].branchId,
      scenarioCode: 'PMLA_NTR_NGO',
      scenarioName: 'Non-Profit Organization Receipt > ₹10L (NTR)',
      filingType: 'NTR',
      severity: 'LOW',
      aggregateAmountInr: 1125000,
      linkedTxnCount: 4,
      caseStatus: 'FILED',
      assignedOfficer: 'usr_aml_po_04',
      openedAt: '2026-11-29T16:10:00Z',
      daysAgo: 23,
      narrativeSummary: 'Validated grant inflow filed on schedule under FIU-IND monthly NTR cycle.',
    },
  ];

  // 7. Reconciliation Breaks (with injected mismatches)
  const reconBreaks: SynthReconBreak[] = [
    {
      reconRecordId: 'REC-UPI-20261221-00918',
      runId: 'RUN-20261222-UPI-T1',
      transactionId: 'TXN-20261221-UPI-4410982',
      branchId: 'BRN-MUM-0042',
      rail: 'UPI',
      businessDate: '2026-12-21',
      daysAgo: 1,
      cbsAmountInr: 1500,
      switchAmountInr: 1450,
      varianceInr: 50,
      matchStatus: 'AMOUNT_MISMATCH',
      resolutionStatus: 'OPEN',
      note: 'Injected Edge Case: ₹50 fee deduction mismatch between CBS posting and NPCI settlement file.',
    },
    {
      reconRecordId: 'REC-UPI-20261221-00921',
      runId: 'RUN-20261222-UPI-T1',
      transactionId: 'TXN-20261221-UPI-4411805',
      branchId: 'BRN-BLR-0002',
      rail: 'UPI',
      businessDate: '2026-12-21',
      daysAgo: 1,
      cbsAmountInr: null,
      switchAmountInr: 24900,
      varianceInr: -24900,
      matchStatus: 'MISSING_CBS',
      resolutionStatus: 'ESCALATED',
      note: 'Injected Edge Case: NPCI debit settled; timeout prevented CBS Finacle ledger commit. Auto-reversal pending review.',
    },
    {
      reconRecordId: 'REC-NEFT-20261221-00402',
      runId: 'RUN-20261222-NEFT-T1',
      transactionId: 'TXN-20261221-NEFT-910291',
      branchId: 'BRN-DEL-0003',
      rail: 'NEFT',
      businessDate: '2026-12-21',
      daysAgo: 1,
      cbsAmountInr: 412000,
      switchAmountInr: null,
      varianceInr: 412000,
      matchStatus: 'TIMING_BREAK',
      resolutionStatus: 'OPEN',
      note: 'Injected Edge Case: Batch cut-off rollover after 23:30 IST; expected match on T+1 morning window.',
    },
    {
      reconRecordId: 'REC-CRD-20261220-00112',
      runId: 'RUN-20261221-CARD-T1',
      transactionId: 'TXN-20261220-POS-319201',
      branchId: 'BRN-CHN-0004',
      rail: 'CARD_POS',
      businessDate: '2026-12-20',
      daysAgo: 2,
      cbsAmountInr: 8940,
      switchAmountInr: 8940,
      varianceInr: 0,
      matchStatus: 'MATCHED',
      resolutionStatus: 'RESOLVED',
      note: 'Auto-matched cleanly on UTR + value date + amount hash join.',
    },
    {
      reconRecordId: 'REC-IMP-20261219-00219',
      runId: 'RUN-20261220-IMPS-T1',
      transactionId: 'TXN-20261219-IMPS-661920',
      branchId: 'BRN-HYD-0005',
      rail: 'IMPS',
      businessDate: '2026-12-19',
      daysAgo: 3,
      cbsAmountInr: 72000,
      switchAmountInr: 71980,
      varianceInr: 20,
      matchStatus: 'AMOUNT_MISMATCH',
      resolutionStatus: 'RESOLVED',
      note: 'GST rounding variance cleared with settlement journal adjustment.',
    },
    {
      reconRecordId: 'REC-ATM-20261218-00084',
      runId: 'RUN-20261219-ATM-T1',
      transactionId: 'TXN-20261218-ATM-512098',
      branchId: 'BRN-MUM-0042',
      rail: 'ATM',
      businessDate: '2026-12-18',
      daysAgo: 4,
      cbsAmountInr: 10000,
      switchAmountInr: null,
      varianceInr: 10000,
      matchStatus: 'MISSING_SWITCH',
      resolutionStatus: 'OPEN',
      note: 'Dispense EJ log pending from ATM switch acquirer.',
    },
  ];

  // 8. DLQ Quarantine Events (duplicates, schema violations, blocked raw CVV attempt)
  const dlqEvents: SynthDlqEvent[] = [
    {
      dlqId: 'DLQ-20261222-001',
      exceptionCode: 'EX-004',
      correlationId: 'CORR-UPI-89A4F1C2',
      sourceSystem: 'UPI_SWITCH',
      topic: 'birap.txns.raw',
      errorType: 'DUPLICATE_IDEMPOTENCY',
      ruleRef: 'FR-DQ-003',
      payloadPreview: '{"transaction_id":"TXN-20261222-UPI-99401822","customer_id":"CUST-8F0011A1077","amount":98500.00}',
      reason: 'Duplicate Idempotency-Key received within 3s retry window; dropped from Silver merge.',
      timestamp: '2026-12-22T09:14:25Z',
      retryable: false,
      retryCount: 0,
      status: 'QUARANTINED',
    },
    {
      dlqId: 'DLQ-20261222-002',
      exceptionCode: 'EX-007',
      correlationId: 'CORR-CMS-77B1D902',
      sourceSystem: 'CARD_CMS',
      topic: 'birap.txns.raw',
      errorType: 'FORBIDDEN_AUTH_FIELD',
      ruleRef: 'FR-DQ-005',
      payloadPreview: '{"transaction_id":"TXN-BAD-9910","card_token":"tok_***","cvv":"[STRIPPED]"}',
      reason: 'PCI/RBI DPSC guardrail blocked payload containing restricted "cvv" key prior to Bronze write.',
      timestamp: '2026-12-22T08:52:10Z',
      retryable: false,
      retryCount: 0,
      status: 'DROPPED',
    },
    {
      dlqId: 'DLQ-20261222-003',
      exceptionCode: 'EX-002',
      correlationId: 'CORR-CBS-41F0C882',
      sourceSystem: 'CBS_FINACLE',
      topic: 'birap.txns.raw',
      errorType: 'SCHEMA_VALIDATION',
      ruleRef: 'FR-DQ-002',
      payloadPreview: '{"transaction_id":"TXN-BAD-9914","customer_id":"CUST-8F0004A1028","currency":"IN","amount":1200.00}',
      reason: 'Field "currency" failed ISO 4217 3-letter regex ^[A-Z]{3}$ contract.',
      timestamp: '2026-12-22T07:31:44Z',
      retryable: true,
      retryCount: 1,
      status: 'QUARANTINED',
    },
    {
      dlqId: 'DLQ-20261221-004',
      exceptionCode: 'EX-003',
      correlationId: 'CORR-IMP-55D9E118',
      sourceSystem: 'IMPS_SWITCH',
      topic: 'birap.txns.raw',
      errorType: 'NEGATIVE_AMOUNT',
      ruleRef: 'FR-DQ-002',
      payloadPreview: '{"transaction_id":"TXN-BAD-9842","customer_id":"CUST-8F0021A1147","amount":-450.00,"transaction_type":"DEBIT"}',
      reason: 'Violated Delta constraint amount > 0; routed to Finance & Data Operations review.',
      timestamp: '2026-12-21T22:18:09Z',
      retryable: true,
      retryCount: 2,
      status: 'QUARANTINED',
    },
  ];

  // 9. MLflow Models ML-001 through ML-005
  const models: SynthModel[] = [
    {
      modelId: 'ML-001',
      modelName: 'upi_realtime_fraud_xgb',
      domain: 'FRAUD',
      version: '1.14.0',
      stage: 'PRODUCTION',
      algorithm: 'XGBoost + Rule Hybrid',
      aucRoc: 0.9412,
      ksStat: 0.72,
      precisionAtK: 0.89,
      psiDrift: 0.062,
      driftStatus: 'NOMINAL',
      trainingWindow: '2026-03 to 2026-10',
      approvedBy: 'usr_mrm_head_01',
      promotedAt: '2026-11-18T11:20:00Z',
      owner: 'Fraud Data Science',
      notes: 'Champion hot-path scorer meeting p95 <= 2s SLA; advisory only (no auto-block).',
    },
    {
      modelId: 'ML-002',
      modelName: 'card_cnp_anomaly_lgbm',
      domain: 'FRAUD',
      version: '2.3.1',
      stage: 'CHALLENGER',
      algorithm: 'LightGBM',
      aucRoc: 0.9488,
      ksStat: 0.75,
      precisionAtK: 0.91,
      psiDrift: 0.084,
      driftStatus: 'NOMINAL',
      trainingWindow: '2026-04 to 2026-11',
      approvedBy: null,
      promotedAt: null,
      owner: 'Fraud Data Science',
      notes: 'Shadow-scoring 10% of card CNP traffic; pending MRM sign-off.',
    },
    {
      modelId: 'ML-003',
      modelName: 'retail_credit_pd_ensemble',
      domain: 'CREDIT_RISK',
      version: '1.9.0',
      stage: 'PRODUCTION',
      algorithm: 'Logistic + LightGBM (SHAP)',
      aucRoc: 0.864,
      ksStat: 0.56,
      precisionAtK: 0.78,
      psiDrift: 0.148,
      driftStatus: 'WATCH',
      trainingWindow: '2024-01 to 2026-06',
      approvedBy: 'usr_cro_02',
      promotedAt: '2026-08-04T09:00:00Z',
      owner: 'Credit Risk Modeling',
      notes: 'PSI rose above 0.10 watch band on unsecured personal loans; recalibration queued.',
    },
    {
      modelId: 'ML-004',
      modelName: 'aml_structuring_gnn',
      domain: 'AML',
      version: '0.8.2',
      stage: 'STAGING',
      algorithm: 'GraphSAGE + Rules',
      aucRoc: 0.903,
      ksStat: 0.64,
      precisionAtK: 0.83,
      psiDrift: 0.214,
      driftStatus: 'ALERT',
      trainingWindow: '2025-06 to 2026-09',
      approvedBy: null,
      promotedAt: null,
      owner: 'Financial Crime Analytics',
      notes: 'Drift alert triggered by festival UPI volume surge; blocked from promotion until retrain.',
    },
    {
      modelId: 'ML-005',
      modelName: 'customer_rfm_cohort_kmeans',
      domain: 'SEGMENTATION',
      version: '3.1.0',
      stage: 'PRODUCTION',
      algorithm: 'Feature Store + K-Means',
      aucRoc: 0.812,
      ksStat: 0.49,
      precisionAtK: 0.74,
      psiDrift: 0.041,
      driftStatus: 'NOMINAL',
      trainingWindow: '2026-01 to 2026-11',
      approvedBy: 'usr_retail_head_03',
      promotedAt: '2026-12-01T06:00:00Z',
      owner: 'Customer Intelligence',
      notes: 'Drives 18 refreshed Customer 360 segments with DPDP consent enforcement.',
    },
  ];

  // 10. Initial SHA-256 hash-chained Audit_Log entries
  const seedActions = [
    { auditId: 'AUD-20261222-0001', ts: '2026-12-22T06:00:12Z', actor: 'usr_fin_ops_09', role: 'Finance Analyst' as const, action: 'RUN_RECONCILIATION', rType: 'Reconciliation', rId: 'RUN-20261222-UPI-T1', outcome: 'ALLOWED' as const, branch: 'ALL', detail: 'Executed T+1 UPI switch settlement hash-join batch.' },
    { auditId: 'AUD-20261222-0002', ts: '2026-12-22T07:31:45Z', actor: 'usr_data_eng_07', role: 'Data Engineer' as const, action: 'DLQ_QUARANTINE', rType: 'Transaction', rId: 'DLQ-20261222-003', outcome: 'ALLOWED' as const, branch: 'ALL', detail: 'Quarantined invalid currency "IN" payload before Bronze write.' },
    { auditId: 'AUD-20261222-0003', ts: '2026-12-22T08:42:12Z', actor: 'usr_fraud_an_19', role: 'Fraud Analyst' as const, action: 'SCORE_FRAUD_EVENT', rType: 'Fraud_Alert', rId: 'FRD-20261222-00422', outcome: 'ALLOWED' as const, branch: 'ALL', detail: 'Scored impossible-travel card event (score 0.8924, advisory only).' },
    { auditId: 'AUD-20261222-0004', ts: '2026-12-22T08:52:10Z', actor: 'sys_ingress_gw', role: 'Platform Administrator' as const, action: 'BLOCK_RAW_CVV', rType: 'Transaction', rId: 'DLQ-20261222-002', outcome: 'DENIED' as const, branch: 'ALL', detail: 'Rejected payload containing forbidden raw CVV key per RBI DPSC.' },
    { auditId: 'AUD-20261222-0005', ts: '2026-12-22T09:15:02Z', actor: 'usr_aml_po_04', role: 'Compliance Officer' as const, action: 'READ_UNMASKED_KYC', rType: 'Customer', rId: customers[1].customerId, outcome: 'ALLOWED' as const, branch: customers[1].branchId, detail: 'Break-glass KYC inspection for active PMLA case AML-2026-00814.' },
    { auditId: 'AUD-20261222-0006', ts: '2026-12-22T09:20:41Z', actor: 'usr_bm_0042', role: 'Branch Manager' as const, action: 'READ_CUSTOMER_LIST', rType: 'Customer', rId: 'BRN-MUM-0042', outcome: 'ALLOWED' as const, branch: 'BRN-MUM-0042', detail: 'RLS-scoped Customer 360 query restricted to assigned branch.' },
  ];

  const initialAuditLog: AuditLogEntry[] = [];
  for (const s of seedActions) {
    const prev = initialAuditLog.length > 0 ? initialAuditLog[initialAuditLog.length - 1] : null;
    initialAuditLog.push(
      buildAuditEntry(prev, {
        auditId: s.auditId,
        timestamp: s.ts,
        actorId: s.actor,
        actorRole: s.role,
        action: s.action,
        resourceType: s.rType,
        resourceId: s.rId,
        outcome: s.outcome,
        branchScope: s.branch,
        detail: s.detail,
      })
    );
  }

  // 11. Time-series chart datasets
  const throughputSeries = [
    { time: '00:00', tps: 94, p95IngestSec: 1.6, p95FraudMs: 210 },
    { time: '03:00', tps: 62, p95IngestSec: 1.4, p95FraudMs: 195 },
    { time: '06:00', tps: 148, p95IngestSec: 1.9, p95FraudMs: 240 },
    { time: '09:00', tps: 642, p95IngestSec: 2.8, p95FraudMs: 365 },
    { time: '12:00', tps: 1084, p95IngestSec: 3.9, p95FraudMs: 520 },
    { time: '15:00', tps: 895, p95IngestSec: 3.2, p95FraudMs: 440 },
    { time: '18:00', tps: 1186, p95IngestSec: 4.1, p95FraudMs: 590 },
    { time: '21:00', tps: 760, p95IngestSec: 2.9, p95FraudMs: 380 },
  ];

  const channelVolumeSeries = [
    { channel: 'UPI', volumeLakh: 64.2, valueCr: 1840 },
    { channel: 'IMPS', volumeLakh: 12.8, valueCr: 920 },
    { channel: 'Card / POS', volumeLakh: 10.4, valueCr: 615 },
    { channel: 'NEFT', volumeLakh: 6.1, valueCr: 2410 },
    { channel: 'ATM', volumeLakh: 4.2, valueCr: 210 },
    { channel: 'RTGS', volumeLakh: 0.9, valueCr: 4820 },
    { channel: 'Branch', volumeLakh: 1.4, valueCr: 340 },
  ];

  const dpdRollSeries = [
    { month: 'Jul', standardPct: 92.8, smaPct: 5.4, npaPct: 1.8 },
    { month: 'Aug', standardPct: 93.1, smaPct: 5.2, npaPct: 1.7 },
    { month: 'Sep', standardPct: 92.6, smaPct: 5.6, npaPct: 1.8 },
    { month: 'Oct', standardPct: 92.9, smaPct: 5.3, npaPct: 1.8 },
    { month: 'Nov', standardPct: 93.4, smaPct: 4.9, npaPct: 1.7 },
    { month: 'Dec', standardPct: 93.6, smaPct: 4.8, npaPct: 1.6 },
  ];

  cachedDataset = {
    branches,
    customers,
    accounts,
    transactions,
    loans,
    fraudAlerts,
    amlCases,
    reconBreaks,
    dlqEvents,
    models,
    initialAuditLog,
    throughputSeries,
    channelVolumeSeries,
    dpdRollSeries,
  };

  return cachedDataset;
}
