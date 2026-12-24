// Plan rules as pure functions. No database or "server-only" imports, so
// scripts/check-entitlements.ts can test them. Server code reads grants through src/lib/entitlements.ts.
//
// Plans say what an account may use. They never delete content: an expired or
// revoked plan keeps every record, and only the features below stop working.

export type PlanCode = "FREE" | "PRO" | "BUSINESS";

export type PlanLimits = {
  maxPortfolios: number;
  // Custom domains per portfolio. 0 means custom domains are not allowed.
  maxCustomDomains: number;
  blog: boolean;
  cvGenerator: boolean;
  qrCode: boolean;
  // Paid templates need any plan above FREE.
  paidTemplates: boolean;
};

// No prices here. Billing waits for a payment provider decision.
export const PLAN_LIMITS: Record<PlanCode, PlanLimits> = {
  FREE: { maxPortfolios: 1, maxCustomDomains: 0, blog: false, cvGenerator: false, qrCode: false, paidTemplates: false },
  // Pro's portfolio count is not in the decided limits; it is set to 1 here, the same as Free.
  PRO: { maxPortfolios: 1, maxCustomDomains: 1, blog: true, cvGenerator: true, qrCode: true, paidTemplates: true },
  BUSINESS: { maxPortfolios: 3, maxCustomDomains: 3, blog: true, cvGenerator: true, qrCode: true, paidTemplates: true },
};

export function planLimits(plan: PlanCode): PlanLimits {
  return PLAN_LIMITS[plan];
}

export type GrantRow = {
  id: string;
  plan: PlanCode;
  startsAt: Date;
  expiresAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
};

// A grant is active when it is not revoked, has started, and has not expired.
export function isGrantActive(grant: GrantRow, now: Date): boolean {
  if (grant.revokedAt) return false;
  if (grant.startsAt.getTime() > now.getTime()) return false;
  return !grant.expiresAt || grant.expiresAt.getTime() > now.getTime();
}

// The current plan is the newest active grant (by createdAt), otherwise FREE.
// Older grants stay in the table. When the newest one is revoked or expires,
// an older active grant applies again.
export function activeGrantFrom<T extends GrantRow>(grants: T[], now: Date): T | null {
  let newest: T | null = null;
  for (const grant of grants) {
    if (!isGrantActive(grant, now)) continue;
    if (!newest || grant.createdAt.getTime() > newest.createdAt.getTime()) newest = grant;
  }
  return newest;
}

export function currentPlanFrom(grants: GrantRow[], now: Date): PlanCode {
  return activeGrantFrom(grants, now)?.plan ?? "FREE";
}

// Features the plan can gate. Any other feature (SERVICES, TESTIMONIALS, ...) is not gated by plan.
export function planAllowsFeature(limits: PlanLimits, feature: string): boolean {
  switch (feature) {
    case "BLOG":
      return limits.blog;
    case "CV_GENERATOR":
      return limits.cvGenerator;
    case "QR_CODE":
      return limits.qrCode;
    case "CUSTOM_DOMAIN":
      return limits.maxCustomDomains > 0;
    default:
      return true;
  }
}
