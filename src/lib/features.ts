import "server-only";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { portfolioPlanAllowsFeature } from "@/lib/entitlements";

export type FeatureKey = "BLOG" | "CV_GENERATOR" | "QR_CODE" | "CUSTOM_DOMAIN" | "SERVICES" | "TESTIMONIALS" | "PUBLICATIONS" | "AWARDS";

// A feature works only when the admin flag is on AND the owner's plan allows it.
// Off unless both hold.
export async function isFeatureEnabled(portfolioId: string, feature: FeatureKey): Promise<boolean> {
  const row = await prisma.portfolioFeature.findUnique({
    where: { portfolioId_feature: { portfolioId, feature } },
    select: { enabled: true },
  });
  if (!row?.enabled) return false;
  return portfolioPlanAllowsFeature(portfolioId, feature);
}

export async function requireFeature(portfolioId: string, feature: FeatureKey) {
  if (!(await isFeatureEnabled(portfolioId, feature))) notFound();
}
