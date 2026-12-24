import { connection } from "next/server";
import { requireOwnedPortfolio } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import { BlogPostForm } from "@/components/blog-post-form";

export const instant = false;

export default async function NewPostPage({ params }: { params: Promise<{ portfolioId: string }> }) {
  await connection();
  const { portfolioId } = await params;
  const { portfolio } = await requireOwnedPortfolio(portfolioId);
  await requireFeature(portfolio.id, "BLOG");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">New post</h1>
      <BlogPostForm portfolioId={portfolio.id} postId={null} defaults={{}} />
    </div>
  );
}
