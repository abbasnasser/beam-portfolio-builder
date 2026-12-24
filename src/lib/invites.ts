import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";

const INVITE_TTL_MS = 48 * 60 * 60 * 1000;

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// Creates a one-time link. The raw token is returned once and never stored.
export async function createInviteLink(userId: string): Promise<string> {
  const base = process.env.APP_URL;
  if (!base) throw new Error("APP_URL is not set");

  const token = randomBytes(32).toString("base64url");
  await prisma.inviteToken.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
    },
  });
  return `${base.replace(/\/$/, "")}/invite/${token}`;
}

// Consumes every open link for a user, so an older link can't be used after a new one.
export async function revokeOpenInvites(userId: string): Promise<void> {
  await prisma.inviteToken.updateMany({
    where: { userId, usedAt: null },
    data: { usedAt: new Date() },
  });
}
