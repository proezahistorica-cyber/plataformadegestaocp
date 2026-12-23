import QRCode from "qrcode";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { buildTotpAuthUri } from "@/lib/auth/totp";
import {
  beginTwoFactorSetup,
  cancelPendingTwoFactorSetup,
} from "@/lib/auth/two-factor-store";

export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  try {
    await cancelPendingTwoFactorSetup();
    const { secret } = await beginTwoFactorSetup();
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
  } catch (err) {
    if (err instanceof Error && err.message === "FIREBASE_NOT_CONFIGURED") {
      return NextResponse.json(
        {
          error:
            "Configure Firebase na Vercel para ativar a autenticação de 2 fatores.",
        },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "Não foi possível iniciar a configuração." },
      { status: 500 },
    );
  }
}