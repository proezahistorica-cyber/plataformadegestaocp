import {
  FieldPath,
  Timestamp,
  type QueryDocumentSnapshot,
} from "firebase-admin/firestore";
import { isDemoMode, isFirebaseMaqueteConfigured } from "@/lib/config/env";
import { getMaqueteFirestore } from "@/lib/firebase/admin";

export const FIRESTORE_BACKUP_VERSION = 1;

/** Coleções geridas pela CP Gestão no Firestore. */
const COLLECTIONS = [
  "maqueteStatuses",
  "orderInternalStatuses",
  "loginAuditLogs",
  "cpGestaoConfig",
] as const;

export interface FirestoreBackupPayload {
  schemaVersion: number;
  exportedAt: string;
  source: "firestore" | "demo";
  collections: Record<
    string,
    Array<{ id: string; data: Record<string, unknown> }>
  >;
  counts: Record<string, number>;
}

function serializeFirestoreValue(value: unknown): unknown {
  if (value === null || value === undefined) {
    return value;
  }
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (Array.isArray(value)) {
    return value.map(serializeFirestoreValue);
  }
  if (typeof value === "object") {
    const row = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(row)) {
      out[key] = serializeFirestoreValue(nested);
    }
    return out;
  }
  return value;
}

async function exportCollection(
  collectionId: string,
): Promise<Array<{ id: string; data: Record<string, unknown> }>> {
  const db = getMaqueteFirestore();
  const results: Array<{ id: string; data: Record<string, unknown> }> = [];
  const pageSize = 500;
  let lastDoc: QueryDocumentSnapshot | undefined;

  while (true) {
    let query = db
      .collection(collectionId)
      .orderBy(FieldPath.documentId())
      .limit(pageSize);
    if (lastDoc) {
      query = query.startAfter(lastDoc);
    }
    const snap = await query.get();
    if (snap.empty) {
      break;
    }
    for (const doc of snap.docs) {
      const data = doc.data();
      results.push({
        id: doc.id,
        data: serializeFirestoreValue(data) as Record<string, unknown>,
      });
    }
    lastDoc = snap.docs[snap.docs.length - 1];
    if (snap.size < pageSize) {
      break;
    }
  }

  return results;
}

export function backupFilename(exportedAt: Date = new Date()): string {
  const date = exportedAt.toISOString().slice(0, 10);
  return `cp-gestao-firestore-${date}.json`;
}

export async function buildFirestoreBackup(): Promise<{
  json: string;
  payload: FirestoreBackupPayload;
}> {
  const exportedAt = new Date().toISOString();

  if (isDemoMode() || !isFirebaseMaqueteConfigured()) {
    const payload: FirestoreBackupPayload = {
      schemaVersion: FIRESTORE_BACKUP_VERSION,
      exportedAt,
      source: "demo",
      collections: Object.fromEntries(
        COLLECTIONS.map((name) => [name, []]),
      ),
      counts: Object.fromEntries(COLLECTIONS.map((name) => [name, 0])),
    };
    return { payload, json: JSON.stringify(payload, null, 2) };
  }

  const collections: FirestoreBackupPayload["collections"] = {};
  const counts: Record<string, number> = {};

  for (const name of COLLECTIONS) {
    const docs = await exportCollection(name);
    collections[name] = docs;
    counts[name] = docs.length;
  }

  const payload: FirestoreBackupPayload = {
    schemaVersion: FIRESTORE_BACKUP_VERSION,
    exportedAt,
    source: "firestore",
    collections,
    counts,
  };

  return { payload, json: JSON.stringify(payload, null, 2) };
}