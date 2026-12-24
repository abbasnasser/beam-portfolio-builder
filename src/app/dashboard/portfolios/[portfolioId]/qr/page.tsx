import { connection } from "next/server";
import QRCode from "qrcode";
import { requireOwnedPortfolio } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import { prisma } from "@/lib/db";
import { Button } from "@/components/ui/button";

export const instant = false;

export default async function QrPage({ params }: { params: Promise<{ portfolioId: string }> }) {
  await connection();
  const { portfolioId } = await params;
  const { portfolio } = await requireOwnedPortfolio(portfolioId);
  await requireFeature(portfolio.id, "QR_CODE");

  // Created here, not via the action: actions can't revalidate during render.
  const link = await prisma.qrLink.upsert({
    where: { portfolioId: portfolio.id },
    create: { portfolioId: portfolio.id },
    update: {},
  });
  const linkId = link.id;
  const base = process.env.APP_URL;
  if (!base) throw new Error("APP_URL is not set");
  const target = `${base.replace(/\/$/, "")}/q/${linkId}`;
  const image = await QRCode.toDataURL(target, { width: 512, margin: 2 });

  return (
    <div className="max-w-md space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">QR code</h1>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="QR code for your portfolio" width={256} height={256} className="rounded-md border" />
      <p className="break-all text-sm text-neutral-600">{target}</p>
      <p className="text-sm text-neutral-600">Scans so far: {link.scans}</p>
      <a href={image} download="portfolio-qr.png">
        <Button type="button" variant="outline">Download PNG</Button>
      </a>
      <p className="text-xs text-neutral-500">The code keeps working even if your domain changes. It shows a 404 while the portfolio is unpublished.</p>
    </div>
  );
}
