import { useMemo, useState } from 'react';
import { Search, ArrowUpRight, RotateCcw } from 'lucide-react';
import { PROBLEM_SOLUTIONS } from '../data/problems';
import { filterProblems } from '../utils/specExport';
import type { ReleaseCode } from '../types/blueprint';

interface ProblemMatrixViewProps {
  onJumpToEndpoint: (endpointId: string) => void;
  onJumpToEntity: (entityName: string) => void;
}

const RELEASE_FILTERS: Array<{ value: ReleaseCode | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'All Releases' },
  { value: 'R1', label: 'R1 MVP' },
  { value: 'R2', label: 'R2 Core' },
  { value: 'R3', label: 'R3 Compliance' },
];

export function ProblemMatrixView({
  onJumpToEndpoint,
  onJumpToEntity,
}: ProblemMatrixViewProps) {
  const [query, setQuery] = useState('');
  const [release, setRelease] = useState<ReleaseCode | 'ALL'>('ALL');
  const [domain, setDomain] = useState<string>('ALL');
  const [selectedId, setSelectedId] = useState<string>('BP-002');

  const domains = useMemo(
    () => Array.from(new Set(PROBLEM_SOLUTIONS.map((p) => p.domain))),
    []
  );

  const filtered = useMemo(
    () => filterProblems(PROBLEM_SOLUTIONS, query, release, domain),
    [query, release, domain]
  );

  const selected = useMemo(
    () =>
      filtered.find((p) => p.id === selectedId) ??
      filtered[0] ??
      null,
    [filtered, selectedId]
  );

  const resetFilters = () => {
    setQuery('');
    setRelease('ALL');
    setDomain('ALL');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-[#0F172A]">
            Business Problem-to-Solution Matrix
          </h1>
          <p className="text-[14px] text-[#475569] mt-1">
            Traceability from BP-001 through BP-010 to root causes, architectural controls, API contracts, and measurable KPI targets.
          </p>
        </div>
        <div className="text-[12.5px] font-mono text-[#64748B] tabular-nums whitespace-nowrap shrink-0">
          Showing {filtered.length} of {PROBLEM_SOLUTIONS.length} challenges
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <label htmlFor="bp-search" className="sr-only">
              Search business problems
            </label>
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              id="bp-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search BP ID, title, endpoint, KPI..."
              className="w-full pl-9 pr-3 py-2 text-[13px] bg-white border border-[#CBD5E1] rounded-md text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F]"
            />
          </div>

          <label htmlFor="bp-domain" className="sr-only">
            Filter by domain
          </label>
          <select
            id="bp-domain"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            className="px-3 py-2 text-[13px] bg-white border border-[#CBD5E1] rounded-md text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 focus:border-[#1E3A5F] cursor-pointer"
          >
            <option value="ALL">All Domains</option>
            {domains.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#E2E8F0]/70 rounded-lg self-start lg:self-auto" role="tablist" aria-label="Filter by release">
          {RELEASE_FILTERS.map((rf) => {
            const active = release === rf.value;
            return (
              <button
                key={rf.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRelease(rf.value)}
                className={`px-3 py-1.5 text-[12px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {rf.label}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-10 text-center">
          <div className="text-[15px] font-semibold text-[#0F172A]">No matching problems</div>
          <p className="text-[13px] text-[#64748B] mt-1">
            Adjust your search query or release/domain filter to view BP-001 through BP-010.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-[13px] font-medium text-white bg-[#1E3A5F] hover:bg-[#152C49] rounded-md cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Matrix Table */}
          <div className="xl:col-span-8 bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full table-fixed text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11.5px] font-semibold text-[#475569]">
                    <th className="py-2.5 px-3 w-[10%]">ID</th>
                    <th className="py-2.5 px-2.5 w-[31%]">Business Challenge</th>
                    <th className="py-2.5 px-2 w-[7%]">Rel.</th>
                    <th className="py-2.5 px-2.5 w-[29%]">API Endpoint</th>
                    <th className="py-2.5 px-3 w-[23%]">Target KPI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[12.5px]">
                  {filtered.map((item) => {
                    const isSelected = selected?.id === item.id;
                    return (
                      <tr
                        key={item.id}
                        className={`transition-colors ${
                          isSelected ? 'bg-[#1E3A5F]/[0.06]' : 'hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <td className="py-3 px-3 align-top">
                          <button
                            type="button"
                            onClick={() => setSelectedId(item.id)}
                            className="font-mono text-[12px] font-semibold text-[#1E3A5F] hover:underline cursor-pointer text-left"
                            aria-label={`Inspect ${item.id}: ${item.title}`}
                          >
                            {item.id}
                          </button>
                        </td>
                        <td className="py-3 px-2.5 align-top break-words">
                          <button
                            type="button"
                            onClick={() => setSelectedId(item.id)}
                            className="text-left cursor-pointer group"
                          >
                            <div className="font-medium text-[#0F172A] group-hover:text-[#1E3A5F] leading-snug">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-[#64748B] mt-0.5">
                              {item.domain} · {item.severity}
                            </div>
                          </button>
                        </td>
                        <td className="py-3 px-2 font-mono text-[12px] text-[#334155] align-top">
                          {item.release}
                        </td>
                        <td className="py-3 px-2.5 align-top break-all">
                          <button
                            type="button"
                            onClick={() => onJumpToEndpoint(item.apiEndpointId)}
                            className="inline-flex items-start gap-1 font-mono text-[11px] text-[#0F766E] hover:underline cursor-pointer text-left leading-snug"
                            aria-label={`Open OpenAPI spec for ${item.apiEndpoint}`}
                          >
                            <span>{item.apiEndpoint}</span>
                            <ArrowUpRight className="w-3 h-3 shrink-0 mt-0.5" aria-hidden="true" />
                          </button>
                        </td>
                        <td className="py-3 px-3 text-[12px] text-[#334155] align-top tabular-nums break-words leading-snug">
                          {item.target}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Detail Inspector */}
          {selected && (
            <aside
              aria-label="Selected problem traceability details"
              className="xl:col-span-4 bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-5 xl:sticky xl:top-20"
            >
              <div className="pb-4 border-b border-[#E2E8F0]">
                <div className="flex items-center justify-between gap-2 text-[12px] text-[#64748B] font-mono">
                  <span>{selected.id} · {selected.release}</span>
                  <span>{selected.severity}</span>
                </div>
                <h2 className="text-[17px] font-semibold text-[#0F172A] mt-1.5 leading-snug">
                  {selected.title}
                </h2>
                <div className="text-[12px] text-[#64748B] mt-1">
                  {selected.domain} · Module {selected.moduleRef}
                </div>
              </div>

              <div>
                <div className="text-[11.5px] font-semibold text-[#475569] mb-1">
                  Root Cause
                </div>
                <p className="text-[13px] text-[#334155] leading-relaxed">
                  {selected.rootCause}
                </p>
              </div>

              <div>
                <div className="text-[11.5px] font-semibold text-[#475569] mb-1">
                  Technical Control
                </div>
                <p className="text-[13px] text-[#334155] leading-relaxed">
                  {selected.technicalControl}
                </p>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] grid grid-cols-1 gap-3">
                <div>
                  <div className="text-[11.5px] font-semibold text-[#475569]">
                    Measurable KPI — {selected.kpiMetric}
                  </div>
                  <div className="mt-1 text-[12.5px] text-[#64748B]">
                    Baseline: <span className="text-[#334155] tabular-nums">{selected.baseline}</span>
                  </div>
                  <div className="text-[12.5px] text-[#64748B]">
                    Target: <span className="text-[#0F766E] font-medium tabular-nums">{selected.target}</span>
                  </div>
                </div>

                <div>
                  <div className="text-[11.5px] font-semibold text-[#475569] mb-1.5">
                    Linked Entities
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1">
                    {selected.entitiesInvolved.map((ent) => (
                      <button
                        key={ent}
                        type="button"
                        onClick={() => onJumpToEntity(ent)}
                        className="font-mono text-[12px] text-[#1E3A5F] hover:underline cursor-pointer"
                      >
                        {ent}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onJumpToEndpoint(selected.apiEndpointId)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-[13px] font-medium text-white bg-[#1E3A5F] hover:bg-[#152C49] rounded-md transition-colors cursor-pointer"
              >
                Inspect {selected.apiEndpoint}
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
