import type {
  ColumnLineageEdge,
  DlqExceptionSpec,
  DqScorecardItem,
  SourceSystemItem,
  StreamBatchResult,
  SynthDlqEvent,
} from '../types/platform';

export const INITIAL_SOURCE_SYSTEMS: SourceSystemItem[] = [
  {
    id: 'SRC-CBS',
    name: 'Core Banking System',
    category: 'Core',
    ingestionMode: 'CDC / Batch',
    protocol: 'CDC',
    status: 'HEALTHY',
    throughputTps: 198,
    dailyVolume: '2.1M events',
    schemaVersion: 'v3.4.0',
    p95LagSec: 3.1,
    lastSync: '2s ago',
    topicOrJob: 'cbs.finacle.debezium.cdc',
    dqPassPct: 99.94,
    owner: 'Core Banking Ops',
  },
  {
    id: 'SRC-UPI',
    name: 'UPI / Payments',
    category: 'Payments',
    ingestionMode: 'Kafka / API',
    protocol: 'Kafka',
    status: 'HEALTHY',
    throughputTps: 684,
    dailyVolume: '6.42M events',
    schemaVersion: 'v4.2.1',
    p95LagSec: 2.4,
    lastSync: '1s ago',
    topicOrJob: 'birap.upi.switch.raw',
    dqPassPct: 99.88,
    owner: 'Digital Payments',
  },
  {
    id: 'SRC-LMS',
    name: 'Loan Management',
    category: 'Lending & Cards',
    ingestionMode: 'CDC / Batch',
    protocol: 'CDC',
    status: 'HEALTHY',
    throughputTps: 42,
    dailyVolume: '310K events',
    schemaVersion: 'v2.9.0',
    p95LagSec: 4.0,
    lastSync: '4s ago',
    topicOrJob: 'lms.finone.cdc.loans',
    dqPassPct: 99.96,
    owner: 'Retail Credit Ops',
  },
  {
    id: 'SRC-CRD',
    name: 'Credit Card',
    category: 'Lending & Cards',
    ingestionMode: 'CDC / Batch',
    protocol: 'CDC',
    status: 'DEGRADED',
    throughputTps: 142,
    dailyVolume: '1.04M events',
    schemaVersion: 'v3.1.2',
    p95LagSec: 4.8,
    lastSync: '18s ago',
    topicOrJob: 'cms.cards.tokenized.cdc',
    dqPassPct: 99.72,
    owner: 'Cards & Unsecured',
  },
  {
    id: 'SRC-CRM',
    name: 'CRM',
    category: 'Customer',
    ingestionMode: 'API',
    protocol: 'API',
    status: 'HEALTHY',
    throughputTps: 28,
    dailyVolume: '180K events',
    schemaVersion: 'v2.3.0',
    p95LagSec: 1.9,
    lastSync: '3s ago',
    topicOrJob: 'crm.salesforce.sync.api',
    dqPassPct: 99.65,
    owner: 'Customer Intelligence',
  },
  {
    id: 'SRC-KYC',
    name: 'KYC',
    category: 'Customer',
    ingestionMode: 'API / Batch',
    protocol: 'API',
    status: 'HEALTHY',
    throughputTps: 19,
    dailyVolume: '92K events',
    schemaVersion: 'v5.0.0',
    p95LagSec: 2.2,
    lastSync: '5s ago',
    topicOrJob: 'kyc.ckyc.ekyc.ingest',
    dqPassPct: 99.91,
    owner: 'AML & KYC Desk',
  },
  {
    id: 'SRC-PGW',
    name: 'Payment Gateway',
    category: 'Payments',
    ingestionMode: 'API / Kafka',
    protocol: 'Kafka',
    status: 'HEALTHY',
    throughputTps: 116,
    dailyVolume: '860K events',
    schemaVersion: 'v3.7.4',
    p95LagSec: 2.7,
    lastSync: '1s ago',
    topicOrJob: 'pgw.merchant.events.raw',
    dqPassPct: 99.83,
    owner: 'Merchant Acquiring',
  },
  {
    id: 'SRC-GL',
    name: 'General Ledger',
    category: 'Core',
    ingestionMode: 'CDC / Batch',
    protocol: 'CDC',
    status: 'HEALTHY',
    throughputTps: 34,
    dailyVolume: '420K events',
    schemaVersion: 'v2.6.0',
    p95LagSec: 3.6,
    lastSync: '6s ago',
    topicOrJob: 'erp.gl.journal.cdc',
    dqPassPct: 99.99,
    owner: 'Finance Control',
  },
  {
    id: 'SRC-MOB',
    name: 'Mobile Banking',
    category: 'Digital Channels',
    ingestionMode: 'Kafka',
    protocol: 'Kafka',
    status: 'HEALTHY',
    throughputTps: 264,
    dailyVolume: '2.4M events',
    schemaVersion: 'v4.5.0',
    p95LagSec: 1.5,
    lastSync: '1s ago',
    topicOrJob: 'chan.mobile.telemetry',
    dqPassPct: 99.79,
    owner: 'Digital Experience',
  },
  {
    id: 'SRC-NET',
    name: 'Internet Banking',
    category: 'Digital Channels',
    ingestionMode: 'Kafka',
    protocol: 'Kafka',
    status: 'DEGRADED',
    throughputTps: 158,
    dailyVolume: '1.15M events',
    schemaVersion: 'v3.9.2',
    p95LagSec: 5.4,
    lastSync: '22s ago',
    topicOrJob: 'chan.netbank.session.raw',
    dqPassPct: 99.61,
    owner: 'Digital Experience',
  },
];

