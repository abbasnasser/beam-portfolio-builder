"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireOwnedPortfolio } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import { CV_SECTION_TYPES, getCvOrder, type CvSectionType } from "@/lib/cv";

// Moves one CV section up or down. The website's order is never changed.
export async function moveCvSection(portfolioId: string, type: string, direction: "up" | "down") {
  const { portfolio } = await requireOwnedPortfolio(portfolioId);
  await requireFeature(portfolio.id, "CV_GENERATOR");
  if (!(CV_SECTION_TYPES as readonly string[]).includes(type)) return;

  const order = await getCvOrder(portfolio.id);
  const index = order.indexOf(type as CvSectionType);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= order.length) return;

  const next = [...order];
  [next[index], next[target]] = [next[target], next[index]];

  await prisma.cvSettings.upsert({
    where: { portfolioId: portfolio.id },
    create: { portfolioId: portfolio.id, sectionOrder: next },
    update: { sectionOrder: next },
  });
  revalidatePath(`/dashboard/portfolios/${portfolio.id}/cv`);
  revalidatePath(`/dashboard/portfolios/${portfolio.id}/cv/print`);
}

export async function resetCvOrder(portfolioId: string) {
  const { portfolio } = await requireOwnedPortfolio(portfolioId);
  await requireFeature(portfolio.id, "CV_GENERATOR");
  await prisma.cvSettings.deleteMany({ where: { portfolioId: portfolio.id } });
  revalidatePath(`/dashboard/portfolios/${portfolio.id}/cv`);
  revalidatePath(`/dashboard/portfolios/${portfolio.id}/cv/print`);
}
