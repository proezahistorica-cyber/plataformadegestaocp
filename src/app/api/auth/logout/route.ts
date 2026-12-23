import { NextResponse } from "next/server";
import { TWO_FACTOR_CHALLENGE_COOKIE } from "@/lib/auth/constants";
import {
  getSessionCookieName,
  sessionCookieOptions,
  twoFactorChallengeCookieOptions,
} from "@/lib/auth/cookies";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(getSessionCookieName(), "", { ...sessionCookieOptions(0), maxAge: 0 });
  res.cookies.set(TWO_FACTOR_CHALLENGE_COOKIE, "", {
    ...twoFactorChallengeCookieOptions(0),
    maxAge: 0,
  });
  return res;
}