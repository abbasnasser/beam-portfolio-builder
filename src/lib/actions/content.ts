"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireOwnedPortfolio } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { KIND_CONFIG, formToValues, isContentKind, type ContentKind } from "@/lib/content-config";

type ContentState = { error?: string; saved?: boolean };

// Adds an item at the end of its list. Editing content is a draft change, so the
// public site only changes at the next publish.
export async function addContent(kind: string, portfolioId: string, _previous: ContentState, formData: FormData): Promise<ContentState> {
  if (!isContentKind(kind)) return { error: "Unknown section." };
  const { user, portfolio } = await requireOwnedPortfolio(portfolioId);

  const parsed = KIND_CONFIG[kind].schema.safeParse(formToValues(kind, formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the highlighted fields." };
  }

  const sortOrder = await nextSortOrder(kind, portfolio.id);
  const created = await createItem(kind, portfolio.id, sortOrder, parsed.data as Record<string, unknown>);

  await prisma.portfolio.update({ where: { id: portfolio.id }, data: { draftRevision: { increment: 1 } } });
  await recordAudit({
    actorId: user.id,
    action: "CONTENT_ADDED",
    entityType: kind,
    entityId: created.id,
  });
  revalidatePath(`/dashboard/portfolios/${portfolio.id}/content/${kind}`);
  return { saved: true };
}

export async function removeContent(kind: string, portfolioId: string, itemId: string) {
  if (!isContentKind(kind)) return;
  const { user, portfolio } = await requireOwnedPortfolio(portfolioId);

  const removed = await deleteItem(kind, portfolio.id, itemId);
  if (removed) {
    await prisma.portfolio.update({ where: { id: portfolio.id }, data: { draftRevision: { increment: 1 } } });
    await recordAudit({ actorId: user.id, action: "CONTENT_REMOVED", entityType: kind, entityId: itemId });
  }
  revalidatePath(`/dashboard/portfolios/${portfolio.id}/content/${kind}`);
}

// Per-kind data access. Every query is scoped to the portfolio.
// The next position is one past the highest existing sortOrder. A count would
// reuse a position after a removal and leave two items tied.
async function nextSortOrder(kind: ContentKind, portfolioId: string): Promise<number> {
  const where = { portfolioId };
  const aggregated = await (() => {
    switch (kind) {
      case "experience": return prisma.experience.aggregate({ where, _max: { sortOrder: true } });
      case "education": return prisma.education.aggregate({ where, _max: { sortOrder: true } });
      case "skills": return prisma.skill.aggregate({ where, _max: { sortOrder: true } });
      case "projects": return prisma.project.aggregate({ where, _max: { sortOrder: true } });
      case "certifications": return prisma.certification.aggregate({ where, _max: { sortOrder: true } });
    }
  })();
  return (aggregated._max.sortOrder ?? -1) + 1;
}

async function createItem(kind: ContentKind, portfolioId: string, sortOrder: number, values: Record<string, unknown>) {
  switch (kind) {
    case "experience": {
      const v = KIND_CONFIG.experience.schema.parse(values) as {
        jobTitle: string; company: string; location?: string; startDate: Date; endDate?: Date; current: boolean; description?: string;
      };
      return prisma.experience.create({
        data: {
          portfolioId, sortOrder,
          jobTitle: v.jobTitle, company: v.company, location: v.location ?? null,
          startDate: v.startDate, endDate: v.current ? null : (v.endDate ?? null),
          current: v.current, description: v.description ?? null,
        },
      });
    }
    case "education": {
      const v = KIND_CONFIG.education.schema.parse(values) as {
        institution: string; degree: string; fieldOfStudy?: string; startDate?: Date; endDate?: Date; description?: string;
      };
      return prisma.education.create({
        data: {
          portfolioId, sortOrder,
          institution: v.institution, degree: v.degree, fieldOfStudy: v.fieldOfStudy ?? null,
          startDate: v.startDate ?? null, endDate: v.endDate ?? null, description: v.description ?? null,
        },
      });
    }
    case "skills": {
      const v = KIND_CONFIG.skills.schema.parse(values) as { name: string; group: string };
      return prisma.skill.create({ data: { portfolioId, sortOrder, name: v.name, group: v.group } });
    }
    case "projects": {
      const v = KIND_CONFIG.projects.schema.parse(values) as {
        title: string; summary: string; description?: string; projectUrl?: string; repoUrl?: string; demoUrl?: string; featured: boolean;
      };
      return prisma.project.create({
        data: {
          portfolioId, sortOrder,
          title: v.title, summary: v.summary, description: v.description ?? null,
          projectUrl: v.projectUrl ?? null, repoUrl: v.repoUrl ?? null, demoUrl: v.demoUrl ?? null,
          featured: v.featured,
        },
      });
    }
    case "certifications": {
      const v = KIND_CONFIG.certifications.schema.parse(values) as {
        name: string; issuer: string; issueDate?: Date; credentialId?: string; verificationUrl?: string;
      };
      return prisma.certification.create({
        data: {
          portfolioId, sortOrder,
          name: v.name, issuer: v.issuer, issueDate: v.issueDate ?? null,
          credentialId: v.credentialId ?? null, verificationUrl: v.verificationUrl ?? null,
        },
      });
    }
  }
}

async function deleteItem(kind: ContentKind, portfolioId: string, id: string): Promise<boolean> {
  const where = { id, portfolioId };
  const result = await (() => {
    switch (kind) {
      case "experience": return prisma.experience.deleteMany({ where });
      case "education": return prisma.education.deleteMany({ where });
      case "skills": return prisma.skill.deleteMany({ where });
      case "projects": return prisma.project.deleteMany({ where });
      case "certifications": return prisma.certification.deleteMany({ where });
    }
  })();
  return result.count === 1;
}
