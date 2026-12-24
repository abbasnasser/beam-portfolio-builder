"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireOwnedPortfolio } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { buildSnapshot } from "@/lib/publishing";
import { profileInput } from "@/lib/validation/portfolio";

type PublishState = { error?: string; published?: boolean };

// Publishing copies the draft into a new immutable snapshot and points the live
// site at it. Nothing on the public site changes until this runs.
export async function publishPortfolio(portfolioId: string): Promise<PublishState> {
  const { user, portfolio } = await requireOwnedPortfolio(portfolioId);

  const profile = await prisma.profile.findUnique({ where: { portfolioId: portfolio.id } });
  const check = profileInput.safeParse({
    fullName: profile?.fullName ?? "",
    headline: profile?.headline ?? "",
    bio: profile?.bio ?? "",
    location: profile?.location ?? undefined,
    email: profile?.email ?? undefined,
    phone: profile?.phone ?? undefined,
    showEmail: profile?.showEmail ?? false,
    showPhone: profile?.showPhone ?? false,
  });
  if (!check.success) {
    return { error: "Complete your profile (name, headline and bio) before publishing." };
  }

  const snapshot = await buildSnapshot(portfolio.id);

  const version = await prisma.$transaction(async (tx) => {
    const latest = await tx.portfolioPublication.findFirst({
      where: { portfolioId: portfolio.id },
      orderBy: { version: "desc" },
      select: { version: true },
    });
    const nextVersion = (latest?.version ?? 0) + 1;

    const publication = await tx.portfolioPublication.create({
      data: {
        portfolioId: portfolio.id,
        version: nextVersion,
        snapshot,
        publishedBy: user.id,
      },
    });
    await tx.portfolio.update({
      where: { id: portfolio.id },
      data: {
        activePublicationId: publication.id,
        status: "PUBLISHED",
        publishedRevision: portfolio.draftRevision,
      },
    });
    return nextVersion;
  });

  await recordAudit({
    actorId: user.id,
    action: "PORTFOLIO_PUBLISHED",
    entityType: "Portfolio",
    entityId: portfolio.id,
    metadata: { version, revision: portfolio.draftRevision },
  });

  revalidatePath(`/p/${portfolio.username}`);
  revalidatePath(`/dashboard/portfolios/${portfolio.id}`);
  return { published: true };
}

// Unpublishing keeps the content and its snapshots. The public site goes offline.
export async function unpublishPortfolio(portfolioId: string) {
  const { user, portfolio } = await requireOwnedPortfolio(portfolioId);
  if (portfolio.status !== "PUBLISHED") return;

  await prisma.portfolio.update({
    where: { id: portfolio.id },
    data: { status: "UNPUBLISHED" },
  });
  await recordAudit({
    actorId: user.id,
    action: "PORTFOLIO_UNPUBLISHED",
    entityType: "Portfolio",
    entityId: portfolio.id,
  });

  revalidatePath(`/p/${portfolio.username}`);
  revalidatePath(`/dashboard/portfolios/${portfolio.id}`);
}

// Points the live site back at an earlier snapshot. The draft is not changed.
export async function rollbackPortfolio(portfolioId: string, publicationId: string) {
  const { user, portfolio } = await requireOwnedPortfolio(portfolioId);

  const publication = await prisma.portfolioPublication.findFirst({
    where: { id: publicationId, portfolioId: portfolio.id },
  });
  if (!publication) return;

  const snapshotRevision = (publication.snapshot as { revision?: number }).revision ?? 0;
  await prisma.portfolio.update({
    where: { id: portfolio.id },
    data: {
      activePublicationId: publication.id,
      status: "PUBLISHED",
      publishedRevision: snapshotRevision,
    },
  });
  await recordAudit({
    actorId: user.id,
    action: "PORTFOLIO_ROLLED_BACK",
    entityType: "Portfolio",
    entityId: portfolio.id,
    metadata: { version: publication.version },
  });

  revalidatePath(`/p/${portfolio.username}`);
  revalidatePath(`/dashboard/portfolios/${portfolio.id}`);
}
