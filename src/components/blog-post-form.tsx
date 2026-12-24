"use client";

import { useActionState } from "react";
import { savePost } from "@/lib/actions/blog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Defaults = {
  title?: string;
  slug?: string;
  excerpt?: string;
  body?: string;
  categories?: string;
  status?: "DRAFT" | "PUBLISHED";
};

export function BlogPostForm({ portfolioId, postId, defaults }: { portfolioId: string; postId: string | null; defaults: Defaults }) {
  const action = savePost.bind(null, portfolioId, postId);
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="max-w-2xl space-y-5">
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" required maxLength={200} defaultValue={defaults.title ?? ""} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="slug">Slug (optional, from the title if empty)</Label>
        <Input id="slug" name="slug" maxLength={80} defaultValue={defaults.slug ?? ""} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="excerpt">Excerpt</Label>
        <Textarea id="excerpt" name="excerpt" maxLength={300} defaultValue={defaults.excerpt ?? ""} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="body">Body</Label>
        <Textarea id="body" name="body" rows={14} defaultValue={defaults.body ?? ""} />
        <p className="text-xs text-neutral-500">Separate paragraphs with a blank line.</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="categories">Categories (comma-separated)</Label>
        <Input id="categories" name="categories" defaultValue={defaults.categories ?? ""} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="status">Status</Label>
        <select id="status" name="status" defaultValue={defaults.status ?? "DRAFT"} className="h-9 rounded-md border bg-transparent px-3 text-sm">
          <option value="DRAFT">Draft (not visible on the site)</option>
          <option value="PUBLISHED">Published (goes live with Publish changes)</option>
        </select>
      </div>
      {state.error ? <p role="alert" className="text-sm text-red-600">{state.error}</p> : null}
      <Button type="submit" disabled={pending}>{pending ? "Saving..." : "Save post"}</Button>
    </form>
  );
}
