import { NextResponse } from "next/server";
import {
  getSessionCookieName,
  sessionCookieOptions,
  twoFactorChallengeCookieOptions,
} from "@/lib/auth/cookies";
import { TWO_FACTOR_CHALLENGE_COOKIE } from "@/lib/auth/constants";
import { createSession } from "@/lib/auth/session";
import { getServerEnv } from "@/lib/config/env";
import { createTwoFactorChallengeToken } from "@/lib/auth/two-factor-challenge";
import { TWO_FACTOR_CHALLENGE_MAX_AGE_SECONDS } from "@/lib/auth/two-factor-challenge";
import { isTwoFactorMandatory } from "@/lib/auth/two-factor-policy";
import { isTwoFactorRequiredForLogin } from "@/lib/auth/two-factor-store";

export async function finishPasswordLogin(
  username: string,
): Promise<NextResponse> {
  const totpEnabled = await isTwoFactorRequiredForLogin();
  const mandatory = isTwoFactorMandatory();

  if (totpEnabled) {
    const challenge = await createTwoFactorChallengeToken(username);
    const res = NextResponse.json({ ok: true, requires2fa: true });
    res.cookies.set(
      TWO_FACTOR_CHALLENGE_COOKIE,
      challenge,
      twoFactorChallengeCookieOptions(TWO_FACTOR_CHALLENGE_MAX_AGE_SECONDS),
    );
    return res;
  }

  if (mandatory) {
    const token = await createSession(username, "setup");
    const res = NextResponse.json({ ok: true, requires2faSetup: true });
    res.cookies.set(
      getSessionCookieName(),
      token,
      sessionCookieOptions(getServerEnv().SESSION_MAX_AGE_SECONDS),
    );
    return res;
  }

  const token = await createSession(username, "full");
  const res = NextResponse.json({ ok: true, requires2fa: false });
  res.cookies.set(
    getSessionCookieName(),
    token,
    sessionCookieOptions(getServerEnv().SESSION_MAX_AGE_SECONDS),
  );
  return res;
}

export async function finishTwoFactorLogin(
  username: string,
): Promise<NextResponse> {
  const token = await createSession(username, "full");
  const res = NextResponse.json({ ok: true });
  res.cookies.set(
    getSessionCookieName(),
    token,
    sessionCookieOptions(getServerEnv().SESSION_MAX_AGE_SECONDS),
  );
  res.cookies.set(TWO_FACTOR_CHALLENGE_COOKIE, "", {
    ...twoFactorChallengeCookieOptions(0),
    maxAge: 0,
  });
  return res;
}

export function upgradeSessionCookie(username: string): Promise<string> {
  return createSession(username, "full");
}