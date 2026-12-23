import { formatOrderDate } from "@/lib/orders/filter-sort";

export interface PaymentInfo {
  methodId: string;
  methodTitle: string;
  multibancoExpiresAt: string | null;
  multibancoExpirationDisplay: string | null;
  paymentReferenceDisplay: string | null;
}

export type OrderPaymentFields = Pick<
  PaymentInfo,
  "methodId" | "methodTitle" | "multibancoExpiresAt" | "paymentReferenceDisplay"
>;

/** Multibanco e Payshop — métodos com referência e data de validade. */
export function usesPaymentReferenceExpiry(order: {
  paymentMethodId: string;
  paymentMethodTitle: string;
}): boolean {
  return isReferenceExpiringPaymentMethod(
    order.paymentMethodId,
    order.paymentMethodTitle,
  );
}

/** @deprecated Use `usesPaymentReferenceExpiry`. */
export function isMultibancoPayment(order: {
  paymentMethodId: string;
  paymentMethodTitle: string;
}): boolean {
  return usesPaymentReferenceExpiry(order);
}

/** Referência fora do prazo (apenas Multibanco / Payshop). */
export function isPaymentReferenceExpired(order: {
  multibancoExpiresAt: string | null;
  paymentMethodId: string;
  paymentMethodTitle: string;
}): boolean {
  if (!usesPaymentReferenceExpiry(order)) return false;
  if (!order.multibancoExpiresAt) return false;
  return new Date(order.multibancoExpiresAt).getTime() < Date.now();
}

const REFERENCE_EXPIRY_EXCLUDE =
  /mb\s*way|mbway|cart[aã]o|credit\s*card|creditcard|stripe|paypal|apple\s*pay|google\s*pay|klarna|bizum|visa|mastercard/i;

/** Chaves comuns em meta_data (ifthenpay, eupago, etc.) */
const EXPIRY_META_KEY_PATTERNS = [
  /^_multibanco_ifthen_for_woocommerce_exp$/i,
  /^_payshop_ifthen_for_woocommerce_exp$/i,
  /^_.+_multibanco.+_exp$/i,
  /^_.+_payshop.+_exp$/i,
  /^_eupago_.*multibanco.*exp/i,
  /^_?multibanco_?exp(ir|iration|iry)?$/i,
  /^_?payshop_?exp(ir|iration|iry)?$/i,
  /^mb_deadline$/i,
  /^_mb_expiration$/i,
];

const EXPIRY_META_LABEL_PATTERNS = [
  /expir/i,
  /data limite/i,
  /validade/i,
  /deadline/i,
];

function isReferenceExpiringPaymentMethod(
  methodId: string,
  methodTitle: string,
): boolean {
  const combined = `${methodId} ${methodTitle}`;
  if (REFERENCE_EXPIRY_EXCLUDE.test(combined)) return false;
  const lower = combined.toLowerCase();
  return lower.includes("multibanco") || lower.includes("payshop");
}

function parseExpiryValue(raw: unknown): string | null {
  if (raw == null || raw === "") return null;
  if (typeof raw === "number") {
    const ms = raw > 1e12 ? raw : raw * 1000;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  const text = String(raw).trim();
  if (!text) return null;

  const iso = Date.parse(text.replace(" ", "T"));
  if (!Number.isNaN(iso)) return new Date(iso).toISOString();

  const dmY = text.match(
    /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/,
  );
  if (dmY) {
    const [, d, m, y, hh = "23", mm = "59", ss = "59"] = dmY;
    const parsed = new Date(
      Number(y),
      Number(m) - 1,
      Number(d),
      Number(hh),
      Number(mm),
      Number(ss),
    );
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  }

  return null;
}

interface RefHistoryRow {
  ent?: string;
  ref?: string;
  val?: string;
  exp?: string;
}

function normalizeRefHistory(value: unknown): RefHistoryRow[] {
  if (!value) return [];
  let items: unknown[] = [];
  if (Array.isArray(value)) items = value;
  else if (typeof value === "object" && value !== null) items = [value];
  else if (typeof value === "string" && value.trim().startsWith("[")) {
    try {
      const parsed = JSON.parse(value) as unknown;
      if (Array.isArray(parsed)) items = parsed;
    } catch {
      return [];
    }
  } else return [];

  const rows: RefHistoryRow[] = [];
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    rows.push({
      ent: row.ent != null ? String(row.ent) : undefined,
      ref: row.ref != null ? String(row.ref) : undefined,
      val: row.val != null ? String(row.val) : undefined,
      exp: row.exp != null ? String(row.exp) : undefined,
    });
  }
  return rows;
}

