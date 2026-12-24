"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireOwnedPortfolio } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { requireFeature } from "@/lib/features";
import { checkCustomHostname, txtRecordMatches } from "@/lib/domains";
import { getCurrentPlan } from "@/lib/entitlements";
import { planLimits } from "@/lib/plans";

export async function addDomain(portfolioId: string, _previous: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const { user, portfolio } = await requireOwnedPortfolio(portfolioId);
  await requireFeature(portfolio.id, "CUSTOM_DOMAIN");

  const checked = checkCustomHostname(String(formData.get("hostname") ?? ""));
  if (!checked.hostname) return { error: checked.error };

  // The limit comes from the owner's plan, per portfolio.
  const limit = planLimits(await getCurrentPlan(portfolio.ownerId)).maxCustomDomains;
  const count = await prisma.customDomain.count({ where: { portfolioId: portfolio.id } });
  if (count >= limit) return { error: `Your plan allows up to ${limit} custom domain${limit === 1 ? "" : "s"} per portfolio.` };

  const taken = await prisma.customDomain.findUnique({ where: { hostname: checked.hostname }, select: { id: true } });
  if (taken) return { error: "This domain is already in use." };

  const domain = await prisma.customDomain.create({
    data: {
      portfolioId: portfolio.id,
      hostname: checked.hostname,
      verificationToken: randomBytes(16).toString("hex"),
    },
  });
  await recordAudit({
    actorId: user.id,
    action: "DOMAIN_ADDED",
    entityType: "CustomDomain",
    entityId: domain.id,
    metadata: { hostname: checked.hostname },
  });
  revalidatePath(`/dashboard/portfolios/${portfolio.id}/domain`);
  return {};
}

export async function verifyDomain(portfolioId: string, domainId: string) {
  const { user, portfolio } = await requireOwnedPortfolio(portfolioId);
  await requireFeature(portfolio.id, "CUSTOM_DOMAIN");

  const domain = await prisma.customDomain.findFirst({ where: { id: domainId, portfolioId: portfolio.id } });
  if (!domain || domain.verifiedAt) return;

  if (await txtRecordMatches(domain.hostname, domain.verificationToken)) {
    await prisma.customDomain.update({ where: { id: domain.id }, data: { verifiedAt: new Date() } });
    await recordAudit({
      actorId: user.id,
      action: "DOMAIN_VERIFIED",
      entityType: "CustomDomain",
      entityId: domain.id,
      metadata: { hostname: domain.hostname },
    });
  }
  revalidatePath(`/dashboard/portfolios/${portfolio.id}/domain`);
}

export async function removeDomain(portfolioId: string, domainId: string) {
  const { user, portfolio } = await requireOwnedPortfolio(portfolioId);
  await requireFeature(portfolio.id, "CUSTOM_DOMAIN");

  const result = await prisma.customDomain.deleteMany({ where: { id: domainId, portfolioId: portfolio.id } });
  if (result.count === 1) {
    await recordAudit({ actorId: user.id, action: "DOMAIN_REMOVED", entityType: "CustomDomain", entityId: domainId });
  }
  revalidatePath(`/dashboard/portfolios/${portfolio.id}/domain`);
}
