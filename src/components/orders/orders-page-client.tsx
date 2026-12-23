"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { formatOrderLineItemsText } from "@/lib/orders/format-products";
import type { Order, OrderLineItem } from "@/types/orders";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/orders/status-badge";
import { InternalOrderStatusSelect } from "@/components/orders/internal-order-status-select";
import { MaqueteStatusSelect } from "@/components/orders/maquete-status-select";
import type { InternalOrderStatus, InternalOrderStatusOption } from "@/types/orders";
import {
  BUILTIN_INTERNAL_ORDER_STATUS_OPTIONS,
  DEFAULT_INTERNAL_ORDER_STATUS,
} from "@/lib/order-internal-status/built-in";
import { PaymentDetails } from "@/components/orders/payment-details";
import {
  formatOrderDate,
  resolveOrderDateFilters,
} from "@/lib/orders/filter-sort";
import {
  ALL_STATUS_OPTIONS,
  getOrderStatusLabel,
} from "@/lib/orders/status-labels";
import { OrderListIndicators } from "@/components/orders/order-list-indicators";
import { useRealtime } from "@/hooks/use-realtime";

type QuickFilter = "today" | "yesterday" | "last7" | "last30" | "thisMonth" | "all";

const COLUMN_KEYS = [
  "number",
  "date",
  "products",
  "total",
  "customer",
  "indicators",
  "payment",
  "maquete",
  "internalStatus",
  "status",
  "actions",
] as const;

const COLUMN_LABELS: Record<(typeof COLUMN_KEYS)[number], string> = {
  number: "Encomenda",
  date: "Data",
  products: "Produtos",
  total: "Total",
  customer: "Cliente",
  indicators: "Indicadores",
  payment: "Pagamento",
  maquete: "Maquete",
  internalStatus: "Estado interno",
  status: "Estado WC",
  actions: "Ações",
};

