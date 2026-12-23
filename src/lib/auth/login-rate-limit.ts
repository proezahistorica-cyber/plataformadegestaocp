import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import {
  LOGIN_ATTEMPTS_COOKIE,
  LOGIN_LOCKOUT_MS,
  MAX_LOGIN_ATTEMPTS,
} from "@/lib/auth/constants";
import { getAuthSecretKey } from "@/lib/auth/secret";

interface AttemptPayload {
  count: number;
  lockedUntil?: number;
}

function attemptsSecret(): Uint8Array {
  const base = Buffer.from(getAuthSecretKey()).toString("base64");
  return new TextEncoder().encode(`login-attempts:${base}`);
}

export async function getLoginAttemptState(): Promise<AttemptPayload> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(LOGIN_ATTEMPTS_COOKIE)?.value;
  if (!raw) return { count: 0 };
  try {
    const { payload } = await jwtVerify(raw, attemptsSecret());
    return {
      count: Number(payload.count ?? 0),
      lockedUntil: payload.lockedUntil
        ? Number(payload.lockedUntil)
        : undefined,
    };
  } catch {
    return { count: 0 };
  }
}

export async function isLoginLocked(): Promise<{
  locked: boolean;
  retryAfterMs?: number;
}> {
  const state = await getLoginAttemptState();
  if (state.lockedUntil && Date.now() < state.lockedUntil) {
    return { locked: true, retryAfterMs: state.lockedUntil - Date.now() };
  }
  return { locked: false };
}

async function setAttemptState(state: AttemptPayload): Promise<void> {
  const cookieStore = await cookies();
  const token = await new SignJWT({
    count: state.count,
    lockedUntil: state.lockedUntil,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(attemptsSecret());

  const secure = process.env.NODE_ENV === "production";
  cookieStore.set(LOGIN_ATTEMPTS_COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/api/auth/login",
    maxAge: 7200,
  });
}

export async function recordFailedLogin(): Promise<void> {
  const state = await getLoginAttemptState();
  const count = state.count + 1;
  if (count >= MAX_LOGIN_ATTEMPTS) {
    await setAttemptState({
      count: 0,
      lockedUntil: Date.now() + LOGIN_LOCKOUT_MS,
    });
    return;
  }
  await setAttemptState({ count });
}

export async function clearLoginAttempts(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(LOGIN_ATTEMPTS_COOKIE);
}