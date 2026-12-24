// Checks the pure plan rules in src/lib/plans.ts. Run with: npx tsx scripts/check-entitlements.ts
import assert from "node:assert/strict";
import { PLAN_LIMITS, currentPlanFrom, planAllowsFeature, planLimits, type GrantRow } from "../src/lib/plans";

const now = new Date("2026-06-01T12:00:00Z");
const day = 24 * 60 * 60 * 1000;
const at = (offsetDays: number) => new Date(now.getTime() + offsetDays * day);

function grant(overrides: Partial<GrantRow> & Pick<GrantRow, "plan">): GrantRow {
  return {
    id: `g-${Math.random().toString(36).slice(2, 8)}`,
    startsAt: at(-10),
    expiresAt: null,
    revokedAt: null,
    createdAt: at(-10),
    ...overrides,
  };
}

const checks: [string, () => void][] = [
  ["FREE limits: 1 portfolio, no custom domain, blog/CV/QR off, no paid templates", () => {
    assert.deepEqual(planLimits("FREE"), { maxPortfolios: 1, maxCustomDomains: 0, blog: false, cvGenerator: false, qrCode: false, paidTemplates: false });
  }],
  ["PRO limits: 1 custom domain, blog/CV/QR on, paid templates on", () => {
    assert.equal(PLAN_LIMITS.PRO.maxCustomDomains, 1);
    assert.equal(PLAN_LIMITS.PRO.blog && PLAN_LIMITS.PRO.cvGenerator && PLAN_LIMITS.PRO.qrCode, true);
    assert.equal(PLAN_LIMITS.PRO.paidTemplates, true);
  }],
  ["BUSINESS limits: 3 portfolios and 3 custom domains", () => {
    assert.equal(PLAN_LIMITS.BUSINESS.maxPortfolios, 3);
    assert.equal(PLAN_LIMITS.BUSINESS.maxCustomDomains, 3);
  }],
  ["no grants gives FREE", () => {
    assert.equal(currentPlanFrom([], now), "FREE");
  }],
  ["an active grant gives its plan", () => {
    assert.equal(currentPlanFrom([grant({ plan: "PRO" })], now), "PRO");
  }],
  ["an expired grant counts as FREE", () => {
    assert.equal(currentPlanFrom([grant({ plan: "BUSINESS", expiresAt: at(-1) })], now), "FREE");
  }],
  ["a grant that expires exactly now is not active", () => {
    assert.equal(currentPlanFrom([grant({ plan: "PRO", expiresAt: now })], now), "FREE");
  }],
  ["a revoked grant counts as FREE", () => {
    assert.equal(currentPlanFrom([grant({ plan: "PRO", revokedAt: at(-2) })], now), "FREE");
  }],
  ["a grant that has not started yet is not active", () => {
    assert.equal(currentPlanFrom([grant({ plan: "PRO", startsAt: at(3) })], now), "FREE");
  }],
  ["the newest active grant wins", () => {
    const older = grant({ plan: "BUSINESS", createdAt: at(-20) });
    const newer = grant({ plan: "PRO", createdAt: at(-1) });
    assert.equal(currentPlanFrom([older, newer], now), "PRO");
  }],
  ["a revoked newest grant lets an older active grant apply again", () => {
    const older = grant({ plan: "BUSINESS", createdAt: at(-20) });
    const newer = grant({ plan: "PRO", createdAt: at(-1), revokedAt: at(-0.5) });
    assert.equal(currentPlanFrom([older, newer], now), "BUSINESS");
  }],
  ["an expired newest grant does not hide an older active one", () => {
    const older = grant({ plan: "PRO", createdAt: at(-20) });
    const newer = grant({ plan: "BUSINESS", createdAt: at(-1), expiresAt: at(-0.1) });
    assert.equal(currentPlanFrom([older, newer], now), "PRO");
  }],
  ["custom domains are allowed only when the plan has a domain limit", () => {
    assert.equal(planAllowsFeature(planLimits("FREE"), "CUSTOM_DOMAIN"), false);
    assert.equal(planAllowsFeature(planLimits("PRO"), "CUSTOM_DOMAIN"), true);
  }],
  ["blog, CV and QR follow the plan booleans", () => {
    assert.equal(planAllowsFeature(planLimits("FREE"), "BLOG"), false);
    assert.equal(planAllowsFeature(planLimits("PRO"), "CV_GENERATOR"), true);
    assert.equal(planAllowsFeature(planLimits("FREE"), "QR_CODE"), false);
  }],
  ["features the plan does not gate stay allowed", () => {
    assert.equal(planAllowsFeature(planLimits("FREE"), "SERVICES"), true);
  }],
];

let failed = 0;
for (const [name, run] of checks) {
  try {
    run();
    console.log(`ok   ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`FAIL ${name}`);
    console.log(error instanceof Error ? error.message : error);
  }
}
console.log(`\n${checks.length - failed}/${checks.length} passed`);
if (failed > 0) process.exit(1);
