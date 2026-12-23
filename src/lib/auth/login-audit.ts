import { isDemoMode, isFirebaseMaqueteConfigured } from "@/lib/config/env";
import { getMaqueteFirestore } from "@/lib/firebase/admin";
import type { LoginAuditReason, LoginAuditRecord } from "@/types/auth";

export type { LoginAuditReason, LoginAuditRecord } from "@/types/auth";

const COLLECTION = "loginAuditLogs";
const DEMO_LOGS: LoginAuditRecord[] = [];

function trimUserAgent(value: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim().slice(0, 512);
  return trimmed || null;
}

export async function recordLoginAudit(input: {
  username: string;
  success: boolean;
  ip: string;
  userAgent?: string | null;
  reason: LoginAuditReason;
}): Promise<void> {
  const at = new Date().toISOString();
  const username = input.username.trim().slice(0, 128) || "—";
  const record: Omit<LoginAuditRecord, "id"> = {
    at,
    username,
    success: input.success,
    ip: input.ip.slice(0, 128) || "unknown",
    userAgent: trimUserAgent(input.userAgent ?? null),
    reason: input.reason,
  };

  if (isDemoMode() || !isFirebaseMaqueteConfigured()) {
    DEMO_LOGS.unshift({ id: crypto.randomUUID(), ...record });
    if (DEMO_LOGS.length > 500) DEMO_LOGS.length = 500;
    return;
  }

  try {
    const db = getMaqueteFirestore();
    await db.collection(COLLECTION).add(record);
  } catch {
    /* não bloquear login por falha de auditoria */
  }
}

export async function listLoginAuditLogs(params: {
  limit: number;
  cursor?: string;
}): Promise<{ items: LoginAuditRecord[]; nextCursor: string | null }> {
  const limit = Math.min(Math.max(params.limit, 1), 100);

  if (isDemoMode() || !isFirebaseMaqueteConfigured()) {
    const start = params.cursor
      ? DEMO_LOGS.findIndex((l) => l.id === params.cursor) + 1
      : 0;
    const slice = DEMO_LOGS.slice(start, start + limit);
    const nextCursor =
      start + limit < DEMO_LOGS.length
        ? (slice[slice.length - 1]?.id ?? null)
        : null;
    return { items: slice, nextCursor };
  }

  const db = getMaqueteFirestore();
  let query = db.collection(COLLECTION).orderBy("at", "desc").limit(limit);

  if (params.cursor) {
    const cursorSnap = await db.collection(COLLECTION).doc(params.cursor).get();
    if (cursorSnap.exists) {
      query = query.startAfter(cursorSnap);
    }
  }

  const snap = await query.get();
  const items: LoginAuditRecord[] = snap.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      at: String(data.at ?? ""),
      username: String(data.username ?? "—"),
      success: Boolean(data.success),
      ip: String(data.ip ?? "unknown"),
      userAgent: data.userAgent ? String(data.userAgent) : null,
      reason: (data.reason as LoginAuditReason) ?? "invalid_request",
    };
  });

  const nextCursor =
    items.length === limit ? (items[items.length - 1]?.id ?? null) : null;

  return { items, nextCursor };
}

export function isLoginAuditAvailable(): boolean {
  return isDemoMode() || isFirebaseMaqueteConfigured();
}