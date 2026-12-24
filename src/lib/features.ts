import "server-only";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";

export type FeatureKey = "BLOG" | "CV_GENERATOR" | "QR_CODE" | "CUSTOM_DOMAIN" | "SERVICES" | "TESTIMONIALS" | "PUBLICATIONS" | "AWARDS";

// Off unless an admin has turned the feature on for this portfolio.
export async function isFeatureEnabled(portfolioId: string, feature: FeatureKey): Promise<boolean> {
  const row = await prisma.portfolioFeature.findUnique({
    where: { portfolioId_feature: { portfolioId, feature } },
    select: { enabled: true },
  });
  return row?.enabled ?? false;
}

export async function requireFeature(portfolioId: string, feature: FeatureKey) {
  if (!(await isFeatureEnabled(portfolioId, feature))) notFound();
}
