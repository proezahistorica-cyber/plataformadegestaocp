import { z } from "zod";
import { getServerEnv, isWooCommerceConfigured } from "@/lib/config/env";
import type { Order, OrderLineItem } from "@/types/orders";
import { extractPaymentInfo } from "@/lib/orders/payment-info";
import {
  extractPersonalizationDisplayText,
  orderHasPersonalizationContent,
} from "@/lib/orders/woocommerce-order-files";
import { getOrderStatusLabel } from "@/lib/orders/status-labels";
import { stripHtml } from "@/lib/utils/text";

const wooUrlSchema = z.string().url().refine((u) => u.startsWith("https://"), {
  message: "WOOCOMMERCE_URL deve utilizar HTTPS.",
});

function getWooConfig() {
  if (!isWooCommerceConfigured()) {
    throw new Error("WooCommerce não configurado.");
  }
  const env = getServerEnv();
  return {
    baseUrl: wooUrlSchema.parse(env.WOOCOMMERCE_URL!.replace(/\/$/, "")),
    key: env.WOOCOMMERCE_CONSUMER_KEY!,
    secret: env.WOOCOMMERCE_CONSUMER_SECRET!,
  };
}

function authHeader(key: string, secret: string): string {
  const token = Buffer.from(`${key}:${secret}`).toString("base64");
  return `Basic ${token}`;
}

export class WooCommerceReadError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "WooCommerceReadError";
  }
}

/** Apenas pedidos GET — sem operações de escrita. */
async function wooGet<T>(
  path: string,
  searchParams?: Record<string, string>,
): Promise<T> {
  const { baseUrl, key, secret } = getWooConfig();
  const url = new URL(`${baseUrl}/wp-json/wc/v3${path}`);
  if (searchParams) {
    for (const [k, v] of Object.entries(searchParams)) {
      url.searchParams.set(k, v);
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    const res = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Authorization: authHeader(key, secret),
        Accept: "application/json",
      },
      signal: controller.signal,
      cache: "no-store",
    });

    if (!res.ok) {
      throw new WooCommerceReadError(
        "Não foi possível consultar o WooCommerce.",
        res.status,
      );
    }

    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof WooCommerceReadError) throw err;
    throw new WooCommerceReadError(
      err instanceof Error ? err.message : "Erro de ligação ao WooCommerce.",
    );
  } finally {
    clearTimeout(timeout);
  }
}

interface WooLineItem {
  id: number;
  name: string;
  product_id: number;
  quantity: number;
  sku?: string;
  image?: { src?: string };
  meta_data?: { key: string; value: unknown }[];
}

interface WooOrder {
  id: number;
  number: string;
  status: string;
  date_created: string;
  date_modified: string;
  currency: string;
  total: string;
  payment_method?: string;
  payment_method_title?: string;
  customer_note?: string;
  billing: {
    first_name: string;
    last_name: string;
    email?: string;
    phone?: string;
    address_1?: string;
    address_2?: string;
    city?: string;
    state?: string;
    postcode?: string;
    country?: string;
  };
  shipping?: {
    first_name?: string;
    last_name?: string;
    address_1?: string;
    address_2?: string;
    city?: string;
    state?: string;
    postcode?: string;
    country?: string;
  };
  line_items: WooLineItem[];
  meta_data?: { key: string; value: unknown }[];
}

function formatAddress(parts: {
  address_1?: string;
  address_2?: string;
  postcode?: string;
  city?: string;
  state?: string;
  country?: string;
}): string | undefined {
  const line = [
    parts.address_1,
    parts.address_2,
    [parts.postcode, parts.city].filter(Boolean).join(" "),
    parts.state,
    parts.country,
  ]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(", ");
  return line || undefined;
}

function formatLineItemMetaValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return stripHtml(value);
  if (Array.isArray(value)) {
    return value
      .map((item) => formatLineItemMetaValue(item))
      .filter(Boolean)
      .join(", ");
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.name === "string" && record.name.trim()) {
      return stripHtml(record.name);
    }
    if (typeof record.url === "string" && record.url.trim()) {
      return stripHtml(record.url);
    }
    return stripHtml(JSON.stringify(value));
  }
  return stripHtml(String(value));
}

function mapLineItem(li: WooLineItem): OrderLineItem {
  const meta = (li.meta_data ?? []).map((m) => ({
    key: stripHtml(m.key),
    value: formatLineItemMetaValue(m.value),
  }));
  const personalizationSummary = meta
    .filter((m) => !m.key.startsWith("_"))
    .map((m) => `${m.key}: ${m.value}`)
    .slice(0, 3)
    .join(" · ");

  return {
    id: li.id,
    name: stripHtml(li.name),
    productId: li.product_id,
    quantity: li.quantity,
    sku: li.sku,
    imageUrl: li.image?.src,
    meta,
    personalizationSummary: personalizationSummary || undefined,
  };
}

