import { NextResponse } from "next/server";
import { z } from "zod";
import {
  clearLoginAttempts,
  isLoginLocked,
  recordFailedLogin,
} from "@/lib/auth/login-rate-limit";
import { verifyAdminCredentials } from "@/lib/auth/verify-credentials";
import {
  clearIpLoginFailures,
  getClientIp,
  getIpThrottleState,
  recordIpLoginFailure,
} from "@/lib/auth/ip-throttle";
import { assertLoginSameOrigin } from "@/lib/auth/request-guard";
import { isAuthConfigured } from "@/lib/config/env";
import { recordLoginAudit } from "@/lib/auth/login-audit";
import { finishPasswordLogin } from "@/lib/auth/complete-login";
import { isTwoFactorMandatory } from "@/lib/auth/two-factor-policy";
import { isTwoFactorRequiredForLogin } from "@/lib/auth/two-factor-store";

const bodySchema = z.object({
  username: z.string().min(1).max(128),
  password: z.string().min(1).max(256),
});

function lockedResponse(retryAfterMs?: number) {
  return NextResponse.json(
    {
      ok: false,
      error: "Demasiadas tentativas. Tente novamente mais tarde.",
      retryAfterMs,
    },
    { status: 429 },
  );
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const userAgent = request.headers.get("user-agent");

  try {
    assertLoginSameOrigin(request);
  } catch {
    await recordLoginAudit({
      username: "—",
      success: false,
      ip,
      userAgent,
      reason: "origin_rejected",
    });
    return NextResponse.json({ ok: false, error: "Pedido rejeitado." }, { status: 403 });
  }

  const ipLock = getIpThrottleState(ip);
  if (ipLock.locked) {
    return lockedResponse(ipLock.retryAfterMs);
  }

  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await request.json());
  } catch {
    await recordLoginAudit({
      username: "—",
      success: false,
      ip,
      userAgent,
      reason: "invalid_request",
    });
    return NextResponse.json({ ok: false, error: "Pedido inválido." }, { status: 400 });
  }

  if (!isAuthConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Autenticação ainda não configurada no servidor." },
      { status: 503 },
    );
  }

  const cookieLock = await isLoginLocked();
  if (cookieLock.locked) {
    await recordLoginAudit({
      username: body.username,
      success: false,
      ip,
      userAgent,
      reason: "locked",
    });
    return lockedResponse(cookieLock.retryAfterMs);
  }

  const valid = await verifyAdminCredentials(body.username, body.password);

  if (!valid) {
    await recordFailedLogin();
    recordIpLoginFailure(ip);
    await recordLoginAudit({
      username: body.username,
      success: false,
      ip,
      userAgent,
      reason: "invalid_credentials",
    });
    return NextResponse.json(
      { ok: false, error: "Credenciais inválidas." },
      { status: 401 },
    );
  }

  await clearLoginAttempts();
  clearIpLoginFailures(ip);

  const totpEnabled = await isTwoFactorRequiredForLogin();
  const mandatory = isTwoFactorMandatory();
  const fullSessionOnPassword = !totpEnabled && !mandatory;

  if (fullSessionOnPassword) {
    await recordLoginAudit({
      username: body.username,
      success: true,
      ip,
      userAgent,
      reason: "success",
    });
  }

  return finishPasswordLogin(body.username);
}