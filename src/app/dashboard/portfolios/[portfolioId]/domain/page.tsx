import { connection } from "next/server";
import { requireOwnedPortfolio } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import { prisma } from "@/lib/db";
import { verificationRecordName, verificationRecordValue } from "@/lib/domains";
import { removeDomain, verifyDomain } from "@/lib/actions/domains";
import { DomainAddForm } from "@/components/domain-add-form";
import { Button } from "@/components/ui/button";

export const instant = false;

export default async function DomainPage({ params }: { params: Promise<{ portfolioId: string }> }) {
  await connection();
  const { portfolioId } = await params;
  const { portfolio } = await requireOwnedPortfolio(portfolioId);
  await requireFeature(portfolio.id, "CUSTOM_DOMAIN");

  const domains = await prisma.customDomain.findMany({
    where: { portfolioId: portfolio.id },
    orderBy: { createdAt: "asc" },
  });
  const cnameTarget = process.env.APP_CNAME_TARGET;

  return (
    <div className="max-w-2xl space-y-8">
      <h1 className="text-2xl font-semibold tracking-tight">Custom domain</h1>
      <DomainAddForm portfolioId={portfolio.id} />

      <ul className="space-y-6">
        {domains.map((domain) => (
          <li key={domain.id} className="space-y-3 rounded-md border p-4">
            <div className="flex items-center justify-between">
              <span className="font-medium">{domain.hostname}</span>
              <span className="text-sm text-neutral-500">{domain.verifiedAt ? "verified" : "waiting for verification"}</span>
            </div>
            {domain.verifiedAt ? null : (
              <div className="space-y-2 text-sm text-neutral-700">
                <p>1. Add a TXT record:</p>
                <code className="block break-all rounded bg-neutral-50 p-2">
                  {verificationRecordName(domain.hostname)} → {verificationRecordValue(domain.verificationToken)}
                </code>
                <p>2. Point the domain at the platform{cnameTarget ? <> with a CNAME to <code>{cnameTarget}</code></> : " (the platform will give you the address)"}.</p>
                <form action={verifyDomain.bind(null, portfolio.id, domain.id)}>
                  <Button type="submit" variant="outline">Check verification</Button>
                </form>
              </div>
            )}
            <form action={removeDomain.bind(null, portfolio.id, domain.id)}>
              <Button type="submit" variant="outline">Remove</Button>
            </form>
          </li>
        ))}
        {domains.length === 0 ? <li className="text-neutral-500">No domains yet.</li> : null}
      </ul>
    </div>
  );
}