export function OrdersPageClient() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [status, setStatus] = useState("");
  const [quick, setQuick] = useState<QuickFilter>("all");
  const [customDateFrom, setCustomDateFrom] = useState("");
  const [customDateTo, setCustomDateTo] = useState("");
  const [customer, setCustomer] = useState("");
  const [product, setProduct] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [hasPersonalization, setHasPersonalization] = useState<string>("");
  const [sortField, setSortField] = useState("dateCreated");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
  const [hiddenColumns, setHiddenColumns] = useState<string[]>([]);
  const [internalStatusOptions, setInternalStatusOptions] = useState<
    InternalOrderStatusOption[]
  >([]);

  useEffect(() => {
    void fetch("/api/settings/order-internal-status-options")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { options?: InternalOrderStatusOption[] } | null) => {
        if (data?.options?.length) {
          setInternalStatusOptions(data.options);
          return;
        }
        setInternalStatusOptions(
          BUILTIN_INTERNAL_ORDER_STATUS_OPTIONS.map((o) => ({
            value: o.value,
            label: o.label,
            group: o.value === "concluida" ? "final" : "fluxo",
          })),
        );
      })
      .catch(() => undefined);
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    const dateRange = resolveOrderDateFilters(
      quick,
      customDateFrom,
      customDateTo,
    );
    const params = new URLSearchParams({
      page: String(page),
      perPage: String(perPage),
      sortField,
      sortDir,
    });
    if (status) params.set("status", status);
    if (customer) params.set("customer", customer);
    if (product) params.set("product", product);
    if (orderNumber) params.set("orderNumber", orderNumber);
    if (dateRange.dateFrom) params.set("dateFrom", dateRange.dateFrom);
    if (dateRange.dateTo) params.set("dateTo", dateRange.dateTo);
    if (hasPersonalization)
      params.set("hasPersonalization", hasPersonalization);

    const res = await fetch(`/api/orders?${params.toString()}`);
    const data = await res.json();
    setOrders(data.orders ?? []);
    setTotal(data.meta?.total ?? 0);
    setLastUpdatedAt(data.meta?.lastUpdatedAt ?? null);
    setLoading(false);
  }, [
    page,
    perPage,
    status,
    customer,
    product,
    orderNumber,
    quick,
    customDateFrom,
    customDateTo,
    hasPersonalization,
    sortField,
    sortDir,
  ]);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  useRealtime((evt) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === evt.orderId || o.number === evt.orderNumber
          ? {
              ...o,
              status: evt.status,
              statusLabel: getOrderStatusLabel(evt.status),
              dateModified: new Date().toISOString(),
            }
          : o,
      ),
    );
    void fetchOrders();
  });

  function toggleSort(field: string) {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  }

  async function exportToExcel() {
    setExporting(true);
    setExportError(null);
    try {
      const dateRange = resolveOrderDateFilters(
        quick,
        customDateFrom,
        customDateTo,
      );
      const params = new URLSearchParams({
        sortField,
        sortDir,
      });
      if (status) params.set("status", status);
      if (customer) params.set("customer", customer);
      if (product) params.set("product", product);
      if (orderNumber) params.set("orderNumber", orderNumber);
      if (dateRange.dateFrom) params.set("dateFrom", dateRange.dateFrom);
      if (dateRange.dateTo) params.set("dateTo", dateRange.dateTo);
      if (hasPersonalization) {
        params.set("hasPersonalization", hasPersonalization);
      }

      const res = await fetch(`/api/orders/export?${params.toString()}`);
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setExportError(data?.error ?? "Não foi possível exportar.");
        return;
      }

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition");
      const match = disposition?.match(/filename="([^"]+)"/);
      const filename = match?.[1] ?? "encomendas-cp.xlsx";
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setExportError("Erro de rede ao exportar.");
    } finally {
      setExporting(false);
    }
  }

  function clearFilters() {
    setStatus("");
    setQuick("all");
    setCustomDateFrom("");
    setCustomDateTo("");
    setCustomer("");
    setProduct("");
    setOrderNumber("");
    setHasPersonalization("");
    setPage(1);
  }

  const visible = (col: string) => !hiddenColumns.includes(col);

  const visibleColumnCount = COLUMN_KEYS.filter(
    (key) => !hiddenColumns.includes(key),
  ).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">
            Encomendas
          </h1>
          <p className="text-sm text-slate-500">
            {total} encomendas
            {lastUpdatedAt
              ? ` · Última atualização ${formatOrderDate(lastUpdatedAt)}`
              : ""}
          </p>
        </div>
        <OrdersToolbarActions
          loading={loading}
          exporting={exporting}
          onRefresh={() => void fetchOrders()}
          onExport={() => void exportToExcel()}
        />
      </div>

      {exportError ? (
        <p className="text-sm text-red-600">{exportError}</p>
      ) : null}

      <Card className="space-y-3">
        <FiltersPanel
          status={status}
          setStatus={setStatus}
          quick={quick}
          setQuick={setQuick}
          customDateFrom={customDateFrom}
          setCustomDateFrom={setCustomDateFrom}
          customDateTo={customDateTo}
          setCustomDateTo={setCustomDateTo}
          onDateFilterChange={() => setPage(1)}
          customer={customer}
          setCustomer={setCustomer}
          product={product}
          setProduct={setProduct}
          orderNumber={orderNumber}
          setOrderNumber={setOrderNumber}
          hasPersonalization={hasPersonalization}
          setHasPersonalization={setHasPersonalization}
          onClear={clearFilters}
        />
      </Card>

      <ColumnToggles
        hiddenColumns={hiddenColumns}
        setHiddenColumns={setHiddenColumns}
      />

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600 dark:bg-slate-900/80 dark:text-slate-300">
            <tr>
              {visible("number") ? (
                <Th onClick={() => toggleSort("number")}>Encomenda</Th>
              ) : null}
              {visible("date") ? (
                <Th onClick={() => toggleSort("dateCreated")}>Data</Th>
              ) : null}
              {visible("products") ? (
                <th className="px-3 py-3 text-xs font-medium">Produtos</th>
              ) : null}
              {visible("total") ? (
                <th className="px-2 py-3 text-xs font-medium">Total</th>
              ) : null}
              {visible("customer") ? (
                <Th onClick={() => toggleSort("customer")}>Dados do cliente</Th>
              ) : null}
              {visible("indicators") ? (
                <th className="px-3 py-3 font-medium">Indicadores</th>
              ) : null}
              {visible("payment") ? (
                <th className="px-3 py-3 font-medium">Pagamento</th>
              ) : null}
              {visible("maquete") ? (
                <th className="px-3 py-3 font-medium">Maquete</th>
              ) : null}
              {visible("internalStatus") ? (
                <th className="px-3 py-3 font-medium">Estado interno</th>
              ) : null}
              {visible("status") ? (
                <Th onClick={() => toggleSort("status")}>Estado WC</Th>
              ) : null}
              {visible("actions") ? (
                <th className="px-3 py-3 font-medium">Ações</th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  className="px-3 py-8 text-slate-500"
                  colSpan={visibleColumnCount}
                >
                  A carregar encomendas…
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td
                  className="px-3 py-8 text-slate-500"
                  colSpan={visibleColumnCount}
                >
                  Nenhuma encomenda encontrada.
                </td>
              </tr>
            ) : (
              orders.map((order) => {
                const customerName =
                  `${order.customer.firstName} ${order.customer.lastName}`.trim() ||
                  "—";
                return (
                  <tr
                    key={order.id}
                    className="border-t border-slate-100 dark:border-slate-800"
                  >
                    {visible("number") ? (
                      <td className="px-3 py-3 align-top font-medium">
                        #{order.number}
                      </td>
                    ) : null}
                    {visible("date") ? (
                      <td className="px-3 py-3 align-top whitespace-nowrap">
                        {formatOrderDate(order.dateCreated)}
                      </td>
                    ) : null}
                    {visible("products") ? (
                      <td className="px-3 py-3 align-top">
                        {order.lineItems.length > 0 ? (
                          <OrderProductNamesInline
                            lineItems={order.lineItems}
                          />
                        ) : (
                          <span className="text-[10px] text-slate-400">—</span>
                        )}
                      </td>
                    ) : null}
                    {visible("total") ? (
                      <td className="px-2 py-3 align-top whitespace-nowrap text-xs font-medium tabular-nums text-slate-800 dark:text-slate-100">
                        {formatOrderTotal(order.total, order.currency)}
                      </td>
                    ) : null}
                    {visible("customer") ? (
                      <td className="px-3 py-3 align-top">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {customerName}
                        </p>
                        <p className="text-xs leading-snug text-slate-500">
                          {order.customer.shippingAddress || "Morada de envio"}
                        </p>
                        <p className="text-xs leading-snug text-slate-500">
                          {order.customer.phone || "Contacto telefónico"}
                        </p>
                        <p className="text-xs leading-snug text-slate-500">
                          {order.customer.email || "Email"}
                        </p>
                      </td>
                    ) : null}
                    {visible("indicators") ? (
                      <td className="px-3 py-3 align-top">
                        <OrderListIndicators order={order} />
                      </td>
                    ) : null}
                    {visible("payment") ? (
                      <td className="px-3 py-3 align-top">
                        <PaymentDetails order={order} />
                      </td>
                    ) : null}
                    {visible("maquete") ? (
                      <td className="px-3 py-3 align-top">
                        <div className="flex flex-col gap-2">
                          <MaqueteThumb
                            imageId={order.maqueteImageId}
                            orderNumber={order.number}
                            personalizationText={order.personalizationDisplayText}
                          />
                          <MaqueteStatusSelect
                            key={`${order.number}-${order.maqueteStatus ?? "nao-feita"}`}
                            orderNumber={order.number}
                            value={order.maqueteStatus}
                            onChange={(status) =>
                              setOrders((prev) =>
                                prev.map((item) =>
                                  item.id === order.id
                                    ? { ...item, maqueteStatus: status }
                                    : item,
                                ),
                              )
                            }
                          />
                        </div>
                      </td>
                    ) : null}
                    {visible("internalStatus") ? (
                      <td className="px-3 py-3 align-top">
                        <InternalOrderStatusSelect
                          key={`${order.number}-${order.internalOrderStatus ?? DEFAULT_INTERNAL_ORDER_STATUS}`}
                          orderNumber={order.number}
                          value={order.internalOrderStatus}
                          options={internalStatusOptions}
                          onChange={(status) =>
                            setOrders((prev) =>
                              prev.map((item) =>
                                item.id === order.id
                                  ? {
                                      ...item,
                                      internalOrderStatus: status,
                                    }
                                  : item,
                              ),
                            )
                          }
                        />
                      </td>
                    ) : null}
                    {visible("status") ? (
                      <td className="px-3 py-3 align-top">
                        <StatusBadge
                          status={order.status}
                          label={order.statusLabel}
                        />
                      </td>
                    ) : null}
                    {visible("actions") ? (
                      <td className="px-3 py-3">
                        <Link
                          href={`/encomendas/${order.number}`}
                          className="font-medium text-blue-600 hover:underline"
                        >
                          Ver detalhes
                        </Link>
                      </td>
                    ) : null}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar
        page={page}
        perPage={perPage}
        total={total}
        setPage={setPage}
        setPerPage={setPerPage}
      />
    </div>
  );
}

function MaqueteThumb({
  imageId,
  orderNumber,
  personalizationText,
}: {
  imageId?: string | null;
  orderNumber: string;
  personalizationText?: string | null;
}) {
  const [failed, setFailed] = useState(false);
  const label = personalizationText?.trim() ?? "";

  if ((!imageId || failed) && !label) {
    return <span className="text-xs text-slate-400">—</span>;
  }

  if (!imageId || failed) {
    return (
      <div className="relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-dashed border-violet-200 bg-violet-50 p-1 dark:border-violet-800 dark:bg-violet-950/40">
        <MaquetePersonalizationOverlay text={label} variant="standalone" />
      </div>
    );
  }

  return (
    <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
      <Image
        src={`/api/drive/file/${imageId}`}
        alt={`Maquete da encomenda ${orderNumber}`}
        fill
        className="object-cover"
        sizes="112px"
        unoptimized
        onError={() => setFailed(true)}
      />
      {label ? (
        <MaquetePersonalizationOverlay text={label} variant="onImage" />
      ) : null}
    </div>
  );
}

function MaquetePersonalizationOverlay({
  text,
  variant,
}: {
  text: string;
  variant: "onImage" | "standalone";
}) {
  const base =
    variant === "onImage"
      ? "absolute inset-x-0 top-0 z-10 bg-black/65 px-1 py-0.5 text-center text-[10px] font-semibold leading-tight text-white backdrop-blur-[1px]"
      : "text-center text-xs font-semibold leading-snug text-violet-900 dark:text-violet-100";

  return (
    <p className={`${base} line-clamp-4 break-words`} title={text}>
      {text}
    </p>
  );
}

function Th({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <th className="px-3 py-3 font-medium">
      <button type="button" className="hover:text-blue-600" onClick={onClick}>
        {children}
      </button>
    </th>
  );
}

function OrdersToolbarActions({
  loading,
  exporting,
  onRefresh,
  onExport,
}: {
  loading: boolean;
  exporting: boolean;
  onRefresh: () => void;
  onExport: () => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="primary" onClick={onExport} disabled={exporting || loading}>
        <Download className="h-4 w-4" />
        {exporting ? "A exportar…" : "Exportar Excel"}
      </Button>
      <Button variant="secondary" onClick={onRefresh} disabled={loading}>
        <RefreshCw className="h-4 w-4" />
        Atualizar
      </Button>
    </div>
  );
}

function FiltersPanel(props: {
  status: string;
  setStatus: (v: string) => void;
  quick: QuickFilter;
  setQuick: (v: QuickFilter) => void;
  customDateFrom: string;
  setCustomDateFrom: (v: string) => void;
  customDateTo: string;
  setCustomDateTo: (v: string) => void;
  onDateFilterChange: () => void;
  customer: string;
  setCustomer: (v: string) => void;
  product: string;
  setProduct: (v: string) => void;
  orderNumber: string;
  setOrderNumber: (v: string) => void;
  hasPersonalization: string;
  setHasPersonalization: (v: string) => void;
  onClear: () => void;
}) {
  const customDatesActive =
    props.customDateFrom.trim().length > 0 || props.customDateTo.trim().length > 0;

  const quickButtons: { id: QuickFilter; label: string }[] = [
    { id: "today", label: "Hoje" },
    { id: "yesterday", label: "Ontem" },
    { id: "last7", label: "Últimos 7 dias" },
    { id: "last30", label: "Últimos 30 dias" },
    { id: "thisMonth", label: "Este mês" },
    { id: "all", label: "Todas" },
  ];

  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      <label className="text-sm">
        Estado
        <select
          className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 dark:border-slate-700 dark:bg-slate-950"
          value={props.status}
          onChange={(e) => props.setStatus(e.target.value)}
        >
          <option value="">Todos</option>
          {ALL_STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        N.º encomenda
        <Input
          className="mt-1"
          value={props.orderNumber}
          onChange={(e) => props.setOrderNumber(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Cliente
        <Input
          className="mt-1"
          value={props.customer}
          onChange={(e) => props.setCustomer(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Produto
        <Input
          className="mt-1"
          value={props.product}
          onChange={(e) => props.setProduct(e.target.value)}
        />
      </label>
      <label className="text-sm">
        Personalização
        <select
          className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 dark:border-slate-700 dark:bg-slate-950"
          value={props.hasPersonalization}
          onChange={(e) => props.setHasPersonalization(e.target.value)}
        >
          <option value="">Qualquer</option>
          <option value="true">Com personalização</option>
          <option value="false">Sem personalização</option>
        </select>
      </label>
      <div className="md:col-span-2 xl:col-span-3 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:max-w-md">
          <label className="text-sm">
            Data personalizada — de
            <Input
              type="date"
              className="mt-1"
              value={props.customDateFrom}
              onChange={(e) => {
                props.setCustomDateFrom(e.target.value);
                props.onDateFilterChange();
              }}
            />
          </label>
          <label className="text-sm">
            Data personalizada — até
            <Input
              type="date"
              className="mt-1"
              value={props.customDateTo}
              onChange={(e) => {
                props.setCustomDateTo(e.target.value);
                props.onDateFilterChange();
              }}
            />
          </label>
        </div>
        <p className="text-xs text-slate-500">
          Com datas personalizadas preenchidas, estes intervalos têm prioridade
          sobre os atalhos abaixo (fuso horário Portugal).
        </p>
        <p className="mb-2 text-sm font-medium">Filtros rápidos</p>
        <div className="flex flex-wrap gap-2">
          {quickButtons.map((b) => (
            <Button
              key={b.id}
              variant={
                !customDatesActive && props.quick === b.id
                  ? "primary"
                  : "secondary"
              }
              className="min-h-10"
              onClick={() => {
                props.setCustomDateFrom("");
                props.setCustomDateTo("");
                props.setQuick(b.id);
                props.onDateFilterChange();
              }}
            >
              {b.label}
            </Button>
          ))}
          <Button variant="ghost" onClick={props.onClear}>
            Limpar filtros
          </Button>
        </div>
      </div>
    </div>
  );
}

function ColumnToggles({
  hiddenColumns,
  setHiddenColumns,
}: {
  hiddenColumns: string[];
  setHiddenColumns: (v: string[]) => void;
}) {
  return (
    <p className="text-xs text-slate-500">
      Colunas:{" "}
      {COLUMN_KEYS.map((col) => (
        <button
          key={col}
          type="button"
          className={`mr-2 underline ${hiddenColumns.includes(col) ? "text-slate-400" : "text-blue-600"}`}
          onClick={() =>
            setHiddenColumns(
              hiddenColumns.includes(col)
                ? hiddenColumns.filter((c) => c !== col)
                : [...hiddenColumns, col],
            )
          }
        >
          {COLUMN_LABELS[col]}
        </button>
      ))}
    </p>
  );
}

function formatOrderTotal(total: string, currency: string): string {
  const amount = Number.parseFloat(total);
  if (!Number.isFinite(amount)) {
    return `${total} ${currency}`.trim();
  }
  try {
    return new Intl.NumberFormat("pt-PT", {
      style: "currency",
      currency: currency || "EUR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${total} ${currency}`.trim();
  }
}

function formatOrderProductNamesTitle(lineItems: OrderLineItem[]): string {
  return formatOrderLineItemsText(lineItems).replace(/ \(×/g, " ×");
}

function OrderProductNamesInline({
  lineItems,
}: {
  lineItems: OrderLineItem[];
}) {
  return (
    <p
      className="max-w-[20rem] text-sm leading-snug text-slate-600 line-clamp-4 dark:text-slate-300"
      title={formatOrderProductNamesTitle(lineItems)}
    >
      {lineItems.map((li, index) => (
        <span key={li.id}>
          {index > 0 ? ", " : null}
          {li.name}
          {li.quantity > 1 ? (
            <span className="font-semibold text-red-600 dark:text-red-400">
              {` ×${li.quantity}`}
            </span>
          ) : null}
        </span>
      ))}
    </p>
  );
}

function PaginationBar({
  page,
  perPage,
  total,
  setPage,
  setPerPage,
}: {
  page: number;
  perPage: number;
  total: number;
  setPage: (n: number) => void;
  setPerPage: (n: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <label className="text-sm text-slate-600">
        Por página{" "}
        <select
          className="ml-1 rounded-lg border border-slate-200 px-2 py-1 dark:border-slate-700"
          value={perPage}
          onChange={(e) => {
            setPerPage(Number(e.target.value));
            setPage(1);
          }}
        >
          {[10, 25, 50, 100].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          Anterior
        </Button>
        <span className="text-sm text-slate-600">
          Página {page} / {totalPages}
        </span>
        <Button
          variant="secondary"
          disabled={page >= totalPages}
          onClick={() => setPage(page + 1)}
        >
          Seguinte
        </Button>
      </div>
    </div>
  );
}