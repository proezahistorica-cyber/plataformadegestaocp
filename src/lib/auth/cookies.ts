import { SESSION_COOKIE_NAME } from "@/lib/auth/constants";

/** __Host- exige Secure + Path=/ e reforça segurança em produção (sem base de dados). */
export function getSessionCookieName(): string {
  if (process.env.NODE_ENV === "production") {
    return "__Host-cp_gestao_session";
  }
  return SESSION_COOKIE_NAME;
}

export function sessionCookieOptions(maxAge: number) {
  const secure = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export function twoFactorChallengeCookieOptions(maxAge: number) {
  const secure = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure,
    sameSite: "strict" as const,
    path: "/api/auth",
    maxAge,
  };
}