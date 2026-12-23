import type { WooOrderStatus } from "@/types/orders";

/** Nomes registados no WooCommerce desta loja (relatório de encomendas). */
const DEFAULT_LABELS: Record<string, string> = {
  pending: "Pagamento pendente",
  processing: "Em processamento",
  "on-hold": "Aguarda confirmação de pagamento",
  completed: "Concluída",
  cancelled: "Cancelada",
  refunded: "Reembolsada",
  failed: "Falhada",
  trash: "Lixo",
  "checkout-draft": "Rascunho",
  "misha-shipping": "Enviada",
};

export function getOrderStatusLabel(status: WooOrderStatus): string {
  const key = status.toLowerCase();
  if (DEFAULT_LABELS[key]) return DEFAULT_LABELS[key];
  return status
    .split(/[-_]/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function getStatusBadgeClass(status: WooOrderStatus): string {
  const key = status.toLowerCase();
  const map: Record<string, string> = {
    pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
    processing:
      "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200",
    "on-hold":
      "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-200",
    completed:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
    cancelled:
      "bg-zinc-200 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200",
    refunded: "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-200",
    failed: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200",
  };
  return (
    map[key] ??
    "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
  );
}

export const ALL_STATUS_OPTIONS = Object.entries(DEFAULT_LABELS).map(
  ([value, label]) => ({ value, label }),
);