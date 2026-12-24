import "server-only";
import { resolveTxt } from "node:dns/promises";
import { prisma } from "@/lib/db";

const HOST_PATTERN = /^(?!-)[a-z0-9-]{1,63}(?<!-)(\.(?!-)[a-z0-9-]{1,63}(?<!-))+$/;

export function verificationRecordName(hostname: string) {
  return `_beam-verify.${hostname}`;
}

export function verificationRecordValue(token: string) {
  return `beam-verify=${token}`;
}

// Returns an error message, or null when the hostname can be used as a custom domain.
export function checkCustomHostname(input: string): { hostname?: string; error?: string } {
  const hostname = input.trim().toLowerCase().replace(/\.$/, "");
  if (!hostname || hostname.length > 253 || !HOST_PATTERN.test(hostname)) {
    return { error: "Enter a domain such as example.com." };
  }
  const root = process.env.APP_ROOT_DOMAIN?.toLowerCase();
  const appHost = process.env.APP_URL ? new URL(process.env.APP_URL).hostname.toLowerCase() : null;
  if (
    (root && (hostname === root || hostname.endsWith(`.${root}`))) ||
    (appHost && hostname === appHost)
  ) {
    return { error: "That domain belongs to the platform. Pick one you own." };
  }
  return { hostname };
}

// Checks the TXT record. Any DNS error counts as not verified yet.
export async function txtRecordMatches(hostname: string, token: string): Promise<boolean> {
  try {
    const records = await resolveTxt(verificationRecordName(hostname));
    const expected = verificationRecordValue(token);
    return records.some((chunks) => chunks.join("") === expected);
  } catch {
    return false;
  }
}

// Used by Proxy. Only verified domains route to a site.
export async function findVerifiedDomainUsername(host: string): Promise<string | null> {
  const domain = await prisma.customDomain.findFirst({
    where: { hostname: host, verifiedAt: { not: null } },
    select: { portfolio: { select: { username: true } } },
  });
  return domain?.portfolio.username ?? null;
}
