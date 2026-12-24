import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getPublicPortfolio } from "@/lib/public-portfolio";

export const instant = false;

export default async function PublicPortfolioPage({ params }: { params: Promise<{ username: string }> }) {
  await connection();
  const { username } = await params;
  const snapshot = await getPublicPortfolio(username);
  if (!snapshot) notFound();

  const profile = snapshot.profile as { fullName: string; headline: string; bio: string } | null;
  if (!profile) notFound();

  // Text is rendered as plain text only. No raw HTML is ever injected.
  return (
    <main className="mx-auto max-w-2xl space-y-4 px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">{profile.fullName}</h1>
      <p className="text-lg text-neutral-600">{profile.headline}</p>
      <p className="whitespace-pre-line">{profile.bio}</p>
    </main>
  );
}
