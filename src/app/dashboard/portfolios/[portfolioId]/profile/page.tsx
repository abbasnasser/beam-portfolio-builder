import { connection } from "next/server";
import { requireOwnedPortfolio } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ProfileForm } from "@/components/profile-form";

// Per-user pages: render on request, never from a static prerender.
export const instant = false;

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ portfolioId: string }>;
}) {
  await connection();
  const { portfolioId } = await params;
  const { portfolio } = await requireOwnedPortfolio(portfolioId);
  const profile = await prisma.profile.findUnique({ where: { portfolioId: portfolio.id } });

  return (
    <main className="mx-auto w-full max-w-3xl space-y-8 px-6 py-12">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
        <p className="text-sm text-neutral-500">{portfolio.username}</p>
      </div>
      <ProfileForm portfolioId={portfolio.id} defaults={profile ?? {}} />
    </main>
  );
}
