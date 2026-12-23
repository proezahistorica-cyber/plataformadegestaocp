import { isDemoMode, isFirebaseMaqueteConfigured } from "@/lib/config/env";
import { getMaqueteFirestore } from "@/lib/firebase/admin";
import type { CustomFinalInternalOrderStatus } from "@/types/orders";

const CONFIG_COLLECTION = "cpGestaoConfig";
const CONFIG_DOC_ID = "orderInternalStatus";

export function slugifyStatusLabel(label: string): string {
  const base = label
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return base || "estado";
}

export function buildCustomStatusId(
  label: string,
): CustomFinalInternalOrderStatus["id"] {
  return `final-${slugifyStatusLabel(label)}` as CustomFinalInternalOrderStatus["id"];
}

function parseCustomStates(raw: unknown): CustomFinalInternalOrderStatus[] {
  if (!Array.isArray(raw)) return [];
  const result: CustomFinalInternalOrderStatus[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const row = item as { id?: string; label?: string };
    if (typeof row.id !== "string" || !row.id.startsWith("final-")) continue;
    if (typeof row.label !== "string" || !row.label.trim()) continue;
    result.push({
      id: row.id as CustomFinalInternalOrderStatus["id"],
      label: row.label.trim(),
    });
  }
  return result;
}

export async function getCustomFinalInternalOrderStatuses(): Promise<
  CustomFinalInternalOrderStatus[]
> {
  if (isDemoMode() || !isFirebaseMaqueteConfigured()) {
    return [];
  }
  const db = getMaqueteFirestore();
  const snap = await db.collection(CONFIG_COLLECTION).doc(CONFIG_DOC_ID).get();
  if (!snap.exists) return [];
  return parseCustomStates(snap.data()?.customFinalStates);
}

export async function addCustomFinalInternalOrderStatus(
  label: string,
): Promise<CustomFinalInternalOrderStatus[]> {
  const trimmed = label.trim();
  if (trimmed.length < 2 || trimmed.length > 80) {
    throw new Error("INVALID_LABEL");
  }
  if (isDemoMode()) {
    const id = buildCustomStatusId(trimmed);
    return [{ id, label: trimmed }];
  }
  if (!isFirebaseMaqueteConfigured()) {
    throw new Error("FIREBASE_NOT_CONFIGURED");
  }

  const db = getMaqueteFirestore();
  const ref = db.collection(CONFIG_COLLECTION).doc(CONFIG_DOC_ID);
  const current = await getCustomFinalInternalOrderStatuses();
  const id = buildCustomStatusId(trimmed);
  if (current.some((s) => s.id === id || s.label.toLowerCase() === trimmed.toLowerCase())) {
    throw new Error("DUPLICATE");
  }
  const next: CustomFinalInternalOrderStatus[] = [
    ...current,
    { id, label: trimmed },
  ];
  await ref.set({ customFinalStates: next }, { merge: true });
  return next;
}

export async function removeCustomFinalInternalOrderStatus(
  id: string,
): Promise<CustomFinalInternalOrderStatus[]> {
  if (!id.startsWith("final-")) {
    throw new Error("INVALID_ID");
  }
  if (isDemoMode()) {
    return [];
  }
  if (!isFirebaseMaqueteConfigured()) {
    throw new Error("FIREBASE_NOT_CONFIGURED");
  }

  const db = getMaqueteFirestore();
  const ref = db.collection(CONFIG_COLLECTION).doc(CONFIG_DOC_ID);
  const current = await getCustomFinalInternalOrderStatuses();
  const next = current.filter((s) => s.id !== id);
  await ref.set({ customFinalStates: next }, { merge: true });
  return next;
}