import { ROLE_POLICIES, getEffectiveBranchFilter } from '../security/rbac';
import {
  maskAadhaar,
  maskAccountNumber,
  maskMobile,
  maskName,
  maskPan,
} from '../utils/security';
import type {
  DateRangeKey,
  RoleName,
  SynthAccount,
  SynthAmlCase,
  SynthCustomer,
  SynthFraudAlert,
  SynthLoan,
  SynthReconBreak,
  SynthTransaction,
} from '../types/platform';

export interface RequestContext {
  role: RoleName;
  selectedBranchId: string;
  dateRange: DateRangeKey;
}

export function dateRangeToDays(range: DateRangeKey): number {
  switch (range) {
    case '24h':
      return 1;
    case '7d':
      return 7;
    case '30d':
      return 30;
    case '90d':
      return 90;
  }
}

export interface MaskedCustomerView extends Omit<SynthCustomer, 'cbsCifRaw' | 'fullNameRaw' | 'panRaw' | 'aadhaarRaw' | 'mobileRaw' | 'emailRaw'> {
  displayName: string;
  panDisplay: string;
  aadhaarDisplay: string;
  mobileDisplay: string;
  cifDisplay: string;
  piiState: 'FULL' | 'PARTIAL' | 'MASKED' | 'NONE';
}

export function applyCustomerMiddleware(
  customers: SynthCustomer[],
  ctx: RequestContext
): { rows: MaskedCustomerView[]; effectiveBranch: string; piiMode: string } {
  const policy = ROLE_POLICIES[ctx.role];
  const effectiveBranch = getEffectiveBranchFilter(ctx.role, ctx.selectedBranchId);

  const filtered =
    effectiveBranch === 'ALL'
      ? customers
      : customers.filter((c) => c.branchId === effectiveBranch);

  const rows: MaskedCustomerView[] = filtered.map((c) => {
    const { cbsCifRaw, fullNameRaw, panRaw, aadhaarRaw, mobileRaw, emailRaw: _email, ...rest } = c;
    return {
      ...rest,
      displayName: maskName(fullNameRaw, policy.piiVisibility),
      panDisplay: maskPan(panRaw, c.panToken, policy.piiVisibility),
      aadhaarDisplay: maskAadhaar(aadhaarRaw, policy.piiVisibility),
      mobileDisplay: maskMobile(mobileRaw, policy.piiVisibility),
      cifDisplay:
        policy.piiVisibility === 'FULL'
          ? cbsCifRaw
          : policy.piiVisibility === 'NONE'
          ? 'REDACTED'
          : c.cbsCifToken,
      piiState: policy.piiVisibility,
    };
  });

  return {
    rows,
    effectiveBranch,
    piiMode: policy.piiVisibility,
  };
}

export function applyAccountMiddleware(
  accounts: SynthAccount[],
  ctx: RequestContext
): Array<Omit<SynthAccount, 'accountNumberRaw'> & { accountNumberDisplay: string }> {
  const policy = ROLE_POLICIES[ctx.role];
  const effectiveBranch = getEffectiveBranchFilter(ctx.role, ctx.selectedBranchId);
  return accounts
    .filter((a) => effectiveBranch === 'ALL' || a.branchId === effectiveBranch)
    .map(({ accountNumberRaw, ...rest }) => ({
      ...rest,
      accountNumberDisplay: maskAccountNumber(accountNumberRaw, policy.piiVisibility),
    }));
}

export function applyTransactionMiddleware(
  txns: SynthTransaction[],
  ctx: RequestContext
): SynthTransaction[] {
  const effectiveBranch = getEffectiveBranchFilter(ctx.role, ctx.selectedBranchId);
  const maxDays = dateRangeToDays(ctx.dateRange);
  return txns.filter(
    (t) =>
      (effectiveBranch === 'ALL' || t.branchId === effectiveBranch) &&
      t.daysAgo <= maxDays
  );
}

export function applyLoanMiddleware(loans: SynthLoan[], ctx: RequestContext): SynthLoan[] {
  const effectiveBranch = getEffectiveBranchFilter(ctx.role, ctx.selectedBranchId);
  return loans.filter((l) => effectiveBranch === 'ALL' || l.branchId === effectiveBranch);
}

