import { prisma } from "@/lib/db";
import { requirePlatformAdmin } from "@/lib/admin";

export const instant = false;

export default async function AdminOverview() {
  await requirePlatformAdmin();
  const [users, suspended, portfolios, published] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { status: "SUSPENDED" } }),
    prisma.portfolio.count(),
    prisma.portfolio.count({ where: { status: "PUBLISHED" } }),
  ]);

  const stats = [
    { label: "Users", value: users },
    { label: "Suspended", value: suspended },
    { label: "Portfolios", value: portfolios },
    { label: "Published", value: published },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
      <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-md border p-4">
            <dt className="text-sm text-neutral-500">{stat.label}</dt>
            <dd className="text-2xl font-semibold">{stat.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
