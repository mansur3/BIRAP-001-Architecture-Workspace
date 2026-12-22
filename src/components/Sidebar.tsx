import {
  LayoutGrid,
  GitCompareArrows,
  CalendarRange,
  Database,
  FileCode2,
  FileDown,
  X,
} from 'lucide-react';
import type { SectionId } from '../types/blueprint';

interface SidebarProps {
  activeSection: SectionId;
  onSelect: (section: SectionId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  counts: {
    problems: number;
    modules: number;
    entities: number;
    endpoints: number;
  };
}

const NAV_ITEMS: Array<{
  id: SectionId;
  label: string;
  sublabel: string;
  icon: typeof LayoutGrid;
  countKey?: keyof SidebarProps['counts'];
}> = [
  {
    id: 'overview',
    label: 'Overview',
    sublabel: 'Scale, SLAs & Architecture',
    icon: LayoutGrid,
  },
  {
    id: 'problems',
    label: 'Problem Matrix',
    sublabel: 'BP-001 to BP-010 mapping',
    icon: GitCompareArrows,
    countKey: 'problems',
  },
  {
    id: 'roadmap',
    label: 'Release Roadmap',
    sublabel: '4 releases · R1 MVP to R4',
    icon: CalendarRange,
    countKey: 'modules',
  },
  {
    id: 'schemas',
    label: 'Data & Lakehouse',
    sublabel: 'SQL DDL & Delta schemas',
    icon: Database,
    countKey: 'entities',
  },
  {
    id: 'openapi',
    label: 'OpenAPI 3.1',
    sublabel: 'Contracts, RBAC & limits',
    icon: FileCode2,
    countKey: 'endpoints',
  },
  {
    id: 'export',
    label: 'Spec Bundle',
    sublabel: 'Markdown, SQL & YAML',
    icon: FileDown,
  },
];

export function Sidebar({
  activeSection,
  onSelect,
  mobileOpen,
  onCloseMobile,
  counts,
}: SidebarProps) {
  const handleSelect = (id: SectionId) => {
    onSelect(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E2E8F0]">
      <div className="flex items-center justify-between px-5 h-16 border-b border-[#E2E8F0] shrink-0">
        <div className="min-w-0">
          <div className="text-[15px] font-semibold tracking-tight text-[#0F172A] font-display whitespace-nowrap">
            BIRAP-001
          </div>
          <div className="text-[12px] text-[#64748B] truncate">
            Foundation Blueprint · v1.0
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 text-[#64748B] hover:text-[#0F172A] rounded-md cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Blueprint Sections" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <div className="px-2.5 pb-2 text-[11px] font-semibold text-[#64748B] tracking-wide">
          Step 1 Deliverables
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          const count = item.countKey ? counts[item.countKey] : undefined;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-start gap-3 px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#1E3A5F] text-white'
                  : 'text-[#334155] hover:bg-[#F1F4F8] hover:text-[#0F172A]'
              }`}
            >
              <Icon
                className={`w-4 h-4 mt-0.5 shrink-0 ${
                  isActive ? 'text-[#CBD5E1]' : 'text-[#64748B]'
                }`}
                aria-hidden="true"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13.5px] font-medium truncate whitespace-nowrap">
                    {item.label}
                  </span>
                  {count !== undefined && (
                    <span
                      className={`text-[11.5px] font-mono tabular-nums shrink-0 ${
                        isActive ? 'text-[#CBD5E1]' : 'text-[#64748B]'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </div>
                <div
                  className={`text-[11.5px] truncate mt-0.5 ${
                    isActive ? 'text-[#CBD5E1]' : 'text-[#64748B]'
                  }`}
                >
                  {item.sublabel}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#E2E8F0] bg-[#F8FAFC] shrink-0">
        <div className="text-[12px] font-medium text-[#0F172A]">Step 1 Gate Review</div>
        <p className="text-[11.5px] text-[#64748B] mt-1 leading-relaxed">
          Architectural foundation complete. Awaiting stakeholder confirmation before Step 2.
        </p>
        <div className="mt-2.5 text-[11px] text-[#64748B] font-mono tabular-nums">
          Mumbai Primary · Hyderabad DR
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[264px] shrink-0 h-screen sticky top-0">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Dismiss navigation backdrop"
            className="fixed inset-0 bg-[#0F172A]/40 cursor-pointer"
            onClick={onCloseMobile}
          />
          <aside className="relative w-[272px] max-w-[85vw] h-full shadow-xl z-10">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
