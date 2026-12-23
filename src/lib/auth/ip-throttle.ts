import { LOGIN_LOCKOUT_MS, MAX_LOGIN_ATTEMPTS } from "@/lib/auth/constants";

interface Entry {
  failures: number;
  lockedUntil?: number;
}

/** Limite por IP na instância (sem base de dados). Complementa o cookie de tentativas. */
const byIp = new Map<string, Entry>();

function prune(): void {
  if (byIp.size <= 500) return;
  const now = Date.now();
  for (const [ip, e] of byIp) {
    if (e.lockedUntil && e.lockedUntil < now) byIp.delete(ip);
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") ?? "unknown";
}

export function getIpThrottleState(ip: string): {
  locked: boolean;
  retryAfterMs?: number;
} {
  const entry = byIp.get(ip);
  if (!entry) return { locked: false };
  if (entry.lockedUntil && Date.now() < entry.lockedUntil) {
    return { locked: true, retryAfterMs: entry.lockedUntil - Date.now() };
  }
  return { locked: false };
}

export function recordIpLoginFailure(ip: string): void {
  prune();
  const entry = byIp.get(ip) ?? { failures: 0 };
  entry.failures += 1;
  if (entry.failures >= MAX_LOGIN_ATTEMPTS) {
    entry.failures = 0;
    entry.lockedUntil = Date.now() + LOGIN_LOCKOUT_MS;
  }
  byIp.set(ip, entry);
}

export function clearIpLoginFailures(ip: string): void {
  byIp.delete(ip);
}