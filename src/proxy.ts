import { NextResponse, type NextRequest } from "next/server";
import { isBlogRoutePubliclyAvailable, isPubliclyVisible } from "@/lib/public-portfolio";

// Answers 404 before the public page starts streaming. A streamed not-found
// would otherwise go out with status 200, which search engines index as a soft 404.
export async function proxy(request: NextRequest) {
  const username = request.nextUrl.pathname.split("/")[2] ?? "";
  if (!/^[a-z0-9-]{3,40}$/.test(username)) {
    return new NextResponse("Not found", { status: 404, headers: { "x-robots-tag": "noindex" } });
  }
  const segments = request.nextUrl.pathname.split("/");
  const isBlogRoute = segments[3] === "blog";
  const slug = segments[4] || null;
  const allowed = isBlogRoute
    ? await isBlogRoutePubliclyAvailable(username, slug)
    : await isPubliclyVisible(username);
  if (!allowed) {
    return new NextResponse("Not found", { status: 404, headers: { "x-robots-tag": "noindex" } });
  }
  return NextResponse.next();
}

export const config = {
  matcher: "/p/:username/:path*",
};
