"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { hashToken } from "@/lib/invites";
import { recordAudit } from "@/lib/audit";

const passwordSchema = z
  .object({
    password: z.string().min(12, "Use at least 12 characters.").max(200),
    confirm: z.string(),
  })
  .refine((value) => value.password === value.confirm, {
    message: "The passwords do not match.",
    path: ["confirm"],
  });

export async function acceptInvite(token: string, _previous: { error?: string }, formData: FormData) {
  const parsed = passwordSchema.safeParse({
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the password." };
  }

  const invite = await prisma.inviteToken.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });
  const isValid =
    invite !== null &&
    invite.usedAt === null &&
    invite.expiresAt.getTime() > Date.now() &&
    invite.user.status === "ACTIVE" &&
    (invite.user.expiresAt === null || invite.user.expiresAt.getTime() > Date.now());
  if (!invite || !isValid) {
    return { error: "This link is invalid or has expired. Ask the platform team for a new one." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = invite.user;

  // Claiming the link and setting the password happen together, so the link can't be reused.
  const claimed = await prisma.$transaction(async (tx) => {
    const result = await tx.inviteToken.updateMany({
      where: { id: invite.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (result.count !== 1) return false;

    await tx.user.update({
      where: { id: user.id },
      data: { passwordHash, sessionVersion: { increment: 1 } },
    });
    return true;
  });
  if (!claimed) {
    return { error: "This link has already been used. Ask the platform team for a new one." };
  }

  await recordAudit({
    actorId: user.id,
    action: "PASSWORD_SET_VIA_INVITE",
    entityType: "User",
    entityId: user.id,
  });

  redirect("/login?updated=1");
}
