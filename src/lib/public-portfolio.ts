import "server-only";
import { prisma } from "@/lib/db";

// Reads only the live snapshot. Drafts are never served publicly. A portfolio
// is visible only when it's published and its owner's account is still active.
export async function getPublicPortfolio(username: string) {
  const portfolio = await prisma.portfolio.findUnique({
    where: { username },
    select: {
      status: true,
      owner: { select: { status: true, expiresAt: true } },
      activePublication: { select: { snapshot: true } },
    },
  });
  if (!portfolio || portfolio.status !== "PUBLISHED" || !portfolio.activePublication) return null;

  const owner = portfolio.owner;
  if (owner.status !== "ACTIVE") return null;
  if (owner.expiresAt && owner.expiresAt.getTime() <= Date.now()) return null;

  return portfolio.activePublication.snapshot as Record<string, unknown>;
}
