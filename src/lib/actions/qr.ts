"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireOwnedPortfolio } from "@/lib/auth";
import { requireFeature } from "@/lib/features";

// Creates the portfolio's QR link once. Later calls return the same link.
export async function ensureQrLink(portfolioId: string): Promise<string> {
  const { portfolio } = await requireOwnedPortfolio(portfolioId);
  await requireFeature(portfolio.id, "QR_CODE");

  const link = await prisma.qrLink.upsert({
    where: { portfolioId: portfolio.id },
    create: { portfolioId: portfolio.id },
    update: {},
  });
  revalidatePath(`/dashboard/portfolios/${portfolio.id}/qr`);
  return link.id;
}
