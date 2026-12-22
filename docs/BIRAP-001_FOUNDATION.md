# BIRAP-001: Banking Intelligence & Risk Analytics Platform (v1.0)

**Target Profile:** Scheduled Private-Sector Bank · India  
**Data Residency:** India Region (ap-south-1 / Mumbai Primary · Hyderabad DR)  
**Architecture Style:** Event-Driven Lambda + Delta Lakehouse (Bronze / Silver / Gold)

## 1. Scale Envelope

| Dimension | Target | Detail | Basis |
| :--- | :--- | :--- | :--- |
| Retail & SME Customers | 5,000,000 | Golden-record Customer 360 identities | SCD Type 2 survivorship across CBS, LOS, Cards & Digital |
| Active Bank Accounts | 8,000,000 | Savings, Current, Term Deposit & OD | ~1.6 active accounts per customer average |
| Transaction Events / Day | 10,000,000 | ~116 TPS average · ~1,200 TPS peak | UPI, IMPS, NEFT, RTGS, POS, ATM, Card & Branch channels |
| Branch Network | 500 | Pan-India physical & regional hubs | Branch-level MIS, audit scoping & RM territory mapping |

## 2. SLAs & Non-Functional Requirements

| Category | Metric | Target | Window | Verification |
| :--- | :--- | :--- | :--- | :--- |
| Latency | Streaming Ingestion | p95 <= 5s | Rolling 5-minute window at peak 1,200 TPS | Kafka producer ts to Delta Bronze commit lag via Prometheus |
| Latency | Real-Time Fraud Scoring | p95 <= 2s | End-to-end API + feature lookup + rule/ML score | Synthetic load test (k6) & OpenTelemetry trace spans |
| Latency | Standard Read APIs | p95 <= 500ms | Paginated queries over indexed operational store | API gateway percentile histograms at 500 concurrent users |
| Latency | Executive Dashboard Load | p95 <= 3s | Pre-aggregated Gold marts & cached KPI views | Browser RUM timings + SQL warehouse query telemetry |
| Reliability | Platform Availability | 99.9% | Monthly calendar window (~43.8 min error budget) | Multi-AZ active-active ingestion & API gateway probes |
| Recovery | Disaster Recovery (RPO / RTO) | RPO 5 min · RTO 60 min | Bi-annual DR drill across Mumbai & Hyderabad regions | Cross-region WAL/Delta replication lag & runbook rehearsal |
| Concurrency | Concurrent Users | 500 users | Simultaneous analysts, ops, compliance & branch RM sessions | Steady-state & burst stress testing with connection pooling |

## 3. Regulatory & Compliance Anchors

| Framework | Authority | Key Controls | Platform Mapping |
| :--- | :--- | :--- | :--- |
| RBI IT Governance, Risk, Controls and Assurance Practices Directions | Reserve Bank of India (Nov 2023) | Change governance, segregation of duties, DR drills, independent model validation, and immutable audit trails. | Modules 09 (Governance), 11 (MLOps), 12 (Admin) · Audit_Log entity |
| RBI Digital Payment Security Controls Directions | Reserve Bank of India (Feb 2021) | Real-time transaction anomaly scoring, device & velocity monitoring, zero storage of raw authentication secrets. | Module 03 (Fraud Detection) · POST /api/v1/fraud/score |
| RBI Master Direction – Know Your Customer (KYC) | Reserve Bank of India (Updated) | Periodic KYC refresh tracking, CKYC linkage, risk categorization (Low/Medium/High), beneficial ownership checks. | Module 06 (Customer 360) · Customer & AML_Case entities |
| Prevention of Money Laundering Act (PMLA) 2002 & Rules | FIU-IND / Ministry of Finance | CTR/STR/NTR candidate detection, structuring & rapid-movement rules, tamper-evident case narrative logs. | Modules 05 (AML), 08 (Regulatory Reporting) · AML_Case entity |
| Digital Personal Data Protection (DPDP) Act 2023 | Ministry of Electronics & IT (India) | Purpose limitation, column-level PII masking, tokenization, India-only data residency, consent reference lineage. | Module 09 (Governance) · Dynamic masking policies across Silver/Gold |
| CERT-In Cybersecurity Directions | CERT-In (Apr 2022) | Synchronized NTP/IST timestamps, rolling 180-day ICT log retention in India, 6-hour incident reporting readiness. | Module 12 (Platform Admin) · Audit_Log & SIEM export feed |

