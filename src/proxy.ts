import { NextResponse, type NextRequest } from "next/server";
import { isBlogRoutePubliclyAvailable, isPubliclyVisible } from "@/lib/public-portfolio";
import { isUsernameAllowed } from "@/lib/reserved";

// Public-site requests are checked here, before the page streams. A streamed
// not-found would go out with status 200 and be indexed as a soft 404.
//
// Two ways in:
//   /p/{username}/...                       path routing
//   {username}.{APP_ROOT_DOMAIN}/...        subdomain routing, rewritten to /p/{username}/...
const notFound = () => new NextResponse("Not found", { status: 404, headers: { "x-robots-tag": "noindex" } });

function subdomainUsername(hostname: string): string | null {
  const root = process.env.APP_ROOT_DOMAIN?.toLowerCase().replace(/:\d+$/, "");
  if (!root || hostname === root || !hostname.endsWith(`.${root}`)) return null;
  const label = hostname.slice(0, -(root.length + 1));
  // Only a single label counts as a portfolio name, so a.b.root is not a site.
  if (label.includes(".")) return null;
  return isUsernameAllowed(label) ? label : null;
}

async function isAllowed(username: string, rest: string[]): Promise<boolean> {
  const isBlog = rest[0] === "blog";
  if (isBlog) return isBlogRoutePubliclyAvailable(username, rest[1] || null);
  return isPubliclyVisible(username);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // The Host header is the address the visitor used. The URL's hostname can differ behind a proxy.
  const host = (request.headers.get("host") ?? request.nextUrl.hostname).toLowerCase().split(":")[0];
  const sub = subdomainUsername(host);

  if (sub) {
    const rest = pathname.split("/").filter(Boolean);
    if (!(await isAllowed(sub, rest))) return notFound();
    const target = new URL(`/p/${sub}${pathname === "/" ? "" : pathname}${request.nextUrl.search}`, request.url);
    return NextResponse.rewrite(target);
  }

  if (pathname === "/p" || pathname.startsWith("/p/")) {
    const segments = pathname.split("/");
    const username = segments[2] ?? "";
    if (!isUsernameAllowed(username)) return notFound();
    if (!(await isAllowed(username, segments.slice(3)))) return notFound();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