function latestRefFromHistory(value: unknown): RefHistoryRow | null {
  const rows = normalizeRefHistory(value);
  return rows.length > 0 ? rows[rows.length - 1]! : null;
}

function expiryFromRefHistory(value: unknown): string | null {
  if (!value) return null;
  const latest = latestRefFromHistory(value);
  if (latest?.exp) {
    return parseExpiryValue(latest.exp);
  }
  return null;
}

function readMetaString(value: unknown): string | null {
  if (value == null || value === "") return null;
  return String(value).trim() || null;
}

function formatReferenceLine(ent: string | null, ref: string | null): string | null {
  if (!ent && !ref) return null;
  const parts: string[] = [];
  if (ent) parts.push(`Ent. ${ent}`);
  if (ref) parts.push(`Ref. ${ref}`);
  return parts.join(" · ");
}

export function extractPaymentInfo(
  paymentMethod: string | undefined,
  paymentMethodTitle: string | undefined,
  metaData: { key: string; value: unknown }[],
): PaymentInfo {
  const methodId = paymentMethod?.trim() ?? "";
  const methodTitle =
    paymentMethodTitle?.trim() || methodId || "—";
  const usesRefExpiry = isReferenceExpiringPaymentMethod(methodId, methodTitle);

  let multibancoExpiresAt: string | null = null;
  let multibancoEntity: string | null = null;
  let multibancoReference: string | null = null;

  if (usesRefExpiry) {
    for (const meta of metaData) {
      const key = meta.key;
      const keyLower = key.toLowerCase();
      const isRelevantKey =
        keyLower.includes("multibanco") || keyLower.includes("payshop");
      const keyMatch =
        EXPIRY_META_KEY_PATTERNS.some((re) => re.test(key)) ||
        (isRelevantKey &&
          EXPIRY_META_LABEL_PATTERNS.some((re) => re.test(key)));
      if (keyMatch) {
        multibancoExpiresAt =
          parseExpiryValue(meta.value) ?? multibancoExpiresAt;
      }
      if (keyLower.includes("ref_history")) {
        const latest = latestRefFromHistory(meta.value);
        if (latest) {
          multibancoEntity = latest.ent ?? multibancoEntity;
          multibancoReference = latest.ref ?? multibancoReference;
          multibancoExpiresAt =
            (latest.exp ? parseExpiryValue(latest.exp) : null) ??
            multibancoExpiresAt;
        }
      }
      if (keyLower.includes("multibanco") && /_ent$/i.test(key)) {
        multibancoEntity = readMetaString(meta.value) ?? multibancoEntity;
      }
      if (
        (keyLower.includes("multibanco") || keyLower.includes("payshop")) &&
        /_ref$/i.test(key)
      ) {
        multibancoReference = readMetaString(meta.value) ?? multibancoReference;
      }
    }

    if (!multibancoExpiresAt) {
      for (const meta of metaData) {
        const k = meta.key.toLowerCase();
        if (
          /_exp$/i.test(meta.key) &&
          (k.includes("multibanco") || k.includes("payshop"))
        ) {
          multibancoExpiresAt = parseExpiryValue(meta.value);
          if (multibancoExpiresAt) break;
        }
      }
    }
  }

  const paymentReferenceDisplay = usesRefExpiry
    ? formatReferenceLine(multibancoEntity, multibancoReference) ??
      (multibancoReference ? `Ref. ${multibancoReference}` : null)
    : null;

  let multibancoExpirationDisplay: string | null = null;
  if (usesRefExpiry) {
    if (multibancoExpiresAt) {
      multibancoExpirationDisplay = formatOrderDate(multibancoExpiresAt);
    } else {
      multibancoExpirationDisplay =
        "Sem data de expiração na encomenda (modo sem limite ou meta em falta)";
    }
  }

  return {
    methodId,
    methodTitle,
    multibancoExpiresAt,
    multibancoExpirationDisplay,
    paymentReferenceDisplay,
  };
}