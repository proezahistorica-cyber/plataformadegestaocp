import { getStatusBadgeClass } from "@/lib/orders/status-labels";
import type { WooOrderStatus } from "@/types/orders";
import { cn } from "@/lib/utils/cn";

export function StatusBadge({
  status,
  label,
}: {
  status: WooOrderStatus;
  label: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
        getStatusBadgeClass(status),
      )}
    >
      {label}
    </span>
  );
}