## 4. Strictly Out of Scope (v1.0)

- **No Replacing Core Banking System (CBS)**: CBS remains the authoritative system of record for ledgers, balances, and GL posting. *(Control: Read-only CDC / batch ingestion only; zero write-back to CBS ledgers.)*
- **No Executing Payments or Fund Transfers**: Payment switches (NPCI/UPI/NEFT/RTGS) and treasury rails stay outside analytics blast radius. *(Control: No payment initiation endpoints, switch credentials, or settlement instructions.)*
- **No Auto-Freezing Accounts or Blocking Transactions**: Preventing false-positive customer lockouts and complying with human-in-the-loop governance. *(Control: Advisory risk scores and alerts only; human analyst action required in downstream case tools.)*
- **No Auto-Approving / Rejecting Loans Solely via ML**: RBI Fair Practices Code & model explainability mandates require credit officer oversight. *(Control: PD/LGD/EAD scores exposed as decision-support inputs with SHAP feature attributions.)*
- **No Storing Raw PINs, CVVs, or Passwords**: PCI-DSS & RBI DPSC strictly forbid persisting sensitive authentication data post-authorization. *(Control: Ingestion schema validator rejects/strips restricted fields before Bronze persistence.)*

## 5. Business Problem-to-Solution Matrix (BP-001 to BP-010)

