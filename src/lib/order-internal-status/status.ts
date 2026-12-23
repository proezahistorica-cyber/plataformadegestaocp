import { DEFAULT_INTERNAL_ORDER_STATUS } from "@/lib/order-internal-status/built-in";
import {
  loadInternalOrderStatuses,
  saveInternalOrderStatus,
} from "@/lib/order-internal-status/store";
import type { InternalOrderStatus } from "@/types/orders";

export async function getInternalOrderStatuses(
  orderNumbers: string[],
): Promise<Record<string, InternalOrderStatus>> {
  const records = await loadInternalOrderStatuses(orderNumbers);
  const result: Record<string, InternalOrderStatus> = {};
  for (const orderNumber of orderNumbers) {
    result[orderNumber] = (records[orderNumber]?.status ??
      DEFAULT_INTERNAL_ORDER_STATUS) as InternalOrderStatus;
  }
  return result;
}

export async function getInternalOrderStatus(
  orderNumber: string,
): Promise<InternalOrderStatus> {
  const statuses = await getInternalOrderStatuses([orderNumber]);
  return statuses[orderNumber]!;
}

export async function setInternalOrderStatus(
  orderNumber: string,
  status: InternalOrderStatus,
  updatedBy: string,
): Promise<InternalOrderStatus> {
  const record = await saveInternalOrderStatus(orderNumber, status, updatedBy);
  return record.status as InternalOrderStatus;
}