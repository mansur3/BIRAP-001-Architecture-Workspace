import {
  Activity,
  BarChart3,
  Coins,
  Database,
  FileCheck2,
  FileCode2,
  GitCompareArrows,
  Lock,
  ShieldAlert,
  ShieldCheck,
  TrendingDown,
  Users,
  X,
} from 'lucide-react';
import { ROUTE_META, ROLE_POLICIES, canAccessRoute } from '../../security/rbac';
import type { RoleName, RouteId } from '../../types/platform';

interface PlatformSidebarProps {
  activeRoute: RouteId;
  activeRole: RoleName;
  onSelectRoute: (route: RouteId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const ROUTE_ICONS: Record<RouteId, typeof Activity> = {
  overview: BarChart3,
  lakehouse: Database,
  fraud: ShieldAlert,
  'credit-risk': TrendingDown,
  aml: ShieldCheck,
  customers: Users,
  reconciliation: GitCompareArrows,
  regulatory: FileCheck2,
  mlops: Activity,
  finops: Coins,
  governance: Lock,
  admin: FileCode2,
};

const GROUPS: Array<'Overview' | 'Data & Risk' | 'Intelligence' | 'Platform'> = [
  'Overview',
  'Data & Risk',
  'Intelligence',
  'Platform',
];

export function PlatformSidebar({
  activeRoute,
  activeRole,
  onSelectRoute,
  mobileOpen,
  onCloseMobile,
}: PlatformSidebarProps) {
  const policy = ROLE_POLICIES[activeRole];

  const handleSelect = (id: RouteId) => {
    onSelectRoute(id);
    onCloseMobile();
  };

  const content = (
    <div className="flex flex-col h-full bg-white dark:bg-[#0B1220] border-r border-[#E2E8F0] dark:border-[#1E293B]">
      {/* Brand Header */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1E293B] shrink-0">
        <div className="min-w-0">
          <div className="text-[15px] font-bold tracking-tight text-[#0F172A] dark:text-white font-display whitespace-nowrap">
            BIRAP-001
          </div>
          <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
            Risk &amp; Intelligence Platform
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-md text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav aria-label="Platform Navigation" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {GROUPS.map((group) => {
          const items = ROUTE_META.filter((r) => r.shortGroup === group);
          return (
            <div key={group} className="space-y-0.5">
              <div className="px-2.5 pb-1 text-[11px] font-semibold text-[#64748B] dark:text-[#64748B]">
                {group}
              </div>
              {items.map((item) => {
                const Icon = ROUTE_ICONS[item.id];
                const allowed = canAccessRoute(activeRole, item.id);
                const active = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-left text-[12.5px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1E3A5F] text-white dark:bg-[#2563EB] font-medium'
                        : allowed
                        ? 'text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#162032] hover:text-[#0F172A] dark:hover:text-white'
                        : 'text-[#94A3B8] dark:text-[#475569] hover:bg-[#F8FAFC] dark:hover:bg-[#111927]'
                    }`}
                    title={allowed ? item.description : `Restricted for ${activeRole}`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate flex-1">{item.label}</span>
                    {!allowed && (
                      <Lock className="w-3 h-3 shrink-0 opacity-70" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Active Role Footer */}
      <div className="p-3.5 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A] shrink-0">
        <div className="text-[11.5px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
          {policy.actorName}
        </div>
        <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
          {policy.department}
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[10.5px] font-mono text-[#64748B] dark:text-[#94A3B8]">
          <span>PII: {policy.piiVisibility}</span>
          <span>{policy.readOnly ? 'Read-Only' : 'Read/Write'}</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[248px] shrink-0 h-screen sticky top-0">
        {content}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Dismiss navigation backdrop"
            className="fixed inset-0 bg-[#0F172A]/50 cursor-pointer"
            onClick={onCloseMobile}
          />
          <aside className="relative w-[264px] max-w-[85vw] h-full shadow-xl z-10">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
