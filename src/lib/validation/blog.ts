import { z } from "zod";

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export const blogPostInput = z.object({
  title: z.string().trim().min(1, "Add a title.").max(200),
  slug: z
    .string()
    .trim()
    .max(80)
    .refine((value) => value === "" || SLUG_PATTERN.test(value), "Use lowercase letters, numbers and hyphens only.")
    .optional()
    .transform((value) => (value ? value : undefined)),
  excerpt: z
    .string()
    .trim()
    .max(300)
    .optional()
    .transform((value) => (value ? value : undefined)),
  body: z.string().max(60000),
  categories: z.array(z.string().trim().min(1).max(60)).max(10),
  status: z.enum(["DRAFT", "PUBLISHED"]),
});

// Paragraphs are separated by blank lines. Stored as blocks so rendering never needs raw HTML.
export function bodyToBlocks(body: string) {
  const blocks = body
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((text) => ({ type: "paragraph" as const, text }));
  return { blocks };
}
