// Template metadata. The developer builds the layout; the owner only turns sections on or off.
export const minimalManifest = {
  id: "minimal",
  name: "Minimal",
  version: "1.0.0",
  tier: "FREE",
  supportedLanguages: ["EN"],
  supportedSections: ["ABOUT", "EXPERIENCE", "EDUCATION", "SKILLS", "PROJECTS", "CERTIFICATIONS", "SERVICES", "TESTIMONIALS", "PUBLICATIONS", "AWARDS", "CONTACT"],
} as const;