| ID | Challenge | Release | Root Cause | Technical Control | API Endpoint | KPI Target |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| BP-001 | Fragmented Customer Data Across Silos | R2 | Customer profiles live separately across CBS, Loan Origination (LOS), Card Management, and Mobile Banking with inconsistent IDs and unlinked household hierarchies. | Deterministic + probabilistic entity resolution in Delta Silver linking source IDs into a single SCD Type 2 Customer 360 golden record exposed via low-latency read store. | `GET /api/v1/customers/{id}` | >= 98.5% matched across CBS/LOS/Cards |
| BP-002 | Delayed Fraud Identification | R1 | Rule evaluations execute in T+1 overnight batch runs after funds leave the bank, preventing timely analyst triage during high-velocity UPI and card attacks. | Kafka event streaming into stateful feature windows (5m / 1h / 24h velocity) paired with hybrid deterministic rules and ML scoring API returning advisory risk scores without auto-blocking. | `POST /api/v1/fraud/score` | p95 <= 2s scoring · >= 88% recall at <= 3% FPR |
| BP-003 | Poor Credit Portfolio Visibility | R2 | Loan exposures, collateral valuations, and repayment DPD buckets are aggregated manually in spreadsheets across branch clusters, delaying early warning signals. | Unified Gold credit risk marts joining Loan, Repayment, and Account behavior to compute rolling DPD (0/30/60/90+), PD/LGD/EAD bands, and early-warning flags with SHAP explanations. | `GET /api/v1/credit-risk/{id}` | Daily T+1 refresh by 07:00 IST · 100% DPD accuracy |
| BP-004 | Manual Multi-Rail Reconciliation | R2 | Operations teams manually compare CBS ledger extracts against NPCI/UPI, IMPS, NEFT/RTGS, and Card switch settlement files using VLOOKUP scripts, hiding timing breaks. | Automated 2-way and 3-way hash-join reconciliation engine matching transaction_id, amount, currency, and value date with classified break codes (Missing, Amount Mismatch, Duplicate, Timing). | `POST /api/v1/reconciliation/run` | >= 99.7% auto-matched · <= 24 hr break aging |
| BP-005 | Delayed Compliance & Regulatory Reporting | R3 | FIU-IND STR/CTR and RBI supervisory extracts are assembled ad hoc across siloed SQL dumps with weak evidentiary trails and high rework prior to statutory deadlines. | Standardized AML scenario engine (structuring, dormant activation, rapid layering) writing immutable AML_Case queues and templated, audit-signed regulatory Gold marts. | `GET /api/v1/aml/cases` | <= 2 business days · 100% on-time FIU/RBI filings |
| BP-006 | Duplicate Customer & Transaction Records | R1 | At-least-once message delivery from upstream switches and retry storms produce duplicate transaction rows and duplicate customer profiles across channels. | Idempotency-Key enforcement at ingestion API, transactional Delta Lake MERGE deduplication on transaction_id/source_system, and survivorship rules in Silver Customer table. | `POST /api/v1/transactions/events` | 0.00% duplicates persisted in Silver/Gold |
| BP-007 | Unchecked Data Quality Issues | R1 | Null mandatory keys, invalid ISO currency codes, negative amounts, and skewed timestamps silently propagate into executive MIS and risk models. | Automated contract-driven data quality gates (Great Expectations / Delta Live constraints) scoring completeness, validity, freshness, uniqueness, and routing bad rows to quarantine. | `GET /api/v1/data-quality` | >= 99.5% pass rate on Gold CDE contracts |
| BP-008 | Limited Data Lineage & Pipeline Observability | R1 | Auditors and engineers cannot trace a metric on an RBI report back to its exact source CBS column, transformation commit, or pipeline run timestamp. | OpenLineage metadata capture across Kafka, Spark/Delta Bronze-Silver-Gold jobs, and dbt transformations with operational health, watermark lag, and SLA breach telemetry. | `GET /api/v1/pipelines/status` | 100% automated column-level lineage for Gold KPIs |
| BP-009 | Poor Customer Segmentation & Product Targeting | R2 | Branch RMs rely on static income brackets rather than live relationship value, balance trends, channel affinity, and credit utilization patterns. | Filterable Customer 360 directory backed by Gold behavioral cohorts (RFM, AUM tier, salary-credit stability, digital engagement, risk band) with DPDP consent flags. | `GET /api/v1/customers` | >= 18 refreshed behavioral cohorts · +15% cross-sell conversion |
| BP-010 | Limited Predictive Analytics & Model Governance | R3 | Ad-hoc Python notebooks run on local machines without versioned training datasets, champion/challenger validation, PSI drift monitoring, or audit-ready approval workflows. | Centralized MLflow Model Registry storing model version, feature schema hash, AUC/KS/PSI drift metrics, approval sign-offs, and rollback pointers linked to RBI IT Governance controls. | `GET /api/v1/models` | 100% registered in MLflow · <= 48 hr drift alert triage |

## 6. Release Roadmap (4 Releases / 12 Modules)

### Release 1 — MVP Foundation & Real-Time Fraud (Months 1–4)
Stand up secure event ingestion, Bronze/Silver/Gold Delta Lakehouse, DPDP-aware governance controls, and advisory real-time fraud scoring at 1,200 TPS peak.
- **Release Gate:** Sustained 1,200 TPS load test passes p95 <= 5s ingest & p95 <= 2s fraud score with zero raw PIN/CVV storage and verified Audit_Log immutability.

- **01. Enterprise Data Integration** (Data Engineering Lead): Real-time CDC and event streaming from CBS, UPI/IMPS/NEFT/RTGS switches, Card Management, and Digital channels into Apache Kafka with schema registry enforcement.
  - Exit Criteria: Ingest 10M events/day (1,200 TPS peak) at p95 <= 5s with 0% silent message loss.
- **02. Data Lakehouse (Bronze / Silver / Gold)** (Lakehouse Architect): Three-tier Delta Lake architecture in India region storage providing immutable raw history (Bronze), deduplicated conformed entities (Silver), and domain marts (Gold).
  - Exit Criteria: Zero duplicate keys in Silver Transaction; full time-travel audit verified for 30 days.
