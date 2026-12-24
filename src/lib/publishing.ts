import "server-only";
import { prisma } from "@/lib/db";
import { isFeatureEnabled } from "@/lib/features";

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
  // Only published posts go into the snapshot, and only while the BLOG feature is on.
  const blogEnabled = await isFeatureEnabled(portfolioId, "BLOG");
  const blogPosts = blogEnabled
    ? (
        await prisma.blogPost.findMany({
          where: { portfolioId, status: "PUBLISHED" },
          orderBy: { createdAt: "desc" },
          include: { categories: { include: { category: true } } },
        })
      ).map((post) => ({
        slug: post.slug,
        title: post.title,
        excerpt: post.excerpt,
        body: post.body,
        createdAt: post.createdAt,
        categories: post.categories.map((item) => item.category.name),
      }))
    : [];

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
    blogEnabled,
    blogPosts,
  };
}
