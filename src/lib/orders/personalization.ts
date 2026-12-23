import type { Order } from "@/types/orders";
import type { DriveOrderListEnrichment } from "@/lib/drive/client";

/** Enriquecimento Drive (pasta/maquete) — não altera «personalizado» (vem do WooCommerce). */
export function applyDriveEnrichmentToOrder(
  order: Order,
  drive: DriveOrderListEnrichment | undefined,
): Order {
  if (!drive) {
    return {
      ...order,
      hasDriveFolder: order.hasDriveFolder === true,
    };
  }

  return {
    ...order,
    maqueteImageId: drive.maqueteImageId,
    hasDriveFolder: drive.hasDriveFolder,
  };
}