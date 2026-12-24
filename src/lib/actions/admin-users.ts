"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requirePlatformAdmin } from "@/lib/admin";
import { recordAudit } from "@/lib/audit";
import { createInviteLink, revokeOpenInvites } from "@/lib/invites";
import { getActiveGrant, getCurrentPlan } from "@/lib/entitlements";

type LinkState = { error?: string; link?: string };

const emailSchema = z.string().trim().toLowerCase().email().max(254);

function parseOptionalDate(value: FormDataEntryValue | null): Date | null | "invalid" {
  if (typeof value !== "string" || value.trim() === "") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "invalid" : date;
}

export async function createUserAccount(_previous: LinkState, formData: FormData): Promise<LinkState> {
  const admin = await requirePlatformAdmin();

  const email = emailSchema.safeParse(formData.get("email"));
  if (!email.success) return { error: "Enter a valid email address." };

  const expiresAt = parseOptionalDate(formData.get("expiresAt"));
  if (expiresAt === "invalid") return { error: "The expiry date is not valid." };

  const existing = await prisma.user.findUnique({ where: { email: email.data } });
  if (existing) return { error: "An account with this email already exists." };

  const user = await prisma.user.create({
    data: { email: email.data, expiresAt },
  });
  const link = await createInviteLink(user.id);

  await recordAudit({
    actorId: admin.id,
    action: "USER_CREATED",
    entityType: "User",
    entityId: user.id,
    metadata: { email: email.data, expiresAt: expiresAt ? expiresAt.toISOString() : null },
  });

  revalidatePath("/admin/users");
  return { link };
}

export async function issueResetLink(userId: string): Promise<LinkState> {
  const admin = await requirePlatformAdmin();
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { error: "User not found." };

  // A reset ends every existing session for this user.
  await revokeOpenInvites(user.id);
  await prisma.user.update({
    where: { id: user.id },
    data: { sessionVersion: { increment: 1 } },
  });
  const link = await createInviteLink(user.id);

  await recordAudit({
    actorId: admin.id,
    action: "PASSWORD_RESET_ISSUED",
    entityType: "User",
    entityId: user.id,
    metadata: { sessionsEnded: true },
  });

  revalidatePath(`/admin/users/${user.id}`);
  return { link };
}

export async function setUserStatus(userId: string, status: "ACTIVE" | "SUSPENDED") {
  const admin = await requirePlatformAdmin();
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.status === status) return;

  await prisma.user.update({
    where: { id: user.id },
    data: {
      status,
      // Suspending ends existing sessions immediately.
      ...(status === "SUSPENDED" ? { sessionVersion: { increment: 1 } } : {}),
    },
  });

  await recordAudit({
    actorId: admin.id,
    action: status === "SUSPENDED" ? "USER_SUSPENDED" : "USER_REACTIVATED",
    entityType: "User",
    entityId: user.id,
    metadata: { before: user.status, after: status },
  });

  revalidatePath(`/admin/users/${user.id}`);
  revalidatePath("/admin/users");
}

export async function setUserExpiry(userId: string, formData: FormData) {
  const admin = await requirePlatformAdmin();
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return;

  const expiresAt = parseOptionalDate(formData.get("expiresAt"));
  if (expiresAt === "invalid") return;

  await prisma.user.update({ where: { id: user.id }, data: { expiresAt } });

  await recordAudit({
    actorId: admin.id,
    action: "USER_EXPIRY_CHANGED",
    entityType: "User",
    entityId: user.id,
    metadata: {
      before: user.expiresAt ? user.expiresAt.toISOString() : null,
      after: expiresAt ? expiresAt.toISOString() : null,
    },
  });

  revalidatePath(`/admin/users/${user.id}`);
}

// Admins grant PRO or BUSINESS by hand. FREE needs no grant: it applies when no grant is active.
const GRANTABLE_PLANS = ["PRO", "BUSINESS"] as const;

export async function grantEntitlement(
  userId: string,
  _previous: { error?: string },
  formData: FormData,
): Promise<{ error?: string }> {
  const admin = await requirePlatformAdmin();
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) return { error: "User not found." };

  const plan = formData.get("plan");
  if (typeof plan !== "string" || !(GRANTABLE_PLANS as readonly string[]).includes(plan)) {
    return { error: "Choose a plan." };
  }

  const expiresAt = parseOptionalDate(formData.get("expiresAt"));
  if (expiresAt === "invalid") return { error: "The end date is not valid." };
  const now = new Date();
  if (expiresAt && expiresAt.getTime() <= now.getTime()) return { error: "The end date must be in the future." };

  const before = await getCurrentPlan(user.id, now);
  const grant = await prisma.entitlement.create({
    data: {
      userId: user.id,
      plan: plan as (typeof GRANTABLE_PLANS)[number],
      source: "ADMIN_GRANT",
      startsAt: now,
      expiresAt,
      createdBy: admin.id,
    },
  });
  const after = await getCurrentPlan(user.id, now);

  await recordAudit({
    actorId: admin.id,
    action: "ENTITLEMENT_GRANTED",
    entityType: "User",
    entityId: user.id,
    metadata: {
      entitlementId: grant.id,
      grantedPlan: plan,
      before,
      after,
      expiresAt: expiresAt ? expiresAt.toISOString() : null,
    },
  });

  revalidatePath(`/admin/users/${user.id}`);
  return {};
}

// Revokes the grant that currently decides the plan. An older active grant applies again, if there is one.
export async function revokeEntitlement(userId: string) {
  const admin = await requirePlatformAdmin();
  const now = new Date();
  const active = await getActiveGrant(userId, now);
  if (!active) return;

  const before = await getCurrentPlan(userId, now);
  const result = await prisma.entitlement.updateMany({
    where: { id: active.id, revokedAt: null },
    data: { revokedAt: now },
  });
  if (result.count !== 1) return;
  const after = await getCurrentPlan(userId, now);

  await recordAudit({
    actorId: admin.id,
    action: "ENTITLEMENT_REVOKED",
    entityType: "User",
    entityId: userId,
    metadata: {
      entitlementId: active.id,
      revokedPlan: active.plan,
      before,
      after,
    },
  });

  revalidatePath(`/admin/users/${userId}`);
}
