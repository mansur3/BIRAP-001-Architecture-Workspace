export function ArchitectureDiagram() {
  return (
    <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-[15px] font-semibold text-[#0F172A]">
            Reference Architecture — Medallion Lakehouse &amp; Real-Time Risk Path
          </h3>
          <p className="text-[12.5px] text-[#64748B] mt-0.5">
            Read-only CBS ingestion with dual hot-path fraud scoring and governed batch/lakehouse analytics (India region).
          </p>
        </div>
        <div className="text-[12px] text-[#64748B] font-mono tabular-nums whitespace-nowrap">
          1,200 TPS Peak · p95 Ingest &le; 5s · Fraud &le; 2s
        </div>
      </div>

      <div className="p-4 sm:p-5 overflow-x-auto">
        <svg
          viewBox="0 0 1100 370"
          className="w-full min-w-[820px] h-auto block"
          role="img"
          aria-label="BIRAP-001 Medallion Lakehouse and Real-Time Fraud Architecture Diagram"
        >
          <defs>
            <marker
              id="arrow-navy"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
            </marker>
            <marker
              id="arrow-teal"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0F766E" />
            </marker>
          </defs>

          {/* Dedicated Top Hot-Path Lane */}
          <path
            d="M 295 60 L 295 26 L 788 26 L 788 94"
            fill="none"
            stroke="#0F766E"
            strokeWidth="1.5"
            strokeDasharray="5 3"
            markerEnd="url(#arrow-teal)"
          />
          <rect x="448" y="13" width="212" height="22" rx="4" fill="#FFFFFF" />
          <text
            x="554"
            y="28"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="600"
            fill="#0F766E"
            fontFamily="IBM Plex Mono, monospace"
          >
            Hot-Path Stream · p95 &le; 2s
          </text>

          {/* Column 1: Sources */}
          <rect x="16" y="60" width="170" height="206" rx="8" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
          <text x="28" y="83" fontSize="11" fontWeight="600" fill="#64748B" fontFamily="Plus Jakarta Sans, sans-serif">
            1. Source Systems (RO)
          </text>
          {[
            { y: 96, title: 'CBS / Finacle', sub: 'Read-replica CDC' },
            { y: 136, title: 'UPI / IMPS / NEFT', sub: 'Payment switch events' },
            { y: 176, title: 'Card CMS & ATM', sub: 'Tokenized (no CVV)' },
            { y: 216, title: 'LOS & Digital App', sub: 'Loan & device signals' },
          ].map((box) => (
            <g key={box.title}>
              <rect x="28" y={box.y} width="146" height="34" rx="5" fill="#FFFFFF" stroke="#E2E8F0" />
              <text x="38" y={box.y + 15} fontSize="11" fontWeight="600" fill="#0F172A" fontFamily="Public Sans, sans-serif">
                {box.title}
              </text>
              <text x="38" y={box.y + 27} fontSize="9.5" fill="#64748B" fontFamily="Public Sans, sans-serif">
                {box.sub}
              </text>
            </g>
          ))}

          {/* Column 2: Streaming Bus */}
          <rect x="218" y="60" width="154" height="206" rx="8" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1" />
          <text x="230" y="83" fontSize="11" fontWeight="600" fill="#64748B" fontFamily="Plus Jakarta Sans, sans-serif">
            2. Ingestion &amp; Bus
          </text>
          <rect x="230" y="96" width="130" height="50" rx="5" fill="#1E3A5F" />
          <text x="295" y="117" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#FFFFFF" fontFamily="Plus Jakarta Sans, sans-serif">
            API Gateway
          </text>
          <text x="295" y="133" textAnchor="middle" fontSize="9.5" fill="#CBD5E1" fontFamily="IBM Plex Mono, monospace">
            mTLS · Idempotent
          </text>

          <rect x="230" y="158" width="130" height="92" rx="5" fill="#FFFFFF" stroke="#94A3B8" />
          <text x="295" y="182" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#0F172A" fontFamily="Plus Jakarta Sans, sans-serif">
            Apache Kafka
          </text>
          <text x="295" y="199" textAnchor="middle" fontSize="9.5" fill="#475569" fontFamily="IBM Plex Mono, monospace">
            Schema Registry
          </text>
          <text x="295" y="216" textAnchor="middle" fontSize="9.5" fill="#475569" fontFamily="IBM Plex Mono, monospace">
            PIN / CVV Filter
          </text>
          <text x="295" y="233" textAnchor="middle" fontSize="9.5" fill="#0F766E" fontFamily="IBM Plex Mono, monospace">
            p95 &le; 5s commit
          </text>

          {/* Column 3: Delta Lakehouse */}
          <rect x="406" y="60" width="256" height="206" rx="8" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
          <text x="420" y="83" fontSize="11" fontWeight="600" fill="#64748B" fontFamily="Plus Jakarta Sans, sans-serif">
            3. Delta Lakehouse (India Region)
          </text>

          <rect x="420" y="96" width="228" height="44" rx="5" fill="#FFFFFF" stroke="#D97706" strokeWidth="1.2" />
          <text x="432" y="115" fontSize="11" fontWeight="600" fill="#92400E" fontFamily="Plus Jakarta Sans, sans-serif">
            Bronze Layer (Raw Immutable)
          </text>
          <text x="432" y="130" fontSize="9.5" fill="#64748B" fontFamily="Public Sans, sans-serif">
            Append-only events · DLQ quarantine
          </text>

          <rect x="420" y="150" width="228" height="44" rx="5" fill="#FFFFFF" stroke="#475569" strokeWidth="1.2" />
          <text x="432" y="169" fontSize="11" fontWeight="600" fill="#0F172A" fontFamily="Plus Jakarta Sans, sans-serif">
            Silver Layer (Conformed)
          </text>
          <text x="432" y="184" fontSize="9.5" fill="#64748B" fontFamily="Public Sans, sans-serif">
            SCD2 Customer · 15-field Transaction
          </text>

          <rect x="420" y="204" width="228" height="46" rx="5" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.2" />
          <text x="432" y="223" fontSize="11" fontWeight="600" fill="#0F766E" fontFamily="Plus Jakarta Sans, sans-serif">
            Gold Layer (Risk &amp; Regulatory)
          </text>
          <text x="432" y="238" fontSize="9.5" fill="#64748B" fontFamily="Public Sans, sans-serif">
            Fraud · Credit DPD · AML · Recon
          </text>

          {/* Column 4: Compute & Intelligence */}
          <rect x="694" y="60" width="188" height="206" rx="8" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
          <text x="706" y="83" fontSize="11" fontWeight="600" fill="#64748B" fontFamily="Plus Jakarta Sans, sans-serif">
            4. Scoring &amp; Domain APIs
          </text>

          <rect x="706" y="96" width="164" height="58" rx="5" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.2" />
          <text x="716" y="115" fontSize="11" fontWeight="600" fill="#0F766E" fontFamily="Plus Jakarta Sans, sans-serif">
            Hot-Path Fraud Scorer
          </text>
          <text x="716" y="130" fontSize="9.5" fill="#475569" fontFamily="Public Sans, sans-serif">
            Redis / Feast + Rules + XGB
          </text>
          <text x="716" y="144" fontSize="9" fill="#0F766E" fontFamily="IBM Plex Mono, monospace">
            Advisory · No auto-block
          </text>

          <rect x="706" y="164" width="164" height="42" rx="5" fill="#FFFFFF" stroke="#E2E8F0" />
          <text x="716" y="182" fontSize="11" fontWeight="600" fill="#0F172A" fontFamily="Plus Jakarta Sans, sans-serif">
            BIRAP REST APIs (13)
          </text>
          <text x="716" y="196" fontSize="9" fill="#64748B" fontFamily="IBM Plex Mono, monospace">
            OpenAPI 3.1 · p95 &le; 500ms
          </text>

          <rect x="706" y="214" width="164" height="36" rx="5" fill="#FFFFFF" stroke="#E2E8F0" />
          <text x="716" y="236" fontSize="11" fontWeight="600" fill="#0F172A" fontFamily="Plus Jakarta Sans, sans-serif">
            MLflow Registry &amp; Drift
          </text>

          {/* Column 5: Consumers */}
          <rect x="914" y="60" width="170" height="206" rx="8" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
          <text x="926" y="83" fontSize="11" fontWeight="600" fill="#64748B" fontFamily="Plus Jakarta Sans, sans-serif">
            5. Consumers
          </text>
          {[
            { y: 96, t: 'Fraud Analyst Desk', s: 'Human triage queue' },
            { y: 136, t: 'Credit & RM Portal', s: '500 branches (RLS)' },
            { y: 176, t: 'AML & FIU-IND', s: 'STR / CTR filings' },
            { y: 216, t: 'Finance Recon Ops', s: 'Break resolution' },
          ].map((c) => (
            <g key={c.t}>
              <rect x="926" y={c.y} width="146" height="34" rx="5" fill="#FFFFFF" stroke="#E2E8F0" />
              <text x="936" y={c.y + 15} fontSize="10.5" fontWeight="600" fill="#0F172A" fontFamily="Public Sans, sans-serif">
                {c.t}
              </text>
              <text x="936" y={c.y + 27} fontSize="9.5" fill="#64748B" fontFamily="Public Sans, sans-serif">
                {c.s}
              </text>
            </g>
          ))}

          {/* Bottom Cross-Cutting Governance Band */}
          <rect x="16" y="294" width="1068" height="58" rx="8" fill="#FFFFFF" stroke="#1E3A5F" strokeWidth="1" strokeDasharray="4 3" />
          <text x="34" y="317" fontSize="11.5" fontWeight="600" fill="#1E3A5F" fontFamily="Plus Jakarta Sans, sans-serif">
            Cross-Cutting Governance, Security &amp; Regulatory Plane
          </text>
          <text x="34" y="336" fontSize="10.5" fill="#334155" fontFamily="Public Sans, sans-serif">
            DPDP Act 2023 Masking &amp; Tokenization  ·  OpenLineage Column Trace  ·  DQ Gates (&ge; 99.5% Gold)  ·  Immutable Audit_Log (180d CERT-In Hot / 7–10y Statutory)  ·  RBAC &amp; OIDC
          </text>

          {/* Horizontal Connectors */}
          <line x1="186" y1="163" x2="216" y2="163" stroke="#475569" strokeWidth="1.4" markerEnd="url(#arrow-navy)" />
          <line x1="372" y1="185" x2="404" y2="185" stroke="#475569" strokeWidth="1.4" markerEnd="url(#arrow-navy)" />
          <line x1="662" y1="185" x2="692" y2="185" stroke="#475569" strokeWidth="1.4" markerEnd="url(#arrow-navy)" />
          <line x1="882" y1="163" x2="912" y2="163" stroke="#475569" strokeWidth="1.4" markerEnd="url(#arrow-navy)" />

          {/* Vertical Layer Flows inside Lakehouse */}
          <line x1="534" y1="140" x2="534" y2="149" stroke="#475569" strokeWidth="1.2" markerEnd="url(#arrow-navy)" />
          <line x1="534" y1="194" x2="534" y2="203" stroke="#475569" strokeWidth="1.2" markerEnd="url(#arrow-navy)" />

          {/* Cross-cutting dashed links */}
          <line x1="295" y1="294" x2="295" y2="268" stroke="#64748B" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="534" y1="294" x2="534" y2="268" stroke="#64748B" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="788" y1="294" x2="788" y2="268" stroke="#64748B" strokeWidth="1" strokeDasharray="3 3" />
        </svg>
      </div>
    </div>
  );
}
