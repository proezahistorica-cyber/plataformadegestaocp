"use client";

import { useState } from "react";
import { Database } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function DatabaseBackupSettings() {
  const [backingUp, setBackingUp] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onBackup() {
    setBackingUp(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/backup/database");
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setError(data?.error ?? "Não foi possível gerar o backup.");
        return;
      }

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition");
      const match = disposition?.match(/filename="([^"]+)"/);
      const filename = match?.[1] ?? "cp-gestao-firestore.json";
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
      setMessage("Backup transferido. Guarde o ficheiro em local seguro.");
    } catch {
      setError("Erro de rede ao gerar o backup.");
    } finally {
      setBackingUp(false);
    }
  }

  return (
    <Card className="space-y-4 p-6">
      <div className="flex items-start gap-3">
        <Database className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Backup da base de dados</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Exporta um ficheiro JSON com os dados guardados no Firestore:
            estados da maquete, estados internos das encomendas, opções de
            configuração e registos de login. As encomendas do WooCommerce não
            estão incluídas.
          </p>
          <p className="text-sm text-amber-700 dark:text-amber-400">
            O ficheiro pode conter dados sensíveis (incl. 2FA cifrado). Não o
            partilhe nem o envie por canais inseguros.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="primary"
          type="button"
          disabled={backingUp}
          onClick={() => void onBackup()}
        >
          {backingUp ? "A gerar backup…" : "Transferir backup (JSON)"}
        </Button>
      </div>
      {message ? (
        <p className="text-sm text-emerald-700 dark:text-emerald-400">
          {message}
        </p>
      ) : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </Card>
  );
}