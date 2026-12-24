import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { decryptSession, readSessionCookie } from "@/lib/session";

// Returns the signed-in user, or null when there is no valid, active session.
// Suspended, expired, or signed-out accounts all return null.
export const getCurrentUser = cache(async () => {
  const session = await decryptSession(await readSessionCookie());
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      status: true,
      expiresAt: true,
      sessionVersion: true,
      isPlatformAdmin: true,
    },
  });
  if (!user || user.sessionVersion !== session.sessionVersion) return null;
  if (user.status !== "ACTIVE") return null;
  if (user.expiresAt && user.expiresAt.getTime() <= Date.now()) return null;
  return user;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

// Every portfolio read or write goes through here. A portfolio that belongs to
// someone else returns 404, so IDs can't be guessed to reach another owner's content.
export async function requireOwnedPortfolio(portfolioId: string) {
  const user = await requireUser();
  const portfolio = await prisma.portfolio.findFirst({
    where: { id: portfolioId, ownerId: user.id },
  });
  if (!portfolio) notFound();
  return { user, portfolio };
}
