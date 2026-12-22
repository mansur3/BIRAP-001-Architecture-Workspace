import { ArrowRight, ShieldCheck, Ban } from 'lucide-react';
import {
  PLATFORM_IDENTITY,
  SCALE_METRICS,
  SLA_REQUIREMENTS,
  REGULATORY_ANCHORS,
  OUT_OF_SCOPE_ITEMS,
  RBAC_ROLES,
} from '../data/overview';
import { ArchitectureDiagram } from './ArchitectureDiagram';
import type { SectionId } from '../types/blueprint';

interface OverviewViewProps {
  onNavigate: (section: SectionId) => void;
}

export function OverviewView({ onNavigate }: OverviewViewProps) {
  return (
    <div className="space-y-8">
      {/* Executive Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E2E8F0]">
        <div className="max-w-3xl">
          <div className="text-[12px] font-medium text-[#1E3A5F] tracking-wide">
            {PLATFORM_IDENTITY.code} · {PLATFORM_IDENTITY.version} · {PLATFORM_IDENTITY.targetProfile}
          </div>
          <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-[#0F172A] mt-2 leading-tight">
            {PLATFORM_IDENTITY.name}
          </h1>
          <p className="text-[15px] text-[#334155] mt-2.5 leading-relaxed max-w-2xl">
            Step 1 architectural foundation covering business problem mapping, 4-release module
            roadmap, physical PostgreSQL and Delta Lake schemas, and OpenAPI 3.1 contracts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('schemas')}
            className="inline-flex items-center gap-2 px-4 py-2 text-[13px] font-medium text-[#0F172A] bg-white hover:bg-[#F1F4F8] border border-[#CBD5E1] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            Inspect Schemas
          </button>
          <button
            type="button"
            onClick={() => onNavigate('openapi')}
            className="inline-flex items-center gap-2 px-4 py-2 text-[13px] font-medium text-white bg-[#1E3A5F] hover:bg-[#152C49] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            OpenAPI 3.1 Contracts
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Scale Envelope — 4-column flat divider strip */}
      <section aria-label="Target Scale Envelope">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-white border border-[#E2E8F0] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0]">
          {SCALE_METRICS.map((metric) => (
            <div key={metric.id} className="p-5 flex flex-col justify-between">
              <div className="text-[12.5px] font-medium text-[#64748B]">{metric.label}</div>
              <div className="text-[28px] font-semibold text-[#0F172A] font-display tabular-nums tracking-tight mt-2">
                {metric.value}
              </div>
              <div className="mt-2 space-y-0.5">
                <div className="text-[12.5px] text-[#334155] font-medium">{metric.detail}</div>
                <div className="text-[11.5px] text-[#64748B]">{metric.basis}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Architecture Flow Diagram */}
      <section aria-label="Medallion Lakehouse Architecture Diagram">
        <ArchitectureDiagram />
      </section>

      {/* SLAs & NFRs Table */}
      <section aria-label="Service Level Agreements and NFRs" className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-semibold text-[#0F172A]">
              SLAs &amp; Non-Functional Requirements
            </h2>
            <p className="text-[12.5px] text-[#64748B] mt-0.5">
              Measured against peak 1,200 TPS bursts and 500 simultaneous user sessions in India region.
            </p>
          </div>
          <span className="text-[12px] text-[#64748B] font-mono tabular-nums">
            {SLA_REQUIREMENTS.length} contracted targets
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11.5px] font-semibold text-[#475569]">
                <th className="py-2.5 px-5 whitespace-nowrap">Category</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Metric</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Target</th>
                <th className="py-2.5 px-4">Measurement Window</th>
                <th className="py-2.5 px-5">Verification Method</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
              {SLA_REQUIREMENTS.map((sla) => (
                <tr key={sla.id} className="hover:bg-[#F8FAFC] transition-colors">
                  <td className="py-3 px-5 text-[#64748B] whitespace-nowrap">{sla.category}</td>
                  <td className="py-3 px-4 font-medium text-[#0F172A] whitespace-nowrap">{sla.metric}</td>
                  <td className="py-3 px-4 font-mono text-[12.5px] font-medium text-[#0F766E] tabular-nums whitespace-nowrap">
                    {sla.target}
                  </td>
                  <td className="py-3 px-4 text-[#334155]">{sla.measurementWindow}</td>
                  <td className="py-3 px-5 text-[#64748B]">{sla.verificationMethod}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Regulatory & Out-of-Scope 2-Column Balanced Split */}
      <section className="grid grid-cols-1 xl:grid-cols-5 gap-6 items-stretch">
        <div className="xl:col-span-3 bg-white border border-[#E2E8F0] rounded-lg overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-[16px] font-semibold text-[#0F172A]">
                Regulatory &amp; Compliance Anchors
              </h2>
              <p className="text-[12px] text-[#64748B]">
                Mandatory RBI, PMLA, DPDP Act 2023, and CERT-In controls mapped to BIRAP modules.
              </p>
            </div>
          </div>
          <div className="divide-y divide-[#E2E8F0] flex-1">
            {REGULATORY_ANCHORS.map((reg) => (
              <div key={reg.id} className="px-5 py-3.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="text-[13.5px] font-semibold text-[#0F172A]">
                    {reg.shortCode} — <span className="font-medium text-[#334155]">{reg.framework}</span>
                  </div>
                  <span className="text-[11.5px] text-[#64748B] font-mono whitespace-nowrap">
                    {reg.retentionNote}
                  </span>
                </div>
                <p className="text-[12.5px] text-[#475569] mt-1 leading-relaxed">
                  {reg.controlsEnforced}
                </p>
                <div className="text-[11.5px] text-[#64748B] mt-1">
                  {reg.authority} · {reg.platformMapping}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-2 bg-white border border-[#E2E8F0] rounded-lg overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center gap-2">
            <Ban className="w-4 h-4 text-[#B91C1C] shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-[16px] font-semibold text-[#0F172A]">
                Strictly Out of Scope (v1.0)
              </h2>
              <p className="text-[12px] text-[#64748B]">
                Hard architectural boundaries enforced at gateway and schema layers.
              </p>
            </div>
          </div>
          <div className="divide-y divide-[#E2E8F0] flex-1">
            {OUT_OF_SCOPE_ITEMS.map((item) => (
              <div key={item.id} className="px-5 py-3.5">
                <div className="text-[13.5px] font-semibold text-[#0F172A]">
                  {item.boundary}
                </div>
                <p className="text-[12.5px] text-[#475569] mt-1 leading-relaxed">
                  {item.rationale}
                </p>
                <div className="text-[11.5px] text-[#B91C1C] mt-1.5 font-medium">
                  Control: {item.v1Control}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RBAC Matrix */}
      <section aria-label="RBAC Role and Data Masking Matrix" className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-[16px] font-semibold text-[#0F172A]">
            RBAC Role Matrix &amp; Dynamic Masking Policy
          </h2>
          <p className="text-[12.5px] text-[#64748B] mt-0.5">
            Segregation of duties enforced across OpenAPI 3.1 scopes and Delta column-level masking.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11.5px] font-semibold text-[#475569]">
                <th className="py-2.5 px-5 whitespace-nowrap">Role</th>
                <th className="py-2.5 px-4">Responsibility</th>
                <th className="py-2.5 px-4 whitespace-nowrap">OAuth2 Scopes</th>
                <th className="py-2.5 px-5">PII Masking Enforcement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
              {RBAC_ROLES.map((r) => (
                <tr key={r.role} className="hover:bg-[#F8FAFC] transition-colors">
                  <td className="py-3 px-5 font-mono text-[12px] font-medium text-[#1E3A5F] whitespace-nowrap">
                    {r.role}
                  </td>
                  <td className="py-3 px-4 text-[#334155]">{r.description}</td>
                  <td className="py-3 px-4 font-mono text-[12px] text-[#475569] whitespace-nowrap">
                    {r.scopes.join(', ')}
                  </td>
                  <td className="py-3 px-5 text-[#64748B]">{r.dataMasking}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
