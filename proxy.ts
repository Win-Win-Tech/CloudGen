import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const CANONICAL_HOST = "www.cloudgentechnologies.com";
const APEX_HOST = "cloudgentechnologies.com";

function requestHost(request: NextRequest) {
  return (request.headers.get("host") || request.nextUrl.host)
    .split(":")[0]
    .toLowerCase();
}

/**
 * Canonical host is www. Apex and mixed-case paths 301/308 to the public URL
 * so crawlers, Semrush Site Audit and Search Console see one hostname.
 */
export function proxy(request: NextRequest) {
  const host = requestHost(request);
  if (host === APEX_HOST) {
    const url = request.nextUrl.clone();
    url.protocol = "https:";
    url.hostname = CANONICAL_HOST;
    url.port = "";
    return NextResponse.redirect(url, 301);
  }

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
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
