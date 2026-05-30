import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/admin-auth";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Extraer slug de rutas como /[slug]/admin o /api/[slug]/admin
  const adminMatch = pathname.match(/^\/([^/]+)\/admin(?:\/.*)?$/);
  const apiAdminMatch = pathname.match(/^\/api\/([^/]+)\/admin(?:\/.*)?$/);
  const apiProtectedMatch = pathname.match(/^\/api\/([^/]+)\/(follow-up|leads\/[^/]+\/status)/);

  const slugFromPath =
    adminMatch?.[1] ?? apiAdminMatch?.[1] ?? apiProtectedMatch?.[1];

  if (!slugFromPath) return NextResponse.next();

  // Rutas de login: redirigir al dashboard si ya hay sesión válida para este gym
  if (pathname.includes("/admin/login")) {
    const loginToken = request.cookies.get("admin_session")?.value;
    const loginSession = loginToken ? verifySessionToken(loginToken) : null;
    if (loginSession) {
      return NextResponse.redirect(new URL(`/${slugFromPath}/admin`, request.url));
    }
    return NextResponse.next();
  }

  const token = request.cookies.get("admin_session")?.value;
  const session = token ? verifySessionToken(token) : null;

  if (!session) {
    const loginUrl = new URL(`/${slugFromPath}/admin/login`, request.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const response = NextResponse.next();
  response.headers.set("x-gym-id", session.gymId);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next|favicon.ico|robots.txt|sitemap.xml|register|api/gyms|api/webhooks).*)",
  ],
};
