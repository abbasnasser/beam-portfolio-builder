// Creates or updates the platform admin account. Run once per environment:
//   ADMIN_PASSWORD='...' npm run admin:create -- you@example.com
// The password is read from the environment so it doesn't end up in shell history.
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) {
    throw new Error("Usage: ADMIN_PASSWORD (12+ chars) npm run admin:create -- <email>");
  }
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.upsert({
    where: { email },
    create: { email, passwordHash, isPlatformAdmin: true },
    update: { passwordHash, isPlatformAdmin: true, status: "ACTIVE" },
  });
  console.log(`Platform admin ready: ${user.email}`);
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
