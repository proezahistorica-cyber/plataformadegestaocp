"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Order } from "@/types/orders";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/orders/status-badge";
import { PaymentDetails } from "@/components/orders/payment-details";
import { formatOrderDate } from "@/lib/orders/filter-sort";
import {
  isPaymentReferenceExpired,
  usesPaymentReferenceExpiry,
} from "@/lib/orders/payment-info";
import { DrivePanel } from "@/components/drive/drive-panel";
import { InternalOrderStatusSelect } from "@/components/orders/internal-order-status-select";
import { MaqueteStatusSelect } from "@/components/orders/maquete-status-select";
import type { InternalOrderStatusOption } from "@/types/orders";
import {
  BUILTIN_INTERNAL_ORDER_STATUS_OPTIONS,
  DEFAULT_INTERNAL_ORDER_STATUS,
} from "@/lib/order-internal-status/built-in";

export function OrderDetailClient({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [tab, setTab] = useState<"info" | "products" | "files">("info");
  const [error, setError] = useState<string | null>(null);
  const [internalStatusOptions, setInternalStatusOptions] = useState<
    InternalOrderStatusOption[]
  >(
    BUILTIN_INTERNAL_ORDER_STATUS_OPTIONS.map((o) => ({
      value: o.value,
      label: o.label,
      group: o.value === "concluida" ? "final" : "fluxo",
    })),
  );

  useEffect(() => {
    void fetch("/api/settings/order-internal-status-options")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { options?: InternalOrderStatusOption[] } | null) => {
        if (data?.options?.length) {
          setInternalStatusOptions(data.options);
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    void fetch(`/api/orders/${encodeURIComponent(orderId)}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("not found");
        return r.json();
      })
      .then((d) => setOrder(d.order))
      .catch(() => setError("Encomenda não encontrada."));
  }, [orderId]);

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  if (!order) {
    return <p className="text-slate-500">A carregar detalhes…</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm text-slate-500">
            <Link href="/encomendas" className="text-blue-600 hover:underline">
              ← Encomendas
            </Link>
          </p>
          <h1 className="text-2xl font-semibold">Encomenda #{order.number}</h1>
          <p className="text-sm text-slate-500">ID interno: {order.id}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <StatusBadge status={order.status} label={order.statusLabel} />
          <label className="text-xs text-slate-500">
            Estado da maquete
            <div className="mt-1">
              <MaqueteStatusSelect
                key={`${order.number}-${order.maqueteStatus ?? "nao-feita"}`}
                orderNumber={order.number}
                value={order.maqueteStatus}
                onChange={(status) =>
                  setOrder((current) =>
                    current ? { ...current, maqueteStatus: status } : current,
                  )
                }
              />
            </div>
          </label>
          <label className="text-xs text-slate-500">
            Estado interno
            <div className="mt-1">
              <InternalOrderStatusSelect
                key={`${order.number}-${order.internalOrderStatus ?? DEFAULT_INTERNAL_ORDER_STATUS}`}
                orderNumber={order.number}
                value={order.internalOrderStatus}
                options={internalStatusOptions}
                onChange={(status) =>
                  setOrder((current) =>
                    current
                      ? { ...current, internalOrderStatus: status }
                      : current,
                  )
                }
              />
            </div>
          </label>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["info", "Informações"],
            ["products", "Produtos"],
            ["files", "Ficheiros Google Drive"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-11 rounded-xl px-4 text-sm font-medium ${
              tab === id
                ? "bg-blue-600 text-white"
                : "bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "info" ? (
        <Card className="grid gap-3 md:grid-cols-2 text-sm">
          <p>
            <span className="text-slate-500">Criada:</span>{" "}
            {formatOrderDate(order.dateCreated)}
          </p>
          <p>
            <span className="text-slate-500">Atualizada:</span>{" "}
            {formatOrderDate(order.dateModified)}
          </p>
          <p>
            <span className="text-slate-500">Cliente:</span>{" "}
            {order.customer.firstName} {order.customer.lastName}
          </p>
          <p>
            <span className="text-slate-500">Morada de envio:</span>{" "}
            {order.customer.shippingAddress || "—"}
          </p>
          <p>
            <span className="text-slate-500">Contacto telefónico:</span>{" "}
            {order.customer.phone || "—"}
          </p>
          <p>
            <span className="text-slate-500">Email:</span>{" "}
            {order.customer.email || "—"}
          </p>
          <p>
            <span className="text-slate-500">Total:</span> {order.total}{" "}
            {order.currency}
          </p>
          <div className="md:col-span-2">
            <span className="text-slate-500">Pagamento:</span>
            <div className="mt-1">
              <PaymentDetails order={order} />
            </div>
            {usesPaymentReferenceExpiry(order) &&
            isPaymentReferenceExpired(order) ? (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                Referência de pagamento expirada.
              </p>
            ) : null}
          </div>
          {order.customerNote ? (
            <p className="md:col-span-2">
              <span className="text-slate-500">Observações:</span>{" "}
              {order.customerNote}
            </p>
          ) : null}
        </Card>
      ) : null}

      {tab === "products" ? (
        <Card className="space-y-4">
          {order.lineItems.map((li) => (
            <div key={li.id} className="border-b border-slate-100 pb-3 last:border-0 dark:border-slate-800">
              <p className="font-medium">{li.name}</p>
              <p className="text-sm text-slate-500">Quantidade: {li.quantity}</p>
              {li.personalizationSummary ? (
                <p className="text-sm">Personalização: {li.personalizationSummary}</p>
              ) : null}
              {li.meta.length > 0 ? (
                <ul className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  {li.meta.map((m) => (
                    <li key={m.key}>
                      {m.key}: {m.value}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </Card>
      ) : null}

      {tab === "files" ? (
        <Card>
          <DrivePanel orderNumber={order.number} />
        </Card>
      ) : null}
    </div>
  );
}