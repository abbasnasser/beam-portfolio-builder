"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireOwnedPortfolio } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { requireFeature } from "@/lib/features";
import { blogPostInput, bodyToBlocks, slugify, SLUG_PATTERN } from "@/lib/validation/blog";

type PostState = { error?: string };

function readForm(formData: FormData) {
  const text = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
  };
  return {
    title: text("title"),
    slug: text("slug"),
    excerpt: text("excerpt"),
    body: text("body"),
    categories: text("categories")
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean),
    status: text("status") === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
  } as const;
}

// Categories are per portfolio. Each name is reused if it already exists.
async function resolveCategories(portfolioId: string, names: string[]) {
  const unique = Array.from(new Map(names.map((name) => [slugify(name), name])).entries());
  const categories = [];
  for (const [slug, name] of unique) {
    if (!slug) continue;
    const category = await prisma.blogCategory.upsert({
      where: { portfolioId_slug: { portfolioId, slug } },
      create: { portfolioId, slug, name },
      update: {},
    });
    categories.push(category);
  }
  return categories;
}

export async function savePost(
  portfolioId: string,
  postId: string | null,
  _previous: PostState,
  formData: FormData,
): Promise<PostState> {
  const { user, portfolio } = await requireOwnedPortfolio(portfolioId);
  await requireFeature(portfolio.id, "BLOG");

  const raw = readForm(formData);
  const parsed = blogPostInput.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the highlighted fields." };
  }
  const slug = parsed.data.slug ?? slugify(parsed.data.title);
  if (!SLUG_PATTERN.test(slug)) return { error: "The slug is empty or invalid." };

  const clash = await prisma.blogPost.findFirst({
    where: { portfolioId: portfolio.id, slug, ...(postId ? { NOT: { id: postId } } : {}) },
    select: { id: true },
  });
  if (clash) return { error: "Another post already uses this slug." };

  const categories = await resolveCategories(portfolio.id, parsed.data.categories);
  const data = {
    title: parsed.data.title,
    slug,
    excerpt: parsed.data.excerpt ?? null,
    body: bodyToBlocks(parsed.data.body),
    status: parsed.data.status,
  };

  const saved = await prisma.$transaction(async (tx) => {
    const post = postId
      ? await tx.blogPost.updateMany({ where: { id: postId, portfolioId: portfolio.id }, data }).then(async (result) => {
          if (result.count !== 1) return null;
          return tx.blogPost.findUnique({ where: { id: postId } });
        })
      : await tx.blogPost.create({ data: { ...data, portfolioId: portfolio.id } });
    if (!post) return null;

    await tx.blogPostCategory.deleteMany({ where: { postId: post.id } });
    await tx.blogPostCategory.createMany({
      data: categories.map((category) => ({ postId: post.id, categoryId: category.id })),
    });
    return post;
  });
  if (!saved) return { error: "That post was not found." };

  await recordAudit({
    actorId: user.id,
    action: postId ? "BLOG_POST_UPDATED" : "BLOG_POST_CREATED",
    entityType: "BlogPost",
    entityId: saved.id,
    metadata: { status: parsed.data.status },
  });

  revalidatePath(`/dashboard/portfolios/${portfolio.id}/blog`);
  redirect(`/dashboard/portfolios/${portfolio.id}/blog`);
}

export async function deletePost(portfolioId: string, postId: string) {
  const { user, portfolio } = await requireOwnedPortfolio(portfolioId);
  await requireFeature(portfolio.id, "BLOG");

  const result = await prisma.blogPost.deleteMany({ where: { id: postId, portfolioId: portfolio.id } });
  if (result.count === 1) {
    await recordAudit({
      actorId: user.id,
      action: "BLOG_POST_DELETED",
      entityType: "BlogPost",
      entityId: postId,
    });
  }
  revalidatePath(`/dashboard/portfolios/${portfolio.id}/blog`);
  redirect(`/dashboard/portfolios/${portfolio.id}/blog`);
}