export const DLQ_EXCEPTION_CATALOG: DlqExceptionSpec[] = [
  { code: 'EX-001', title: 'Missing Mandatory customer_id', layer: 'Silver', ruleRef: 'FR-DQ-001', severity: 'CRITICAL', retryable: true, remediation: 'Backfill CIF/customer token via CBS lookup and approve correction.' },
  { code: 'EX-002', title: 'Invalid ISO-4217 Currency Code', layer: 'Silver', ruleRef: 'FR-DQ-002', severity: 'HIGH', retryable: true, remediation: 'Standardize 2-letter/alias code (e.g. "IN" -> "INR") and replay.' },
  { code: 'EX-003', title: 'Negative or Zero Amount', layer: 'Silver', ruleRef: 'FR-DQ-002', severity: 'CRITICAL', retryable: true, remediation: 'Verify reversal flag vs sign error with source switch before approving.' },
  { code: 'EX-004', title: 'Duplicate transaction_id Replay', layer: 'Bronze', ruleRef: 'FR-DQ-003', severity: 'MEDIUM', retryable: false, remediation: 'Idempotency key match within 24h window; safely drop duplicate.' },
  { code: 'EX-005', title: 'Malformed ISO-8601 Timestamp', layer: 'Silver', ruleRef: 'FR-DQ-004', severity: 'HIGH', retryable: true, remediation: 'Parse source epoch/IST string to UTC RFC3339 format and re-enqueue.' },
  { code: 'EX-006', title: 'Late-Arriving Beyond Watermark', layer: 'Silver', ruleRef: 'FR-DQ-004', severity: 'MEDIUM', retryable: true, remediation: 'Route to T+1 late-partition backfill MERGE job.' },
  { code: 'EX-007', title: 'Forbidden Raw Auth Field (PIN/CVV)', layer: 'Ingress', ruleRef: 'FR-DQ-005', severity: 'CRITICAL', retryable: false, remediation: 'Hard drop before Bronze write; alert SecOps & source team immediately.' },
  { code: 'EX-008', title: 'Orphan account_id Reference', layer: 'Silver', ruleRef: 'FR-DQ-005', severity: 'HIGH', retryable: true, remediation: 'Wait for CBS account CDC lag catch-up, then trigger replay.' },
  { code: 'EX-009', title: 'Unknown Channel Enum Value', layer: 'Silver', ruleRef: 'FR-DQ-001', severity: 'MEDIUM', retryable: true, remediation: 'Map new payment rail code in schema registry v+1.' },
  { code: 'EX-010', title: 'Schema Version Drift (Breaking)', layer: 'Bronze', ruleRef: 'FR-DQ-001', severity: 'HIGH', retryable: true, remediation: 'Quarantine until Avro/JSON backward-compatibility contract is updated.' },
  { code: 'EX-011', title: 'Corrupt JSON / Truncated Payload', layer: 'Ingress', ruleRef: 'FR-DQ-001', severity: 'HIGH', retryable: false, remediation: 'Request source producer re-emit using original correlation ID.' },
  { code: 'EX-012', title: 'Settlement Amount Precision Overflow', layer: 'Gold', ruleRef: 'FR-DQ-002', severity: 'MEDIUM', retryable: true, remediation: 'Round/reconcile to DECIMAL(18,2) paise boundary and approve.' },
];

