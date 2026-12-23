import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getSessionCookieName } from "@/lib/auth/cookies";
import { getServerEnv, isAuthConfigured } from "@/lib/config/env";
import {
  getAuthSecretKey,
  SESSION_AUDIENCE,
  SESSION_ISSUER,
} from "@/lib/auth/secret";

export type SessionMfaLevel = "full" | "setup";

export interface SessionPayload {
  sub: string;
  iat: number;
  exp: number;
  jti: string;
  mfa: SessionMfaLevel;
}

const verifyOptions = {
  issuer: SESSION_ISSUER,
  audience: SESSION_AUDIENCE,
};

export async function createSession(
  username: string,
  mfaLevel: SessionMfaLevel = "full",
): Promise<string> {
  const maxAge = getServerEnv().SESSION_MAX_AGE_SECONDS;
  const now = Math.floor(Date.now() / 1000);
  const jti = crypto.randomUUID();

  return new SignJWT({ sub: username, mfa: mfaLevel })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(SESSION_ISSUER)
    .setAudience(SESSION_AUDIENCE)
    .setJti(jti)
    .setIssuedAt(now)
    .setExpirationTime(now + maxAge)
    .sign(getAuthSecretKey());
}

export async function verifySessionToken(
  token: string,
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getAuthSecretKey(), verifyOptions);
    if (typeof payload.sub !== "string") return null;
    const mfa: SessionMfaLevel =
      payload.mfa === "setup" ? "setup" : "full";
    return {
      sub: payload.sub,
      iat: payload.iat ?? 0,
      exp: payload.exp ?? 0,
      jti: typeof payload.jti === "string" ? payload.jti : "",
      mfa,
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  if (!isAuthConfigured()) return null;
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function requireSession(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}

export async function requireFullSession(): Promise<SessionPayload> {
  const session = await requireSession();
  if (session.mfa !== "full") {
    throw new Error("MFA_SETUP_REQUIRED");
  }
  return session;
}

export function isFullSession(session: SessionPayload): boolean {
  return session.mfa === "full";
}