export function mapWooOrder(woo: WooOrder): Order {
  const lineItems = woo.line_items.map(mapLineItem);
  const rawMeta = woo.meta_data ?? [];
  const lineItemMetaRaw = woo.line_items.flatMap((li) =>
    (li.meta_data ?? []).map((m) => ({ key: m.key, value: m.value })),
  );
  const hasPersonalization = orderHasPersonalizationContent(
    rawMeta.map((m) => ({ key: m.key, value: m.value })),
    lineItemMetaRaw,
  );
  const personalizationDisplayText =
    extractPersonalizationDisplayText(lineItems);
  const payment = extractPaymentInfo(
    woo.payment_method,
    woo.payment_method_title,
    rawMeta.map((m) => ({ key: m.key, value: m.value })),
  );

  return {
    id: woo.id,
    number: String(woo.number ?? woo.id),
    status: woo.status,
    statusLabel: getOrderStatusLabel(woo.status),
    dateCreated: woo.date_created,
    dateModified: woo.date_modified,
    customer: {
      firstName: woo.billing.first_name || woo.shipping?.first_name || "",
      lastName: woo.billing.last_name || woo.shipping?.last_name || "",
      email: woo.billing.email,
      phone: woo.billing.phone,
      shippingAddress:
        formatAddress(woo.shipping ?? {}) ?? formatAddress(woo.billing),
    },
    currency: woo.currency,
    total: woo.total,
    paymentMethodId: payment.methodId,
    paymentMethodTitle: payment.methodTitle,
    multibancoExpiresAt: payment.multibancoExpiresAt,
    multibancoExpirationDisplay: payment.multibancoExpirationDisplay,
    paymentReferenceDisplay: payment.paymentReferenceDisplay,
    customerNote: woo.customer_note,
    lineItems,
    hasPersonalization,
    personalizationDisplayText: personalizationDisplayText ?? undefined,
    hasDriveFolder: null,
    meta: rawMeta.map((m) => ({
      key: m.key,
      value: String(m.value ?? ""),
    })),
  };
}

export async function testWooCommerceConnection(): Promise<{
  ok: boolean;
  latencyMs: number;
  message: string;
  ordersSample?: number;
}> {
  const start = Date.now();
  try {
    const data = await wooGet<WooOrder[]>("/orders", { per_page: "1" });
    return {
      ok: true,
      latencyMs: Date.now() - start,
      message: "Ligação WooCommerce estabelecida com sucesso (apenas leitura).",
      ordersSample: Array.isArray(data) ? data.length : 0,
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Date.now() - start,
      message:
        err instanceof WooCommerceReadError
          ? err.message
          : "Falha ao testar WooCommerce.",
    };
  }
}

export async function fetchOrdersPage(params: {
  page: number;
  perPage: number;
  status?: string;
  search?: string;
  after?: string;
  before?: string;
}): Promise<{ orders: Order[]; total: number; totalPages: number }> {
  const searchParams: Record<string, string> = {
    page: String(params.page),
    per_page: String(params.perPage),
    orderby: "date",
    order: "desc",
  };
  if (params.status) searchParams.status = params.status;
  if (params.search) searchParams.search = params.search;
  if (params.after) searchParams.after = params.after;
  if (params.before) searchParams.before = params.before;
  searchParams.context = "edit";

  const { baseUrl, key, secret } = getWooConfig();
  const url = new URL(`${baseUrl}/wp-json/wc/v3/orders`);
  for (const [k, v] of Object.entries(searchParams)) {
    url.searchParams.set(k, v);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const res = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Authorization: authHeader(key, secret),
        Accept: "application/json",
      },
      signal: controller.signal,
      cache: "no-store",
    });

    if (!res.ok) {
      throw new WooCommerceReadError(
        "Erro ao listar encomendas.",
        res.status,
      );
    }

    const raw = (await res.json()) as WooOrder[];
    const total = Number(res.headers.get("x-wp-total") ?? raw.length);
    const totalPages = Number(res.headers.get("x-wp-totalpages") ?? 1);

    return {
      orders: raw.map(mapWooOrder),
      total,
      totalPages,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchOrderById(id: number): Promise<Order | null> {
  try {
    const woo = await wooGet<WooOrder>(`/orders/${id}`, { context: "edit" });
    return mapWooOrder(woo);
  } catch {
    return null;
  }
}

export async function fetchOrderByNumber(
  number: string,
): Promise<Order | null> {
  const { orders } = await fetchOrdersPage({
    page: 1,
    perPage: 5,
    search: number,
  });
  return orders.find((o) => o.number === number) ?? orders[0] ?? null;
}