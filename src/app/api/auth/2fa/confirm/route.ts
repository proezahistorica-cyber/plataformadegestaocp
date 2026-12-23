import { NextResponse } from "next/server";
import { z } from "zod";
import { upgradeSessionCookie } from "@/lib/auth/complete-login";
import {
  getSessionCookieName,
  sessionCookieOptions,
} from "@/lib/auth/cookies";
import { getSession } from "@/lib/auth/session";
import { getServerEnv } from "@/lib/config/env";
import { confirmTwoFactorSetup } from "@/lib/auth/two-factor-store";

const bodySchema = z.object({
  code: z.string().min(6).max(8),
});

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  try {
    await confirmTwoFactorSetup(body.code);
    const token = await upgradeSessionCookie(session.sub);
    const res = NextResponse.json({ ok: true });
    res.cookies.set(
      getSessionCookieName(),
      token,
      sessionCookieOptions(getServerEnv().SESSION_MAX_AGE_SECONDS),
    );
    return res;
  } catch (err) {
    if (err instanceof Error && err.message === "NO_PENDING_SETUP") {
      return NextResponse.json(
        { error: "Não há configuração pendente. Gere um novo QR." },
        { status: 400 },
      );
    }
    if (err instanceof Error && err.message === "INVALID_CODE") {
      return NextResponse.json({ error: "Código inválido." }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Não foi possível ativar o 2FA." },
      { status: 500 },
    );
  }
}