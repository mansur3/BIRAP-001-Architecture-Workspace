import { useMemo, useState } from 'react';
import { Search, ShieldCheck, KeyRound, RotateCcw } from 'lucide-react';
import { OPENAPI_ENDPOINTS } from '../data/openapi';
import { filterEndpoints } from '../utils/specExport';
import { CodeBlock } from './CodeBlock';

interface OpenApiViewProps {
  selectedEndpointId: string;
  onSelectEndpoint: (id: string) => void;
}

export function OpenApiView({
  selectedEndpointId,
  onSelectEndpoint,
}: OpenApiViewProps) {
  const [query, setQuery] = useState('');
  const [method, setMethod] = useState<'ALL' | 'GET' | 'POST'>('ALL');
  const [tag, setTag] = useState<string>('ALL');

  const tags = useMemo(
    () => Array.from(new Set(OPENAPI_ENDPOINTS.map((e) => e.tag))),
    []
  );

  const filtered = useMemo(
    () => filterEndpoints(OPENAPI_ENDPOINTS, tag, method, query),
    [tag, method, query]
  );

  const endpoint = useMemo(
    () =>
      filtered.find((e) => e.id === selectedEndpointId) ??
      OPENAPI_ENDPOINTS.find((e) => e.id === selectedEndpointId) ??
      filtered[0] ??
      OPENAPI_ENDPOINTS[0],
    [filtered, selectedEndpointId]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-[#0F172A]">
            OpenAPI 3.1 Contract Definitions
          </h1>
          <p className="text-[14px] text-[#475569] mt-1">
            All 13 production API endpoints with OAuth 2.0 RBAC scopes, cursor/offset pagination, idempotency enforcement, and JSON payloads.
          </p>
        </div>
        <div className="text-[12.5px] font-mono text-[#64748B] tabular-nums whitespace-nowrap shrink-0">
          {filtered.length} of {OPENAPI_ENDPOINTS.length} endpoints · OpenAPI 3.1.0
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <label htmlFor="api-search" className="sr-only">
              Search API endpoints
            </label>
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              id="api-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search path, scope, operationId..."
              className="w-full pl-9 pr-3 py-2 text-[13px] bg-white border border-[#CBD5E1] rounded-md text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            />
          </div>

          <label htmlFor="api-tag" className="sr-only">
            Filter by API domain tag
          </label>
          <select
            id="api-tag"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            className="px-3 py-2 text-[13px] bg-white border border-[#CBD5E1] rounded-md text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] cursor-pointer"
          >
            <option value="ALL">All Domains</option>
            {tags.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[#E2E8F0]/70 rounded-lg self-start lg:self-auto" role="tablist" aria-label="Filter by HTTP method">
          {(['ALL', 'GET', 'POST'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={method === m}
              onClick={() => setMethod(m)}
              className={`px-3 py-1.5 text-[12px] font-mono font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                method === m
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {m === 'ALL' ? 'All' : m}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-10 text-center">
          <div className="text-[15px] font-semibold text-[#0F172A]">No matching endpoints</div>
          <p className="text-[13px] text-[#64748B] mt-1">
            Reset filters to browse all 13 BIRAP-001 OpenAPI contracts.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setMethod('ALL');
              setTag('ALL');
            }}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-[13px] font-medium text-white bg-[#1E3A5F] hover:bg-[#152C49] rounded-md cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Endpoint List */}
          <div className="xl:col-span-4 bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
            <div className="divide-y divide-[#E2E8F0] max-h-[720px] overflow-y-auto">
              {filtered.map((ep) => {
                const active = ep.id === endpoint.id;
                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => onSelectEndpoint(ep.id)}
                    className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                      active ? 'bg-[#1E3A5F]/[0.07]' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-[11px] font-semibold ${
                          ep.method === 'POST' ? 'text-[#B45309]' : 'text-[#0F766E]'
                        }`}
                      >
                        {ep.method}
                      </span>
                      <span className="text-[11px] text-[#64748B] font-mono">
                        {ep.release} · {ep.tag}
                      </span>
                    </div>
                    <div
                      className={`font-mono text-[12.5px] font-medium mt-0.5 break-all ${
                        active ? 'text-[#1E3A5F]' : 'text-[#0F172A]'
                      }`}
                    >
                      {ep.path}
                    </div>
                    <div className="text-[12px] text-[#64748B] mt-0.5 line-clamp-1">
                      {ep.summary}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Endpoint Detail Contract */}
          <div className="xl:col-span-8 space-y-5">
            <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span
                  className={`font-mono text-[13px] font-bold ${
                    endpoint.method === 'POST' ? 'text-[#B45309]' : 'text-[#0F766E]'
                  }`}
                >
                  {endpoint.method}
                </span>
                <h2 className="font-mono text-[18px] font-semibold text-[#0F172A] break-all">
                  {endpoint.path}
                </h2>
              </div>
              <p className="text-[14px] font-medium text-[#334155] mt-2">
                {endpoint.summary}
              </p>
              <p className="text-[13px] text-[#475569] mt-1 leading-relaxed">
                {endpoint.description}
              </p>

              {/* Governance & Contract Properties */}
              <div className="mt-5 pt-4 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-[12.5px]">
                <div>
                  <div className="text-[#64748B] text-[11.5px]">RBAC Scope</div>
                  <div className="font-mono font-medium text-[#1E3A5F] mt-0.5">
                    {endpoint.rbacScopes.join(', ')}
                  </div>
                </div>
                <div>
                  <div className="text-[#64748B] text-[11.5px]">SLA Target</div>
                  <div className="font-mono font-medium text-[#0F766E] mt-0.5 tabular-nums">
                    {endpoint.slaTarget}
                  </div>
                </div>
                <div>
                  <div className="text-[#64748B] text-[11.5px]">Pagination</div>
                  <div className="font-medium text-[#0F172A] mt-0.5">
                    {endpoint.pagination}
                  </div>
                </div>
                <div>
                  <div className="text-[#64748B] text-[11.5px]">Rate Limit</div>
                  <div className="text-[#334155] mt-0.5 tabular-nums">
                    {endpoint.rateLimit}
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 text-[12.5px]">
                <div className="inline-flex items-center gap-1.5 text-[#334155]">
                  <KeyRound className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
                  Idempotency:{' '}
                  <span className="font-mono font-medium text-[#0F172A]">
                    {endpoint.idempotencyRequired
                      ? `Required (${endpoint.idempotencyHeader})`
                      : 'Safe / Not required'}
                  </span>
                </div>
                <div className="inline-flex items-center gap-1.5 text-[#334155]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0F766E] shrink-0" aria-hidden="true" />
                  Audit Logged:{' '}
                  <span className="font-medium text-[#0F172A]">
                    {endpoint.auditLogged ? 'Yes (Audit_Log)' : 'Operational metrics only'}
                  </span>
                </div>
              </div>

              <div className="mt-3 text-[12px] text-[#64748B]">
                Compliance &amp; Privacy: {endpoint.dpdpNotes}
              </div>
            </div>

            {/* Parameters Table */}
            {endpoint.parameters.length > 0 && (
              <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
                <div className="px-5 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12.5px] font-semibold text-[#0F172A]">
                  Parameters &amp; Headers
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-[11.5px] font-semibold text-[#475569]">
                        <th className="py-2 px-4 whitespace-nowrap">Name</th>
                        <th className="py-2 px-3 whitespace-nowrap">In</th>
                        <th className="py-2 px-3 whitespace-nowrap">Type</th>
                        <th className="py-2 px-3 whitespace-nowrap">Required</th>
                        <th className="py-2 px-4">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] text-[12.5px]">
                      {endpoint.parameters.map((p) => (
                        <tr key={`${p.location}-${p.name}`}>
                          <td className="py-2.5 px-4 font-mono font-medium text-[#0F172A] whitespace-nowrap">
                            {p.name}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[12px] text-[#64748B] whitespace-nowrap">
                            {p.location}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[12px] text-[#334155] whitespace-nowrap">
                            {p.type}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-[12px] font-medium whitespace-nowrap ${
                              p.required ? 'text-[#B91C1C]' : 'text-[#64748B]'
                            }`}
                          >
                            {p.required ? 'Required' : 'Optional'}
                          </td>
                          <td className="py-2.5 px-4 text-[#334155]">
                            {p.description}
                            {p.example && (
                              <span className="block font-mono text-[11px] text-[#64748B] mt-0.5">
                                e.g. {p.example}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Request Body */}
            {endpoint.requestBodyJson && (
              <CodeBlock
                title={`Request Body — ${endpoint.requestSchemaName}`}
                language="json"
                code={endpoint.requestBodyJson}
                maxHeightClass="max-h-[320px]"
              />
            )}

            {/* Responses */}
            <div className="space-y-4">
              {endpoint.responses.map((resp) => (
                <CodeBlock
                  key={resp.status}
                  title={`HTTP ${resp.status} — ${resp.description}`}
                  language="json"
                  code={resp.exampleJson}
                  maxHeightClass="max-h-[340px]"
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
