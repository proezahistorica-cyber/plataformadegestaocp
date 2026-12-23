import type { MaqueteStatus } from "@/types/orders";
import { getMaqueteFirestore } from "@/lib/firebase/admin";
import { DEFAULT_MAQUETE_STATUS, isMaqueteStatus } from "@/lib/maquete/status-options";
import type { MaqueteStatusRecord, MaqueteStatusStore } from "@/lib/maquete/store/types";
import { normalizeOrderNumber } from "@/lib/maquete/store/validate";

const COLLECTION = "maqueteStatuses";
const GET_ALL_CHUNK = 10;

function docId(orderNumber: string): string {
  return normalizeOrderNumber(orderNumber);
}

function parseRecord(data: unknown): MaqueteStatusRecord {
  if (!data || typeof data !== "object") {
    return {
      status: DEFAULT_MAQUETE_STATUS,
      updatedAt: new Date(0).toISOString(),
      updatedBy: "system",
    };
  }
  const row = data as Partial<MaqueteStatusRecord>;
  if (!row.status || !isMaqueteStatus(row.status)) {
    return {
      status: DEFAULT_MAQUETE_STATUS,
      updatedAt: new Date(0).toISOString(),
      updatedBy: "system",
    };
  }
  return {
    status: row.status,
    updatedAt:
      typeof row.updatedAt === "string"
        ? row.updatedAt
        : new Date(0).toISOString(),
    updatedBy:
      typeof row.updatedBy === "string" ? row.updatedBy : "unknown",
  };
}

export const firestoreMaqueteStore: MaqueteStatusStore = {
  async getMany(orderNumbers) {
    const db = getMaqueteFirestore();
    const collection = db.collection(COLLECTION);
    const normalized = orderNumbers.map((n) => ({
      input: n,
      id: docId(n),
    }));

    const result: Record<string, MaqueteStatusRecord> = {};
    const defaultRecord = () => parseRecord(null);

    for (let i = 0; i < normalized.length; i += GET_ALL_CHUNK) {
      const slice = normalized.slice(i, i + GET_ALL_CHUNK);
      const refs = slice.map(({ id }) => collection.doc(id));
      const snaps = await db.getAll(...refs);
      snaps.forEach((snap, index) => {
        const { input, id } = slice[index]!;
        const record = snap.exists
          ? parseRecord(snap.data())
          : defaultRecord();
        result[input] = record;
        if (input !== id) {
          result[id] = record;
        }
      });
    }

    for (const { input, id } of normalized) {
      if (!result[input]) {
        const record = defaultRecord();
        result[input] = record;
        if (input !== id) result[id] = record;
      }
    }

    return result;
  },

  async set(orderNumber, status: MaqueteStatus, updatedBy) {
    const db = getMaqueteFirestore();
    const id = docId(orderNumber);
    const record: MaqueteStatusRecord = {
      status,
      updatedAt: new Date().toISOString(),
      updatedBy,
    };
    await db.collection(COLLECTION).doc(id).set(record, { merge: true });
    return record;
  },
};