export const DQ_SCORECARDS: DqScorecardItem[] = [
  { dataset: 'bronze.txns_stream_raw', layer: 'BRONZE', owner: 'Data Platform', steward: 'A. Deshmukh', freshnessSla: '2.8s p95', completeness: 99.4, uniqueness: 99.1, validity: 98.7, referentialIntegrity: 99.0, volumeDriftPct: 1.4, status: 'PASS' },
  { dataset: 'silver.fact_transaction', layer: 'SILVER', owner: 'Data Platform', steward: 'A. Deshmukh', freshnessSla: '14.2s batch', completeness: 99.95, uniqueness: 100.0, validity: 99.91, referentialIntegrity: 99.84, volumeDriftPct: 0.9, status: 'PASS' },
  { dataset: 'silver.dim_customer_scd2', layer: 'SILVER', owner: 'Customer Intelligence', steward: 'R. Kulkarni', freshnessSla: '15m micro', completeness: 99.62, uniqueness: 99.98, validity: 99.78, referentialIntegrity: 99.91, volumeDriftPct: 0.4, status: 'PASS' },
  { dataset: 'silver.dim_account_cbs', layer: 'SILVER', owner: 'Core Banking Ops', steward: 'P. Chatterjee', freshnessSla: '5m CDC', completeness: 99.91, uniqueness: 100.0, validity: 99.89, referentialIntegrity: 99.96, volumeDriftPct: 0.6, status: 'PASS' },
  { dataset: 'silver.fact_card_auth', layer: 'SILVER', owner: 'Cards & Unsecured', steward: 'M. Iyer', freshnessSla: '4.8s lag', completeness: 98.8, uniqueness: 99.94, validity: 98.42, referentialIntegrity: 99.12, volumeDriftPct: 6.8, status: 'WATCH' },
  { dataset: 'gold.mart_fraud_features', layer: 'GOLD', owner: 'Fraud Data Science', steward: 'M. Iyer', freshnessSla: '<= 2s online', completeness: 99.96, uniqueness: 100.0, validity: 99.94, referentialIntegrity: 99.95, volumeDriftPct: 1.8, status: 'PASS' },
  { dataset: 'gold.mart_credit_irac', layer: 'GOLD', owner: 'Enterprise Risk', steward: 'S. Nair', freshnessSla: 'T+1 06:30 IST', completeness: 99.99, uniqueness: 100.0, validity: 99.98, referentialIntegrity: 99.99, volumeDriftPct: 0.2, status: 'PASS' },
  { dataset: 'gold.fact_reconciliation', layer: 'GOLD', owner: 'Finance Control', steward: 'P. Chatterjee', freshnessSla: 'T+1 07:00 IST', completeness: 99.97, uniqueness: 100.0, validity: 99.96, referentialIntegrity: 99.92, volumeDriftPct: 1.1, status: 'PASS' },
];

