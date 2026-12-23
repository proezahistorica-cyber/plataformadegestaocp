/**
 * Bloqueia pedidos de login de origens externas (mitiga CSRF cross-site).
 */
export function assertLoginSameOrigin(request: Request): void {
  const host = request.headers.get("host");
  if (!host) return;

  const origin = request.headers.get("origin");
  if (origin) {
    const originHost = new URL(origin).host;
    if (originHost !== host) {
      throw new Error("ORIGIN_MISMATCH");
    }
    return;
  }

  const referer = request.headers.get("referer");
  if (referer) {
    const refererHost = new URL(referer).host;
    if (refererHost !== host) {
      throw new Error("ORIGIN_MISMATCH");
    }
  }
}