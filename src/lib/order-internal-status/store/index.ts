import {
  isDemoMode,
  isFirebaseMaqueteConfigured,
} from "@/lib/config/env";
import { DEFAULT_INTERNAL_ORDER_STATUS } from "@/lib/order-internal-status/built-in";
import { firestoreInternalOrderStore } from "@/lib/order-internal-status/store/firestore-store";
import {
  InternalOrderStoreUnavailableError,
  type InternalOrderStatusRecord,
} from "@/lib/order-internal-status/store/types";

export async function loadInternalOrderStatuses(
  orderNumbers: string[],
): Promise<Record<string, InternalOrderStatusRecord>> {
  if (isDemoMode() || !isFirebaseMaqueteConfigured()) {
    return defaultRecords(orderNumbers);
  }
  return firestoreInternalOrderStore.getMany(orderNumbers);
}

export async function saveInternalOrderStatus(
  orderNumber: string,
  status: string,
  updatedBy: string,
): Promise<InternalOrderStatusRecord> {
  if (isDemoMode()) {
    return {
      status,
      updatedAt: new Date().toISOString(),
      updatedBy,
    };
  }
  if (!isFirebaseMaqueteConfigured()) {
    throw new InternalOrderStoreUnavailableError(
      "Configure Firebase nas variáveis de ambiente do servidor para guardar o estado interno.",
    );
  }
  return firestoreInternalOrderStore.set(orderNumber, status, updatedBy);
}

function defaultRecords(
  orderNumbers: string[],
): Record<string, InternalOrderStatusRecord> {
  const result: Record<string, InternalOrderStatusRecord> = {};
  for (const n of orderNumbers) {
    result[n] = {
      status: DEFAULT_INTERNAL_ORDER_STATUS,
      updatedAt: new Date(0).toISOString(),
      updatedBy: "system",
    };
  }
  return result;
}

export { InternalOrderStoreUnavailableError };