- **09. Data Governance & Security** (Chief Data Officer / CISO): Central data catalog, automated DQ gates, column-level PII masking/tokenization, OpenLineage tracking, and immutable audit logging for DPDP Act 2023 compliance.
  - Exit Criteria: 100% CDE coverage with >= 99.5% quality threshold; raw PIN/CVV rejection verified.
- **03. Real-Time Fraud Detection** (Head of Fraud Risk): Hybrid deterministic rule engine and ML scoring service consuming streaming events to generate advisory fraud risk scores and triage queues without auto-blocking.
  - Exit Criteria: POST /api/v1/fraud/score meets p95 <= 2s at 1,200 TPS; human-only action guardrail enforced.

### Release 2 — Risk, Customer 360 & Reconciliation (Months 5–8)
Deliver golden-record Customer 360, automated T+0/T+1 multi-rail financial reconciliation, and portfolio credit risk early-warning analytics.
- **Release Gate:** >= 98.5% Customer 360 match accuracy, >= 99.7% automated reconciliation match rate, and Credit Officer UAT sign-off on DPD/EAD outputs.

- **04. Credit Risk Analytics** (Chief Risk Officer): Portfolio-level and borrower-level credit risk monitoring covering DPD roll rates, Early Warning Signals (EWS), PD/LGD/EAD bands, and stress-testing marts.
  - Exit Criteria: 100% reconciliation against CBS NPA/SMA balance sheet totals for 30 consecutive days.
- **06. Customer 360** (Retail Banking Head): Unified golden-record customer profile consolidating accounts, cards, loans, KYC tier, DPDP consent state, channel affinity, and relationship value.
  - Exit Criteria: >= 98.5% cross-system linkage accuracy; p95 <= 500ms on GET /api/v1/customers/{id}.
- **07. Financial Reconciliation** (Operations & Finance Controller): Automated multi-rail reconciliation between CBS ledger entries and external payment switches (NPCI/UPI, IMPS, NEFT/RTGS, ATM/POS card networks).
  - Exit Criteria: >= 99.7% automated match rate across UPI/IMPS/NEFT/Card rails with full exception trail.

### Release 3 — AML, Regulatory & MLOps (Months 9–12)
Operationalize PMLA AML scenario detection, automated RBI/FIU-IND reporting extracts, and governed MLflow model lifecycle with drift detection.
- **Release Gate:** Parallel dry-run of CTR/STR extracts validated by Compliance, plus 100% of production risk models enrolled in MLflow with independent validation records.

- **05. AML Analytics** (Principal Officer (AML)): PMLA-aligned transaction monitoring scenarios identifying structuring/smurfing, dormant account reactivation, round-amount layering, and high-risk corridors.
  - Exit Criteria: Zero missed seeded typology scenarios in Compliance QA; full evidentiary trace per case.
- **08. Regulatory Reporting** (Head of Regulatory Compliance): Automated extraction, validation, and version-controlled snapshot generation for RBI supervisory returns and FIU-IND statutory filings (CTR, STR, NTR, CCR).
  - Exit Criteria: Dual-run parallel statutory packs match legacy manual filings with 0 variance.
- **11. AI/ML Operations (MLflow)** (Head of Data Science & MLOps): End-to-end model lifecycle management with MLflow tracking, reproducible feature lineage, champion/challenger validation, PSI drift alerts, and rollback controls.
  - Exit Criteria: 100% of production Fraud, Credit & AML models registered with drift thresholds active.

### Release 4 — Enterprise BI & Platform Hardening (Months 13–15)
Scale self-service branch/executive BI across 500 concurrent users and finalize multi-region DR automation, FinOps chargeback, and admin controls.
- **Release Gate:** Executive dashboards hit p95 <= 3s at 500 concurrent users and full Mumbai–Hyderabad DR failover completes within RPO 5 min / RTO 60 min.

