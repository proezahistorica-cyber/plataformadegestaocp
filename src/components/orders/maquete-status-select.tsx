"use client";

import { useState } from "react";
import type { MaqueteStatus } from "@/types/orders";
import {
  DEFAULT_MAQUETE_STATUS,
  MAQUETE_STATUS_OPTIONS,
} from "@/lib/maquete/status-options";

export function MaqueteStatusSelect({
  orderNumber,
  value,
  onChange,
}: {
  orderNumber: string;
  value?: MaqueteStatus;
  onChange?: (status: MaqueteStatus) => void;
}) {
  const [status, setStatus] = useState<MaqueteStatus>(
    value ?? DEFAULT_MAQUETE_STATUS,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function update(next: MaqueteStatus) {
    const previous = status;
    setStatus(next);
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(orderNumber)}/maquete-status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: next }),
        },
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? "Não foi possível guardar.");
      }
      onChange?.(next);
    } catch (err) {
      setStatus(previous);
      setError(
        err instanceof Error ? err.message : "Não foi possível guardar.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-1">
      <select
        className="min-h-9 w-full min-w-36 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
        value={status}
        disabled={saving}
        aria-label={`Estado da maquete da encomenda ${orderNumber}`}
        onChange={(event) => void update(event.target.value as MaqueteStatus)}
      >
        {MAQUETE_STATUS_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
