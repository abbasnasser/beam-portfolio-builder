import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getPublicPortfolio } from "@/lib/public-portfolio";

export const instant = false;

type PublicPost = { slug: string; title: string; body: { blocks?: { text: string }[] } };

export default async function PublicBlogPost({ params }: { params: Promise<{ username: string; slug: string }> }) {
  await connection();
  const { username, slug } = await params;
  const snapshot = await getPublicPortfolio(username);
  if (!snapshot || snapshot.blogEnabled !== true) notFound();

  const post = ((snapshot.blogPosts as PublicPost[]) ?? []).find((item) => item.slug === slug);
  if (!post) notFound();

  // Paragraphs are rendered as text, never as HTML.
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">{post.title}</h1>
      {(post.body.blocks ?? []).map((block, index) => (
        <p key={index} className="whitespace-pre-line leading-7">{block.text}</p>
      ))}
    </main>
  );
}
