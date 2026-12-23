import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getServerEnv, isWebhookConfigured } from "@/lib/config/env";
import {
  broadcastRealtime,
  getWebhookDiagnostics,
  isDuplicateDelivery,
  recordWebhookDiagnostic,
} from "@/lib/realtime/events";
import { fetchOrderById } from "@/lib/woocommerce/client";

function verifySignature(body: string, signature: string | null): boolean {
  if (!signature) return false;
  const secret = getServerEnv().WOOCOMMERCE_WEBHOOK_SECRET;
  if (!secret) return false;

  const expected = createHmac("sha256", secret).update(body, "utf8").digest("base64");
  const received = signature.replace(/^sha256=/i, "").trim();

  try {
    const a = Buffer.from(expected);
    const b = Buffer.from(received);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!isWebhookConfigured()) {
    return NextResponse.json({ error: "Webhook não configurado." }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature =
    request.headers.get("x-wc-webhook-signature") ??
    request.headers.get("X-WC-Webhook-Signature");
  const deliveryId =
    request.headers.get("x-wc-webhook-delivery-id") ?? crypto.randomUUID();
  const topic =
    request.headers.get("x-wc-webhook-topic") ?? "unknown";

  const valid = verifySignature(rawBody, signature);
  recordWebhookDiagnostic({
    lastSignatureValid: valid,
    lastEventAt: new Date().toISOString(),
    lastEventTopic: topic,
    lastDeliveryId: deliveryId,
  });

  if (!valid) {
    return NextResponse.json({ error: "Assinatura inválida." }, { status: 401 });
  }

  if (isDuplicateDelivery(deliveryId)) {
    recordWebhookDiagnostic({ duplicate: true });
    return NextResponse.json({ ok: true, duplicate: true });
  }

  let payload: { id?: number; status?: string };
  try {
    payload = JSON.parse(rawBody) as { id?: number; status?: string };
  } catch {
    return NextResponse.json({ error: "Corpo inválido." }, { status: 400 });
  }

  const orderId = Number(payload.id);
  if (!orderId) {
    return NextResponse.json({ error: "ID de encomenda em falta." }, { status: 400 });
  }

  recordWebhookDiagnostic({ lastOrderId: orderId });

  const receivedAt = Date.now();
  let status = payload.status ?? "unknown";
  let orderNumber = String(orderId);

  try {
    const fresh = await fetchOrderById(orderId);
    if (fresh) {
      status = fresh.status;
      orderNumber = fresh.number;
    }
  } catch {
    /* usar dados do webhook */
  }

  broadcastRealtime({
    type: "order.updated",
    orderId,
    orderNumber,
    status,
    receivedAt: new Date().toISOString(),
    latencyMs: Date.now() - receivedAt,
  });

  return NextResponse.json({
    ok: true,
    diagnostics: getWebhookDiagnostics(),
  });
}