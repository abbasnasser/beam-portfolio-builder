import "server-only";
import { prisma } from "@/lib/db";

// Sections that can appear on a CV, in default order.
export const CV_SECTION_TYPES = ["ABOUT", "EXPERIENCE", "EDUCATION", "SKILLS", "PROJECTS", "CERTIFICATIONS"] as const;
export type CvSectionType = (typeof CV_SECTION_TYPES)[number];

export const CV_SECTION_LABELS: Record<CvSectionType, string> = {
  ABOUT: "Summary",
  EXPERIENCE: "Experience",
  EDUCATION: "Education",
  SKILLS: "Skills",
  PROJECTS: "Projects",
  CERTIFICATIONS: "Certifications",
};

function isCvSection(value: unknown): value is CvSectionType {
  return typeof value === "string" && (CV_SECTION_TYPES as readonly string[]).includes(value);
}

// Saved order first, then any CV section not yet in it, so new sections always appear.
export function resolveCvOrder(saved: unknown): CvSectionType[] {
  const savedList = Array.isArray(saved) ? saved.filter(isCvSection) : [];
  const missing = CV_SECTION_TYPES.filter((type) => !savedList.includes(type));
  return [...savedList, ...missing];
}

export async function getCvOrder(portfolioId: string): Promise<CvSectionType[]> {
  const settings = await prisma.cvSettings.findUnique({
    where: { portfolioId },
    select: { sectionOrder: true },
  });
  return resolveCvOrder(settings?.sectionOrder);
}

// Draft content for the owner's own CV preview. Only enabled sections appear.
export async function getCvData(portfolioId: string) {
  const [profile, sections, order, experiences, educations, skills, projects, certifications] = await Promise.all([
    prisma.profile.findUnique({ where: { portfolioId } }),
    prisma.portfolioSection.findMany({ where: { portfolioId, enabled: true }, select: { type: true } }),
    getCvOrder(portfolioId),
    prisma.experience.findMany({ where: { portfolioId }, orderBy: { sortOrder: "asc" } }),
    prisma.education.findMany({ where: { portfolioId }, orderBy: { sortOrder: "asc" } }),
    prisma.skill.findMany({ where: { portfolioId }, orderBy: [{ group: "asc" }, { sortOrder: "asc" }] }),
    prisma.project.findMany({ where: { portfolioId }, orderBy: { sortOrder: "asc" } }),
    prisma.certification.findMany({ where: { portfolioId }, orderBy: { sortOrder: "asc" } }),
  ]);
  const enabled = new Set(sections.map((section) => section.type as string));
  const visibleOrder = order.filter((type) => enabled.has(type));

  return {
    profile,
    order: visibleOrder,
    experiences,
    educations,
    skills,
    projects,
    certifications,
  };
}
