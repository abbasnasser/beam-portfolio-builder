"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requirePlatformAdmin } from "@/lib/admin";
import { recordAudit } from "@/lib/audit";

const FEATURES = [
  "BLOG",
  "CV_GENERATOR",
  "QR_CODE",
  "CUSTOM_DOMAIN",
  "SERVICES",
  "TESTIMONIALS",
  "PUBLICATIONS",
  "AWARDS",
] as const;
export type FeatureName = (typeof FEATURES)[number];

export async function setPortfolioFeature(portfolioId: string, feature: FeatureName, enabled: boolean) {
  const admin = await requirePlatformAdmin();
  if (!FEATURES.includes(feature)) return;

  const current = await prisma.portfolioFeature.findUnique({
    where: { portfolioId_feature: { portfolioId, feature } },
  });
  const before = current?.enabled ?? false;
  if (before === enabled) return;

  await prisma.portfolioFeature.upsert({
    where: { portfolioId_feature: { portfolioId, feature } },
    create: { portfolioId, feature, enabled },
    update: { enabled },
  });

  await recordAudit({
    actorId: admin.id,
    action: "FEATURE_CHANGED",
    entityType: "Portfolio",
    entityId: portfolioId,
    metadata: { feature, before, after: enabled },
  });

  revalidatePath(`/admin/portfolios/${portfolioId}`);
}
