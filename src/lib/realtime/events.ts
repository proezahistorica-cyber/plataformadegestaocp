export type RealtimeEvent =
  | {
      type: "order.updated";
      orderId: number;
      orderNumber: string;
      status: string;
      receivedAt: string;
      latencyMs?: number;
    }
  | {
      type: "connected";
      at: string;
      transport: "sse" | "polling";
    }
  | {
      type: "ping";
      at: string;
    };

export interface WebhookDiagnostics {
  lastEventAt: string | null;
  lastEventTopic: string | null;
  lastOrderId: number | null;
  lastDeliveryId: string | null;
  lastSignatureValid: boolean | null;
  eventsReceived: number;
  duplicatesIgnored: number;
}

let diagnostics: WebhookDiagnostics = {
  lastEventAt: null,
  lastEventTopic: null,
  lastOrderId: null,
  lastDeliveryId: null,
  lastSignatureValid: null,
  eventsReceived: 0,
  duplicatesIgnored: 0,
};

const recentDeliveryIds = new Map<string, number>();
const DEDUPE_TTL_MS = 60 * 60 * 1000;

export function getWebhookDiagnostics(): WebhookDiagnostics {
  return { ...diagnostics };
}

export function recordWebhookDiagnostic(
  partial: Partial<WebhookDiagnostics> & { duplicate?: boolean },
): void {
  if (partial.duplicate) {
    diagnostics.duplicatesIgnored += 1;
    return;
  }
  diagnostics = {
    ...diagnostics,
    ...partial,
    eventsReceived: diagnostics.eventsReceived + 1,
  };
}

export function isDuplicateDelivery(deliveryId: string): boolean {
  const now = Date.now();
  for (const [id, exp] of recentDeliveryIds) {
    if (exp < now) recentDeliveryIds.delete(id);
  }
  if (recentDeliveryIds.has(deliveryId)) return true;
  recentDeliveryIds.set(deliveryId, now + DEDUPE_TTL_MS);
  return false;
}

type Listener = (event: RealtimeEvent) => void;
const listeners = new Set<Listener>();

export function subscribeRealtime(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function broadcastRealtime(event: RealtimeEvent): void {
  for (const l of listeners) {
    try {
      l(event);
    } catch {
      /* ignorar */
    }
  }
}