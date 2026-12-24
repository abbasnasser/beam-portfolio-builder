import "server-only";
import { prisma } from "@/lib/db";
import { getCurrentPlan } from "@/lib/entitlements";
import { planLimits } from "@/lib/plans";
import { isUsernameAllowed } from "@/lib/reserved";

// The only place a portfolio should be created, so the plan's portfolio limit always applies.
// There is no create-portfolio UI yet. When one is added, its action must call this helper.
// The owner's row is locked for the transaction, so two concurrent creates cannot both pass the count.
export async function createPortfolioForOwner(
  ownerId: string,
  input: { username: string; language: "EN" | "AR" },
): Promise<{ error?: string; portfolioId?: string }> {
  const username = input.username.trim().toLowerCase();
  if (!isUsernameAllowed(username)) return { error: "Choose a username of 3 to 40 letters, digits or hyphens." };

  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${ownerId} FOR UPDATE`;

    const plan = await getCurrentPlan(ownerId);
    const count = await tx.portfolio.count({ where: { ownerId } });
    const limit = planLimits(plan).maxPortfolios;
    if (count >= limit) return { error: `Your plan allows up to ${limit} portfolio${limit === 1 ? "" : "s"}.` };

    const taken = await tx.portfolio.findUnique({ where: { username }, select: { id: true } });
    if (taken) return { error: "That username is already taken." };

    const portfolio = await tx.portfolio.create({
      data: { ownerId, username, language: input.language },
      select: { id: true },
    });
    return { portfolioId: portfolio.id };
  });
}
