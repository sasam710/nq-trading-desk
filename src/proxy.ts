import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isDevUnlock, isLockedClosed, SESSION_COOKIE, verifySessionValue } from "@/lib/auth";

const PUBLIC_PATHS = ["/login", "/api/login"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/charts/") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  if (isDevUnlock()) return NextResponse.next();

  if (isLockedClosed()) {
    if (pathname === "/login") return NextResponse.next();
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const authed = verifySessionValue(request.cookies.get(SESSION_COOKIE)?.value);
  if (PUBLIC_PATHS.includes(pathname)) {
    if (authed && pathname === "/login") return NextResponse.redirect(new URL("/", request.url));
    return NextResponse.next();
  }
  if (!authed) {
    const login = new URL("/login", request.url);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
