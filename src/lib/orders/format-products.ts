import type { OrderLineItem } from "@/types/orders";

export function formatOrderLineItemsText(lineItems: OrderLineItem[]): string {
  return lineItems
    .map((li) => {
      const qty = li.quantity > 1 ? ` (×${li.quantity})` : "";
      return `${li.name}${qty}`;
    })
    .join("; ");
}