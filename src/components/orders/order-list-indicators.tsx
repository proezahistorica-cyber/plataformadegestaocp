import { FolderOpen, Sparkles } from "lucide-react";
import type { Order } from "@/types/orders";

export function OrderListIndicators({ order }: { order: Order }) {
  const showDrive = order.hasDriveFolder === true;
  const showPersonalization = order.hasPersonalization === true;

  if (!showDrive && !showPersonalization) {
    return <span className="text-xs text-slate-400">—</span>;
  }

  return (
    <div className="flex flex-col gap-1.5">
      {showDrive ? (
        <span
          className="inline-flex w-fit items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
          title="Existe pasta desta encomenda no Google Drive"
        >
          <FolderOpen className="h-3.5 w-3.5 shrink-0" aria-hidden />
          Pasta Drive
        </span>
      ) : null}
      {showPersonalization ? (
        <span
          className="inline-flex w-fit items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-800 dark:bg-violet-950/50 dark:text-violet-200"
          title="Personalização na encomenda (texto ou ficheiros WooCommerce)"
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden />
          Personalizado
        </span>
      ) : null}
    </div>
  );
}