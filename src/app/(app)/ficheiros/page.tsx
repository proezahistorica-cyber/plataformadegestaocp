"use client";

import { useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function FicheirosPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function lookup() {
    setMessage(null);
    const res = await fetch("/api/drive/test-folder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderNumber }),
    });
    const data = await res.json();
    if (data.found && data.folder) {
      setMessage(`Pasta encontrada: ${data.folder.name}`);
    } else {
      setMessage(data.message ?? "Sem pasta para esta encomenda.");
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-2xl font-semibold">Ficheiros associados</h1>
      <p className="text-sm text-slate-500">
        Localize uma encomenda pelo número para abrir os ficheiros na página de detalhe (não navegue o Drive livremente).
      </p>
      <Card className="space-y-3">
        <label className="text-sm font-medium">Número da encomenda</label>
        <Input
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="Ex.: 15347"
        />
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void lookup()}>Procurar pasta</Button>
          {orderNumber ? (
            <Link href={`/encomendas/${orderNumber}`} className="inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-medium text-blue-600 hover:underline">
              Abrir encomenda
            </Link>
          ) : null}
        </div>
        {message ? <p className="text-sm">{message}</p> : null}
      </Card>
    </div>
  );
}