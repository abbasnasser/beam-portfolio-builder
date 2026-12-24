import "server-only";
import { prisma } from "@/lib/db";

// Everything the public site needs, copied from the draft at publish time.
// Private contact fields are removed here, so they never reach a public page
// even if a later bug reads the snapshot directly.
export async function buildSnapshot(portfolioId: string) {
  const portfolio = await prisma.portfolio.findUniqueOrThrow({
    where: { id: portfolioId },
    include: {
      profile: true,
      sections: { orderBy: { type: "asc" } },
      spokenLanguages: true,
      experiences: true,
      educations: true,
      skills: true,
      projects: { include: { technologies: true, images: true } },
      certifications: true,
      services: true,
      testimonials: true,
      publications: true,
      awards: true,
      socialLinks: true,
    },
  });
  const {
    profile,
    sections,
    spokenLanguages,
    experiences,
    educations,
    skills,
    projects,
    certifications,
    services,
    testimonials,
    publications,
    awards,
    socialLinks,
  } = portfolio;

  return {
    revision: portfolio.draftRevision,
    username: portfolio.username,
    language: portfolio.language,
    templateId: portfolio.templateId,
    profile: profile
      ? {
          ...profile,
          email: profile.showEmail ? profile.email : null,
          phone: profile.showPhone ? profile.phone : null,
        }
      : null,
    sections,
    spokenLanguages,
    experiences,
    educations,
    skills,
    projects,
    certifications,
    services,
    testimonials,
    publications,
    awards,
    socialLinks,
  };
}
