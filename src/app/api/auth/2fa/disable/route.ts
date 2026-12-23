import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { verifyAdminCredentials } from "@/lib/auth/verify-credentials";
import { isTwoFactorMandatory } from "@/lib/auth/two-factor-policy";
import { disableTwoFactor } from "@/lib/auth/two-factor-store";

const bodySchema = z.object({
  password: z.string().min(1).max(256),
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

  if (isTwoFactorMandatory()) {
    return NextResponse.json(
      {
        error:
          "O 2FA é obrigatório nesta plataforma. Não pode ser desativado.",
      },
      { status: 403 },
    );
  }

  const passwordOk = await verifyAdminCredentials(session.sub, body.password);
  if (!passwordOk) {
    return NextResponse.json(
      { error: "Palavra-passe incorreta." },
      { status: 401 },
    );
  }

  try {
    await disableTwoFactor(body.code);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "NOT_ENABLED") {
      return NextResponse.json({ error: "2FA não está ativo." }, { status: 400 });
    }
    if (err instanceof Error && err.message === "INVALID_CODE") {
      return NextResponse.json({ error: "Código inválido." }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Não foi possível desativar o 2FA." },
      { status: 500 },
    );
  }
}