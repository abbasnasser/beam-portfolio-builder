// Renders every registered template with a sample snapshot that enables every section.
// Run with: npx tsx scripts/check-templates.ts
// Exits non-zero if a template throws, or if a sample value or unsafe link is missing or leaks.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { toPublicData } from "@/lib/public-data";
import { TEMPLATES } from "@/templates/registry";

const ALL_SECTIONS = ["HERO", "ABOUT", "SKILLS", "PROJECTS", "EXPERIENCE", "EDUCATION", "CERTIFICATIONS", "SERVICES", "TESTIMONIALS", "PUBLICATIONS", "AWARDS", "CONTACT", "BLOG"];

const snapshot: Record<string, unknown> = {
  profile: {
    fullName: "Sample Person",
    headline: "Sample headline",
    bio: "Sample bio line one.\nLine two.",
    location: "Beirut",
    email: "sample@example.com",
    phone: "+961 000 000",
    primaryCtaLabel: "Book a call",
    primaryCtaUrl: "https://example.com/book",
  },
  sections: ALL_SECTIONS.map((type) => ({ type, enabled: true })),
  blogEnabled: false,
  blogPosts: [],
  experiences: [
    { id: "e1", jobTitle: "Sample Engineer", company: "Sample Co", location: "Remote", startDate: "2020-01-01T00:00:00.000Z", endDate: null, current: true, description: "Did things." },
  ],
  educations: [
    { id: "ed1", institution: "Sample University", degree: "BSc", fieldOfStudy: "Sample Field", startDate: null, endDate: null },
  ],
  skills: [{ id: "s1", name: "SampleSkill", group: "Core" }],
  projects: [
    { id: "p1", title: "Sample Project", summary: "A sample project.", projectUrl: "https://example.com/project" },
    { id: "p2", title: "Unsafe Project", summary: "Bad link.", projectUrl: "javascript:alert(1)" },
  ],
  certifications: [
    { id: "c1", name: "SampleCert", issuer: "Sample Issuer", issueDate: null, verificationUrl: "https://example.com/verify" },
  ],
  services: [
    { id: "sv1", title: "SampleService", description: "Service text.", startingPrice: "from $100", ctaLabel: "Hire me", ctaUrl: "https://example.com/hire", sortOrder: 1 },
    { id: "sv2", title: "UnsafeService", description: null, startingPrice: null, ctaLabel: "Bad", ctaUrl: "javascript:alert(2)", sortOrder: 0 },
  ],
  testimonials: [
    { id: "t1", clientName: "SampleClient", clientRole: "CTO", company: "SampleCorp", quote: "SampleQuote text.", photoKey: null, sortOrder: 0 },
  ],
  publications: [
    { id: "pub1", title: "SamplePaper", venue: "SampleConf", publishedOn: "2021-05-01T00:00:00.000Z", url: "https://example.com/paper", sortOrder: 0 },
  ],
  awards: [
    { id: "aw1", title: "SampleAward", issuer: "SampleBody", awardedOn: "2022-03-01T00:00:00.000Z", sortOrder: 0 },
  ],
  socialLinks: [
    { id: "sl1", platform: "SampleGitHub", url: "https://github.com/sample", sortOrder: 0 },
    { id: "sl2", platform: "UnsafeLink", url: "javascript:alert(3)", sortOrder: 1 },
  ],
};

// Every value below must appear in each template's output, so a section that silently drops out fails the check.
const REQUIRED = [
  "Sample Person", "Sample headline", "Sample bio", "Sample Engineer", "Sample Co", "Sample University",
  "SampleSkill", "Sample Project", "SampleCert", "SampleService", "from $100", "SampleQuote", "SampleClient",
  "SamplePaper", "SampleConf", "SampleAward", "SampleGitHub",
  "https://example.com/hire", "https://github.com/sample", "https://example.com/paper",
];
// Unsafe URLs must never reach the markup. A social link with an unsafe URL is dropped entirely,
// so its platform name must not appear. Other items keep their plain-text titles without a link.
const FORBIDDEN = ["javascript:", "UnsafeLink"];

const data = toPublicData("sample", snapshot);
if (!data) {
  console.error("toPublicData returned null for the sample snapshot");
  process.exit(1);
}

let failures = 0;
for (const template of TEMPLATES) {
  let html: string;
  try {
    html = renderToStaticMarkup(createElement(template.Component, { data, base: "/p/sample" }));
  } catch (error) {
    failures += 1;
    console.error(`FAIL ${template.id}: render threw`, error);
    continue;
  }
  const missing = REQUIRED.filter((text) => !html.includes(text));
  const leaked = FORBIDDEN.filter((text) => html.includes(text));
  if (missing.length || leaked.length) {
    failures += 1;
    console.error(`FAIL ${template.id}: missing=[${missing.join(", ")}] leaked=[${leaked.join(", ")}]`);
    continue;
  }
  console.log(`ok   ${template.id} (${template.tier}) ${html.length} chars`);
}

if (failures > 0) {
  console.error(`${failures} template(s) failed`);
  process.exit(1);
}
console.log(`all ${TEMPLATES.length} templates rendered`);
