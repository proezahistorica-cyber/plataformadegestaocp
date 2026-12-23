import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { isDemoMode, isWooCommerceConfigured } from "@/lib/config/env";
import { testWooCommerceConnection } from "@/lib/woocommerce/client";

export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  if (isDemoMode()) {
    return NextResponse.json({
      ok: true,
      latencyMs: 42,
      message: "Modo demonstração — WooCommerce simulado.",
    });
  }

  if (!isWooCommerceConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        message:
          "Configure WOOCOMMERCE_URL, WOOCOMMERCE_CONSUMER_KEY e WOOCOMMERCE_CONSUMER_SECRET no servidor.",
      },
      { status: 503 },
    );
  }

  const result = await testWooCommerceConnection();
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}