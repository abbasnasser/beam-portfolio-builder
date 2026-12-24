import Link from "next/link";
import { prisma } from "@/lib/db";
import { createUserAccount } from "@/lib/actions/admin-users";
import { LinkForm } from "@/components/admin/link-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { requirePlatformAdmin } from "@/lib/admin";

export const instant = false;

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requirePlatformAdmin();
  const { q } = await searchParams;
  const term = q?.trim();
  const users = await prisma.user.findMany({
    where: term ? { email: { contains: term, mode: "insensitive" } } : undefined,
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      email: true,
      status: true,
      expiresAt: true,
      _count: { select: { portfolios: true } },
    },
  });

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
        <div className="max-w-xl space-y-4 rounded-md border p-4">
          <h2 className="font-medium">Create account</h2>
          <LinkForm action={createUserAccount} submitLabel="Create account and link">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expiresAt">Expires on (optional)</Label>
                <Input id="expiresAt" name="expiresAt" type="date" />
              </div>
            </div>
          </LinkForm>
        </div>
      </section>

      <section className="space-y-4">
        <form className="flex max-w-md gap-2" action="/admin/users">
          <Input name="q" placeholder="Search by email" defaultValue={term ?? ""} />
          <Button type="submit" variant="outline">Search</Button>
        </form>
        <ul className="divide-y rounded-md border">
          {users.map((user) => (
            <li key={user.id} className="flex items-center justify-between px-4 py-3">
              <div>
                <Link className="font-medium underline" href={`/admin/users/${user.id}`}>{user.email}</Link>
                <p className="text-sm text-neutral-500">
                  {user.status.toLowerCase()} · {user._count.portfolios} portfolio(s)
                  {user.expiresAt ? ` · expires ${user.expiresAt.toISOString().slice(0, 10)}` : ""}
                </p>
              </div>
            </li>
          ))}
          {users.length === 0 ? <li className="px-4 py-3 text-neutral-500">No users found.</li> : null}
        </ul>
      </section>
    </div>
  );
}
