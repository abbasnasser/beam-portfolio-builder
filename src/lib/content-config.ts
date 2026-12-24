import { z } from "zod";

// Shared by the server (validation, writes) and the owner forms (fields, labels).
export const CONTENT_KINDS = ["experience", "education", "skills", "projects", "certifications"] as const;
export type ContentKind = (typeof CONTENT_KINDS)[number];

const text = (max: number) => z.string().trim().min(1, "This field is required.").max(max);
const optText = (max: number) =>
  z.string().trim().max(max).optional().transform((value) => (value ? value : undefined));
const optDate = z.preprocess((value) => (value === "" || value == null ? undefined : value), z.coerce.date().optional());
const optUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .transform((value) => (value ? value : undefined))
  .refine((value) => value === undefined || /^https?:\/\/\S+$/i.test(value), "Use a link that starts with http:// or https://");

export type FieldDef = {
  name: string;
  label: string;
  type: "text" | "textarea" | "date" | "url" | "checkbox";
  required?: boolean;
};

export const experienceSchema = z
  .object({
    jobTitle: text(120),
    company: text(120),
    location: optText(120),
    startDate: z.coerce.date(),
    endDate: optDate,
    current: z.boolean(),
    description: optText(4000),
  })
  .refine((value) => value.current || !value.endDate || value.endDate >= value.startDate, {
    message: "End date must be after the start date.",
    path: ["endDate"],
  });

export const educationSchema = z.object({
  institution: text(120),
  degree: text(120),
  fieldOfStudy: optText(120),
  startDate: optDate,
  endDate: optDate,
  description: optText(4000),
});

export const skillSchema = z.object({
  name: text(60),
  group: z.string().trim().max(60).optional().transform((value) => value || "General"),
});

export const projectSchema = z.object({
  title: text(120),
  summary: text(300),
  description: optText(4000),
  projectUrl: optUrl,
  repoUrl: optUrl,
  demoUrl: optUrl,
  featured: z.boolean(),
});

export const certificationSchema = z.object({
  name: text(120),
  issuer: text(120),
  issueDate: optDate,
  credentialId: optText(120),
  verificationUrl: optUrl,
});

export const KIND_CONFIG: Record<
  ContentKind,
  { title: string; fields: FieldDef[]; schema: z.ZodType; summary: (item: Record<string, unknown>) => string }
> = {
  experience: {
    title: "Experience",
    schema: experienceSchema,
    fields: [
      { name: "jobTitle", label: "Job title", type: "text", required: true },
      { name: "company", label: "Company", type: "text", required: true },
      { name: "location", label: "Location", type: "text" },
      { name: "startDate", label: "Start date", type: "date", required: true },
      { name: "endDate", label: "End date", type: "date" },
      { name: "current", label: "I currently work here", type: "checkbox" },
      { name: "description", label: "Description", type: "textarea" },
    ],
    summary: (item) => `${String(item.jobTitle)} · ${String(item.company)}`,
  },
  education: {
    title: "Education",
    schema: educationSchema,
    fields: [
      { name: "institution", label: "Institution", type: "text", required: true },
      { name: "degree", label: "Degree", type: "text", required: true },
      { name: "fieldOfStudy", label: "Field of study", type: "text" },
      { name: "startDate", label: "Start date", type: "date" },
      { name: "endDate", label: "End date", type: "date" },
      { name: "description", label: "Description", type: "textarea" },
    ],
    summary: (item) => `${String(item.degree)} · ${String(item.institution)}`,
  },
  skills: {
    title: "Skills",
    schema: skillSchema,
    fields: [
      { name: "name", label: "Skill", type: "text", required: true },
      { name: "group", label: "Group (for example Languages)", type: "text" },
    ],
    summary: (item) => `${String(item.name)} (${String(item.group)})`,
  },
  projects: {
    title: "Projects",
    schema: projectSchema,
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "summary", label: "Summary", type: "textarea", required: true },
      { name: "description", label: "Details", type: "textarea" },
      { name: "projectUrl", label: "Project link", type: "url" },
      { name: "repoUrl", label: "Repository link", type: "url" },
      { name: "demoUrl", label: "Demo link", type: "url" },
      { name: "featured", label: "Feature this project", type: "checkbox" },
    ],
    summary: (item) => String(item.title),
  },
  certifications: {
    title: "Certifications",
    schema: certificationSchema,
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "issuer", label: "Issuer", type: "text", required: true },
      { name: "issueDate", label: "Issue date", type: "date" },
      { name: "credentialId", label: "Credential ID", type: "text" },
      { name: "verificationUrl", label: "Verification link", type: "url" },
    ],
    summary: (item) => `${String(item.name)} · ${String(item.issuer)}`,
  },
};

export function isContentKind(value: string): value is ContentKind {
  return (CONTENT_KINDS as readonly string[]).includes(value);
}

// Turns FormData into plain values for the schema. Checkboxes become booleans.
export function formToValues(kind: ContentKind, formData: FormData): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const field of KIND_CONFIG[kind].fields) {
    if (field.type === "checkbox") {
      values[field.name] = formData.get(field.name) === "on";
    } else {
      const raw = formData.get(field.name);
      values[field.name] = typeof raw === "string" ? raw : "";
    }
  }
  return values;
}
