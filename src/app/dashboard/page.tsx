import { connection } from "next/server";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { logout } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";

// Per-user pages: render on request, never from a static prerender.
export const instant = false;

export default async function DashboardPage() {
  await connection();
  const user = await requireUser();
  const portfolios = await prisma.portfolio.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "asc" },
    select: { id: true, username: true, status: true },
  });

  return (
    <main className="mx-auto w-full max-w-3xl space-y-8 px-6 py-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Your portfolios</h1>
          <p className="text-sm text-neutral-500">{user.email}</p>
        </div>
        <form action={logout}>
          <Button variant="outline" type="submit">Sign out</Button>
        </form>
      </div>

      {portfolios.length === 0 ? (
        <p className="text-neutral-600">No portfolio yet. The platform team will set one up for you.</p>
      ) : (
        <ul className="divide-y rounded-md border">
          {portfolios.map((portfolio) => (
            <li key={portfolio.id} className="flex items-center justify-between px-4 py-3">
              <div>
                <p className="font-medium">{portfolio.username}</p>
                <p className="text-sm text-neutral-500 capitalize">{portfolio.status.toLowerCase()}</p>
              </div>
              <Link
                className="text-sm font-medium underline"
                href={`/dashboard/portfolios/${portfolio.id}/profile`}
              >
                Edit profile
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
