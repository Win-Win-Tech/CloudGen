import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Canonicalize mixed-case paths (e.g. /About → /about) without using
 * next.config redirects — those loop on Vercel because matching is
 * case-insensitive there.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!pathname || pathname === "/") {
    return NextResponse.next();
  }

  // Skip Next internals and static files with extensions.
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const lower = pathname.toLowerCase();
  if (lower !== pathname) {
    const url = request.nextUrl.clone();
    url.pathname = lower;
    return NextResponse.redirect(url, 308);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
