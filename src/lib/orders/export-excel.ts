import * as XLSX from "xlsx";
import { getInternalOrderStatusLabel } from "@/lib/order-internal-status/options";
import { getMaqueteStatusLabel } from "@/lib/maquete/status-options";
import { DEFAULT_INTERNAL_ORDER_STATUS } from "@/lib/order-internal-status/built-in";
import { formatOrderDate } from "@/lib/orders/filter-sort";
import { formatOrderLineItemsText } from "@/lib/orders/format-products";
import type { Order } from "@/types/orders";

function yesNo(value: boolean | null | undefined): string {
  if (value === true) return "Sim";
  if (value === false) return "Não";
  return "—";
}

function formatTotal(order: Order): string {
  const amount = Number.parseFloat(order.total);
  if (!Number.isFinite(amount)) return order.total;
  try {
    return new Intl.NumberFormat("pt-PT", {
      style: "currency",
      currency: order.currency || "EUR",
    }).format(amount);
  } catch {
    return `${order.total} ${order.currency}`;
  }
}

export async function buildOrdersExcelBuffer(orders: Order[]): Promise<Buffer> {
  const rows: Record<string, string>[] = [];

  for (const order of orders) {
    const customerName =
      `${order.customer.firstName} ${order.customer.lastName}`.trim() || "—";
    const internalStatus = order.internalOrderStatus ?? DEFAULT_INTERNAL_ORDER_STATUS;
    const internalLabel = await getInternalOrderStatusLabel(internalStatus);
    const maqueteLabel = order.maqueteStatus
      ? getMaqueteStatusLabel(order.maqueteStatus)
      : "—";

    rows.push({
      "N.º encomenda": order.number,
      Data: formatOrderDate(order.dateCreated),
      Cliente: customerName,
      Email: order.customer.email ?? "",
      Telefone: order.customer.phone ?? "",
      "Morada envio": order.customer.shippingAddress ?? "",
      Produtos: formatOrderLineItemsText(order.lineItems),
      Total: formatTotal(order),
      "Estado WooCommerce": order.statusLabel,
      "Estado interno": internalLabel,
      Pagamento: order.paymentMethodTitle ?? "",
      "Referência pagamento": order.paymentReferenceDisplay ?? "",
      Personalização: yesNo(order.hasPersonalization),
      "Pasta Drive": yesNo(order.hasDriveFolder),
      Maquete: maqueteLabel,
      "Nota cliente": order.customerNote ?? "",
    });
  }

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet["!cols"] = [
    { wch: 12 },
    { wch: 18 },
    { wch: 22 },
    { wch: 28 },
    { wch: 14 },
    { wch: 36 },
    { wch: 48 },
    { wch: 12 },
    { wch: 18 },
    { wch: 16 },
    { wch: 18 },
    { wch: 22 },
    { wch: 12 },
    { wch: 12 },
    { wch: 14 },
    { wch: 30 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Encomendas");
  const arrayBuffer = XLSX.write(workbook, {
    type: "buffer",
    bookType: "xlsx",
  }) as Buffer;
  return arrayBuffer;
}

export function exportOrdersFilename(): string {
  const stamp = new Date().toISOString().slice(0, 10);
  return `encomendas-cp-${stamp}.xlsx`;
}