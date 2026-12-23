"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatOrderDate } from "@/lib/orders/filter-sort";
import type { LoginAuditRecord } from "@/types/auth";

const REASON_LABELS: Record<string, string> = {
  success: "Sessão iniciada",
  invalid_credentials: "Credenciais inválidas",
  invalid_2fa: "Código 2FA inválido",
  locked: "Conta bloqueada (tentativas)",
  origin_rejected: "Origem rejeitada",
  invalid_request: "Pedido inválido",
  auth_not_configured: "Auth não configurada",
};

export function LoginLogsClient() {
  const [items, setItems] = useState<LoginAuditRecord[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [storageAvailable, setStorageAvailable] = useState(true);

  const load = useCallback(async (cursorId?: string, append = false) => {
    setLoading(true);
    const params = new URLSearchParams({ limit: "50" });
    if (cursorId) params.set("cursor", cursorId);
    const res = await fetch(`/api/auth/login-logs?${params.toString()}`);
    const data = await res.json();
    if (res.ok) {
      setStorageAvailable(Boolean(data.storageAvailable));
      setNextCursor(data.nextCursor ?? null);
      setItems((prev) =>
        append ? [...prev, ...(data.items ?? [])] : (data.items ?? []),
      );
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Tentativas de início de sessão (sucesso e falha), com IP e dispositivo.
        </p>
        <Button
          variant="secondary"
          className="min-h-10"
          disabled={loading}
          onClick={() => {
            setCursor(null);
            void load();
          }}
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Atualizar
        </Button>
      </div>

      {!storageAvailable ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100">
          Os registos persistentes exigem Firebase configurado. Em modo demonstração
          ou sem Firestore, só se guardam em memória nesta instância.
        </p>
      ) : null}

      <Card className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300">
            <tr>
              <th className="px-3 py-3 font-medium">Data</th>
              <th className="px-3 py-3 font-medium">Utilizador</th>
              <th className="px-3 py-3 font-medium">Resultado</th>
              <th className="px-3 py-3 font-medium">Motivo</th>
              <th className="px-3 py-3 font-medium">IP</th>
              <th className="px-3 py-3 font-medium">Dispositivo</th>
            </tr>
          </thead>
          <tbody>
            {loading && items.length === 0 ? (
              <tr>
                <td className="px-3 py-8 text-slate-500" colSpan={6}>
                  A carregar…
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td className="px-3 py-8 text-slate-500" colSpan={6}>
                  Sem registos ainda.
                </td>
              </tr>
            ) : (
              items.map((row) => (
                <tr
                  key={row.id}
                  className="border-t border-slate-100 dark:border-slate-800"
                >
                  <td className="px-3 py-2 whitespace-nowrap">
                    {formatOrderDate(row.at)}
                  </td>
                  <td className="px-3 py-2 font-medium">{row.username}</td>
                  <td className="px-3 py-2">
                    <span
                      className={
                        row.success
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                      }
                    >
                      {row.success ? "Sucesso" : "Falha"}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                    {REASON_LABELS[row.reason] ?? row.reason}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">{row.ip}</td>
                  <td
                    className="max-w-[14rem] truncate px-3 py-2 text-xs text-slate-500"
                    title={row.userAgent ?? undefined}
                  >
                    {row.userAgent ?? "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>

      {nextCursor ? (
        <Button
          variant="secondary"
          disabled={loading}
          onClick={() => {
            setCursor(nextCursor);
            void load(nextCursor, true);
          }}
        >
          Carregar mais
        </Button>
      ) : null}
    </div>
  );
}