export function applyFraudMiddleware(
  alerts: SynthFraudAlert[],
  ctx: RequestContext
): SynthFraudAlert[] {
  const effectiveBranch = getEffectiveBranchFilter(ctx.role, ctx.selectedBranchId);
  const maxDays = dateRangeToDays(ctx.dateRange);
  return alerts.filter(
    (a) =>
      (effectiveBranch === 'ALL' || a.branchId === effectiveBranch) &&
      a.daysAgo <= maxDays
  );
}

export function applyAmlMiddleware(
  cases: SynthAmlCase[],
  ctx: RequestContext
): SynthAmlCase[] {
  const effectiveBranch = getEffectiveBranchFilter(ctx.role, ctx.selectedBranchId);
  const maxDays = dateRangeToDays(ctx.dateRange);
  return cases.filter(
    (c) =>
      (effectiveBranch === 'ALL' || c.branchId === effectiveBranch) &&
      c.daysAgo <= maxDays
  );
}

export function applyReconMiddleware(
  breaks: SynthReconBreak[],
  ctx: RequestContext
): SynthReconBreak[] {
  const effectiveBranch = getEffectiveBranchFilter(ctx.role, ctx.selectedBranchId);
  const maxDays = dateRangeToDays(ctx.dateRange);
  return breaks.filter(
    (b) =>
      (effectiveBranch === 'ALL' || b.branchId === effectiveBranch) &&
      b.daysAgo <= maxDays
  );
}

export function assertMutationAllowed(
  role: RoleName,
  action:
    | 'DISPOSE_FRAUD'
    | 'UPDATE_AML'
    | 'RUN_RECON'
    | 'PROMOTE_MODEL'
    | 'RETRY_SOURCE'
    | 'SIMULATE_BATCH'
    | 'INJECT_DLQ'
    | 'REPLAY_DLQ'
    | 'APPROVE_DLQ_CORRECTION'
    | 'REGULATORY_EXPORT'
    | 'REGULATORY_APPROVE'
): { allowed: boolean; reason?: string } {
  const policy = ROLE_POLICIES[role];
  if (action === 'REGULATORY_EXPORT') {
    const canExport =
      role === 'Compliance Officer' ||
      role === 'Platform Administrator' ||
      role === 'Finance Analyst' ||
      role === 'Auditor';
    return canExport
      ? { allowed: true }
      : {
          allowed: false,
          reason: `Role "${role}" is not authorized to export statutory regulatory packages.`,
        };
  }
  if (policy.readOnly) {
    return {
      allowed: false,
      reason: `Blocked by RBAC middleware: ${role} operates in strictly read-only mode.`,
    };
  }
  if (action === 'DISPOSE_FRAUD' && !policy.canDisposeFraud) {
    return { allowed: false, reason: `Role "${role}" lacks fraud:dispose scope.` };
  }
  if (action === 'UPDATE_AML' && !policy.canUpdateAml) {
    return { allowed: false, reason: `Role "${role}" lacks aml:update scope.` };
  }
  if (action === 'REGULATORY_APPROVE' && !policy.canUpdateAml && role !== 'Platform Administrator') {
    return {
      allowed: false,
      reason: `Role "${role}" lacks maker-checker regulatory approval authority (Compliance Officer or Platform Admin required).`,
    };
  }
  if (action === 'RUN_RECON' && !policy.canRunRecon) {
    return { allowed: false, reason: `Role "${role}" lacks recon:run scope.` };
  }
  if (action === 'PROMOTE_MODEL' && !policy.canPromoteModel) {
    return { allowed: false, reason: `Role "${role}" lacks admin:write / model promotion authority.` };
  }
  if (
    (action === 'RETRY_SOURCE' ||
      action === 'SIMULATE_BATCH' ||
      action === 'INJECT_DLQ' ||
      action === 'REPLAY_DLQ' ||
      action === 'APPROVE_DLQ_CORRECTION') &&
    !policy.canManageDataOps
  ) {
    return {
      allowed: false,
      reason: `Role "${role}" lacks data-ops / dlq:replay authority (Platform Admin or Data Engineer required).`,
    };
  }
  return { allowed: true };
}
