import { SignJWT, jwtVerify } from "jose";
import {
  getAuthSecretKey,
  SESSION_AUDIENCE,
  SESSION_ISSUER,
} from "@/lib/auth/secret";

const PURPOSE = "2fa-pending";
const MAX_AGE_SECONDS = 5 * 60;

export async function createTwoFactorChallengeToken(
  username: string,
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ purpose: PURPOSE })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(username)
    .setIssuer(SESSION_ISSUER)
    .setAudience(SESSION_AUDIENCE)
    .setIssuedAt(now)
    .setExpirationTime(now + MAX_AGE_SECONDS)
    .sign(getAuthSecretKey());
}

export async function verifyTwoFactorChallengeToken(
  token: string,
): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, getAuthSecretKey(), {
      issuer: SESSION_ISSUER,
      audience: SESSION_AUDIENCE,
    });
    if (payload.purpose !== PURPOSE || typeof payload.sub !== "string") {
      return null;
    }
    return payload.sub;
  } catch {
    return null;
  }
}

export const TWO_FACTOR_CHALLENGE_MAX_AGE_SECONDS = MAX_AGE_SECONDS;