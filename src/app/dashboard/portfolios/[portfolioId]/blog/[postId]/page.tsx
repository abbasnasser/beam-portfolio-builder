import { notFound } from "next/navigation";
import { connection } from "next/server";
import { requireOwnedPortfolio } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import { prisma } from "@/lib/db";
import { deletePost } from "@/lib/actions/blog";
import { BlogPostForm } from "@/components/blog-post-form";
import { Button } from "@/components/ui/button";

export const instant = false;

type BlockBody = { blocks?: { type: string; text: string }[] };

export default async function EditPostPage({ params }: { params: Promise<{ portfolioId: string; postId: string }> }) {
  await connection();
  const { portfolioId, postId } = await params;
  const { portfolio } = await requireOwnedPortfolio(portfolioId);
  await requireFeature(portfolio.id, "BLOG");

  const post = await prisma.blogPost.findFirst({
    where: { id: postId, portfolioId: portfolio.id },
    include: { categories: { include: { category: true } } },
  });
  if (!post) notFound();

  const body = (post.body as BlockBody).blocks?.map((block) => block.text).join("\n\n") ?? "";

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold tracking-tight">Edit post</h1>
      <BlogPostForm
        portfolioId={portfolio.id}
        postId={post.id}
        defaults={{
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt ?? "",
          body,
          categories: post.categories.map((item) => item.category.name).join(", "),
          status: post.status,
        }}
      />
      <form action={deletePost.bind(null, portfolio.id, post.id)}>
        <Button type="submit" variant="outline">Delete post</Button>
      </form>
    </div>
  );
}
