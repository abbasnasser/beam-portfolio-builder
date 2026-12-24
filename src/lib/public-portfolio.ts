import "server-only";
import { prisma } from "@/lib/db";
import { getCurrentPlan } from "@/lib/entitlements";
import { planLimits } from "@/lib/plans";
import { isFeatureEnabled } from "@/lib/features";

// Reads only the live snapshot. Drafts are never served publicly. A portfolio
// is visible only when it's published and its owner's account is still active.
export async function getPublicPortfolio(username: string) {
  const portfolio = await prisma.portfolio.findUnique({
    where: { username },
    select: {
      status: true,
      ownerId: true,
      owner: { select: { status: true, expiresAt: true } },
      activePublication: { select: { snapshot: true } },
    },
  });
  if (!portfolio || portfolio.status !== "PUBLISHED" || !portfolio.activePublication) return null;

  const owner = portfolio.owner;
  if (owner.status !== "ACTIVE") return null;
  if (owner.expiresAt && owner.expiresAt.getTime() <= Date.now()) return null;

  // The snapshot is frozen at publish time, so the blog switch is checked against the owner's plan now.
  // Posts stay in the snapshot. If the plan lapses, the blog is hidden until it is restored.
  const snapshot = portfolio.activePublication.snapshot as Record<string, unknown>;
  const plan = await getCurrentPlan(portfolio.ownerId);
  const result: Record<string, unknown> = { ...snapshot, blogEnabled: snapshot.blogEnabled === true && planLimits(plan).blog };
  return result;
}

// Cheap existence check for Proxy, which must answer 404 before the page streams.
// Uses the same visibility rules as getPublicPortfolio.
export async function isPubliclyVisible(username: string): Promise<boolean> {
  const portfolio = await prisma.portfolio.findUnique({
    where: { username },
    select: {
      status: true,
      activePublicationId: true,
      owner: { select: { status: true, expiresAt: true } },
    },
  });
  if (!portfolio || portfolio.status !== "PUBLISHED" || !portfolio.activePublicationId) return false;
  if (portfolio.owner.status !== "ACTIVE") return false;
  if (portfolio.owner.expiresAt && portfolio.owner.expiresAt.getTime() <= Date.now()) return false;
  return true;
}

// Proxy check for /p/[username]/blog routes. Reads the live snapshot, so the
// answer matches what the page would render. With no slug it checks the index.
export async function isBlogRoutePubliclyAvailable(username: string, slug: string | null): Promise<boolean> {
  if (!(await isPubliclyVisible(username))) return false;
  const portfolio = await prisma.portfolio.findUnique({
    where: { username },
    select: { id: true, ownerId: true, activePublication: { select: { snapshot: true } } },
  });
  if (!portfolio) return false;
  // An admin can turn BLOG off after publishing. The live flag must win over the snapshot.
  if (!(await isFeatureEnabled(portfolio.id, "BLOG"))) return false;
  const snapshot = portfolio?.activePublication?.snapshot as
    | { blogEnabled?: boolean; blogPosts?: { slug: string }[] }
    | undefined;
  if (!snapshot || snapshot.blogEnabled !== true) return false;
  if (!portfolio || !planLimits(await getCurrentPlan(portfolio.ownerId)).blog) return false;
  if (slug === null) return true;
  return (snapshot.blogPosts ?? []).some((post) => post.slug === slug);
}
