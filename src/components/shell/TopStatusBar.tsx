import { Lock, Menu, Moon, Sun } from 'lucide-react';
import { ROLE_ORDER, ROLE_POLICIES } from '../../security/rbac';
import type { DateRangeKey, RoleName, SynthBranch } from '../../types/platform';

interface TopStatusBarProps {
  activeRole: RoleName;
  onChangeRole: (role: RoleName) => void;
  selectedBranchId: string;
  onChangeBranch: (branchId: string) => void;
  branches: SynthBranch[];
  dateRange: DateRangeKey;
  onChangeDateRange: (range: DateRangeKey) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  onOpenMobile: () => void;
  telemetry: {
    tps: number;
    kafkaLag: number;
    p95Ms: number;
  };
}

export function TopStatusBar({
  activeRole,
  onChangeRole,
  selectedBranchId,
  onChangeBranch,
  branches,
  dateRange,
  onChangeDateRange,
  darkMode,
  onToggleDark,
  onOpenMobile,
  telemetry,
}: TopStatusBarProps) {
  const policy = ROLE_POLICIES[activeRole];
  const branchLocked = Boolean(policy.assignedBranchId);
  const featuredBranches = branches.slice(0, 12);
  const hasBkc = featuredBranches.some((b) => b.branchId === 'BRN-MUM-0042');
  const selectableBranches = hasBkc
    ? featuredBranches
    : [branches.find((b) => b.branchId === 'BRN-MUM-0042')!, ...featuredBranches].filter(Boolean);

  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0B1220]/95 backdrop-blur-sm border-b border-[#E2E8F0] dark:border-[#1E293B]">
      <div className="min-h-14 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Mobile Trigger + Live Simulated Telemetry Strip */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenMobile}
            aria-label="Open navigation menu"
            className="lg:hidden p-1.5 -ml-1 rounded-md text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="hidden md:flex items-center gap-3 text-[11.5px] font-mono tabular-nums text-[#334155] dark:text-[#CBD5E1]">
            <div className="flex items-center gap-1.5 whitespace-nowrap" title="Simulated 10M events/day live scaled rate">
              <span className="w-2 h-2 rounded-full bg-[#16A34A]" aria-hidden="true" />
              <span className="font-semibold text-[#0F172A] dark:text-white">{telemetry.tps.toLocaleString('en-IN')} TPS</span>
              <span className="text-[#64748B] dark:text-[#94A3B8]">(10M/d)</span>
            </div>
            <span className="text-[#CBD5E1] dark:text-[#334155]" aria-hidden="true">|</span>
            <div className="whitespace-nowrap">
              <span className="text-[#64748B] dark:text-[#94A3B8]">Lag:</span>{' '}
              <span className={telemetry.kafkaLag > 1200 ? 'text-[#B45309] dark:text-[#FBBF24] font-semibold' : 'text-[#0F766E] dark:text-[#5EEAD4] font-semibold'}>
                {telemetry.kafkaLag.toLocaleString('en-IN')} msgs
              </span>
            </div>
            <span className="text-[#CBD5E1] dark:text-[#334155]" aria-hidden="true">|</span>
            <div className="whitespace-nowrap">
              <span className="text-[#64748B] dark:text-[#94A3B8]">p95:</span>{' '}
              <span className="px-1.5 py-0.5 rounded bg-[#F1F5F9] dark:bg-[#1E293B] text-[#0F766E] dark:text-[#5EEAD4] font-semibold">
                {telemetry.p95Ms}ms
              </span>
            </div>
          </div>
        </div>

        {/* Right: Global Branch, Date Range, Role Switcher, Theme */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Branch Filter (Locked for Branch Manager RLS) */}
          <div className="relative flex items-center">
            <label htmlFor="global-branch-select" className="sr-only">
              Global Branch Filter
            </label>
            {branchLocked && (
              <Lock className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24] mr-1 shrink-0" aria-hidden="true" />
            )}
            <select
              id="global-branch-select"
              value={branchLocked ? policy.assignedBranchId : selectedBranchId}
              disabled={branchLocked}
              onChange={(e) => onChangeBranch(e.target.value)}
              className="max-w-[216px] px-2.5 py-1.5 text-[12px] bg-[#F8FAFC] dark:bg-[#162032] border border-[#CBD5E1] dark:border-[#334155] rounded-md text-[#0F172A] dark:text-[#F1F5F9] disabled:opacity-80 disabled:cursor-not-allowed cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30"
              title={branchLocked ? `Row-level security locked to ${policy.assignedBranchId}` : 'Filter across 500 simulated branches'}
            >
              <option value="ALL">All 500 Branches</option>
              {selectableBranches.map((b) => (
                <option key={b.branchId} value={b.branchId}>
                  {b.branchId} · {b.city}
                </option>
              ))}
            </select>
          </div>

          {/* Date Range Filter */}
          <label htmlFor="global-daterange-select" className="sr-only">
            Global Date Range
          </label>
          <select
            id="global-daterange-select"
            value={dateRange}
            onChange={(e) => onChangeDateRange(e.target.value as DateRangeKey)}
            className="px-2.5 py-1.5 text-[12px] bg-[#F8FAFC] dark:bg-[#162032] border border-[#CBD5E1] dark:border-[#334155] rounded-md text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30"
          >
            <option value="24h">Last 24h</option>
            <option value="7d">Last 7d</option>
            <option value="30d">Last 30d</option>
            <option value="90d">Last 90d</option>
          </select>

          {/* 9-Role RBAC Switcher */}
          <label htmlFor="global-role-switcher" className="sr-only">
            Active RBAC Role
          </label>
          <select
            id="global-role-switcher"
            value={activeRole}
            onChange={(e) => onChangeRole(e.target.value as RoleName)}
            className="px-2.5 py-1.5 text-[12px] font-medium bg-[#1E3A5F] text-white dark:bg-[#1E40AF] border border-[#1E3A5F] dark:border-[#3B82F6] rounded-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/40"
          >
            {ROLE_ORDER.map((r) => (
              <option key={r} value={r} className="bg-white text-[#0F172A] dark:bg-[#0F172A] dark:text-white">
                {r}
              </option>
            ))}
          </select>

          {/* Light / Dark Theme Toggle */}
          <button
            type="button"
            onClick={onToggleDark}
            aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
            className="p-1.5 rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#162032] text-[#334155] dark:text-[#E2E8F0] hover:bg-[#E2E8F0] dark:hover:bg-[#1E293B] transition-colors cursor-pointer shrink-0"
          >
            {darkMode ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
          </button>
        </div>
      </div>
    </header>
  );
}
