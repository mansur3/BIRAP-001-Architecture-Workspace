-- =========================================================================
-- BIRAP-001: Banking Intelligence & Risk Analytics Platform (v1.0)
-- Complete Database (PostgreSQL) & Lakehouse (Delta Lake) DDL Bundle
-- Entities: 12 | Residency: India (ap-south-1)
-- Guardrail: Zero raw PIN, CVV, OTP, or password columns permitted
-- =========================================================================

CREATE SCHEMA IF NOT EXISTS birap_silver;
CREATE SCHEMA IF NOT EXISTS birap_gold;
CREATE SCHEMA IF NOT EXISTS birap_control;

-- -------------------------------------------------------------------------
-- Entity: Customer (silver.dim_customer) | Layer: Silver
-- Volume: 5,000,000 active · ~12M SCD2 rows | Retention: Active + 5 yrs post-closure (RBI KYC MD)
-- -------------------------------------------------------------------------
-- [PostgreSQL Physical DDL]
CREATE TABLE birap_silver.dim_customer (
  customer_id       VARCHAR(36)  PRIMARY KEY,
  cbs_cif_token     VARCHAR(64)  NOT NULL UNIQUE,
  pan_token         VARCHAR(64),
  aadhaar_last4     CHAR(4)      CHECK (aadhaar_last4 ~ '^[0-9]{4}$'),
  full_name_masked  VARCHAR(160) NOT NULL,
  customer_type     VARCHAR(24)  NOT NULL CHECK (customer_type IN ('INDIVIDUAL','SME','CORPORATE','NRI')),
  kyc_status        VARCHAR(24)  NOT NULL CHECK (kyc_status IN ('VERIFIED','DUE_REFRESH','OVERDUE','PENDING')),
  kyc_risk_band     VARCHAR(16)  NOT NULL CHECK (kyc_risk_band IN ('LOW','MEDIUM','HIGH')),
  segment_code      VARCHAR(32)  NOT NULL,
  home_branch_id    VARCHAR(16)  NOT NULL REFERENCES birap_silver.dim_branch(branch_id),
  dpdp_consent_ref  VARCHAR(64)  NOT NULL,
  effective_from    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  effective_to      TIMESTAMPTZ,
  is_current        BOOLEAN      NOT NULL DEFAULT TRUE
);
CREATE INDEX idx_dim_customer_branch ON birap_silver.dim_customer(home_branch_id, segment_code) WHERE is_current = TRUE;

-- [Delta Lake Spark SQL DDL]
CREATE TABLE IF NOT EXISTS silver.dim_customer (
  customer_id       STRING    NOT NULL,
  cbs_cif_token     STRING    NOT NULL,
  pan_token         STRING,
  aadhaar_last4     STRING,
  full_name_masked  STRING    NOT NULL,
  customer_type     STRING    NOT NULL,
  kyc_status        STRING    NOT NULL,
  kyc_risk_band     STRING    NOT NULL,
  segment_code      STRING    NOT NULL,
  home_branch_id    STRING    NOT NULL,
  dpdp_consent_ref  STRING    NOT NULL,
  effective_from    TIMESTAMP NOT NULL,
  effective_to      TIMESTAMP,
  is_current        BOOLEAN   NOT NULL
)
USING DELTA
CLUSTER BY (home_branch_id, segment_code)
TBLPROPERTIES (
  'delta.enableChangeDataFeed' = 'true',
  'delta.deletedFileRetentionDuration' = 'interval 30 days',
  'birap.compliance.dpdp' = 'pii_masked',
  'birap.layer' = 'silver'
);

