"use client";

import { useState } from "react";
import type { InternalOrderStatus, InternalOrderStatusOption } from "@/types/orders";
import { DEFAULT_INTERNAL_ORDER_STATUS } from "@/lib/order-internal-status/built-in";

export function InternalOrderStatusSelect({
  orderNumber,
  value,
  options,
  onChange,
}: {
  orderNumber: string;
  value?: InternalOrderStatus | string;
  options: InternalOrderStatusOption[];
  onChange?: (status: InternalOrderStatus) => void;
}) {
  const [status, setStatus] = useState(value ?? DEFAULT_INTERNAL_ORDER_STATUS);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fluxo = options.filter((o) => o.group === "fluxo");
  const finais = options.filter((o) => o.group === "final");

  async function update(next: InternalOrderStatus) {
    const previous = status;
    setStatus(next);
    setPending(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(orderNumber)}/internal-status`,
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
      setPending(false);
    }
  }

  return (
    <div className="min-w-[11rem]">
      <select
        className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
        value={status}
        disabled={pending || options.length === 0}
        aria-label={`Estado interno da encomenda ${orderNumber}`}
        onChange={(event) =>
          void update(event.target.value as InternalOrderStatus)
        }
      >
        {fluxo.length > 0 ? (
          <optgroup label="Fluxo">
            {fluxo.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </optgroup>
        ) : null}
        {finais.length > 0 ? (
          <optgroup label="Estados finais">
            {finais.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </optgroup>
        ) : null}
      </select>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}