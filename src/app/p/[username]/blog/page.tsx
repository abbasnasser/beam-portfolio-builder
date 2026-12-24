import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { headers } from "next/headers";
import { getPublicPortfolio } from "@/lib/public-portfolio";

export const instant = false;

type PublicPost = { slug: string; title: string; excerpt: string | null };

export default async function PublicBlogIndex({ params }: { params: Promise<{ username: string }> }) {
  await connection();
  const { username } = await params;
  const snapshot = await getPublicPortfolio(username);
  if (!snapshot || snapshot.blogEnabled !== true) notFound();

  const base = (await headers()).get("x-beam-public-base") ?? `/p/${username}`;
  const posts = (snapshot.blogPosts as PublicPost[]) ?? [];
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Blog</h1>
      <ul className="space-y-4">
        {posts.map((post) => (
          <li key={post.slug}>
            <Link className="text-lg font-medium underline" href={`${base}/blog/${post.slug}`}>{post.title}</Link>
            {post.excerpt ? <p className="text-neutral-600">{post.excerpt}</p> : null}
          </li>
        ))}
        {posts.length === 0 ? <li className="text-neutral-500">No posts yet.</li> : null}
      </ul>
    </main>
  );
}
