import Link from "next/link";
import { prisma } from "@/lib/db";
import { requirePlatformAdmin } from "@/lib/admin";

export const instant = false;

export default async function PortfoliosPage() {
  await requirePlatformAdmin();
  const portfolios = await prisma.portfolio.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { id: true, username: true, status: true, owner: { select: { email: true } } },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Portfolios</h1>
      <ul className="divide-y rounded-md border">
        {portfolios.map((portfolio) => (
          <li key={portfolio.id} className="flex items-center justify-between px-4 py-3">
            <div>
              <Link className="font-medium underline" href={`/admin/portfolios/${portfolio.id}`}>{portfolio.username}</Link>
              <p className="text-sm text-neutral-500">{portfolio.owner.email}</p>
            </div>
            <span className="text-sm text-neutral-500">{portfolio.status.toLowerCase()}</span>
          </li>
        ))}
        {portfolios.length === 0 ? <li className="px-4 py-3 text-neutral-500">No portfolios yet.</li> : null}
      </ul>
    </div>
  );
}
