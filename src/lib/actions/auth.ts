"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { clearSessionCookie, setSessionCookie } from "@/lib/session";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(200),
});

// Hashed once at startup, so a login attempt for an unknown email takes about
// as long as one for a real account (no account enumeration by timing).
const DUMMY_HASH = bcrypt.hashSync("unused-placeholder", 10);

export async function login(_previous: { error: string }, formData: FormData): Promise<{ error: string }> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: "Enter your email and password." };
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  const passwordMatches = await bcrypt.compare(
    parsed.data.password,
    user?.passwordHash ?? DUMMY_HASH,
  );
  const isActive =
    user !== null &&
    user.status === "ACTIVE" &&
    (user.expiresAt === null || user.expiresAt.getTime() > Date.now());

  // One message for every failure, so the form doesn't reveal which check failed.
  if (!user || !user.passwordHash || !passwordMatches || !isActive) {
    return { error: "The email or password is incorrect, or the account is not active." };
  }

  await setSessionCookie({ userId: user.id, sessionVersion: user.sessionVersion });
  redirect("/dashboard");
}

export async function logout() {
  await clearSessionCookie();
  redirect("/login");
}
