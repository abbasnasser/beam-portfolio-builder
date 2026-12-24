import { notFound } from "next/navigation";
import { connection } from "next/server";
import { requireOwnedPortfolio } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { KIND_CONFIG, isContentKind, type ContentKind } from "@/lib/content-config";
import { addContent, removeContent } from "@/lib/actions/content";
import { ContentForm } from "@/components/content-form";
import { Button } from "@/components/ui/button";

export const instant = false;

async function loadItems(kind: ContentKind, portfolioId: string): Promise<Record<string, unknown>[]> {
  switch (kind) {
    case "experience": return prisma.experience.findMany({ where: { portfolioId }, orderBy: { sortOrder: "asc" } });
    case "education": return prisma.education.findMany({ where: { portfolioId }, orderBy: { sortOrder: "asc" } });
    case "skills": return prisma.skill.findMany({ where: { portfolioId }, orderBy: [{ group: "asc" }, { sortOrder: "asc" }] });
    case "projects": return prisma.project.findMany({ where: { portfolioId }, orderBy: { sortOrder: "asc" } });
    case "certifications": return prisma.certification.findMany({ where: { portfolioId }, orderBy: { sortOrder: "asc" } });
  }
}

export default async function ContentPage({ params }: { params: Promise<{ portfolioId: string; kind: string }> }) {
  await connection();
  const { portfolioId, kind } = await params;
  if (!isContentKind(kind)) notFound();
  const { portfolio } = await requireOwnedPortfolio(portfolioId);
  const config = KIND_CONFIG[kind];
  const items = await loadItems(kind, portfolio.id);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold tracking-tight">{config.title}</h1>
      <ul className="max-w-xl divide-y rounded-md border">
        {items.map((item) => (
          <li key={String(item.id)} className="flex items-center justify-between px-4 py-3">
            <span>{config.summary(item)}</span>
            <form action={removeContent.bind(null, kind, portfolio.id, String(item.id))}>
              <Button type="submit" variant="outline">Remove</Button>
            </form>
          </li>
        ))}
        {items.length === 0 ? <li className="px-4 py-3 text-neutral-500">Nothing added yet.</li> : null}
      </ul>
      <ContentForm action={addContent.bind(null, kind, portfolio.id)} fields={config.fields} />
    </div>
  );
}
