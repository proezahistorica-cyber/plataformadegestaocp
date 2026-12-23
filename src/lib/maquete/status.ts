import type { MaqueteStatus } from "@/types/orders";
import {
  DEFAULT_MAQUETE_STATUS,
  isMaqueteStatus,
} from "@/lib/maquete/status-options";
import {
  loadMaqueteStatuses,
  saveMaqueteStatus,
} from "@/lib/maquete/store";

export {
  DEFAULT_MAQUETE_STATUS,
  MAQUETE_STATUS_OPTIONS,
  getMaqueteStatusLabel,
  isMaqueteStatus,
} from "@/lib/maquete/status-options";

export {
  getMaquetePersistenceMode,
  isMaquetePersistenceReady,
  MaqueteStoreUnavailableError,
} from "@/lib/maquete/store";

export async function getMaqueteStatuses(
  orderNumbers: string[],
): Promise<Record<string, MaqueteStatus>> {
  const records = await loadMaqueteStatuses(orderNumbers);
  const result: Record<string, MaqueteStatus> = {};
  for (const orderNumber of orderNumbers) {
    result[orderNumber] = records[orderNumber]?.status ?? DEFAULT_MAQUETE_STATUS;
  }
  return result;
}

export async function getMaqueteStatus(
  orderNumber: string,
): Promise<MaqueteStatus> {
  const statuses = await getMaqueteStatuses([orderNumber]);
  return statuses[orderNumber] ?? DEFAULT_MAQUETE_STATUS;
}

export async function setMaqueteStatus(
  orderNumber: string,
  status: MaqueteStatus,
  updatedBy: string,
): Promise<MaqueteStatus> {
  const record = await saveMaqueteStatus(orderNumber, status, updatedBy);
  return record.status;
}