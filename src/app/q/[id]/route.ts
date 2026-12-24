import { NextResponse, type NextRequest } from "next/server";
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { isPubliclyVisible } from "@/lib/public-portfolio";

// Scans go through here so they can be counted. A 302 keeps the target current if the domain changes.
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;

  const link = await prisma.qrLink.findUnique({
    where: { id },
    select: { portfolio: { select: { username: true } } },
  });
  if (!link) return new NextResponse("Not found", { status: 404, headers: { "x-robots-tag": "noindex" } });

  const username = link.portfolio.username;
  if (!(await isPubliclyVisible(username))) {
    return new NextResponse("Not found", { status: 404, headers: { "x-robots-tag": "noindex" } });
  }

  await prisma.qrLink.update({ where: { id }, data: { scans: { increment: 1 } } });
  return NextResponse.redirect(new URL(`/p/${username}`, request.url), 302);
}
