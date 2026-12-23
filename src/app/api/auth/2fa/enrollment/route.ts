import QRCode from "qrcode";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, isFullSession } from "@/lib/auth/session";
import { buildTotpAuthUri } from "@/lib/auth/totp";
import { verifyAdminCredentials } from "@/lib/auth/verify-credentials";
import {
  getActiveTotpSecret,
  verifyActiveTwoFactorCode,
} from "@/lib/auth/two-factor-store";

const bodySchema = z.object({
  password: z.string().min(1).max(256),
  code: z.string().min(6).max(8),
});

/** Revela o QR/chave do 2FA ativo para registar mais telemóveis (mesmo segredo TOTP). */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }
  if (!isFullSession(session)) {
    return NextResponse.json(
      { error: "Conclua a configuração do 2FA antes de continuar." },
      { status: 403 },
    );
  }

  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  const passwordOk = await verifyAdminCredentials(session.sub, body.password);
  if (!passwordOk) {
    return NextResponse.json(
      { error: "Palavra-passe incorreta." },
      { status: 401 },
    );
  }

  if (!(await verifyActiveTwoFactorCode(body.code))) {
    return NextResponse.json({ error: "Código inválido." }, { status: 400 });
  }

  const secret = await getActiveTotpSecret();
  if (!secret) {
    return NextResponse.json(
      { error: "2FA não está ativo nesta conta." },
      { status: 400 },
    );
  }

  const otpauthUrl = buildTotpAuthUri(session.sub, secret);
  const qrDataUrl = await QRCode.toDataURL(otpauthUrl, {
    margin: 1,
    width: 220,
  });

  return NextResponse.json({
    qrDataUrl,
    manualSecret: secret,
    otpauthUrl,
  });
}