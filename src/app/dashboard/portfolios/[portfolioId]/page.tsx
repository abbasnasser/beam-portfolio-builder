import Link from "next/link";
import { connection } from "next/server";
import { requireOwnedPortfolio } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { PublishPanel } from "@/components/publish-panel";
import { unpublishPortfolio, rollbackPortfolio } from "@/lib/actions/publish";
import { Button } from "@/components/ui/button";

export const instant = false;

export default async function PortfolioOverviewPage({ params }: { params: Promise<{ portfolioId: string }> }) {
  await connection();
  const { portfolioId } = await params;
  const { portfolio } = await requireOwnedPortfolio(portfolioId);

  const versions = await prisma.portfolioPublication.findMany({
    where: { portfolioId: portfolio.id },
    orderBy: { version: "desc" },
    select: { id: true, version: true, publishedAt: true },
    take: 20,
  });

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{portfolio.username}</h1>
        <div className="flex gap-4 text-sm">
          <Link className="underline" href={`/dashboard/portfolios/${portfolio.id}/profile`}>Edit profile</Link>
          <Link className="underline" href={`/dashboard/portfolios/${portfolio.id}/blog`}>Blog</Link>
          <Link className="underline" href={`/dashboard/portfolios/${portfolio.id}/qr`}>QR code</Link>
          <Link className="underline" href={`/dashboard/portfolios/${portfolio.id}/cv`}>CV</Link>
          <Link className="underline" href={`/dashboard/portfolios/${portfolio.id}/domain`}>Domain</Link>
          <Link className="underline" href={`/dashboard/portfolios/${portfolio.id}/template`}>Template</Link>
        </div>
        <div className="flex flex-wrap gap-4 text-sm">
          {(["experience", "education", "skills", "projects", "certifications"] as const).map((kind) => (
            <Link key={kind} className="underline" href={`/dashboard/portfolios/${portfolio.id}/content/${kind}`}>{kind}</Link>
          ))}
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="font-medium">Publishing</h2>
        <PublishPanel portfolioId={portfolio.id} status={portfolio.status} username={portfolio.username} />
        {portfolio.status === "PUBLISHED" ? (
          <form action={unpublishPortfolio.bind(null, portfolio.id)}>
            <Button type="submit" variant="outline">Unpublish</Button>
          </form>
        ) : null}
        <p className="text-xs text-neutral-500">Unpublishing takes the site offline. Your content is kept.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-medium">Versions</h2>
        <ul className="divide-y rounded-md border">
          {versions.map((version) => (
            <li key={version.id} className="flex items-center justify-between px-4 py-3">
              <span>
                Version {version.version}{" "}
                <span className="text-sm text-neutral-500">{version.publishedAt.toISOString().slice(0, 16).replace("T", " ")}</span>
              </span>
              <form action={rollbackPortfolio.bind(null, portfolio.id, version.id)}>
                <Button type="submit" variant="outline">Make live</Button>
              </form>
            </li>
          ))}
          {versions.length === 0 ? <li className="px-4 py-3 text-neutral-500">Nothing published yet.</li> : null}
        </ul>
      </section>
    </div>
  );
}
