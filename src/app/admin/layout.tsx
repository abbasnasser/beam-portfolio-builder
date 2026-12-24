import Link from "next/link";
import { connection } from "next/server";
import { requirePlatformAdmin } from "@/lib/admin";

export const instant = false;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const admin = await requirePlatformAdmin();

  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <aside className="border-b p-4 md:w-56 md:border-b-0 md:border-r">
        <p className="mb-4 text-xs font-medium uppercase tracking-widest text-neutral-500">Admin</p>
        <nav className="flex gap-4 text-sm md:flex-col md:gap-2">
          <Link href="/admin">Overview</Link>
          <Link href="/admin/users">Users</Link>
          <Link href="/admin/portfolios">Portfolios</Link>
        </nav>
        <p className="mt-6 text-xs text-neutral-500">{admin.email}</p>
      </aside>
      <div className="flex-1 px-6 py-10">{children}</div>
    </div>
  );
}
