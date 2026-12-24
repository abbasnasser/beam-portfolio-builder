// Shapes the public renderer needs. Built from the published snapshot only.
export type PublicProfile = {
  fullName: string;
  headline: string;
  bio: string;
  location: string | null;
  email: string | null;
  phone: string | null;
  primaryCtaLabel: string | null;
  primaryCtaUrl: string | null;
};

export type PublicData = {
  username: string;
  profile: PublicProfile;
  enabledSections: Set<string>;
  blogEnabled: boolean;
  blogPostCount: number;
  experiences: { id: string; jobTitle: string; company: string; location: string | null; startDate: string; endDate: string | null; current: boolean; description: string | null }[];
  educations: { id: string; institution: string; degree: string; fieldOfStudy: string | null; startDate: string | null; endDate: string | null }[];
  skills: { id: string; name: string; group: string }[];
  projects: { id: string; title: string; summary: string; projectUrl: string | null }[];
  certifications: { id: string; name: string; issuer: string; issueDate: string | null; verificationUrl: string | null }[];
  services: { id: string; title: string; description: string | null; startingPrice: string | null; ctaLabel: string | null; ctaUrl: string | null }[];
  testimonials: { id: string; clientName: string; clientRole: string | null; company: string | null; quote: string }[];
  publications: { id: string; title: string; venue: string | null; publishedOn: string | null; url: string | null }[];
  awards: { id: string; title: string; issuer: string | null; awardedOn: string | null }[];
  socialLinks: { id: string; platform: string; url: string }[];
};

// Only http, https and mailto links are rendered. Anything else (javascript:, data:) is dropped.
export function safeHref(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ["http:", "https:", "mailto:"].includes(url.protocol) ? url.toString() : null;
  } catch {
    return null;
  }
}

export function toPublicData(username: string, snapshot: Record<string, unknown>): PublicData | null {
  const profile = snapshot.profile as PublicProfile | null | undefined;
  if (!profile) return null;

  const sections = (snapshot.sections as { type: string; enabled: boolean }[] | undefined) ?? [];
  const list = <T,>(key: string): T[] => (snapshot[key] as T[] | undefined) ?? [];
  const blogPosts = list<{ slug: string }>("blogPosts");
  // Rows come from the snapshot in database order, so sort them by the owner's order.
  const sorted = <T,>(key: string): T[] =>
    [...list<T & { sortOrder?: number }>(key)].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  return {
    username,
    profile,
    enabledSections: new Set(sections.filter((section) => section.enabled).map((section) => section.type)),
    blogEnabled: snapshot.blogEnabled === true,
    blogPostCount: blogPosts.length,
    experiences: list("experiences"),
    educations: list("educations"),
    skills: list("skills"),
    projects: list("projects"),
    certifications: list("certifications"),
    services: sorted<PublicData["services"][number]>("services"),
    testimonials: sorted<PublicData["testimonials"][number]>("testimonials"),
    publications: sorted<PublicData["publications"][number]>("publications"),
    awards: sorted<PublicData["awards"][number]>("awards"),
    socialLinks: sorted<PublicData["socialLinks"][number]>("socialLinks"),
  };
}

export function formatMonth(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 7);
}