-- -------------------------------------------------------------------------
-- Entity: Account (silver.dim_account) | Layer: Silver
-- Volume: 8,000,000 active accounts | Retention: Active + 8 yrs post-closure
-- -------------------------------------------------------------------------
-- [PostgreSQL Physical DDL]
CREATE TABLE birap_silver.dim_account (
  account_id            VARCHAR(36)    PRIMARY KEY,
  customer_id           VARCHAR(36)    NOT NULL REFERENCES birap_silver.dim_customer(customer_id),
  branch_id             VARCHAR(16)    NOT NULL REFERENCES birap_silver.dim_branch(branch_id),
  account_number_masked VARCHAR(24)    NOT NULL,
  product_type          VARCHAR(24)    NOT NULL CHECK (product_type IN ('SAVINGS','CURRENT','TERM_DEPOSIT','OVERDRAFT')),
  currency              CHAR(3)        NOT NULL DEFAULT 'INR',
  current_balance       DECIMAL(18,2)  NOT NULL,
  account_status        VARCHAR(20)    NOT NULL CHECK (account_status IN ('ACTIVE','DORMANT','INACTIVE','CLOSED')),
  opened_date           DATE           NOT NULL,
  updated_at            TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_dim_account_cust ON birap_silver.dim_account(customer_id);

-- [Delta Lake Spark SQL DDL]
CREATE TABLE IF NOT EXISTS silver.dim_account (
  account_id            STRING        NOT NULL,
  customer_id           STRING        NOT NULL,
  branch_id             STRING        NOT NULL,
  account_number_masked STRING        NOT NULL,
  product_type          STRING        NOT NULL,
  currency              STRING        NOT NULL,
  current_balance       DECIMAL(18,2) NOT NULL,
  account_status        STRING        NOT NULL,
  opened_date           DATE          NOT NULL,
  updated_at            TIMESTAMP     NOT NULL
)
USING DELTA
CLUSTER BY (branch_id, product_type)
TBLPROPERTIES (
  'delta.enableChangeDataFeed' = 'true',
  'birap.layer' = 'silver'
);

-- -------------------------------------------------------------------------
-- Entity: Transaction (silver.fact_transaction) | Layer: Silver
-- Volume: 10,000,000 rows/day (~3.65B rows/year) | Retention: Hot 180 days · Warm 2 yrs · Statutory Archive 10 yrs (PMLA)
-- -------------------------------------------------------------------------
-- [PostgreSQL Physical DDL]
CREATE TABLE birap_silver.fact_transaction (
  transaction_id        VARCHAR(64)    NOT NULL,
  customer_id           VARCHAR(36)    NOT NULL,
  account_id            VARCHAR(36)    NOT NULL,
  amount                DECIMAL(18,2)  NOT NULL CHECK (amount > 0),
  currency              CHAR(3)        NOT NULL DEFAULT 'INR' CHECK (currency ~ '^[A-Z]{3}$'),
  transaction_type      VARCHAR(24)    NOT NULL CHECK (transaction_type IN ('DEBIT','CREDIT','TRANSFER','REVERSAL','FEE')),
  channel               VARCHAR(24)    NOT NULL CHECK (channel IN ('UPI','IMPS','NEFT','RTGS','POS','ATM','CARD_ONLINE','BRANCH','NETBANKING')),
  transaction_timestamp TIMESTAMPTZ    NOT NULL,
  merchant_id           VARCHAR(64),
  beneficiary_id        VARCHAR(64),
  device_id             VARCHAR(64),
  location_id           VARCHAR(64),
  transaction_status    VARCHAR(20)    NOT NULL CHECK (transaction_status IN ('INITIATED','AUTHORIZED','SETTLED','FAILED','REVERSED')),
  source_system         VARCHAR(32)    NOT NULL CHECK (source_system IN ('CBS_FINACLE','UPI_SWITCH','IMPS_SWITCH','CARD_CMS','LOS','PORTAL')),
  ingestion_timestamp   TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  PRIMARY KEY (transaction_id, transaction_timestamp)
) PARTITION BY RANGE (transaction_timestamp);

CREATE INDEX idx_fact_txn_cust_ts ON birap_silver.fact_transaction(customer_id, transaction_timestamp DESC);
CREATE INDEX idx_fact_txn_acct_ch ON birap_silver.fact_transaction(account_id, channel);

-- [Delta Lake Spark SQL DDL]
CREATE TABLE IF NOT EXISTS silver.fact_transaction (
  transaction_id        STRING        NOT NULL,
  customer_id           STRING        NOT NULL,
  account_id            STRING        NOT NULL,
  amount                DECIMAL(18,2) NOT NULL,
  currency              STRING        NOT NULL,
  transaction_type      STRING        NOT NULL,
  channel               STRING        NOT NULL,
  transaction_timestamp TIMESTAMP     NOT NULL,
  merchant_id           STRING,
  beneficiary_id        STRING,
  device_id             STRING,
  location_id           STRING,
  transaction_status    STRING        NOT NULL,
  source_system         STRING        NOT NULL,
  ingestion_timestamp   TIMESTAMP     NOT NULL,
  event_date            DATE GENERATED ALWAYS AS (CAST(transaction_timestamp AS DATE))
)
USING DELTA
PARTITIONED BY (event_date)
CLUSTER BY (account_id, channel, customer_id)
TBLPROPERTIES (
  'delta.autoOptimize.optimizeWrite' = 'true',
  'delta.autoOptimize.autoCompact' = 'true',
  'delta.constraints.positiveAmount' = 'amount > 0',
  'delta.constraints.noAuthSecrets' = 'true',
  'birap.compliance.pmla_retention' = '10y',
  'birap.layer' = 'silver'
);

-- -------------------------------------------------------------------------
-- Entity: Loan (silver.dim_loan) | Layer: Silver
-- Volume: 1,800,000 active/closed facilities | Retention: Life of loan + 8 yrs
-- -------------------------------------------------------------------------
-- [PostgreSQL Physical DDL]
CREATE TABLE birap_silver.dim_loan (
  loan_id               VARCHAR(36)    PRIMARY KEY,
  customer_id           VARCHAR(36)    NOT NULL REFERENCES birap_silver.dim_customer(customer_id),
  branch_id             VARCHAR(16)    NOT NULL REFERENCES birap_silver.dim_branch(branch_id),
  product_code          VARCHAR(32)    NOT NULL,
  sanctioned_amount     DECIMAL(18,2)  NOT NULL CHECK (sanctioned_amount > 0),
  outstanding_principal DECIMAL(18,2)  NOT NULL CHECK (outstanding_principal >= 0),
  dpd_days              INTEGER        NOT NULL DEFAULT 0 CHECK (dpd_days >= 0),
  asset_classification  VARCHAR(16)    NOT NULL CHECK (asset_classification IN ('STANDARD','SMA_0','SMA_1','SMA_2','NPA')),
  interest_rate_pct     DECIMAL(6,3)   NOT NULL,
  snapshot_date         DATE           NOT NULL
);

-- [Delta Lake Spark SQL DDL]
CREATE TABLE IF NOT EXISTS silver.dim_loan (
  loan_id               STRING        NOT NULL,
  customer_id           STRING        NOT NULL,
  branch_id             STRING        NOT NULL,
  product_code          STRING        NOT NULL,
  sanctioned_amount     DECIMAL(18,2) NOT NULL,
  outstanding_principal DECIMAL(18,2) NOT NULL,
  dpd_days              INT           NOT NULL,
  asset_classification  STRING        NOT NULL,
  interest_rate_pct     DECIMAL(6,3)  NOT NULL,
  snapshot_date         DATE          NOT NULL
)
USING DELTA
CLUSTER BY (product_code, asset_classification, branch_id)
TBLPROPERTIES ('birap.layer' = 'silver');

-- -------------------------------------------------------------------------
-- Entity: Repayment (silver.fact_repayment) | Layer: Silver
-- Volume: 2,200,000 rows/month | Retention: 7 yrs post-loan maturity
-- -------------------------------------------------------------------------
-- [PostgreSQL Physical DDL]
CREATE TABLE birap_silver.fact_repayment (
  repayment_id    VARCHAR(40)    NOT NULL,
  loan_id         VARCHAR(36)    NOT NULL REFERENCES birap_silver.dim_loan(loan_id),
  due_date        DATE           NOT NULL,
  paid_date       DATE,
  amount_due      DECIMAL(18,2)  NOT NULL CHECK (amount_due > 0),
  amount_paid     DECIMAL(18,2)  NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  payment_status  VARCHAR(20)    NOT NULL CHECK (payment_status IN ('PAID','PARTIAL','OVERDUE','BOUNCED')),
  PRIMARY KEY (repayment_id, due_date)
) PARTITION BY RANGE (due_date);

-- [Delta Lake Spark SQL DDL]
CREATE TABLE IF NOT EXISTS silver.fact_repayment (
  repayment_id    STRING        NOT NULL,
  loan_id         STRING        NOT NULL,
  due_date        DATE          NOT NULL,
  paid_date       DATE,
  amount_due      DECIMAL(18,2) NOT NULL,
  amount_paid     DECIMAL(18,2) NOT NULL,
  payment_status  STRING        NOT NULL
)
USING DELTA
PARTITIONED BY (due_date)
CLUSTER BY (loan_id, payment_status)
TBLPROPERTIES ('birap.layer' = 'silver');

-- -------------------------------------------------------------------------
-- Entity: Card (silver.dim_card) | Layer: Silver
-- Volume: 4,200,000 issued cards | Retention: Active + 5 yrs post-expiry
-- -------------------------------------------------------------------------
-- [PostgreSQL Physical DDL]
CREATE TABLE birap_silver.dim_card (
  card_id       VARCHAR(36)    PRIMARY KEY,
  customer_id   VARCHAR(36)    NOT NULL REFERENCES birap_silver.dim_customer(customer_id),
  account_id    VARCHAR(36)    REFERENCES birap_silver.dim_account(account_id),
  card_token    VARCHAR(64)    NOT NULL UNIQUE,
  card_last4    CHAR(4)        NOT NULL CHECK (card_last4 ~ '^[0-9]{4}$'),
  card_type     VARCHAR(16)    NOT NULL CHECK (card_type IN ('DEBIT','CREDIT','PREPAID')),
  network       VARCHAR(16)    NOT NULL CHECK (network IN ('RUPAY','VISA','MASTERCARD')),
  credit_limit  DECIMAL(18,2),
  card_status   VARCHAR(20)    NOT NULL CHECK (card_status IN ('ACTIVE','LOCKED','EXPIRED','CLOSED'))
);

-- [Delta Lake Spark SQL DDL]
CREATE TABLE IF NOT EXISTS silver.dim_card (
  card_id       STRING        NOT NULL,
  customer_id   STRING        NOT NULL,
  account_id    STRING,
  card_token    STRING        NOT NULL,
  card_last4    STRING        NOT NULL,
  card_type     STRING        NOT NULL,
  network       STRING        NOT NULL,
  credit_limit  DECIMAL(18,2),
  card_status   STRING        NOT NULL
)
USING DELTA
CLUSTER BY (customer_id, card_type)
TBLPROPERTIES ('birap.compliance.pci_scope' = 'tokenized_no_cvv_pin');

-- -------------------------------------------------------------------------
-- Entity: Fraud_Alert (gold.fact_fraud_alert) | Layer: Gold
-- Volume: ~25,000 alerts/day (0.25% of txns) | Retention: 7 yrs statutory dispute & audit archive
-- -------------------------------------------------------------------------
-- [PostgreSQL Physical DDL]
CREATE TABLE birap_gold.fact_fraud_alert (
  alert_id           VARCHAR(40)   PRIMARY KEY,
  transaction_id     VARCHAR(64)   NOT NULL,
  customer_id        VARCHAR(36)   NOT NULL REFERENCES birap_silver.dim_customer(customer_id),
  model_id           VARCHAR(40)   NOT NULL REFERENCES birap_control.model_registry(model_id),
  risk_score         DECIMAL(5,4)  NOT NULL CHECK (risk_score >= 0 AND risk_score <= 1),
  risk_tier          VARCHAR(16)   NOT NULL CHECK (risk_tier IN ('LOW','MEDIUM','HIGH','CRITICAL')),
  triggered_rules    JSONB         NOT NULL,
  review_status      VARCHAR(24)   NOT NULL DEFAULT 'OPEN'
    CHECK (review_status IN ('OPEN','IN_REVIEW','TRUE_POSITIVE','FALSE_POSITIVE','ESCALATED')),
  scoring_latency_ms INTEGER       NOT NULL CHECK (scoring_latency_ms >= 0),
  created_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_fraud_alert_queue ON birap_gold.fact_fraud_alert(review_status, risk_tier, created_at DESC);

-- [Delta Lake Spark SQL DDL]
CREATE TABLE IF NOT EXISTS gold.fact_fraud_alert (
  alert_id           STRING        NOT NULL,
  transaction_id     STRING        NOT NULL,
  customer_id        STRING        NOT NULL,
  model_id           STRING        NOT NULL,
  risk_score         DECIMAL(5,4)  NOT NULL,
  risk_tier          STRING        NOT NULL,
  triggered_rules    ARRAY<STRING> NOT NULL,
  review_status      STRING        NOT NULL,
  scoring_latency_ms INT           NOT NULL,
  created_at         TIMESTAMP     NOT NULL
)
USING DELTA
CLUSTER BY (risk_tier, review_status)
TBLPROPERTIES ('birap.guardrail' = 'advisory_no_auto_block');

-- -------------------------------------------------------------------------
-- Entity: AML_Case (gold.fact_aml_case) | Layer: Gold
-- Volume: ~1,200 cases/month | Retention: Min. 10 yrs statutory PMLA archive
-- -------------------------------------------------------------------------
-- [PostgreSQL Physical DDL]
CREATE TABLE birap_gold.fact_aml_case (
  case_id          VARCHAR(40)   PRIMARY KEY,
  customer_id      VARCHAR(36)   NOT NULL REFERENCES birap_silver.dim_customer(customer_id),
  scenario_code    VARCHAR(40)   NOT NULL,
  filing_type      VARCHAR(16)   NOT NULL CHECK (filing_type IN ('STR','CTR','NTR','CCR','NONE')),
  severity         VARCHAR(16)   NOT NULL CHECK (severity IN ('LOW','MEDIUM','HIGH','CRITICAL')),
  aggregate_amount DECIMAL(18,2) NOT NULL CHECK (aggregate_amount >= 0),
  case_status      VARCHAR(24)   NOT NULL DEFAULT 'OPEN'
    CHECK (case_status IN ('OPEN','INVESTIGATING','FIU_READY','FILED','CLOSED_NO_ACTION')),
  assigned_officer VARCHAR(64),
  opened_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- [Delta Lake Spark SQL DDL]
CREATE TABLE IF NOT EXISTS gold.fact_aml_case (
  case_id          STRING        NOT NULL,
  customer_id      STRING        NOT NULL,
  scenario_code    STRING        NOT NULL,
  filing_type      STRING        NOT NULL,
  severity         STRING        NOT NULL,
  aggregate_amount DECIMAL(18,2) NOT NULL,
  case_status      STRING        NOT NULL,
  assigned_officer STRING,
  opened_at        TIMESTAMP     NOT NULL
)
USING DELTA
CLUSTER BY (case_status, severity)
TBLPROPERTIES ('birap.compliance.pmla_retention' = '10y');

-- -------------------------------------------------------------------------
-- Entity: Reconciliation (gold.fact_reconciliation) | Layer: Gold
-- Volume: ~10M matched summaries / ~30k breaks/day | Retention: 8 yrs statutory finance audit
-- -------------------------------------------------------------------------
-- [PostgreSQL Physical DDL]
CREATE TABLE birap_gold.fact_reconciliation (
  recon_record_id  VARCHAR(48)   NOT NULL,
  run_id           VARCHAR(40)   NOT NULL,
  transaction_id   VARCHAR(64)   NOT NULL,
  rail             VARCHAR(24)   NOT NULL CHECK (rail IN ('UPI','IMPS','NEFT','RTGS','CARD_POS','ATM')),
  business_date    DATE          NOT NULL,
  cbs_amount       DECIMAL(18,2),
  switch_amount    DECIMAL(18,2),
  variance_amount  DECIMAL(18,2) NOT NULL DEFAULT 0.00,
  match_status     VARCHAR(24)   NOT NULL
    CHECK (match_status IN ('MATCHED','MISSING_CBS','MISSING_SWITCH','AMOUNT_MISMATCH','TIMING_BREAK')),
  PRIMARY KEY (recon_record_id, business_date)
) PARTITION BY RANGE (business_date);

-- [Delta Lake Spark SQL DDL]
CREATE TABLE IF NOT EXISTS gold.fact_reconciliation (
  recon_record_id  STRING        NOT NULL,
  run_id           STRING        NOT NULL,
  transaction_id   STRING        NOT NULL,
  rail             STRING        NOT NULL,
  business_date    DATE          NOT NULL,
  cbs_amount       DECIMAL(18,2),
  switch_amount    DECIMAL(18,2),
  variance_amount  DECIMAL(18,2) NOT NULL,
  match_status     STRING        NOT NULL
)
USING DELTA
PARTITIONED BY (business_date)
CLUSTER BY (rail, match_status);

-- -------------------------------------------------------------------------
-- Entity: Branch (silver.dim_branch) | Layer: Silver
-- Volume: 500 branches (plus closed archive) | Retention: Permanent master history
-- -------------------------------------------------------------------------
-- [PostgreSQL Physical DDL]
CREATE TABLE birap_silver.dim_branch (
  branch_id    VARCHAR(16)  PRIMARY KEY,
  ifsc_code    CHAR(11)     NOT NULL UNIQUE CHECK (ifsc_code ~ '^[A-Z]{4}0[A-Z0-9]{6}$'),
  branch_name  VARCHAR(120) NOT NULL,
  region_zone  VARCHAR(24)  NOT NULL CHECK (region_zone IN ('NORTH','SOUTH','EAST','WEST','CENTRAL')),
  state_code   CHAR(2)      NOT NULL,
  tier_type    VARCHAR(20)  NOT NULL CHECK (tier_type IN ('METRO','URBAN','SEMI_URBAN','RURAL')),
  is_active    BOOLEAN      NOT NULL DEFAULT TRUE
);

-- [Delta Lake Spark SQL DDL]
CREATE TABLE IF NOT EXISTS silver.dim_branch (
  branch_id    STRING  NOT NULL,
  ifsc_code    STRING  NOT NULL,
  branch_name  STRING  NOT NULL,
  region_zone  STRING  NOT NULL,
  state_code   STRING  NOT NULL,
  tier_type    STRING  NOT NULL,
  is_active    BOOLEAN NOT NULL
)
USING DELTA
TBLPROPERTIES ('birap.layer' = 'silver', 'birap.dimension' = 'broadcast');

-- -------------------------------------------------------------------------
-- Entity: Model_Registry (control.model_registry) | Layer: Control
-- Volume: ~200 registered model versions | Retention: Permanent model risk archive (7+ yrs)
-- -------------------------------------------------------------------------
-- [PostgreSQL Physical DDL]
CREATE TABLE birap_control.model_registry (
  model_id        VARCHAR(40)   PRIMARY KEY,
  model_name      VARCHAR(80)   NOT NULL,
  model_domain    VARCHAR(24)   NOT NULL CHECK (model_domain IN ('FRAUD','CREDIT_RISK','AML','SEGMENTATION')),
  version         VARCHAR(24)   NOT NULL,
  lifecycle_stage VARCHAR(20)   NOT NULL CHECK (lifecycle_stage IN ('STAGING','CHALLENGER','PRODUCTION','ARCHIVED')),
  auc_roc         DECIMAL(5,4)  NOT NULL,
  psi_drift       DECIMAL(6,4)  NOT NULL DEFAULT 0.0000,
  approved_by     VARCHAR(64),
  promoted_at     TIMESTAMPTZ
);

-- [Delta Lake Spark SQL DDL]
CREATE TABLE IF NOT EXISTS control.model_registry (
  model_id        STRING       NOT NULL,
  model_name      STRING       NOT NULL,
  model_domain    STRING       NOT NULL,
  version         STRING       NOT NULL,
  lifecycle_stage STRING       NOT NULL,
  auc_roc         DECIMAL(5,4) NOT NULL,
  psi_drift       DECIMAL(6,4) NOT NULL,
  approved_by     STRING,
  promoted_at     TIMESTAMP
)
USING DELTA
TBLPROPERTIES ('birap.layer' = 'control', 'birap.mlflow_sync' = 'true');

-- -------------------------------------------------------------------------
-- Entity: Audit_Log (control.audit_log) | Layer: Control
-- Volume: ~500,000 events/day | Retention: 180 days hot (CERT-In) · 7 yrs immutable archive
-- -------------------------------------------------------------------------
-- [PostgreSQL Physical DDL]
CREATE TABLE birap_control.audit_log (
  audit_id        VARCHAR(48)  NOT NULL,
  event_timestamp TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  actor_id        VARCHAR(64)  NOT NULL,
  actor_role      VARCHAR(40)  NOT NULL,
  action          VARCHAR(48)  NOT NULL,
  resource_type   VARCHAR(32)  NOT NULL,
  resource_id     VARCHAR(64)  NOT NULL,
  outcome         VARCHAR(16)  NOT NULL CHECK (outcome IN ('ALLOWED','DENIED','ERROR')),
  trace_id        VARCHAR(64)  NOT NULL,
  record_hash     CHAR(64)     NOT NULL,
  PRIMARY KEY (audit_id, event_timestamp)
) PARTITION BY RANGE (event_timestamp);
-- Revoke UPDATE/DELETE to guarantee append-only immutability
REVOKE UPDATE, DELETE ON birap_control.audit_log FROM PUBLIC;

-- [Delta Lake Spark SQL DDL]
CREATE TABLE IF NOT EXISTS control.audit_log (
  audit_id        STRING    NOT NULL,
  event_timestamp TIMESTAMP NOT NULL,
  actor_id        STRING    NOT NULL,
  actor_role      STRING    NOT NULL,
  action          STRING    NOT NULL,
  resource_type   STRING    NOT NULL,
  resource_id     STRING    NOT NULL,
  outcome         STRING    NOT NULL,
  trace_id        STRING    NOT NULL,
  record_hash     STRING    NOT NULL,
  log_date        DATE GENERATED ALWAYS AS (CAST(event_timestamp AS DATE))
)
USING DELTA
PARTITIONED BY (log_date)
TBLPROPERTIES (
  'delta.appendOnly' = 'true',
  'birap.compliance.cert_in_hot_days' = '180'
);

