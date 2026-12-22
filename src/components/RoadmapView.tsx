import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, ArrowUpRight } from 'lucide-react';
import { RELEASES, ROADMAP_MODULES } from '../data/roadmap';
import { filterModules } from '../utils/specExport';
import type { ReleaseCode } from '../types/blueprint';

interface RoadmapViewProps {
  onJumpToEntity: (entityName: string) => void;
}

export function RoadmapView({ onJumpToEntity }: RoadmapViewProps) {
  const [activeRelease, setActiveRelease] = useState<ReleaseCode | 'ALL'>('ALL');
  const [expandedCodes, setExpandedCodes] = useState<Set<string>>(() => new Set(['01', '03']));

  const toggleModule = (code: string) => {
    setExpandedCodes((prev) => {
      const next = new Set(prev);
      if (next.has(code)) {
        next.delete(code);
      } else {
        next.add(code);
      }
      return next;
    });
  };

  const visibleReleases = useMemo(
    () =>
      activeRelease === 'ALL'
        ? RELEASES
        : RELEASES.filter((r) => r.code === activeRelease),
    [activeRelease]
  );

  const totalVisibleModules = useMemo(
    () => filterModules(ROADMAP_MODULES, activeRelease, '').length,
    [activeRelease]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-[#0F172A]">
            Release Roadmap (4 Releases · 12 Modules)
          </h1>
          <p className="text-[14px] text-[#475569] mt-1">
            Phased delivery sequencing from R1 MVP ingestion and real-time fraud through R4 enterprise BI and multi-region DR hardening.
          </p>
        </div>
        <div className="text-[12.5px] font-mono text-[#64748B] tabular-nums whitespace-nowrap shrink-0">
          {totalVisibleModules} of {ROADMAP_MODULES.length} modules
        </div>
      </div>

      {/* Release Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#E2E8F0]/70 rounded-lg"
          role="tablist"
          aria-label="Filter releases"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeRelease === 'ALL'}
            onClick={() => setActiveRelease('ALL')}
            className={`px-3 py-1.5 text-[12.5px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeRelease === 'ALL'
                ? 'bg-white text-[#0F172A] shadow-sm'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            All Releases (12)
          </button>
          {RELEASES.map((rel) => {
            const count = ROADMAP_MODULES.filter((m) => m.release === rel.code).length;
            const active = activeRelease === rel.code;
            return (
              <button
                key={rel.code}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveRelease(rel.code)}
                className={`px-3 py-1.5 text-[12.5px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {rel.code}{rel.code === 'R1' ? ' MVP' : ''} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-[12.5px]">
          <button
            type="button"
            onClick={() => setExpandedCodes(new Set(ROADMAP_MODULES.map((m) => m.code)))}
            className="text-[#1E3A5F] hover:underline font-medium cursor-pointer"
          >
            Expand All
          </button>
          <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setExpandedCodes(new Set())}
            className="text-[#64748B] hover:text-[#0F172A] font-medium cursor-pointer"
          >
            Collapse All
          </button>
        </div>
      </div>

      {/* Release Timeline Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {RELEASES.map((rel) => {
          const mods = ROADMAP_MODULES.filter((m) => m.release === rel.code);
          const highlighted = activeRelease === 'ALL' || activeRelease === rel.code;
          return (
            <button
              key={rel.code}
              type="button"
              onClick={() => setActiveRelease(activeRelease === rel.code ? 'ALL' : rel.code)}
              className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                highlighted
                  ? 'bg-white border-[#CBD5E1] hover:border-[#1E3A5F]'
                  : 'bg-[#F8FAFC] border-[#E2E8F0] opacity-65 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11.5px] font-mono text-[#64748B]">
                <span className="font-semibold text-[#1E3A5F]">{rel.code}</span>
                <span>{rel.timeline}</span>
              </div>
              <div className="text-[14px] font-semibold text-[#0F172A] mt-1.5 leading-snug">
                {rel.title.replace(/^Release \d+ — /, '')}
              </div>
              <div className="mt-2 text-[12px] text-[#64748B] font-mono">
                Modules: {mods.map((m) => m.code).join(', ')}
              </div>
            </button>
          );
        })}
      </div>

      {/* Detailed Release Sections */}
      <div className="space-y-6">
        {visibleReleases.map((rel) => {
          const mods = ROADMAP_MODULES.filter((m) => m.release === rel.code);
          return (
            <section
              key={rel.code}
              aria-label={rel.title}
              className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden"
            >
              <div className="px-5 py-4 bg-[#F8FAFC] border-b border-[#E2E8F0]">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-[16px] font-semibold text-[#0F172A]">
                    {rel.title}
                  </h2>
                  <span className="text-[12px] font-mono text-[#64748B] whitespace-nowrap">
                    {rel.timeline} · {mods.length} modules
                  </span>
                </div>
                <p className="text-[13px] text-[#334155] mt-1.5 max-w-4xl">
                  {rel.objective}
                </p>
                <div className="text-[12px] text-[#0F766E] mt-2 font-medium">
                  Release Gate: {rel.gateCriteria}
                </div>
              </div>

              <div className="divide-y divide-[#E2E8F0]">
                {mods.map((mod) => {
                  const isOpen = expandedCodes.has(mod.code);
                  return (
                    <div key={mod.code}>
                      <button
                        type="button"
                        onClick={() => toggleModule(mod.code)}
                        aria-expanded={isOpen}
                        className="w-full px-5 py-4 flex items-start justify-between gap-4 text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                            <span className="font-mono text-[13px] font-semibold text-[#1E3A5F] tabular-nums">
                              {mod.code}.
                            </span>
                            <span className="text-[14.5px] font-semibold text-[#0F172A]">
                              {mod.name}
                            </span>
                            <span className="text-[12px] text-[#64748B]">
                              · {mod.owner}
                            </span>
                          </div>
                          <p className="text-[13px] text-[#475569] mt-1 leading-relaxed max-w-4xl">
                            {mod.summary}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 pt-0.5 text-[#64748B]">
                          <span className="hidden sm:inline text-[12px] font-medium">
                            {isOpen ? 'Hide specs' : 'View specs'}
                          </span>
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-4 h-4" aria-hidden="true" />
                          )}
                        </div>
                      </button>

                      {isOpen && (
                        <div className="px-5 pb-5 pt-1 bg-[#FAFBFC] border-t border-[#E2E8F0]/70 grid grid-cols-1 lg:grid-cols-3 gap-5">
                          <div>
                            <div className="text-[11.5px] font-semibold text-[#475569] mb-2">
                              Key Deliverables
                            </div>
                            <ul className="space-y-1.5 text-[12.5px] text-[#334155]">
                              {mod.deliverables.map((d) => (
                                <li key={d} className="leading-snug flex gap-2">
                                  <span className="text-[#94A3B8] select-none">—</span>
                                  <span>{d}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="space-y-3">
                            <div>
                              <div className="text-[11.5px] font-semibold text-[#475569] mb-1">
                                Exit Criteria
                              </div>
                              <p className="text-[12.5px] text-[#0F766E] leading-relaxed">
                                {mod.exitCriteria}
                              </p>
                            </div>
                            <div>
                              <div className="text-[11.5px] font-semibold text-[#475569] mb-1">
                                Upstream Dependencies
                              </div>
                              <div className="text-[12.5px] text-[#475569]">
                                {mod.dependencies.join(' · ')}
                              </div>
                            </div>
                          </div>

                          <div className="space-y-3">
                            <div>
                              <div className="text-[11.5px] font-semibold text-[#475569] mb-1">
                                Core Entities
                              </div>
                              <div className="flex flex-wrap gap-x-3 gap-y-1">
                                {mod.keyEntities.map((ent) => (
                                  <button
                                    key={ent}
                                    type="button"
                                    onClick={() => onJumpToEntity(ent)}
                                    className="inline-flex items-center gap-0.5 font-mono text-[12px] text-[#1E3A5F] hover:underline cursor-pointer"
                                  >
                                    {ent}
                                    <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div>
                              <div className="text-[11.5px] font-semibold text-[#475569] mb-1">
                                Related APIs
                              </div>
                              <div className="space-y-0.5 font-mono text-[11.5px] text-[#334155]">
                                {mod.relatedEndpoints.map((ep) => (
                                  <div key={ep}>{ep}</div>
                                ))}
                              </div>
                            </div>
                            <div>
                              <div className="text-[11.5px] font-semibold text-[#475569] mb-1">
                                Compliance Mapping
                              </div>
                              <div className="text-[12px] text-[#64748B]">
                                {mod.regulatoryTags.join(' · ')}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
