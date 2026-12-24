import { z } from "zod";

// Shared input rules for portfolio content. Server actions parse input with these
// before writing, and always scope the write to the owner's portfolio.

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => (value ? value : undefined));

const requiredText = (max: number) => z.string().trim().min(1).max(max);

export const profileInput = z.object({
  fullName: requiredText(120),
  headline: requiredText(160),
  bio: z.string().trim().min(1).max(4000),
  location: optionalText(120),
  email: z.string().trim().email().max(254).optional(),
  phone: optionalText(40),
  showEmail: z.boolean().default(false),
  showPhone: z.boolean().default(false),
});

export const experienceInput = z
  .object({
    jobTitle: requiredText(120),
    company: requiredText(120),
    employmentType: optionalText(60),
    location: optionalText(120),
    startDate: z.coerce.date(),
    endDate: z.coerce.date().optional(),
    current: z.boolean().default(false),
    description: optionalText(4000),
    achievements: optionalText(4000),
  })
  .refine((value) => value.current || !value.endDate || value.endDate >= value.startDate, {
    message: "End date must be after the start date",
    path: ["endDate"],
  });

export type ProfileInput = z.infer<typeof profileInput>;
export type ExperienceInput = z.infer<typeof experienceInput>;
