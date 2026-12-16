import { SESSION_COOKIE_NAME } from "@stock-sales/shared";
import { type NextRequest, NextResponse } from "next/server";

const LOGIN_PATH = "/login";

/**
 * Route protection only: signed-out visitors go to /login, signed-in ones skip it.
 *
 * This is an optimistic check. It only looks for the session cookie, because the web app has no
 * way (and no need) to verify it. The API verifies the session on every request and is the real
 * gate: an invalid cookie gets a 401 there, and the app then sends the user to /login.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = request.cookies.has(SESSION_COOKIE_NAME);
  const isLoginPage = pathname === LOGIN_PATH;

  if (!hasSession && !isLoginPage) {
    const loginUrl = new URL(LOGIN_PATH, request.url);
    if (pathname !== "/") loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (hasSession && isLoginPage) return NextResponse.redirect(new URL("/", request.url));

  return NextResponse.next();
}

export const config = {
  // Pages only: not the API (it answers 401 itself), Next.js assets, the PWA files or static files.
  matcher: [
    "/((?!api/|_next/|offline|manifest\\.webmanifest|sw\\.js|.*\\.(?:png|svg|ico|jpg|webp|wasm|txt|xml|json|js)$).*)",
  ],
};
