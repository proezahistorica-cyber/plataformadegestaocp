import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { TWO_FACTOR_CHALLENGE_COOKIE } from "@/lib/auth/constants";
import { assertLoginSameOrigin } from "@/lib/auth/request-guard";
import { getClientIp } from "@/lib/auth/ip-throttle";
import { recordLoginAudit } from "@/lib/auth/login-audit";
import { finishTwoFactorLogin } from "@/lib/auth/complete-login";
import { verifyTwoFactorChallengeToken } from "@/lib/auth/two-factor-challenge";
import { verifyActiveTwoFactorCode } from "@/lib/auth/two-factor-store";
import { getServerEnv } from "@/lib/config/env";

const bodySchema = z.object({
  code: z.string().min(6).max(8),
});

export async function POST(request: Request) {
  try {
    assertLoginSameOrigin(request);
  } catch {
    return NextResponse.json({ ok: false, error: "Pedido rejeitado." }, { status: 403 });
  }

  const ip = getClientIp(request);
  const userAgent = request.headers.get("user-agent");

  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await request.json());
  } catch {
    return NextResponse.json({ ok: false, error: "Pedido inválido." }, { status: 400 });
  }

  const cookieStore = await cookies();
  const challenge = cookieStore.get(TWO_FACTOR_CHALLENGE_COOKIE)?.value;
  if (!challenge) {
    return NextResponse.json(
      { ok: false, error: "Sessão de verificação expirada. Inicie sessão novamente." },
      { status: 401 },
    );
  }

  const username = await verifyTwoFactorChallengeToken(challenge);
  if (!username) {
    return NextResponse.json(
      { ok: false, error: "Sessão de verificação expirada. Inicie sessão novamente." },
      { status: 401 },
    );
  }

  const validCode = await verifyActiveTwoFactorCode(body.code);
  if (!validCode) {
    await recordLoginAudit({
      username,
      success: false,
      ip,
      userAgent,
      reason: "invalid_2fa",
    });
    return NextResponse.json(
      { ok: false, error: "Código de autenticação inválido." },
      { status: 401 },
    );
  }

  await recordLoginAudit({
    username,
    success: true,
    ip,
    userAgent,
    reason: "success",
  });

  void getServerEnv();
  return finishTwoFactorLogin(username);
}