import { formatInTimeZone, fromZonedTime, toDate } from "date-fns-tz";
import {
  endOfDay,
  endOfMonth,
  startOfDay,
  startOfMonth,
  subDays,
} from "date-fns";
import type { Order, OrderFilters, OrderSort } from "@/types/orders";

const TZ = "Europe/Lisbon";

export function parseQuickDateFilter(
  preset:
    | "today"
    | "yesterday"
    | "last7"
    | "last30"
    | "thisMonth"
    | "all"
    | undefined,
): Pick<OrderFilters, "dateFrom" | "dateTo"> {
  const now = new Date();
  if (!preset || preset === "all") return {};
  if (preset === "today") {
    return {
      dateFrom: startOfDay(now).toISOString(),
      dateTo: endOfDay(now).toISOString(),
    };
  }
  if (preset === "yesterday") {
    const y = subDays(now, 1);
    return {
      dateFrom: startOfDay(y).toISOString(),
      dateTo: endOfDay(y).toISOString(),
    };
  }
  if (preset === "last7") {
    return {
      dateFrom: startOfDay(subDays(now, 6)).toISOString(),
      dateTo: endOfDay(now).toISOString(),
    };
  }
  if (preset === "last30") {
    return {
      dateFrom: startOfDay(subDays(now, 29)).toISOString(),
      dateTo: endOfDay(now).toISOString(),
    };
  }
  return {
    dateFrom: startOfMonth(now).toISOString(),
    dateTo: endOfMonth(now).toISOString(),
  };
}

const DATE_INPUT = /^\d{4}-\d{2}-\d{2}$/;

function calendarDayStartIso(yyyyMmDd: string): string {
  return fromZonedTime(`${yyyyMmDd}T00:00:00.000`, TZ).toISOString();
}

function calendarDayEndIso(yyyyMmDd: string): string {
  return fromZonedTime(`${yyyyMmDd}T23:59:59.999`, TZ).toISOString();
}

export function parseCustomDateFilter(
  from: string,
  to: string,
): Pick<OrderFilters, "dateFrom" | "dateTo"> {
  const result: Pick<OrderFilters, "dateFrom" | "dateTo"> = {};
  const fromTrim = from.trim();
  const toTrim = to.trim();
  if (fromTrim && DATE_INPUT.test(fromTrim)) {
    result.dateFrom = calendarDayStartIso(fromTrim);
  }
  if (toTrim && DATE_INPUT.test(toTrim)) {
    result.dateTo = calendarDayEndIso(toTrim);
  }
  return result;
}

export function resolveOrderDateFilters(
  preset: Parameters<typeof parseQuickDateFilter>[0],
  customFrom: string,
  customTo: string,
): Pick<OrderFilters, "dateFrom" | "dateTo"> {
  if (customFrom.trim() || customTo.trim()) {
    return parseCustomDateFilter(customFrom, customTo);
  }
  return parseQuickDateFilter(preset);
}

export function formatOrderDate(iso: string): string {
  return formatInTimeZone(toDate(iso), TZ, "dd/MM/yyyy HH:mm");
}

export function applyOrderFilters(
  orders: Order[],
  filters: OrderFilters,
): Order[] {
  let result = [...orders];

  if (filters.orderNumber?.trim()) {
    const n = filters.orderNumber.trim();
    result = result.filter((o) => o.number.includes(n));
  }

  if (filters.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    result = result.filter((o) => {
      const customer = `${o.customer.firstName} ${o.customer.lastName}`.toLowerCase();
      const products = o.lineItems.map((l) => l.name.toLowerCase()).join(" ");
      return (
        o.number.toLowerCase().includes(q) ||
        customer.includes(q) ||
        (o.customer.email ?? "").toLowerCase().includes(q) ||
        (o.customer.phone ?? "").toLowerCase().includes(q) ||
        (o.customer.shippingAddress ?? "").toLowerCase().includes(q) ||
        products.includes(q) ||
        o.statusLabel.toLowerCase().includes(q)
      );
    });
  }

  if (filters.customer?.trim()) {
    const c = filters.customer.trim().toLowerCase();
    result = result.filter((o) =>
      [
        o.customer.firstName,
        o.customer.lastName,
        o.customer.email,
        o.customer.phone,
        o.customer.shippingAddress,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(c),
    );
  }

  if (filters.status) {
    result = result.filter(
      (o) => o.status.toLowerCase() === filters.status!.toLowerCase(),
    );
  }

  if (filters.product?.trim()) {
    const p = filters.product.trim().toLowerCase();
    result = result.filter((o) =>
      o.lineItems.some((l) => l.name.toLowerCase().includes(p)),
    );
  }

  if (filters.dateFrom) {
    const from = new Date(filters.dateFrom).getTime();
    result = result.filter(
      (o) => new Date(o.dateCreated).getTime() >= from,
    );
  }

  if (filters.dateTo) {
    const to = new Date(filters.dateTo).getTime();
    result = result.filter((o) => new Date(o.dateCreated).getTime() <= to);
  }

  if (filters.minQuantity != null) {
    result = result.filter((o) =>
      o.lineItems.some((l) => l.quantity >= filters.minQuantity!),
    );
  }

  if (filters.hasPersonalization === true) {
    result = result.filter((o) => o.hasPersonalization);
  } else if (filters.hasPersonalization === false) {
    result = result.filter((o) => !o.hasPersonalization);
  }

  if (filters.hasDriveFolder === true) {
    result = result.filter((o) => o.hasDriveFolder === true);
  } else if (filters.hasDriveFolder === false) {
    result = result.filter((o) => o.hasDriveFolder === false);
  }

  return result;
}

export function sortOrders(orders: Order[], sort: OrderSort): Order[] {
  const dir = sort.direction === "asc" ? 1 : -1;
  return [...orders].sort((a, b) => {
    switch (sort.field) {
      case "number":
        return (
          dir *
          (Number(a.number.replace(/\D/g, "")) -
            Number(b.number.replace(/\D/g, "")))
        );
      case "dateCreated":
        return (
          dir *
          (new Date(a.dateCreated).getTime() -
            new Date(b.dateCreated).getTime())
        );
      case "customer": {
        const ca = `${a.customer.lastName} ${a.customer.firstName}`;
        const cb = `${b.customer.lastName} ${b.customer.firstName}`;
        return dir * ca.localeCompare(cb, "pt");
      }
      case "status":
        return dir * a.statusLabel.localeCompare(b.statusLabel, "pt");
      case "quantity": {
        const qa = a.lineItems.reduce((s, l) => s + l.quantity, 0);
        const qb = b.lineItems.reduce((s, l) => s + l.quantity, 0);
        return dir * (qa - qb);
      }
      default:
        return 0;
    }
  });
}

export function paginateOrders<T>(
  items: T[],
  page: number,
  perPage: number,
): { items: T[]; total: number; totalPages: number } {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * perPage;
  return {
    items: items.slice(start, start + perPage),
    total,
    totalPages,
  };
}