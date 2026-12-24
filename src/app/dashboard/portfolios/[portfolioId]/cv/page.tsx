import Link from "next/link";
import { connection } from "next/server";
import { requireOwnedPortfolio } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import { CV_SECTION_LABELS, getCvOrder } from "@/lib/cv";
import { moveCvSection, resetCvOrder } from "@/lib/actions/cv";
import { Button } from "@/components/ui/button";

export const instant = false;

export default async function CvSettingsPage({ params }: { params: Promise<{ portfolioId: string }> }) {
  await connection();
  const { portfolioId } = await params;
  const { portfolio } = await requireOwnedPortfolio(portfolioId);
  await requireFeature(portfolio.id, "CV_GENERATOR");
  const order = await getCvOrder(portfolio.id);

  return (
    <div className="max-w-xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">CV</h1>
        <Link className="text-sm underline" href={`/dashboard/portfolios/${portfolio.id}/cv/print`}>Open CV for printing</Link>
      </div>
      <p className="text-sm text-neutral-600">Change the order of sections on your CV. This doesn&apos;t change your website.</p>
      <ul className="divide-y rounded-md border">
        {order.map((type, index) => (
          <li key={type} className="flex items-center justify-between px-4 py-3">
            <span>{CV_SECTION_LABELS[type]}</span>
            <div className="flex gap-2">
              <form action={moveCvSection.bind(null, portfolio.id, type, "up")}>
                <Button type="submit" variant="outline" disabled={index === 0}>Up</Button>
              </form>
              <form action={moveCvSection.bind(null, portfolio.id, type, "down")}>
                <Button type="submit" variant="outline" disabled={index === order.length - 1}>Down</Button>
              </form>
            </div>
          </li>
        ))}
      </ul>
      <form action={resetCvOrder.bind(null, portfolio.id)}>
        <Button type="submit" variant="outline">Reset to default order</Button>
      </form>
    </div>
  );
}
