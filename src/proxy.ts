import { NextResponse, type NextRequest } from "next/server";
import { findVerifiedDomainUsername } from "@/lib/domains";
import { isBlogRoutePubliclyAvailable, isPubliclyVisible } from "@/lib/public-portfolio";
import { isUsernameAllowed } from "@/lib/reserved";

// Public-site requests are checked here, before the page streams. A streamed
// not-found would go out with status 200 and be indexed as a soft 404.
//
// Ways in to a public site:
//   /p/{username}/...                 path routing         (base for links: /p/{username})
//   {username}.{APP_ROOT_DOMAIN}/...  subdomain routing    (base for links: /)
//   {verified custom domain}/...      custom domain        (base for links: /)
// The page reads the base from the header below, so links work in all three.
const PUBLIC_BASE_HEADER = "x-beam-public-base";

const notFound = () => new NextResponse("Not found", { status: 404, headers: { "x-robots-tag": "noindex" } });

function hostOnly(value: string): string {
  return value.toLowerCase().split(":")[0];
}

function subdomainUsername(host: string, root: string): string | null {
  if (!root || host === root || !host.endsWith(`.${root}`)) return null;
  const label = host.slice(0, -(root.length + 1));
  if (label.includes(".")) return null;
  return isUsernameAllowed(label) ? label : null;
}

async function isAllowed(username: string, rest: string[]): Promise<boolean> {
  if (rest[0] === "blog") return isBlogRoutePubliclyAvailable(username, rest[1] || null);
  return isPubliclyVisible(username);
}

function rewriteToSite(request: NextRequest, username: string, pathname: string) {
  const headers = new Headers(request.headers);
  headers.set(PUBLIC_BASE_HEADER, "");
  const target = new URL(`/p/${username}${pathname === "/" ? "" : pathname}${request.nextUrl.search}`, request.url);
  return NextResponse.rewrite(target, { request: { headers } });
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const rawHost = request.headers.get("host") ?? request.nextUrl.host;
  const host = hostOnly(rawHost);
  const port = rawHost.includes(":") ? rawHost.split(":")[1] : null;
  const root = process.env.APP_ROOT_DOMAIN?.toLowerCase().replace(/:\d+$/, "") ?? "";
  const appHost = process.env.APP_URL ? hostOnly(new URL(process.env.APP_URL).host) : null;

  // www.<root> sends visitors to the root domain.
  if (root && host === `www.${root}`) {
    const target = new URL(request.url);
    target.host = port ? `${root}:${port}` : root;
    return NextResponse.redirect(target, 308);
  }

  // Subdomain of the root domain.
  const sub = subdomainUsername(host, root);
  if (sub) {
    const rest = pathname.split("/").filter(Boolean);
    if (!(await isAllowed(sub, rest))) return notFound();
    return rewriteToSite(request, sub, pathname);
  }

  // Path routing under /p/.
  if (pathname === "/p" || pathname.startsWith("/p/")) {
    const segments = pathname.split("/");
    const username = segments[2] ?? "";
    if (!isUsernameAllowed(username)) return notFound();
    if (!(await isAllowed(username, segments.slice(3)))) return notFound();
    const headers = new Headers(request.headers);
    headers.set(PUBLIC_BASE_HEADER, `/p/${username}`);
    return NextResponse.next({ request: { headers } });
  }

  // The platform's own host, and the root domain, serve the app.
  if (!root || host === root || host === appHost) return NextResponse.next();

  // Any other host must be a verified custom domain, or it gets a 404.
  const username = await findVerifiedDomainUsername(host);
  if (!username) return notFound();
  if (!(await isAllowed(username, pathname.split("/").filter(Boolean)))) return notFound();
  return rewriteToSite(request, username, pathname);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
