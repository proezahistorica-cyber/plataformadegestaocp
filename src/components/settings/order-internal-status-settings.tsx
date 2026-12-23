"use client";

import { useCallback, useEffect, useState } from "react";
import type { CustomFinalInternalOrderStatus } from "@/types/orders";
import { BUILTIN_INTERNAL_ORDER_STATUS_OPTIONS } from "@/lib/order-internal-status/built-in";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function OrderInternalStatusSettings() {
  const [customFinal, setCustomFinal] = useState<
    CustomFinalInternalOrderStatus[]
  >([]);
  const [label, setLabel] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/settings/order-internal-status-options");
    const data = (await res.json()) as {
      customFinal?: CustomFinalInternalOrderStatus[];
      error?: string;
    };
    if (!res.ok) {
      setError(data.error ?? "Não foi possível carregar.");
      setCustomFinal([]);
    } else {
      setCustomFinal(data.customFinal ?? []);
      setError(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function onAdd(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    setError(null);
    const res = await fetch("/api/settings/order-internal-status-options", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label }),
    });
    const data = (await res.json()) as {
      customFinal?: CustomFinalInternalOrderStatus[];
      error?: string;
    };
    if (!res.ok) {
      setError(data.error ?? "Não foi possível adicionar.");
      return;
    }
    setCustomFinal(data.customFinal ?? []);
    setLabel("");
    setMessage("Estado final adicionado.");
  }

  async function onRemove(id: string) {
    setMessage(null);
    setError(null);
    const res = await fetch("/api/settings/order-internal-status-options", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const data = (await res.json()) as {
      customFinal?: CustomFinalInternalOrderStatus[];
      error?: string;
    };
    if (!res.ok) {
      setError(data.error ?? "Não foi possível remover.");
      return;
    }
    setCustomFinal(data.customFinal ?? []);
    setMessage("Estado removido.");
  }

  return (
    <Card className="space-y-4 p-5">
      <div>
        <h2 className="text-lg font-semibold">Estado interno das encomendas</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Estados de fluxo fixos na listagem de encomendas. Pode acrescentar
          estados finais extra (ex. «Entregue em loja», «Arquivada»).
        </p>
      </div>

      <div>
        <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300">
          Fluxo (fixo)
        </h3>
        <ul className="mt-2 list-inside list-disc text-sm text-slate-600">
          {BUILTIN_INTERNAL_ORDER_STATUS_OPTIONS.map((o) => (
            <li key={o.value}>{o.label}</li>
          ))}
        </ul>
      </div>

      <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
        <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300">
          Estados finais adicionais
        </h3>
        {loading ? (
          <p className="mt-2 text-sm text-slate-500">A carregar…</p>
        ) : customFinal.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            Ainda não há estados finais personalizados (além de «Concluída»).
          </p>
        ) : (
          <ul className="mt-2 space-y-2">
            {customFinal.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700"
              >
                <span>{item.label}</span>
                <Button
                  type="button"
                  variant="ghost"
                  className="text-red-600"
                  onClick={() => void onRemove(item.id)}
                >
                  Remover
                </Button>
              </li>
            ))}
          </ul>
        )}

        <form
          className="mt-4 flex flex-wrap items-end gap-2"
          onSubmit={(e) => void onAdd(e)}
        >
          <label className="flex flex-col gap-1 text-sm">
            Novo estado final
            <Input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Ex.: Entregue em loja"
              maxLength={80}
              className="min-w-[16rem]"
            />
          </label>
          <Button type="submit" disabled={label.trim().length < 2}>
            Adicionar
          </Button>
        </form>
        {message ? (
          <p className="mt-2 text-sm text-emerald-700 dark:text-emerald-300">
            {message}
          </p>
        ) : null}
        {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
      </div>
    </Card>
  );
}