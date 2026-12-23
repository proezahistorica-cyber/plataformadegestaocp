import type { MaqueteStatus } from "@/types/orders";

export const DEFAULT_MAQUETE_STATUS: MaqueteStatus = "nao-feita";

export const MAQUETE_STATUS_OPTIONS: { value: MaqueteStatus; label: string }[] =
  [
    { value: "nao-feita", label: "Não feita" },
    { value: "em-aprovacao", label: "Em aprovação" },
    { value: "alterada", label: "Alterada" },
    { value: "feita", label: "Feita" },
    { value: "em-producao", label: "Em produção" },
  ];

const STATUS_VALUES = new Set<string>(
  MAQUETE_STATUS_OPTIONS.map((option) => option.value),
);

export function isMaqueteStatus(value: string): value is MaqueteStatus {
  return STATUS_VALUES.has(value);
}

export function getMaqueteStatusLabel(status: MaqueteStatus): string {
  return (
    MAQUETE_STATUS_OPTIONS.find((option) => option.value === status)?.label ??
    status
  );
}
