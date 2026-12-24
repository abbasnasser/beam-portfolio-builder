import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { setPortfolioFeature, type FeatureName } from "@/lib/actions/admin-portfolios";
import { Button } from "@/components/ui/button";
import { requirePlatformAdmin } from "@/lib/admin";

export const instant = false;

const FEATURE_LABELS: Record<FeatureName, string> = {
  BLOG: "Blog",
  CV_GENERATOR: "CV generator",
  QR_CODE: "QR code",
  CUSTOM_DOMAIN: "Custom domain",
  SERVICES: "Services",
  TESTIMONIALS: "Testimonials",
  PUBLICATIONS: "Publications",
  AWARDS: "Awards",
};

export default async function PortfolioDetailPage({ params }: { params: Promise<{ portfolioId: string }> }) {
  await requirePlatformAdmin();
  const { portfolioId } = await params;
  const portfolio = await prisma.portfolio.findUnique({
    where: { id: portfolioId },
    select: {
      id: true,
      username: true,
      status: true,
      templateId: true,
      owner: { select: { id: true, email: true } },
      portfolioFeatures: { select: { feature: true, enabled: true } },
    },
  });
  if (!portfolio) notFound();

  const enabled = new Map(portfolio.portfolioFeatures.map((item) => [item.feature, item.enabled]));
  const features = Object.keys(FEATURE_LABELS) as FeatureName[];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{portfolio.username}</h1>
        <p className="text-sm text-neutral-500">
          Owner: {portfolio.owner.email} · {portfolio.status.toLowerCase()} · template {portfolio.templateId ?? "none"}
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="font-medium">Features</h2>
        <ul className="divide-y rounded-md border">
          {features.map((feature) => {
            const isOn = enabled.get(feature) ?? false;
            return (
              <li key={feature} className="flex items-center justify-between px-4 py-3">
                <span>
                  {FEATURE_LABELS[feature]}{" "}
                  <span className="text-sm text-neutral-500">{isOn ? "on" : "off"}</span>
                </span>
                <form action={setPortfolioFeature.bind(null, portfolio.id, feature, !isOn)}>
                  <Button type="submit" variant="outline" size="default">
                    {isOn ? "Turn off" : "Turn on"}
                  </Button>
                </form>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
