"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { formatOrderDate } from "@/lib/orders/filter-sort";
import { useRealtime } from "@/hooks/use-realtime";

export function ConnectionsClient() {
  const [data, setData] = useState<{
    connections: Record<string, unknown>;
    webhooks: Record<string, unknown>;
    realtime: { sseAvailable: boolean; note: string };
  } | null>(null);
  const rt = useRealtime();

  useEffect(() => {
    void fetch("/api/setup/status")
      .then((r) => r.json())
      .then(setData);
  }, []);

  if (!data) return <p className="text-slate-500">A verificar ligações…</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Estado das ligações</h1>
      <p className="text-sm text-slate-500">
        Resultados reais das verificações, sem exposição de credenciais.
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-2 text-sm">
          <h2 className="font-semibold">Serviços</h2>
          {Object.entries(data.connections).map(([key, value]) => (
            <p key={key} className="flex justify-between gap-4">
              <span className="text-slate-500">{key}</span>
              <span>{String(value)}</span>
            </p>
          ))}
        </Card>

        <Card className="space-y-2 text-sm">
          <h2 className="font-semibold">Webhooks WooCommerce</h2>
          {Object.entries(data.webhooks).map(([key, value]) => (
            <p key={key} className="flex justify-between gap-4">
              <span className="text-slate-500">{key}</span>
              <span className="text-right">{String(value)}</span>
            </p>
          ))}
        </Card>
      </div>

      <Card className="space-y-2 text-sm">
        <h2 className="font-semibold">Canal de notificações</h2>
        <p>
          SSE: {rt.connected ? "ligado" : "desligado"} ({rt.transport})
        </p>
        <p>
          Último evento:{" "}
          {rt.lastEventAt ? formatOrderDate(rt.lastEventAt) : "—"}
        </p>
        <p className="text-slate-500">{data.realtime.note}</p>
      </Card>
    </div>
  );
}