"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireOwnedPortfolio } from "@/lib/auth";
import { profileInput } from "@/lib/validation/portfolio";

function emptyToUndefined(value: FormDataEntryValue | null): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

export async function saveProfile(
  portfolioId: string,
  _previous: { error?: string; saved?: boolean },
  formData: FormData,
): Promise<{ error?: string; saved?: boolean }> {
  const { portfolio } = await requireOwnedPortfolio(portfolioId);

  const parsed = profileInput.safeParse({
    fullName: emptyToUndefined(formData.get("fullName")) ?? "",
    headline: emptyToUndefined(formData.get("headline")) ?? "",
    bio: emptyToUndefined(formData.get("bio")) ?? "",
    location: emptyToUndefined(formData.get("location")),
    email: emptyToUndefined(formData.get("email")),
    phone: emptyToUndefined(formData.get("phone")),
    showEmail: formData.get("showEmail") === "on",
    showPhone: formData.get("showPhone") === "on",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the highlighted fields." };
  }

  // Saving a draft never changes the live site. Publishing copies the draft later.
  await prisma.$transaction([
    prisma.profile.upsert({
      where: { portfolioId: portfolio.id },
      create: { portfolioId: portfolio.id, ...parsed.data },
      update: parsed.data,
    }),
    prisma.portfolio.update({
      where: { id: portfolio.id },
      data: { draftRevision: { increment: 1 } },
    }),
  ]);

  revalidatePath(`/dashboard/portfolios/${portfolio.id}/profile`);
  return { saved: true };
}
