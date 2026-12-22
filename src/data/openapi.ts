import type { OpenApiEndpoint } from '../types/blueprint';

export const OPENAPI_ENDPOINTS: OpenApiEndpoint[] = [
  {
    id: 'ep-get-customers',
    method: 'GET',
    path: '/api/v1/customers',
    operationId: 'listCustomers',
    tag: 'Customers',
    release: 'R2',
    summary: 'List golden-record Customer 360 profiles',
    description: 'Returns a cursor-paginated directory of deduplicated customer profiles filtered by branch, KYC risk band, or behavioral segment. Masked PII is applied dynamically based on caller RBAC role.',
    slaTarget: 'p95 <= 500ms',
    rbacScopes: ['customers:read'],
    pagination: 'Cursor',
    idempotencyRequired: false,
    rateLimit: '120 req/min per token',
    parameters: [
      { name: 'branch_id', location: 'query', type: 'string', required: false, description: 'Filter by home branch code', example: 'BRN-MUM-0042' },
      { name: 'segment_code', location: 'query', type: 'string', required: false, description: 'Gold behavioral cohort filter', example: 'AFFLUENT_SALARIED' },
      { name: 'kyc_risk_band', location: 'query', type: 'string', required: false, description: 'LOW | MEDIUM | HIGH', example: 'MEDIUM' },
      { name: 'cursor', location: 'query', type: 'string', required: false, description: 'Opaque cursor token for next page', example: 'eyJpZCI6IkNVU1QtMTAwMiJ9' },
      { name: 'limit', location: 'query', type: 'integer', required: false, description: 'Page size (default 25, max 100)', example: '25' },
    ],
    responseSchemaName: 'CustomerPageResponse',
    responses: [
      {
        status: 200,
        description: 'Paginated customer summary list',
        exampleJson: `{
  "data": [
    {
      "customer_id": "CUST-8F92A41C0029",
      "full_name_masked": "A**** S*****",
      "customer_type": "INDIVIDUAL",
      "kyc_status": "VERIFIED",
      "kyc_risk_band": "LOW",
      "segment_code": "AFFLUENT_SALARIED",
      "home_branch_id": "BRN-MUM-0042",
      "active_accounts_count": 2,
      "relationship_value_inr": 1482500.00
    }
  ],
  "pagination": { "next_cursor": "eyJpZCI6IkNVU1QtMTAwMyJ9", "limit": 25, "has_more": true }
}`,
      },
      { status: 403, description: 'Missing customers:read scope or branch RLS denial', exampleJson: '{ "error": "FORBIDDEN", "message": "Branch access denied by RLS policy" }' },
    ],
    auditLogged: true,
    dpdpNotes: 'Returns masked name only; raw PAN and full Aadhaar are never exposed via list endpoints.',
  },
  {
    id: 'ep-get-customer-by-id',
    method: 'GET',
    path: '/api/v1/customers/{id}',
    operationId: 'getCustomerById',
    tag: 'Customers',
    release: 'R2',
    summary: 'Retrieve consolidated Customer 360 record',
    description: 'Fetches a single customer golden record joined with linked accounts, tokenized card metadata, active loans, KYC state, and DPDP consent reference.',
    slaTarget: 'p95 <= 500ms',
    rbacScopes: ['customers:read'],
    pagination: 'None',
    idempotencyRequired: false,
    rateLimit: '240 req/min per token',
    parameters: [
      { name: 'id', location: 'path', type: 'string', required: true, description: 'Canonical customer_id', example: 'CUST-8F92A41C0029' },
      { name: 'include', location: 'query', type: 'string', required: false, description: 'Comma-separated sub-resources: accounts,cards,loans', example: 'accounts,cards,loans' },
    ],
    responseSchemaName: 'CustomerDetailResponse',
    responses: [
      {
        status: 200,
        description: 'Full Customer 360 record with tokenized identifiers',
        exampleJson: `{
  "customer_id": "CUST-8F92A41C0029",
  "cbs_cif_token": "tok_cif_7d91ab44e2",
  "aadhaar_last4": "4821",
  "full_name_masked": "A**** S*****",
  "kyc_status": "VERIFIED",
  "kyc_risk_band": "LOW",
  "dpdp_consent_ref": "CNS-2026-991042",
  "accounts": [
    { "account_id": "ACC-2026-88410293", "product_type": "SAVINGS", "current_balance": 245810.50, "currency": "INR" }
  ],
  "cards": [
    { "card_id": "CRD-88410-991A", "card_last4": "7391", "card_type": "CREDIT", "network": "RUPAY", "card_status": "ACTIVE" }
  ],
  "loans": [
    { "loan_id": "LN-HL-2024-110294", "product_code": "HOME_LOAN", "asset_classification": "STANDARD", "dpd_days": 0 }
  ]
}`,
      },
      { status: 404, description: 'Customer not found', exampleJson: '{ "error": "NOT_FOUND", "message": "No active golden record for provided id" }' },
    ],
    auditLogged: true,
    dpdpNotes: 'Every read writes an immutable Audit_Log entry with actor_id, trace_id, and purpose code.',
  },
  {
    id: 'ep-get-transactions',
    method: 'GET',
    path: '/api/v1/transactions',
    operationId: 'listTransactions',
    tag: 'Transactions',
    release: 'R1',
    summary: 'Query canonical 15-field transaction ledger',
    description: 'Cursor-paginated historical and near-real-time transaction query backed by partitioned Silver store. Requires bounded date range (max 90 days per call) to protect query SLAs.',
    slaTarget: 'p95 <= 500ms',
    rbacScopes: ['txns:read'],
    pagination: 'Cursor',
    idempotencyRequired: false,
    rateLimit: '180 req/min per token',
    parameters: [
      { name: 'account_id', location: 'query', type: 'string', required: false, description: 'Filter by account identifier', example: 'ACC-2026-88410293' },
      { name: 'customer_id', location: 'query', type: 'string', required: false, description: 'Filter by golden customer_id', example: 'CUST-8F92A41C0029' },
      { name: 'channel', location: 'query', type: 'string', required: false, description: 'UPI | IMPS | NEFT | RTGS | POS | ATM | CARD_ONLINE', example: 'UPI' },
      { name: 'from_ts', location: 'query', type: 'string', required: true, description: 'ISO-8601 start timestamp', example: '2026-12-15T00:00:00Z' },
      { name: 'to_ts', location: 'query', type: 'string', required: true, description: 'ISO-8601 end timestamp (<= 90d window)', example: '2026-12-22T23:59:59Z' },
      { name: 'cursor', location: 'query', type: 'string', required: false, description: 'Pagination cursor', example: 'eyJ0cyI6IjIwMjYtMTItMjJUMDk6MDA6MDBaIn0=' },
    ],
    responseSchemaName: 'TransactionPageResponse',
    responses: [
      {
        status: 200,
        description: 'Paginated transaction events',
        exampleJson: `{
  "data": [
    {
      "transaction_id": "TXN-20261222-UPI-99401822",
      "customer_id": "CUST-8F92A41C0029",
      "account_id": "ACC-2026-88410293",
      "amount": 48500.00,
      "currency": "INR",
      "transaction_type": "DEBIT",
      "channel": "UPI",
      "transaction_timestamp": "2026-12-22T09:14:22.418Z",
      "merchant_id": "MRC-IND-881204",
      "beneficiary_id": "tok_ben_1c4f92a07b",
      "device_id": "dev_sha_a4d19c7f20",
      "location_id": "IN-MH-BOM-400051",
      "transaction_status": "SETTLED",
      "source_system": "UPI_SWITCH",
      "ingestion_timestamp": "2026-12-22T09:14:24.102Z"
    }
  ],
  "pagination": { "next_cursor": null, "limit": 50, "has_more": false }
}`,
      },
      { status: 400, description: 'Date range missing or exceeds 90 days', exampleJson: '{ "error": "INVALID_WINDOW", "message": "Query window must be <= 90 days" }' },
    ],
    auditLogged: true,
    dpdpNotes: 'beneficiary_id and device_id are tokenized; location_id capped at coarse geohash/PIN cluster.',
  },
  {
    id: 'ep-post-txn-events',
    method: 'POST',
    path: '/api/v1/transactions/events',
    operationId: 'ingestTransactionEvent',
    tag: 'Transactions',
    release: 'R1',
    summary: 'Ingest real-time transaction event into streaming bus',
    description: 'High-throughput idempotent ingestion endpoint accepting canonical 14-field payloads (server appends ingestion_timestamp) from CBS/Switches. Rejects any payload containing restricted keys (pin, cvv, password, otp).',
    slaTarget: 'p95 <= 5s (end-to-end Bronze commit)',
    rbacScopes: ['txns:write'],
    pagination: 'None',
    idempotencyRequired: true,
    idempotencyHeader: 'Idempotency-Key',
    rateLimit: '1,500 req/sec burst per switch principal',
    parameters: [
      { name: 'Idempotency-Key', location: 'header', type: 'string', required: true, description: 'Unique dedupe key (matches transaction_id + source_system)', example: 'UPI_SWITCH:TXN-20261222-UPI-99401822' },
      { name: 'X-Source-System', location: 'header', type: 'string', required: true, description: 'Registered mTLS producer identity', example: 'UPI_SWITCH' },
    ],
    requestSchemaName: 'TransactionEventIngestRequest',
    requestBodyJson: `{
  "transaction_id": "TXN-20261222-UPI-99401822",
  "customer_id": "CUST-8F92A41C0029",
  "account_id": "ACC-2026-88410293",
  "amount": 48500.00,
  "currency": "INR",
  "transaction_type": "DEBIT",
  "channel": "UPI",
  "transaction_timestamp": "2026-12-22T09:14:22.418Z",
  "merchant_id": "MRC-IND-881204",
  "beneficiary_id": "tok_ben_1c4f92a07b",
  "device_id": "dev_sha_a4d19c7f20",
  "location_id": "IN-MH-BOM-400051",
  "transaction_status": "SETTLED",
  "source_system": "UPI_SWITCH"
}`,
    responseSchemaName: 'TransactionIngestAck',
    responses: [
      {
        status: 202,
        description: 'Accepted and queued on Kafka transaction topic',
        exampleJson: `{
  "status": "ACCEPTED",
  "transaction_id": "TXN-20261222-UPI-99401822",
  "deduplicated": false,
  "ingestion_timestamp": "2026-12-22T09:14:24.102Z",
  "partition_offset": "birap.txns.raw-p14-9948120"
}`,
      },
      { status: 422, description: 'Schema violation or forbidden auth-secret field detected', exampleJson: '{ "error": "FORBIDDEN_FIELD", "message": "Payload rejected: restricted PCI/auth field detected" }' },
    ],
    auditLogged: true,
    dpdpNotes: 'Ingress validator strips/blocks raw PIN, CVV, OTP, or full PAN before Kafka persistence.',
  },
  {
    id: 'ep-get-fraud-alerts',
    method: 'GET',
    path: '/api/v1/fraud/alerts',
    operationId: 'listFraudAlerts',
    tag: 'Fraud',
    release: 'R1',
    summary: 'Fetch prioritized fraud alert queue',
    description: 'Returns advisory fraud alerts scored by rule/ML pipelines for human analyst triage. Supports filtering by severity band, review status, and model version.',
    slaTarget: 'p95 <= 500ms',
    rbacScopes: ['fraud:read'],
    pagination: 'Cursor',
    idempotencyRequired: false,
    rateLimit: '120 req/min per token',
    parameters: [
      { name: 'risk_tier', location: 'query', type: 'string', required: false, description: 'LOW | MEDIUM | HIGH | CRITICAL', example: 'CRITICAL' },
      { name: 'review_status', location: 'query', type: 'string', required: false, description: 'OPEN | IN_REVIEW | ESCALATED | TRUE_POSITIVE | FALSE_POSITIVE', example: 'OPEN' },
      { name: 'cursor', location: 'query', type: 'string', required: false, description: 'Cursor for next page', example: 'eyJjcmVhdGVkX2F0IjoiMjAyNi0xMi0yMlQwOToxNDoyMloifQ==' },
      { name: 'limit', location: 'query', type: 'integer', required: false, description: 'Page size (default 25, max 100)', example: '25' },
    ],
    responseSchemaName: 'FraudAlertPageResponse',
    responses: [
      {
        status: 200,
        description: 'Prioritized advisory fraud alerts',
        exampleJson: `{
  "data": [
    {
      "alert_id": "FRD-20261222-00419",
      "transaction_id": "TXN-20261222-UPI-99401822",
      "customer_id": "CUST-8F92A41C0029",
      "model_id": "MDL-FRD-XGB-014",
      "risk_score": 0.9142,
      "risk_tier": "CRITICAL",
      "triggered_rules": ["VEL_1H_SPIKE", "NEW_DEVICE_HIGH_AMT"],
      "review_status": "OPEN",
      "advisory_only": true,
      "scoring_latency_ms": 312
    }
  ],
  "pagination": { "next_cursor": null, "limit": 25, "has_more": false }
}`,
      },
    ],
    auditLogged: true,
    dpdpNotes: 'Out-of-scope guardrail: no endpoint action auto-freezes accounts or blocks settlement.',
  },
  {
    id: 'ep-post-fraud-score',
    method: 'POST',
    path: '/api/v1/fraud/score',
    operationId: 'scoreTransactionFraud',
    tag: 'Fraud',
    release: 'R1',
    summary: 'Compute real-time advisory fraud risk score',
    description: 'Synchronously enriches a transaction event with Redis/Feast velocity features (5m/1h/24h), evaluates active rules and the champion MLflow fraud model, and returns a normalized risk score with reason codes. Never blocks payments or freezes accounts.',
    slaTarget: 'p95 <= 2s',
    rbacScopes: ['fraud:score'],
    pagination: 'None',
    idempotencyRequired: true,
    idempotencyHeader: 'Idempotency-Key',
    rateLimit: '1,500 req/sec peak capacity',
    parameters: [
      { name: 'Idempotency-Key', location: 'header', type: 'string', required: true, description: 'Transaction correlation key preventing duplicate alert writes', example: 'SCORE-TXN-20261222-UPI-99401822' },
    ],
    requestSchemaName: 'FraudScoreRequest',
    requestBodyJson: `{
  "transaction_id": "TXN-20261222-UPI-99401822",
  "customer_id": "CUST-8F92A41C0029",
  "account_id": "ACC-2026-88410293",
  "amount": 48500.00,
  "currency": "INR",
  "channel": "UPI",
  "device_id": "dev_sha_a4d19c7f20",
  "beneficiary_id": "tok_ben_1c4f92a07b",
  "location_id": "IN-MH-BOM-400051",
  "transaction_timestamp": "2026-12-22T09:14:22.418Z"
}`,
    responseSchemaName: 'FraudScoreResponse',
    responses: [
      {
        status: 200,
        description: 'Advisory fraud score with reason codes',
        exampleJson: `{
  "transaction_id": "TXN-20261222-UPI-99401822",
  "model_id": "MDL-FRD-XGB-014",
  "risk_score": 0.9142,
  "risk_tier": "CRITICAL",
  "recommended_action": "QUEUE_ANALYST_REVIEW",
  "auto_block_executed": false,
  "triggered_rules": ["VEL_1H_SPIKE", "NEW_DEVICE_HIGH_AMT"],
  "alert_id": "FRD-20261222-00419",
  "scoring_latency_ms": 312
}`,
      },
    ],
    auditLogged: true,
    dpdpNotes: 'Only tokenized identifiers enter feature store; zero raw credentials accepted.',
  },
  {
    id: 'ep-get-credit-risk',
    method: 'GET',
    path: '/api/v1/credit-risk/{id}',
    operationId: 'getCustomerCreditRisk',
    tag: 'Credit Risk',
    release: 'R2',
    summary: 'Retrieve borrower credit risk & EWS profile',
    description: 'Returns decision-support credit exposure metrics including DPD history, IRAC asset classification, PD/LGD/EAD bands, and top SHAP risk drivers. Does not auto-approve or auto-reject loans.',
    slaTarget: 'p95 <= 500ms',
    rbacScopes: ['credit:read'],
    pagination: 'None',
    idempotencyRequired: false,
    rateLimit: '120 req/min per token',
    parameters: [
      { name: 'id', location: 'path', type: 'string', required: true, description: 'Canonical customer_id', example: 'CUST-8F92A41C0029' },
      { name: 'as_of_date', location: 'query', type: 'string', required: false, description: 'Historical snapshot date (YYYY-MM-DD)', example: '2026-12-21' },
    ],
    responseSchemaName: 'CreditRiskProfileResponse',
    responses: [
      {
        status: 200,
        description: 'Credit risk exposure and model attribution summary',
        exampleJson: `{
  "customer_id": "CUST-8F92A41C0029",
  "as_of_date": "2026-12-21",
  "total_exposure_inr": 3821450.25,
  "max_dpd_days": 0,
  "asset_classification": "STANDARD",
  "pd_12m": 0.0184,
  "lgd_pct": 0.22,
  "risk_grade": "CR-2",
  "decision_support_only": true,
  "model_id": "MDL-CRD-LGB-009",
  "top_drivers": [
    { "feature": "salary_credit_regularity_12m", "impact": -0.34 },
    { "feature": "emi_to_income_ratio", "impact": 0.12 }
  ]
}`,
      },
    ],
    auditLogged: true,
    dpdpNotes: 'Explainability drivers exposed for RBI Fair Practices Code credit officer review.',
  },
  {
    id: 'ep-get-aml-cases',
    method: 'GET',
    path: '/api/v1/aml/cases',
    operationId: 'listAmlCases',
    tag: 'AML',
    release: 'R3',
    summary: 'List PMLA / AML investigation cases',
    description: 'Provides cursor-paginated access to AML monitoring cases generated by structuring, dormant-spike, and layering scenarios with linked FIU-IND filing classification.',
    slaTarget: 'p95 <= 500ms',
    rbacScopes: ['aml:read'],
    pagination: 'Cursor',
    idempotencyRequired: false,
    rateLimit: '60 req/min per token',
    parameters: [
      { name: 'case_status', location: 'query', type: 'string', required: false, description: 'OPEN | INVESTIGATING | FIU_READY | FILED | CLOSED_NO_ACTION', example: 'INVESTIGATING' },
      { name: 'filing_type', location: 'query', type: 'string', required: false, description: 'STR | CTR | NTR | CCR', example: 'STR' },
      { name: 'severity', location: 'query', type: 'string', required: false, description: 'LOW | MEDIUM | HIGH | CRITICAL', example: 'HIGH' },
      { name: 'cursor', location: 'query', type: 'string', required: false, description: 'Pagination cursor', example: '' },
    ],
    responseSchemaName: 'AmlCasePageResponse',
    responses: [
      {
        status: 200,
        description: 'AML case queue records',
        exampleJson: `{
  "data": [
    {
      "case_id": "AML-2026-00814",
      "customer_id": "CUST-4B19D22A8810",
      "scenario_code": "PMLA_STRUCTURING_10L",
      "filing_type": "STR",
      "severity": "HIGH",
      "aggregate_amount": 1985000.00,
      "case_status": "INVESTIGATING",
      "assigned_officer": "usr_aml_po_04",
      "opened_at": "2026-12-20T06:30:00Z"
    }
  ],
  "pagination": { "next_cursor": null, "limit": 25, "has_more": false }
}`,
      },
    ],
    auditLogged: true,
    dpdpNotes: 'Restricted to aml_compliance_officer role; STR tipping-off controls strictly enforced.',
  },
  {
    id: 'ep-post-recon-run',
    method: 'POST',
    path: '/api/v1/reconciliation/run',
    operationId: 'triggerReconciliationRun',
    tag: 'Reconciliation',
    release: 'R2',
    summary: 'Trigger idempotent multi-rail reconciliation batch',
    description: 'Schedules or executes a 2-way/3-way CBS-vs-Switch reconciliation job for a given payment rail and business date.',
    slaTarget: 'p95 <= 500ms (async job dispatch)',
    rbacScopes: ['recon:run'],
    pagination: 'None',
    idempotencyRequired: true,
    idempotencyHeader: 'Idempotency-Key',
    rateLimit: '20 req/min per token',
    parameters: [
      { name: 'Idempotency-Key', location: 'header', type: 'string', required: true, description: 'Prevents duplicate batch runs for same rail/date', example: 'RECON-UPI-2026-12-21-V1' },
    ],
    requestSchemaName: 'ReconciliationRunRequest',
    requestBodyJson: `{
  "rail": "UPI",
  "business_date": "2026-12-21",
  "cycle": "T1_FINAL",
  "tolerance_inr": 0.00
}`,
    responseSchemaName: 'ReconciliationRunAck',
    responses: [
      {
        status: 202,
        description: 'Reconciliation job queued for execution',
        exampleJson: `{
  "run_id": "RUN-20261222-UPI-T1",
  "rail": "UPI",
  "business_date": "2026-12-21",
  "status": "QUEUED",
  "submitted_at": "2026-12-22T06:00:12Z"
}`,
      },
      { status: 409, description: 'Active run already exists for rail and date', exampleJson: '{ "error": "CONFLICT", "message": "Matching Idempotency-Key run is already running" }' },
    ],
    auditLogged: true,
    dpdpNotes: 'Operates on ledger aggregates and UTR references; no PII processed.',
  },
  {
    id: 'ep-get-recon-results',
    method: 'GET',
    path: '/api/v1/reconciliation/results',
    operationId: 'listReconciliationResults',
    tag: 'Reconciliation',
    release: 'R2',
    summary: 'Fetch reconciliation summary and break items',
    description: 'Returns match-rate summaries and cursor-paginated exception breaks (MISSING_CBS, MISSING_SWITCH, AMOUNT_MISMATCH, TIMING_BREAK) for finance operations.',
    slaTarget: 'p95 <= 500ms',
    rbacScopes: ['recon:read'],
    pagination: 'Cursor',
    idempotencyRequired: false,
    rateLimit: '120 req/min per token',
    parameters: [
      { name: 'run_id', location: 'query', type: 'string', required: false, description: 'Filter by reconciliation run_id', example: 'RUN-20261222-UPI-T1' },
      { name: 'rail', location: 'query', type: 'string', required: false, description: 'UPI | IMPS | NEFT | RTGS | CARD_POS | ATM', example: 'UPI' },
      { name: 'match_status', location: 'query', type: 'string', required: false, description: 'Filter break status', example: 'AMOUNT_MISMATCH' },
      { name: 'business_date', location: 'query', type: 'string', required: false, description: 'YYYY-MM-DD', example: '2026-12-21' },
    ],
    responseSchemaName: 'ReconciliationResultPageResponse',
    responses: [
      {
        status: 200,
        description: 'Reconciliation summary and exception rows',
        exampleJson: `{
  "summary": {
    "rail": "UPI",
    "business_date": "2026-12-21",
    "total_events": 6420110,
    "matched_count": 6401820,
    "match_rate_pct": 99.72,
    "total_variance_inr": 14820.50
  },
  "data": [
    {
      "recon_record_id": "REC-UPI-20261221-00918",
      "transaction_id": "TXN-20261221-UPI-4410982",
      "cbs_amount": 1500.00,
      "switch_amount": 1450.00,
      "variance_amount": 50.00,
      "match_status": "AMOUNT_MISMATCH"
    }
  ],
  "pagination": { "next_cursor": null, "limit": 50, "has_more": false }
}`,
      },
    ],
    auditLogged: true,
    dpdpNotes: 'Account numbers omitted; referenced strictly via transaction_id and recon_record_id.',
  },
  {
    id: 'ep-get-data-quality',
    method: 'GET',
    path: '/api/v1/data-quality',
    operationId: 'getDataQualityMetrics',
    tag: 'Governance',
    release: 'R1',
    summary: 'Inspect Lakehouse data quality scorecards',
    description: 'Reports contract-driven DQ pass rates (completeness, validity, uniqueness, freshness) across Bronze, Silver, and Gold datasets plus quarantined record counts.',
    slaTarget: 'p95 <= 500ms',
    rbacScopes: ['dq:read'],
    pagination: 'Offset',
    idempotencyRequired: false,
    rateLimit: '60 req/min per token',
    parameters: [
      { name: 'layer', location: 'query', type: 'string', required: false, description: 'Bronze | Silver | Gold', example: 'Silver' },
      { name: 'table_name', location: 'query', type: 'string', required: false, description: 'Specific Delta table filter', example: 'silver.fact_transaction' },
      { name: 'page', location: 'query', type: 'integer', required: false, description: '1-indexed offset page', example: '1' },
      { name: 'page_size', location: 'query', type: 'integer', required: false, description: 'Items per page', example: '25' },
    ],
    responseSchemaName: 'DataQualityPageResponse',
    responses: [
      {
        status: 200,
        description: 'DQ rule scores and quarantine metrics',
        exampleJson: `{
  "data": [
    {
      "table_name": "silver.fact_transaction",
      "layer": "Silver",
      "completeness_pct": 99.98,
      "validity_pct": 99.91,
      "uniqueness_pct": 100.00,
      "freshness_lag_sec": 3.4,
      "quarantined_rows_24h": 8912,
      "contract_status": "PASS"
    }
  ],
  "pagination": { "page": 1, "page_size": 25, "total": 12 }
}`,
      },
    ],
    auditLogged: false,
    dpdpNotes: 'Exposes aggregate table metadata only; zero customer records returned.',
  },
  {
    id: 'ep-get-pipelines-status',
    method: 'GET',
    path: '/api/v1/pipelines/status',
    operationId: 'getPipelinesStatus',
    tag: 'Governance',
    release: 'R1',
    summary: 'Inspect ingestion & ETL pipeline health',
    description: 'Returns operational state, consumer lag, throughput (TPS), last successful watermark, and OpenLineage run reference for streaming and batch Lakehouse jobs.',
    slaTarget: 'p95 <= 500ms',
    rbacScopes: ['pipelines:read'],
    pagination: 'Offset',
    idempotencyRequired: false,
    rateLimit: '60 req/min per token',
    parameters: [
      { name: 'pipeline_type', location: 'query', type: 'string', required: false, description: 'STREAMING | BATCH | RECON | ML_FEATURE', example: 'STREAMING' },
      { name: 'status', location: 'query', type: 'string', required: false, description: 'HEALTHY | DEGRADED | FAILED', example: 'HEALTHY' },
    ],
    responseSchemaName: 'PipelineStatusResponse',
    responses: [
      {
        status: 200,
        description: 'Pipeline health and SLA lag telemetry',
        exampleJson: `{
  "data": [
    {
      "pipeline_id": "pipe-txn-kafka-bronze",
      "pipeline_type": "STREAMING",
      "status": "HEALTHY",
      "throughput_tps": 842,
      "p95_lag_sec": 2.8,
      "last_watermark_ts": "2026-12-22T09:18:01Z",
      "openlineage_run_id": "ol-9c1208b1-442e"
    }
  ],
  "pagination": { "page": 1, "page_size": 25, "total": 18 }
}`,
      },
    ],
    auditLogged: false,
    dpdpNotes: 'Metadata-only operational view.',
  },
  {
    id: 'ep-get-models',
    method: 'GET',
    path: '/api/v1/models',
    operationId: 'listRegisteredModels',
    tag: 'MLOps',
    release: 'R3',
    summary: 'List MLflow-registered risk & analytics models',
    description: 'Exposes governed model metadata synced from MLflow including version, domain, validation metrics (AUC-ROC), PSI drift score, stage, and Model Risk Committee approval.',
    slaTarget: 'p95 <= 500ms',
    rbacScopes: ['models:read'],
    pagination: 'Offset',
    idempotencyRequired: false,
    rateLimit: '60 req/min per token',
    parameters: [
      { name: 'model_domain', location: 'query', type: 'string', required: false, description: 'FRAUD | CREDIT_RISK | AML | SEGMENTATION', example: 'FRAUD' },
      { name: 'lifecycle_stage', location: 'query', type: 'string', required: false, description: 'STAGING | CHALLENGER | PRODUCTION | ARCHIVED', example: 'PRODUCTION' },
    ],
    responseSchemaName: 'ModelRegistryListResponse',
    responses: [
      {
        status: 200,
        description: 'Registered models and drift telemetry',
        exampleJson: `{
  "data": [
    {
      "model_id": "MDL-FRD-XGB-014",
      "model_name": "upi_realtime_fraud_xgb",
      "model_domain": "FRAUD",
      "version": "1.14.0",
      "lifecycle_stage": "PRODUCTION",
      "auc_roc": 0.9412,
      "psi_drift": 0.0620,
      "approved_by": "usr_mrm_head_01",
      "promoted_at": "2026-11-18T11:20:00Z"
    }
  ],
  "pagination": { "page": 1, "page_size": 25, "total": 14 }
}`,
      },
    ],
    auditLogged: false,
    dpdpNotes: 'Read-only metadata contract; model promotion requires segregated MRM sign-off.',
  },
];
