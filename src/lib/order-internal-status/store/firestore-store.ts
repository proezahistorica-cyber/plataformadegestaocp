import { getMaqueteFirestore } from "@/lib/firebase/admin";
import {
  DEFAULT_INTERNAL_ORDER_STATUS,
  isBuiltInInternalOrderStatus,
} from "@/lib/order-internal-status/built-in";
import type {
  InternalOrderStatusRecord,
  InternalOrderStatusStore,
} from "@/lib/order-internal-status/store/types";
import { normalizeOrderNumber } from "@/lib/maquete/store/validate";

const COLLECTION = "orderInternalStatuses";
const GET_ALL_CHUNK = 10;

function parseRecord(data: unknown): InternalOrderStatusRecord {
  if (!data || typeof data !== "object") {
    return {
      status: DEFAULT_INTERNAL_ORDER_STATUS,
      updatedAt: new Date(0).toISOString(),
      updatedBy: "system",
    };
  }
  const row = data as Partial<InternalOrderStatusRecord>;
  const status =
    typeof row.status === "string" && row.status.length > 0
      ? row.status
      : DEFAULT_INTERNAL_ORDER_STATUS;
  return {
    status,
    updatedAt:
      typeof row.updatedAt === "string"
        ? row.updatedAt
        : new Date(0).toISOString(),
    updatedBy:
      typeof row.updatedBy === "string" ? row.updatedBy : "unknown",
  };
}

export const firestoreInternalOrderStore: InternalOrderStatusStore = {
  async getMany(orderNumbers) {
    const db = getMaqueteFirestore();
    const collection = db.collection(COLLECTION);
    const normalized = orderNumbers.map((n) => ({
      input: n,
      id: normalizeOrderNumber(n),
    }));

    const result: Record<string, InternalOrderStatusRecord> = {};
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
        if (input !== id) result[id] = record;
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

  async set(orderNumber, status, updatedBy) {
    if (
      !isBuiltInInternalOrderStatus(status) &&
      !status.startsWith("final-")
    ) {
      throw new Error("INVALID_STATUS");
    }
    const db = getMaqueteFirestore();
    const id = normalizeOrderNumber(orderNumber);
    const record: InternalOrderStatusRecord = {
      status,
      updatedAt: new Date().toISOString(),
      updatedBy,
    };
    await db.collection(COLLECTION).doc(id).set(record, { merge: true });
    return record;
  },
};