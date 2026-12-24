import { notFound } from "next/navigation";
import { connection } from "next/server";
import { headers } from "next/headers";
import { getPublicPortfolio } from "@/lib/public-portfolio";
import { toPublicData } from "@/lib/public-data";
import { MinimalSite } from "@/templates/minimal/site";

export const instant = false;

export default async function PublicPortfolioPage({ params }: { params: Promise<{ username: string }> }) {
  await connection();
  const { username } = await params;
  const snapshot = await getPublicPortfolio(username);
  if (!snapshot) notFound();

  const data = toPublicData(username, snapshot);
  if (!data) notFound();

  const base = (await headers()).get("x-beam-public-base") ?? `/p/${username}`;
  // Only the MVP template exists so far. Templates are chosen per portfolio in a later step.
  return <MinimalSite data={data} base={base} />;
}
