import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { issueResetLink, revokeEntitlement, setUserExpiry, setUserStatus } from "@/lib/actions/admin-users";
import { getActiveGrant, getCurrentPlan } from "@/lib/entitlements";
import { planLimits } from "@/lib/plans";
import { LinkForm } from "@/components/admin/link-form";
import { PlanGrantForm } from "@/components/admin/plan-grant-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requirePlatformAdmin } from "@/lib/admin";

export const instant = false;

export default async function UserDetailPage({ params }: { params: Promise<{ userId: string }> }) {
  await requirePlatformAdmin();
  const { userId } = await params;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      status: true,
      expiresAt: true,
      createdAt: true,
      portfolios: { select: { id: true, username: true, status: true }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!user) notFound();

  const activity = await prisma.auditLog.findMany({
    where: { entityType: "User", entityId: user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  const [plan, grant] = await Promise.all([getCurrentPlan(user.id), getActiveGrant(user.id)]);
  const limits = planLimits(plan);
  const isSuspended = user.status === "SUSPENDED";
  const expiryValue = user.expiresAt ? user.expiresAt.toISOString().slice(0, 10) : "";

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{user.email}</h1>
        <p className="text-sm text-neutral-500">
          Joined {user.createdAt.toISOString().slice(0, 10)} · {user.status.toLowerCase()}
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="font-medium">Account</h2>
        <div className="flex flex-wrap gap-3">
          <form action={setUserStatus.bind(null, user.id, isSuspended ? "ACTIVE" : "SUSPENDED")}>
            <Button type="submit" variant={isSuspended ? "default" : "outline"}>
              {isSuspended ? "Reactivate account" : "Suspend account"}
            </Button>
          </form>
        </div>
        <form action={setUserExpiry.bind(null, user.id)} className="flex max-w-md items-end gap-2">
          <div className="flex-1 space-y-2">
            <Label htmlFor="expiresAt">Expiry date</Label>
            <Input id="expiresAt" name="expiresAt" type="date" defaultValue={expiryValue} />
          </div>
          <Button type="submit" variant="outline">Save expiry</Button>
        </form>
        <p className="text-xs text-neutral-500">Leave the date empty for no expiry.</p>
      </section>

      <section className="space-y-3">
        <h2 className="font-medium">Plan</h2>
        <p className="text-sm text-neutral-700">
          Current plan: <span className="font-medium">{plan.toLowerCase()}</span>
          {grant ? (
            <span className="text-neutral-500">
              {" "}· granted {grant.startsAt.toISOString().slice(0, 10)}
              {grant.expiresAt ? ` · ends ${grant.expiresAt.toISOString().slice(0, 10)}` : " · no end date"}
            </span>
          ) : (
            <span className="text-neutral-500"> · no active grant</span>
          )}
        </p>
        <p className="text-xs text-neutral-500">
          Limits: {limits.maxPortfolios} portfolio(s), {limits.maxCustomDomains} custom domain(s) per portfolio,
          blog {limits.blog ? "on" : "off"}, CV {limits.cvGenerator ? "on" : "off"}, QR {limits.qrCode ? "on" : "off"},
          paid templates {limits.paidTemplates ? "on" : "off"}.
        </p>
        <PlanGrantForm userId={user.id} />
        {grant ? (
          <form action={revokeEntitlement.bind(null, user.id)}>
            <Button type="submit" variant="outline">Revoke current grant</Button>
          </form>
        ) : null}
        <p className="text-xs text-neutral-500">
          Revoking ends the grant that is in effect. Content is kept, and an older active grant applies again if there is one.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-medium">Password</h2>
        <p className="text-sm text-neutral-600">Issuing a reset link signs the user out everywhere.</p>
        <LinkForm action={issueResetLink.bind(null, user.id)} submitLabel="Create reset link" />
      </section>

      <section className="space-y-3">
        <h2 className="font-medium">Portfolios</h2>
        <ul className="divide-y rounded-md border">
          {user.portfolios.map((portfolio) => (
            <li key={portfolio.id} className="flex items-center justify-between px-4 py-3">
              <Link className="underline" href={`/admin/portfolios/${portfolio.id}`}>{portfolio.username}</Link>
              <span className="text-sm text-neutral-500">{portfolio.status.toLowerCase()}</span>
            </li>
          ))}
          {user.portfolios.length === 0 ? <li className="px-4 py-3 text-neutral-500">No portfolio yet.</li> : null}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-medium">Recent activity</h2>
        <ul className="space-y-1 text-sm text-neutral-600">
          {activity.map((entry) => (
            <li key={entry.id}>
              {entry.createdAt.toISOString().slice(0, 16).replace("T", " ")} · {entry.action}
            </li>
          ))}
          {activity.length === 0 ? <li>No activity yet.</li> : null}
        </ul>
      </section>
    </div>
  );
}
