import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { getSessionCookieName } from "@/lib/auth/cookies";
import {
  getAuthSecretKey,
  SESSION_AUDIENCE,
  SESSION_ISSUER,
  canIssueSessions,
} from "@/lib/auth/secret";
import { isPathAllowedDuringMfaSetup } from "@/lib/auth/two-factor-policy";
import type { SessionMfaLevel } from "@/lib/auth/session";

const PUBLIC_PATHS = [
  "/login",
  "/api/auth/login",
  "/api/auth/status",
  "/api/auth/logout",
  "/api/webhooks/woocommerce",
] as const;

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

async function readSessionFromRequest(
  request: NextRequest,
): Promise<{ username: string; mfa: SessionMfaLevel } | null> {
  const token = request.cookies.get(getSessionCookieName())?.value;
  if (!token) return null;

  if (!canIssueSessions()) return null;

  try {
    const { payload } = await jwtVerify(token, getAuthSecretKey(), {
      issuer: SESSION_ISSUER,
      audience: SESSION_AUDIENCE,
    });
    if (typeof payload.sub !== "string" || payload.sub.length === 0) {
      return null;
    }
    const mfa: SessionMfaLevel =
      payload.mfa === "setup" ? "setup" : "full";
    return { username: payload.sub, mfa };
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/demo") ||
    pathname.startsWith("/icons") ||
    pathname === "/manifest.webmanifest"
  ) {
    return NextResponse.next();
  }

  if (isPublic(pathname)) {
    return NextResponse.next();
  }

  const session = await readSessionFromRequest(request);
  const authed = session !== null;

  if (!authed && pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  if (!authed) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }

  if (
    session.mfa === "setup" &&
    !isPathAllowedDuringMfaSetup(pathname)
  ) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        {
          error:
            "Configure a autenticação de 2 fatores em Conta antes de continuar.",
        },
        { status: 403 },
      );
    }
    const conta = new URL("/conta", request.url);
    conta.searchParams.set("setup2fa", "1");
    return NextResponse.redirect(conta);
  }

  const response = NextResponse.next();
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};