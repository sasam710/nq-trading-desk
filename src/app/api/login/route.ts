import { NextResponse } from "next/server";
import {
  createSessionValue,
  isLockedClosed,
  passwordMatches,
  SESSION_COOKIE,
  sessionCookieOptions,
  sitePassword,
} from "@/lib/auth";

export async function POST(request: Request) {
  if (isLockedClosed() || !sitePassword()) {
    return NextResponse.redirect(new URL("/login", request.url), 303);
  }
  const form = await request.formData();
  const password = String(form.get("password") ?? "");
  if (!passwordMatches(password)) {
    return NextResponse.redirect(new URL("/login?error=1", request.url), 303);
  }
  const session = createSessionValue();
  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url), 303);
  }
  const response = NextResponse.redirect(new URL("/", request.url), 303);
  response.cookies.set(SESSION_COOKIE, session, sessionCookieOptions());
  return response;
}