- **10. Business Intelligence & MIS** (Head of Enterprise BI): Governed semantic layer and executive/branch dashboards delivering treasury liquidity, deposit growth, fraud loss trends, NPA migration, and RM KPIs.
  - Exit Criteria: Load test of 500 concurrent BI sessions achieves p95 <= 3s dashboard render.
- **12. Platform Administration & DR** (VP Platform Engineering): Operational control plane handling RBAC provisioning, API quotas, multi-region disaster recovery orchestration, FinOps compute budgeting, and CERT-In log forwarding.
  - Exit Criteria: Full cross-region DR drill completes in <= 52 min with <= 3 min data lag verified.

## 7. RBAC Matrix & Data Masking

| Role | Scopes | Data Masking Policy |
| :--- | :--- | :--- |
| `data_engineer` | `pipelines:read`, `dq:read`, `txns:write`, `recon:read` | Masked PII (hashed PAN, Aadhaar last-4, masked mobile) |
| `fraud_analyst` | `fraud:read`, `fraud:score`, `txns:read`, `customers:read` | Partial PII on assigned alert cases; full PAN/account tokenized |
| `credit_risk_officer` | `credit:read`, `customers:read`, `models:read` | Scoped to assigned portfolio segment; audit-logged access |
| `aml_compliance_officer` | `aml:read`, `customers:read`, `txns:read`, `recon:read` | Unmasked KYC metadata solely on open statutory cases (break-glass) |
| `finance_recon_ops` | `recon:run`, `recon:read`, `txns:read` | Account numbers masked except break reference IDs |
| `mlops_platform_admin` | `models:read`, `pipelines:read`, `dq:read`, `audit:read` | No raw customer PII access; aggregate metrics and schema metadata only |

## 8. Transaction 15-Field Canonical Data Dictionary

| Field | SQL Type | Delta Type | Nullable | PII Class | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `transaction_id` | `VARCHAR(64)` | `STRING` | NO | Internal | Globally unique idempotent transaction event identifier (UTR/RRN/switch ID). |
| `customer_id` | `VARCHAR(36)` | `STRING` | NO | Internal | Golden-record customer identifier resolved from account ownership. |
| `account_id` | `VARCHAR(36)` | `STRING` | NO | Internal | Source or target bank account linked to the transaction. |
| `amount` | `DECIMAL(18,2)` | `DECIMAL(18,2)` | NO | Sensitive PII | Exact monetary transaction value with fixed 2-decimal precision (no floats). |
| `currency` | `CHAR(3)` | `STRING` | NO | None | ISO 4217 3-letter currency code. |
| `transaction_type` | `VARCHAR(24)` | `STRING` | NO | Internal | Directional accounting classification of the movement. |
| `channel` | `VARCHAR(24)` | `STRING` | NO | Internal | Rail or origination channel executing the event. |
| `transaction_timestamp` | `TIMESTAMPTZ` | `TIMESTAMP` | NO | None | Authoritative NTP-synchronized event timestamp at switch/CBS origin. |
| `merchant_id` | `VARCHAR(64)` | `STRING` | YES | Internal | Acquiring merchant identifier or MCC-linked code for retail spends. |
| `beneficiary_id` | `VARCHAR(64)` | `STRING` | YES | Tokenized | Tokenized payee handle, VPA hash, or counterparty account token. |
| `device_id` | `VARCHAR(64)` | `STRING` | YES | Tokenized | Hashed mobile/browser fingerprint used for velocity & takeover scoring. |
| `location_id` | `VARCHAR(64)` | `STRING` | YES | Masked PII | Coarse geo-cell, ATM/branch PIN cluster, or ISO region code (no raw GPS). |
| `transaction_status` | `VARCHAR(20)` | `STRING` | NO | Internal | Settlement/authorization outcome status from the originating rail. |
| `source_system` | `VARCHAR(32)` | `STRING` | NO | Internal | Upstream system of record producing the event. |
| `ingestion_timestamp` | `TIMESTAMPTZ` | `TIMESTAMP` | NO | None | Timestamp when BIRAP Kafka/API committed the record to Bronze. |