export const COLUMN_LINEAGE_MAP: ColumnLineageEdge[] = [
  {
    id: 'LIN-001',
    metric: 'Transaction Amount (INR)',
    sourceSystem: 'UPI_SWITCH / CBS_FINACLE',
    sourceColumn: 'txn_amt_paise / tran_amt',
    bronzeTable: 'bronze.txns_stream_raw',
    bronzeColumn: 'raw_payload.amount',
    silverTable: 'silver.fact_transaction',
    silverColumn: 'amount DECIMAL(18,2)',
    transformationRule: 'FR-DQ-002: Enforce amount > 0, convert paise to INR, ISO-4217 currency cast',
    goldTable: 'gold.mart_rail_daily',
    goldColumn: 'gross_value_cr',
    dashboardWidget: 'Executive Overview · Daily Rail Volume',
  },
  {
    id: 'LIN-002',
    metric: 'Golden Customer Key',
    sourceSystem: 'CBS_FINACLE / CRM / KYC',
    sourceColumn: 'cif_id / crm_party_key',
    bronzeTable: 'bronze.customer_cdc_raw',
    bronzeColumn: 'raw_payload.cif_id',
    silverTable: 'silver.dim_customer_scd2',
    silverColumn: 'customer_id (UUID token)',
    transformationRule: 'FR-DQ-001 + MDM: Deterministic CIF-to-PAN match + DPDP Vault tokenization',
    goldTable: 'gold.mart_customer_360',
    goldColumn: 'customer_id',
    dashboardWidget: 'Customer 360 & Segmentation',
  },
  {
    id: 'LIN-003',
    metric: 'Idempotent Event Key',
    sourceSystem: 'UPI_SWITCH / PGW / MOB',
    sourceColumn: 'rrn + msg_id',
    bronzeTable: 'bronze.txns_stream_raw',
    bronzeColumn: 'idempotency_key',
    silverTable: 'silver.fact_transaction',
    silverColumn: 'transaction_id (PK)',
    transformationRule: 'FR-DQ-003: Delta MERGE ON (transaction_id, source_system); drop 24h dupes',
    goldTable: 'gold.mart_fraud_features',
    goldColumn: 'txn_velocity_1h_cnt',
    dashboardWidget: 'Fraud Alert Queue & Telemetry',
  },
  {
    id: 'LIN-004',
    metric: 'Days Past Due (DPD)',
    sourceSystem: 'LMS_FINONE',
    sourceColumn: 'overdue_dt / business_dt',
    bronzeTable: 'bronze.loans_cdc_raw',
    bronzeColumn: 'raw_payload.overdue_dt',
    silverTable: 'silver.dim_loan_daily',
    silverColumn: 'dpd_days INT',
    transformationRule: 'FR-DQ-004: DATEDIFF(UTC_DATE, overdue_dt); RBI IRAC SMA-0/1/2/NPA bucket',
    goldTable: 'gold.mart_credit_irac',
    goldColumn: 'asset_class',
    dashboardWidget: 'Credit Risk · DPD Roll-Rate & EWS',
  },
  {
    id: 'LIN-005',
    metric: 'KYC Risk Classification',
    sourceSystem: 'CKYC / AML_ENGINE',
    sourceColumn: 'risk_score_raw',
    bronzeTable: 'bronze.kyc_events_raw',
    bronzeColumn: 'raw_payload.risk_code',
    silverTable: 'silver.dim_customer_scd2',
    silverColumn: 'kyc_risk_band',
    transformationRule: 'FR-DQ-005: Map regulatory risk matrix (LOW/MEDIUM/HIGH) + consent audit ref',
    goldTable: 'gold.fact_aml_case',
    goldColumn: 'customer_risk_tier',
    dashboardWidget: 'AML Analytics & Regulatory Returns',
  },
  {
    id: 'LIN-006',
    metric: 'CBS vs Switch Variance',
    sourceSystem: 'CBS_FINACLE + NPCI_UPI',
    sourceColumn: 'cbs_amt vs switch_amt',
    bronzeTable: 'bronze.switch_settl_raw',
    bronzeColumn: 'switch_amount_raw',
    silverTable: 'silver.fact_reconciliation',
    silverColumn: 'variance_inr DECIMAL(18,2)',
    transformationRule: 'FR-DQ-002 + T+1 Hash Join: variance = cbs_amount - switch_amount',
    goldTable: 'gold.fact_reconciliation',
    goldColumn: 'match_status',
    dashboardWidget: 'Financial Reconciliation & Exceptions',
  },
];

export type InjectableFaultKind =
  | 'NEGATIVE_AMOUNT'
  | 'MISSING_CUSTOMER_ID'
  | 'DUPLICATE_TXN_ID'
  | 'INVALID_CURRENCY'
  | 'FORBIDDEN_CVV';

