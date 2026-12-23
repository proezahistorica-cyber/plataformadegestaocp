"use client";

import { useRealtime } from "@/hooks/use-realtime";
import { useEffect, useState } from "react";

export function RealtimeToaster() {
  const [message, setMessage] = useState<string | null>(null);

  useRealtime((evt) => {
    setMessage(`Encomenda #${evt.orderNumber} atualizada (${evt.status}).`);
  });

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(t);
  }, [message]);

  if (!message) return null;

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 max-w-sm rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-lg">
      {message}
    </div>
  );
}