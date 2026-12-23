import type { BuiltInInternalOrderStatus } from "@/types/orders";

export const DEFAULT_INTERNAL_ORDER_STATUS: BuiltInInternalOrderStatus =
  "em-preparacao";

export const BUILTIN_INTERNAL_ORDER_STATUS_OPTIONS: {
  value: BuiltInInternalOrderStatus;
  label: string;
}[] = [
  { value: "em-producao", label: "Em produção" },
  { value: "em-preparacao", label: "Em preparação" },
  { value: "em-transporte", label: "Em transporte" },
  { value: "concluida", label: "Concluída" },
];

const BUILTIN_SET = new Set<string>(
  BUILTIN_INTERNAL_ORDER_STATUS_OPTIONS.map((o) => o.value),
);

export function isBuiltInInternalOrderStatus(
  value: string,
): value is BuiltInInternalOrderStatus {
  return BUILTIN_SET.has(value);
}

export function getBuiltInInternalOrderStatusLabel(
  status: BuiltInInternalOrderStatus,
): string {
  return (
    BUILTIN_INTERNAL_ORDER_STATUS_OPTIONS.find((o) => o.value === status)
      ?.label ?? status
  );
}