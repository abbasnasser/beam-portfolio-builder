"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireOwnedPortfolio } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { canUseTemplate } from "@/lib/template-access";
import { findTemplate } from "@/templates/registry";

export async function setTemplate(portfolioId: string, templateId: string) {
  const { user, portfolio } = await requireOwnedPortfolio(portfolioId);
  if (!findTemplate(templateId)) return;
  if (!(await canUseTemplate(portfolio.ownerId, templateId))) return;
  if (portfolio.templateId === templateId) return;

  // Choosing a template is a draft change. It goes live on the next publish.
  await prisma.portfolio.update({
    where: { id: portfolio.id },
    data: { templateId, draftRevision: { increment: 1 } },
  });
  await recordAudit({
    actorId: user.id,
    action: "TEMPLATE_CHANGED",
    entityType: "Portfolio",
    entityId: portfolio.id,
    metadata: { before: portfolio.templateId, after: templateId },
  });
  revalidatePath(`/dashboard/portfolios/${portfolio.id}/template`);
}
