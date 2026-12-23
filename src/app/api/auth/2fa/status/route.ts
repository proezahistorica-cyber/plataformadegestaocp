import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { isTwoFactorMandatory } from "@/lib/auth/two-factor-policy";
import { getTwoFactorPublicStatus } from "@/lib/auth/two-factor-store";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const status = await getTwoFactorPublicStatus();
  return NextResponse.json({
    ...status,
    mandatory: isTwoFactorMandatory(),
  });
}