export function buildInjectedDlqEvent(
  kind: InjectableFaultKind,
  seq: number,
  nowIso = new Date().toISOString()
): SynthDlqEvent {
  const id = `DLQ-20261222-${String(seq).padStart(3, '0')}`;
  const corr = `CORR-INJ-${String(seq * 97).padStart(6, '0')}`;

  switch (kind) {
    case 'NEGATIVE_AMOUNT':
      return {
        dlqId: id,
        exceptionCode: 'EX-003',
        correlationId: corr,
        sourceSystem: 'IMPS_SWITCH',
        topic: 'birap.txns.raw',
        errorType: 'NEGATIVE_AMOUNT',
        ruleRef: 'FR-DQ-002',
        payloadPreview: `{"transaction_id":"TXN-INJ-${seq}","customer_id":"CUST-8F0014A1098","amount":-1840.50,"currency":"INR"}`,
        reason: 'Injected negative amount violated Delta constraint amount > 0; routed to Quarantine.',
        timestamp: nowIso,
        retryable: true,
        retryCount: 0,
        status: 'QUARANTINED',
      };
    case 'MISSING_CUSTOMER_ID':
      return {
        dlqId: id,
        exceptionCode: 'EX-001',
        correlationId: corr,
        sourceSystem: 'PAYMENT_GATEWAY',
        topic: 'pgw.merchant.events.raw',
        errorType: 'MISSING_CUSTOMER_ID',
        ruleRef: 'FR-DQ-001',
        payloadPreview: `{"transaction_id":"TXN-INJ-${seq}","customer_id":null,"amount":4290.00,"currency":"INR"}`,
        reason: 'Mandatory field "customer_id" is null; cannot link to Customer 360 golden record.',
        timestamp: nowIso,
        retryable: true,
        retryCount: 0,
        status: 'QUARANTINED',
      };
    case 'DUPLICATE_TXN_ID':
      return {
        dlqId: id,
        exceptionCode: 'EX-004',
        correlationId: corr,
        sourceSystem: 'UPI_SWITCH',
        topic: 'birap.upi.switch.raw',
        errorType: 'DUPLICATE_IDEMPOTENCY',
        ruleRef: 'FR-DQ-003',
        payloadPreview: `{"transaction_id":"TXN-20261222-UPI-99401822","customer_id":"CUST-8F0011A1077","amount":98500.00}`,
        reason: 'Duplicate transaction_id detected by Silver MERGE idempotency index within 24h window.',
        timestamp: nowIso,
        retryable: false,
        retryCount: 0,
        status: 'QUARANTINED',
      };
    case 'INVALID_CURRENCY':
      return {
        dlqId: id,
        exceptionCode: 'EX-002',
        correlationId: corr,
        sourceSystem: 'CBS_FINACLE',
        topic: 'cbs.finacle.debezium.cdc',
        errorType: 'SCHEMA_VALIDATION',
        ruleRef: 'FR-DQ-002',
        payloadPreview: `{"transaction_id":"TXN-INJ-${seq}","customer_id":"CUST-8F0008A1056","currency":"RS","amount":2500.00}`,
        reason: 'Field "currency":"RS" failed ISO-4217 3-letter regex ^[A-Z]{3}$; expects "INR".',
        timestamp: nowIso,
        retryable: true,
        retryCount: 0,
        status: 'QUARANTINED',
      };
    case 'FORBIDDEN_CVV':
      return {
        dlqId: id,
        exceptionCode: 'EX-007',
        correlationId: corr,
        sourceSystem: 'CARD_CMS',
        topic: 'cms.cards.tokenized.cdc',
        errorType: 'FORBIDDEN_AUTH_FIELD',
        ruleRef: 'FR-DQ-005',
        payloadPreview: `{"transaction_id":"TXN-INJ-${seq}","card_token":"tok_masked","cvv":"[STRIPPED_AT_GATEWAY]"}`,
        reason: 'RBI DPSC guardrail blocked forbidden raw auth key ("cvv") prior to Bronze commit.',
        timestamp: nowIso,
        retryable: false,
        retryCount: 0,
        status: 'DROPPED',
      };
  }
}

