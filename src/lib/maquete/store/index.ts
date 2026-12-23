import {
  isDemoMode,
  isFirebaseMaqueteConfigured,
} from "@/lib/config/env";
import { DEFAULT_MAQUETE_STATUS } from "@/lib/maquete/status-options";
import type { MaqueteStatus } from "@/types/orders";
import { firestoreMaqueteStore } from "@/lib/maquete/store/firestore-store";
import {
  MaqueteStoreUnavailableError,
  type MaqueteStatusRecord,
} from "@/lib/maquete/store/types";

export type MaquetePersistenceMode = "firebase" | "unconfigured" | "demo";

export function getMaquetePersistenceMode(): MaquetePersistenceMode {
  if (isDemoMode()) return "demo";
  if (isFirebaseMaqueteConfigured()) return "firebase";
  return "unconfigured";
}

export function isMaquetePersistenceReady(): boolean {
  return isDemoMode() || isFirebaseMaqueteConfigured();
}

function defaultRecords(
  orderNumbers: string[],
): Record<string, MaqueteStatusRecord> {
  const result: Record<string, MaqueteStatusRecord> = {};
  for (const n of orderNumbers) {
    result[n] = {
      status: DEFAULT_MAQUETE_STATUS,
      updatedAt: new Date(0).toISOString(),
      updatedBy: "system",
    };
  }
  return result;
}

export async function loadMaqueteStatuses(
  orderNumbers: string[],
): Promise<Record<string, MaqueteStatusRecord>> {
  if (isDemoMode() || !isFirebaseMaqueteConfigured()) {
    return defaultRecords(orderNumbers);
  }
  return firestoreMaqueteStore.getMany(orderNumbers);
}

export async function saveMaqueteStatus(
  orderNumber: string,
  status: MaqueteStatus,
  updatedBy: string,
): Promise<MaqueteStatusRecord> {
  if (isDemoMode()) {
    return {
      status,
      updatedAt: new Date().toISOString(),
      updatedBy,
    };
  }
  if (!isFirebaseMaqueteConfigured()) {
    throw new MaqueteStoreUnavailableError(
      "O estado da maquete está apenas no Firestore. Configure Firebase nas variáveis de ambiente do servidor (recomendado: Vercel).",
    );
  }
  return firestoreMaqueteStore.set(orderNumber, status, updatedBy);
}

export { MaqueteStoreUnavailableError };