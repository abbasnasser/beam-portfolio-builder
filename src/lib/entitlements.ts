import "server-only";
import { prisma } from "@/lib/db";
import { activeGrantFrom, currentPlanFrom, planAllowsFeature, planLimits, type PlanCode } from "@/lib/plans";

// Reads grants from the database and applies the rules in src/lib/plans.ts.
// Revoked grants stay in the table, so the plan history can be audited.

// Non-revoked grants, newest first. Expired ones are filtered by the plan rules.
async function loadGrants(userId: string) {
  return prisma.entitlement.findMany({
    where: { userId, revokedAt: null },
    orderBy: { createdAt: "desc" },
    select: { id: true, plan: true, startsAt: true, expiresAt: true, revokedAt: true, createdAt: true },
  });
}

export async function getCurrentPlan(userId: string, now: Date = new Date()): Promise<PlanCode> {
  return currentPlanFrom(await loadGrants(userId), now);
}

// The grant that currently decides the plan, or null when the plan is FREE.
export async function getActiveGrant(userId: string, now: Date = new Date()) {
  return activeGrantFrom(await loadGrants(userId), now);
}

// Whether the portfolio's owner may use a feature under their current plan.
// This is the plan half of the check. The admin flag (PortfolioFeature) is checked separately.
export async function portfolioPlanAllowsFeature(portfolioId: string, feature: string): Promise<boolean> {
  const portfolio = await prisma.portfolio.findUnique({
    where: { id: portfolioId },
    select: { ownerId: true },
  });
  if (!portfolio) return false;
  const plan = await getCurrentPlan(portfolio.ownerId);
  return planAllowsFeature(planLimits(plan), feature);
}
