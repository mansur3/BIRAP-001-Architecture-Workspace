import { Menu, FileDown } from 'lucide-react';
import type { SectionId } from '../types/blueprint';

interface TopBarProps {
  activeSection: SectionId;
  onOpenMobile: () => void;
  onOpenExport: () => void;
}

const SECTION_TITLES: Record<SectionId, string> = {
  overview: 'Architecture Overview',
  problems: 'Business Problem-to-Solution Matrix',
  roadmap: 'Release Roadmap',
  schemas: 'Database & Lakehouse Schema',
  openapi: 'OpenAPI 3.1 Contracts',
  export: 'Spec Bundle & Export',
};

export function TopBar({ activeSection, onOpenMobile, onOpenExport }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          className="lg:hidden p-2 -ml-2 text-[#334155] hover:bg-[#F1F4F8] rounded-md cursor-pointer shrink-0"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-[#64748B] hidden sm:inline whitespace-nowrap shrink-0">
            BIRAP-001
          </span>
          <span className="text-[#CBD5E1] hidden sm:inline" aria-hidden="true">
            /
          </span>
          <span className="font-semibold text-[#0F172A] truncate font-display">
            {SECTION_TITLES[activeSection]}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {activeSection !== 'export' && (
          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-[13px] font-medium text-white bg-[#1E3A5F] hover:bg-[#152C49] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileDown className="w-4 h-4" aria-hidden="true" />
            Export Specs
          </button>
        )}
      </div>
    </header>
  );
}
