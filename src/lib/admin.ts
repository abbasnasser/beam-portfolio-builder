import "server-only";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

// Signed-out visitors go to sign-in. Signed-in non-admins get a 404, so the
// admin area's existence isn't revealed to ordinary accounts.
export async function requirePlatformAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.isPlatformAdmin) notFound();
  return user;
}
