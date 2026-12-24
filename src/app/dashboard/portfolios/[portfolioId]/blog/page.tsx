import Link from "next/link";
import { connection } from "next/server";
import { requireOwnedPortfolio } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import { prisma } from "@/lib/db";

export const instant = false;

export default async function BlogListPage({ params }: { params: Promise<{ portfolioId: string }> }) {
  await connection();
  const { portfolioId } = await params;
  const { portfolio } = await requireOwnedPortfolio(portfolioId);
  await requireFeature(portfolio.id, "BLOG");

  const posts = await prisma.blogPost.findMany({
    where: { portfolioId: portfolio.id },
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, status: true, updatedAt: true },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Blog</h1>
        <Link className="text-sm underline" href={`/dashboard/portfolios/${portfolio.id}/blog/new`}>New post</Link>
      </div>
      <ul className="divide-y rounded-md border">
        {posts.map((post) => (
          <li key={post.id} className="flex items-center justify-between px-4 py-3">
            <Link className="underline" href={`/dashboard/portfolios/${portfolio.id}/blog/${post.id}`}>{post.title}</Link>
            <span className="text-sm text-neutral-500">{post.status.toLowerCase()}</span>
          </li>
        ))}
        {posts.length === 0 ? <li className="px-4 py-3 text-neutral-500">No posts yet.</li> : null}
      </ul>
      <p className="text-xs text-neutral-500">Posts go live when you publish the portfolio.</p>
    </div>
  );
}
