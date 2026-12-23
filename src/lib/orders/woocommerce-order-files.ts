const FILE_URL =
  /^https?:\/\/.+\.(jpe?g|png|gif|webp|pdf|svg|ai|eps|cdr|zip|docx?)(\?|#|$)/i;
const UPLOADS_PATH = /\/wp-content\/uploads\//i;
const FILE_META_KEY =
  /file|upload|attach|ficheiro|imagem|image|arte|design|logo|mockup|maquete|personaliz|download|artwork/i;

/** Companhia Portuguesa — uploads na linha (integração com Booster / checkout). */
const CP_PERSONALIZACAO_IMAGENS = /^_cp_personalizacao_imagens$/i;

/** Booster for WooCommerce — Checkout Files Upload (nível encomenda). */
const WCJ_CHECKOUT_FILES_TOTAL = /^_wcj_checkout_files_total_files$/i;
const WCJ_CHECKOUT_FILE_STORED = /^_wcj_checkout_files_upload_\d+$/i;
const WCJ_CHECKOUT_FILE_REAL_NAME = /^_wcj_checkout_files_upload_real_name_\d+$/i;

/** Booster — Product Input Fields (ficheiro por produto, meta na linha). */
const WCJ_PRODUCT_INPUT_FILE = /^_wcj_product_input_fields_/i;

const FILE_NAME_EXT = /\.[a-z0-9]{2,5}(\?|#|$)/i;

function stringValue(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function valueLooksLikeFileUrl(text: string): boolean {
  if (FILE_URL.test(text)) return true;
  if (UPLOADS_PATH.test(text) && /\.[a-z0-9]{2,5}(\?|#|$)/i.test(text)) {
    return true;
  }
  return false;
}

function valueLooksLikeStoredUpload(text: string): boolean {
  if (!FILE_NAME_EXT.test(text)) return false;
  return (
    /_\d+\.[a-z0-9]+$/i.test(text) ||
    UPLOADS_PATH.test(text) ||
    /wcj_uploads|checkout_files_upload|woocommerce_uploads/i.test(text)
  );
}

function objectLooksLikeUploadedFile(obj: Record<string, unknown>): boolean {
  if (obj.wcj_type === "file") return true;
  if (typeof obj.url === "string" && valueLooksLikeFileUrl(obj.url)) return true;
  if (typeof obj.tmp_name === "string" && valueLooksLikeStoredUpload(obj.tmp_name)) {
    return true;
  }
  if (typeof obj.name === "string" && FILE_NAME_EXT.test(obj.name)) return true;
  if (typeof obj.full_path === "string" && FILE_NAME_EXT.test(obj.full_path)) {
    return true;
  }
  return false;
}

function valueHasFileEvidence(value: unknown): boolean {
  const direct = stringValue(value);
  if (direct) {
    if (valueLooksLikeFileUrl(direct) || valueLooksLikeStoredUpload(direct)) {
      return true;
    }
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return false;
    return value.some((entry) => valueHasFileEvidence(entry));
  }

  if (typeof value === "object" && value !== null) {
    const obj = value as Record<string, unknown>;
    if (objectLooksLikeUploadedFile(obj)) return true;
    const json = JSON.stringify(value);
    if (valueLooksLikeFileUrl(json) || UPLOADS_PATH.test(json)) return true;
    return Object.values(obj).some((v) => valueHasFileEvidence(v));
  }

  return false;
}

function metaPairHasFile(key: string, value: unknown): boolean {
  if (CP_PERSONALIZACAO_IMAGENS.test(key)) {
    return valueHasFileEvidence(value);
  }

  if (WCJ_CHECKOUT_FILES_TOTAL.test(key)) {
    const total = Number.parseInt(String(value ?? ""), 10);
    if (Number.isFinite(total) && total > 0) return true;
  }

  if (WCJ_CHECKOUT_FILE_STORED.test(key) || WCJ_CHECKOUT_FILE_REAL_NAME.test(key)) {
    return Boolean(stringValue(value));
  }

  if (WCJ_PRODUCT_INPUT_FILE.test(key)) {
    return valueHasFileEvidence(value);
  }

  if (valueHasFileEvidence(value)) {
    return true;
  }

  if (FILE_META_KEY.test(key) && stringValue(value)) {
    return (
      valueHasFileEvidence(value) ||
      valueLooksLikeStoredUpload(String(value)) ||
      UPLOADS_PATH.test(String(value))
    );
  }

  return false;
}

type MetaEntry = { key: string; value: unknown };

/** Ficheiros associados à encomenda no WooCommerce (meta da encomenda ou das linhas). */
export function orderHasPersonalizationFiles(
  orderMeta: MetaEntry[],
  lineItemMeta: MetaEntry[],
): boolean {
  for (const entry of orderMeta) {
    if (metaPairHasFile(entry.key, entry.value)) return true;
  }

  for (const entry of lineItemMeta) {
    if (metaPairHasFile(entry.key, entry.value)) return true;
  }

  return false;
}

/** Metas visíveis do Booster / CP (ex.: «2 - Escreva o texto…»), não atributos de variante. */
export function isCustomerPersonalizationMetaKey(key: string): boolean {
  if (key.startsWith("_")) {
    return WCJ_PRODUCT_INPUT_FILE.test(key);
  }
  if (/^(attribute_|pa_)/i.test(key)) return false;
  if (/^\d+\s*-\s*/.test(key)) return true;
  return /personaliz|texto|escreva|nome|numero|número|bordado|monograma|gravação|gravacao|mensagem/i.test(
    key,
  );
}

function metaValueIsPersonalizationText(value: unknown): boolean {
  const text = stringValue(value);
  if (!text) return false;
  if (valueLooksLikeFileUrl(text) || valueLooksLikeStoredUpload(text)) {
    return false;
  }
  return true;
}

export function metaPairHasTextPersonalization(
  key: string,
  value: unknown,
): boolean {
  if (!isCustomerPersonalizationMetaKey(key)) return false;
  if (metaPairHasFile(key, value)) return false;
  return metaValueIsPersonalizationText(value);
}

/** Ficheiros ou texto de personalização (campos Booster, etc.). */
export function orderHasPersonalizationContent(
  orderMeta: MetaEntry[],
  lineItemMeta: MetaEntry[],
): boolean {
  if (orderHasPersonalizationFiles(orderMeta, lineItemMeta)) return true;
  for (const entry of orderMeta) {
    if (metaPairHasTextPersonalization(entry.key, entry.value)) return true;
  }
  for (const entry of lineItemMeta) {
    if (metaPairHasTextPersonalization(entry.key, entry.value)) return true;
  }
  return false;
}

export function extractPersonalizationDisplayText(
  lineItems: { meta: { key: string; value: string }[] }[],
): string | null {
  const texts: string[] = [];
  for (const li of lineItems) {
    for (const m of li.meta) {
      if (metaPairHasTextPersonalization(m.key, m.value)) {
        texts.push(m.value.trim());
      }
    }
  }
  const seen = new Set<string>();
  const unique = texts.filter((t) => {
    if (seen.has(t)) return false;
    seen.add(t);
    return true;
  });
  return unique.length > 0 ? unique.join("\n") : null;
}