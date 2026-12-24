import { notFound } from "next/navigation";
import { connection } from "next/server";
import { headers } from "next/headers";
import { getPublicPortfolio } from "@/lib/public-portfolio";
import { toPublicData } from "@/lib/public-data";
import { resolveTemplateForRender } from "@/lib/template-access";
import { prisma } from "@/lib/db";

export const instant = false;

export default async function PublicPortfolioPage({ params }: { params: Promise<{ username: string }> }) {
  await connection();
  const { username } = await params;
  const snapshot = await getPublicPortfolio(username);
  if (!snapshot) notFound();

  const data = toPublicData(username, snapshot);
  if (!data) notFound();

  // Template is taken from the snapshot, then checked against entitlements at render time.
  const owner = await prisma.portfolio.findUnique({ where: { username }, select: { ownerId: true } });
  const template = await resolveTemplateForRender(owner?.ownerId ?? "", typeof snapshot.templateId === "string" ? snapshot.templateId : null);

  const base = (await headers()).get("x-beam-public-base") ?? `/p/${username}`;
  const Site = template.Component;
  return <Site data={data} base={base} />;
}