export function simulateStreamBatch(
  batchSeq: number,
  dlqStartSeq: number,
  nowIso = new Date().toISOString()
): StreamBatchResult {
  const totalEvents = 1000;
  const rawRejectedForbiddenAuth = 1; // EX-007 CVV blocked before Bronze write
  const rawAccepted = totalEvents - rawRejectedForbiddenAuth; // 999

  const missingCustFail = 2 + (batchSeq % 2); // EX-001
  const amountCurrencyFail = 2; // EX-002/003
  const duplicateDropped = 6 + (batchSeq % 3); // EX-004
  const lateWatermarkHandled = 4 + (batchSeq % 2); // EX-006
  const refIntegrityFail = 1; // EX-008

  const quarantinedCount = missingCustFail + amountCurrencyFail + refIntegrityFail;
  const validated = rawAccepted - duplicateDropped - quarantinedCount;

  const injectedDlqEvents: SynthDlqEvent[] = [
    buildInjectedDlqEvent('MISSING_CUSTOMER_ID', dlqStartSeq, nowIso),
    buildInjectedDlqEvent('NEGATIVE_AMOUNT', dlqStartSeq + 1, nowIso),
    buildInjectedDlqEvent('DUPLICATE_TXN_ID', dlqStartSeq + 2, nowIso),
  ];

  const ruleChecks = [
    {
      ruleId: 'FR-DQ-001' as const,
      name: 'Schema & Mandatory Fields (customer_id, txn_id)',
      layer: 'Silver',
      checked: rawAccepted,
      passed: rawAccepted - missingCustFail,
      failed: missingCustFail,
      action: 'Route to DLQ EX-001',
    },
    {
      ruleId: 'FR-DQ-002' as const,
      name: 'Positive Amount > 0 & ISO-4217 Currency',
      layer: 'Silver',
      checked: rawAccepted - missingCustFail,
      passed: rawAccepted - missingCustFail - amountCurrencyFail,
      failed: amountCurrencyFail,
      action: 'Route to DLQ EX-002 / EX-003',
    },
    {
      ruleId: 'FR-DQ-003' as const,
      name: 'Idempotent Deduplication (transaction_id + source)',
      layer: 'Silver',
      checked: rawAccepted,
      passed: rawAccepted - duplicateDropped,
      failed: duplicateDropped,
      action: 'Drop Duplicate (EX-004)',
    },
    {
      ruleId: 'FR-DQ-004' as const,
      name: 'UTC Timestamp & Late-Event Watermark (15m)',
      layer: 'Silver',
      checked: rawAccepted,
      passed: rawAccepted - lateWatermarkHandled,
      failed: lateWatermarkHandled,
      action: 'Late-partition backfill',
    },
    {
      ruleId: 'FR-DQ-005' as const,
      name: 'Referential Integrity & Forbidden Auth Block',
      layer: 'Ingress / Silver',
      checked: totalEvents,
      passed: totalEvents - refIntegrityFail - rawRejectedForbiddenAuth,
      failed: refIntegrityFail + rawRejectedForbiddenAuth,
      action: 'Hard block CVV (EX-007) / DLQ EX-008',
    },
  ];

  const batchId = `BATCH-20261222-${String(batchSeq).padStart(4, '0')}`;
  const sampleRawJson = JSON.stringify(
    {
      batch_id: batchId,
      ingestion_timestamp: nowIso,
      idempotency_key: `idem_${batchSeq}_upi_99401`,
      source_system: 'UPI_SWITCH',
      transaction_id: `TXN-20261222-UPI-${batchSeq}042`,
      customer_id: 'CUST-8F0012A1084',
      account_id: 'ACC-TOK-442910',
      amount: 14500.0,
      currency: 'INR',
      channel: 'UPI',
      transaction_timestamp: nowIso,
      status: 'SETTLED',
    },
    null,
    2
  );

  return {
    batchId,
    startedAt: nowIso,
    totalEvents,
    bronze: {
      rawAccepted,
      rawRejectedForbiddenAuth,
      idempotencyKeysChecked: totalEvents,
      avgIngestMs: 184 + (batchSeq % 37),
      sampleRawJson,
    },
    silver: {
      validated,
      standardizedCurrency: validated,
      standardizedDates: validated,
      deduplicated: duplicateDropped,
      lateWatermarkHandled,
      quarantinedCount,
      ruleChecks,
    },
    gold: {
      aggregatedRows: 14 + (batchSeq % 5),
      customer360Synced: Math.min(validated, 412 + (batchSeq % 29)),
      fraudFeatureStorePushed: validated,
      totalValueInr: validated * 4680 + batchSeq * 12500,
      p95EndToEndSec: Number((2.6 + (batchSeq % 7) * 0.14).toFixed(2)),
    },
    injectedDlqEvents,
  };
}
