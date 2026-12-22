import { Lock, ArrowLeft } from 'lucide-react';
import { ROLE_POLICIES, ROUTE_META } from '../../security/rbac';
import type { RoleName, RouteId } from '../../types/platform';

interface AccessDeniedViewProps {
  role: RoleName;
  route: RouteId;
  onReturnOverview: () => void;
}

export function AccessDeniedView({ role, route, onReturnOverview }: AccessDeniedViewProps) {
  const policy = ROLE_POLICIES[role];
  const meta = ROUTE_META.find((r) => r.id === route);

  return (
    <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg p-8 sm:p-10 max-w-2xl mx-auto mt-6">
      <div className="flex items-start gap-4">
        <div className="p-2.5 rounded-lg bg-[#FEF2F2] dark:bg-[#7F1D1D]/30 text-[#B91C1C] dark:text-[#FCA5A5] shrink-0">
          <Lock className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-[20px] font-bold text-[#0F172A] dark:text-white">
            Access Restricted by RBAC Policy
          </h1>
          <p className="text-[13.5px] text-[#475569] dark:text-[#94A3B8] mt-1.5 leading-relaxed">
            Your active role <span className="font-semibold text-[#0F172A] dark:text-white">{role}</span> does
            not hold authorization to access <span className="font-medium text-[#0F172A] dark:text-white">{meta?.label ?? route}</span>.
            This access attempt has been recorded in the tamper-evident <span className="font-mono">Audit_Log</span>.
          </p>
          <div className="mt-4 text-[12px] text-[#64748B] dark:text-[#94A3B8] font-mono">
            Granted scopes: {policy.scopes.join(', ')}
          </div>
          <button
            type="button"
            onClick={onReturnOverview}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-[13px] font-medium text-white bg-[#1E3A5F] hover:bg-[#152C49] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-md transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Return to Executive Overview
          </button>
        </div>
      </div>
    </div>
  );
}
