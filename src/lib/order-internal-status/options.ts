import {
  BUILTIN_INTERNAL_ORDER_STATUS_OPTIONS,
  getBuiltInInternalOrderStatusLabel,
  isBuiltInInternalOrderStatus,
} from "@/lib/order-internal-status/built-in";
import { getCustomFinalInternalOrderStatuses } from "@/lib/order-internal-status/custom-options";
import type { InternalOrderStatusOption } from "@/types/orders";

export async function getInternalOrderStatusOptions(): Promise<
  InternalOrderStatusOption[]
> {
  const custom = await getCustomFinalInternalOrderStatuses();
  const builtIn: InternalOrderStatusOption[] =
    BUILTIN_INTERNAL_ORDER_STATUS_OPTIONS.map((o) => ({
      value: o.value,
      label: o.label,
      group: o.value === "concluida" ? "final" : "fluxo",
    }));
  const customOptions: InternalOrderStatusOption[] = custom.map((s) => ({
    value: s.id,
    label: s.label,
    group: "final",
  }));
  return [...builtIn, ...customOptions];
}

export async function isAllowedInternalOrderStatus(
  value: string,
): Promise<boolean> {
  if (isBuiltInInternalOrderStatus(value)) return true;
  if (!value.startsWith("final-")) return false;
  const custom = await getCustomFinalInternalOrderStatuses();
  return custom.some((s) => s.id === value);
}

export async function getInternalOrderStatusLabel(
  status: string,
): Promise<string> {
  if (isBuiltInInternalOrderStatus(status)) {
    return getBuiltInInternalOrderStatusLabel(status);
  }
  const custom = await getCustomFinalInternalOrderStatuses();
  return custom.find((s) => s.id === status)?.label ?? status;
}