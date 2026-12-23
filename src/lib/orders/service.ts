import { isDemoMode } from "@/lib/config/env";
import { DEMO_ORDERS } from "@/lib/demo/data";
import {
  applyOrderFilters,
  paginateOrders,
  sortOrders,
} from "@/lib/orders/filter-sort";
import {
  fetchOrderById,
  fetchOrderByNumber,
  fetchOrdersPage,
} from "@/lib/woocommerce/client";
import { enrichOrdersWithDriveData } from "@/lib/drive/client";
import { applyDriveEnrichmentToOrder } from "@/lib/orders/personalization";
import { getMaqueteStatus, getMaqueteStatuses } from "@/lib/maquete/status";
import {
  getInternalOrderStatus,
  getInternalOrderStatuses,
} from "@/lib/order-internal-status/status";

import type {
  Order,
  OrderFilters,
  OrderListMeta,
  OrderSort,
} from "@/types/orders";

export async function listOrders(params: {
  page: number;
  perPage: number;
  filters: OrderFilters;
  sort: OrderSort;
}): Promise<{ orders: Order[]; meta: OrderListMeta }> {
  const lastUpdatedAt = new Date().toISOString();

  if (isDemoMode()) {
    const driveFilters = {
      hasPersonalization: params.filters.hasPersonalization,
      hasDriveFolder: params.filters.hasDriveFolder,
    };
    const baseFilters = { ...params.filters };
    delete baseFilters.hasPersonalization;
    delete baseFilters.hasDriveFolder;

    let filtered = applyOrderFilters(DEMO_ORDERS, baseFilters);
    filtered = sortOrders(filtered, params.sort);
    filtered = await withMaqueteThumbnails(filtered);
    filtered = applyOrderFilters(filtered, driveFilters);
    const page = paginateOrders(filtered, params.page, params.perPage);
    return {
      orders: page.items,
      meta: {
        page: params.page,
        perPage: params.perPage,
        total: page.total,
        totalPages: page.totalPages,
        lastUpdatedAt,
        source: "demo",
      },
    };
  }

  const wc = await fetchOrdersPage({
    page: params.page,
    perPage: params.perPage,
    status: params.filters.status,
    search: params.filters.search ?? params.filters.orderNumber,
    after: params.filters.dateFrom,
    before: params.filters.dateTo,
  });

  const driveFilters = {
    hasPersonalization: params.filters.hasPersonalization,
    hasDriveFolder: params.filters.hasDriveFolder,
  };
  const localFilters = {
    customer: params.filters.customer,
    product: params.filters.product,
    minQuantity: params.filters.minQuantity,
  };

  let orders = wc.orders;
  if (
    localFilters.customer ||
    localFilters.product ||
    localFilters.minQuantity != null
  ) {
    orders = applyOrderFilters(orders, localFilters);
  }
  orders = sortOrders(orders, params.sort);
  orders = await withMaqueteThumbnails(orders);
  if (
    driveFilters.hasPersonalization != null ||
    driveFilters.hasDriveFolder != null
  ) {
    orders = applyOrderFilters(orders, driveFilters);
  }

  return {
    orders,
    meta: {
      page: params.page,
      perPage: params.perPage,
      total: wc.total,
      totalPages: wc.totalPages,
      isPartialTotals: false,
      lastUpdatedAt,
      source: "woocommerce",
    },
  };
}

async function withMaqueteThumbnails(orders: Order[]): Promise<Order[]> {
  const numbers = orders.map((order) => order.number);
  let driveData: Awaited<ReturnType<typeof enrichOrdersWithDriveData>> = {};
  try {
    driveData = await enrichOrdersWithDriveData(numbers);
  } catch {
    for (const n of numbers) {
      driveData[n] = {
        maqueteImageId: null,
        hasDriveFolder: false,
        hasDriveFiles: false,
      };
    }
  }

  return withStoredMaqueteStatuses(
    orders.map((order) =>
      applyDriveEnrichmentToOrder(order, driveData[order.number]),
    ),
  );
}

async function withStoredMaqueteStatuses(orders: Order[]): Promise<Order[]> {
  const numbers = orders.map((order) => order.number);
  const [maqueteStatuses, internalStatuses] = await Promise.all([
    getMaqueteStatuses(numbers),
    getInternalOrderStatuses(numbers),
  ]);
  return orders.map((order) => ({
    ...order,
    maqueteStatus: maqueteStatuses[order.number],
    internalOrderStatus: internalStatuses[order.number],
  }));
}

const EXPORT_MAX_ORDERS = 2500;
const EXPORT_PAGE_SIZE = 100;

export async function listOrdersForExport(params: {
  filters: OrderFilters;
  sort: OrderSort;
}): Promise<Order[]> {
  if (isDemoMode()) {
    const driveFilters = {
      hasPersonalization: params.filters.hasPersonalization,
      hasDriveFolder: params.filters.hasDriveFolder,
    };
    const baseFilters = { ...params.filters };
    delete baseFilters.hasPersonalization;
    delete baseFilters.hasDriveFolder;

    let filtered = applyOrderFilters(DEMO_ORDERS, baseFilters);
    filtered = sortOrders(filtered, params.sort);
    filtered = await withMaqueteThumbnails(filtered);
    filtered = applyOrderFilters(filtered, driveFilters);
    return filtered.slice(0, EXPORT_MAX_ORDERS);
  }

  const driveFilters = {
    hasPersonalization: params.filters.hasPersonalization,
    hasDriveFolder: params.filters.hasDriveFolder,
  };
  const localFilters = {
    customer: params.filters.customer,
    product: params.filters.product,
    minQuantity: params.filters.minQuantity,
  };

  const collected: Order[] = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages && collected.length < EXPORT_MAX_ORDERS) {
    const wc = await fetchOrdersPage({
      page,
      perPage: EXPORT_PAGE_SIZE,
      status: params.filters.status,
      search: params.filters.search ?? params.filters.orderNumber,
      after: params.filters.dateFrom,
      before: params.filters.dateTo,
    });
    totalPages = wc.totalPages;
    collected.push(...wc.orders);
    page += 1;
  }

  let orders = collected.slice(0, EXPORT_MAX_ORDERS);
  if (
    localFilters.customer ||
    localFilters.product ||
    localFilters.minQuantity != null
  ) {
    orders = applyOrderFilters(orders, localFilters);
  }
  orders = sortOrders(orders, params.sort);
  orders = await withMaqueteThumbnails(orders);
  if (
    driveFilters.hasPersonalization != null ||
    driveFilters.hasDriveFolder != null
  ) {
    orders = applyOrderFilters(orders, driveFilters);
  }

  return orders;
}

export async function getOrderDetail(
  idOrNumber: string,
): Promise<Order | null> {
  if (isDemoMode()) {
    const byNumber = DEMO_ORDERS.find(
      (o) => o.number === idOrNumber || String(o.id) === idOrNumber,
    );
    return byNumber ? withOrderMaqueteStatus(byNumber) : null;
  }

  if (/^\d+$/.test(idOrNumber)) {
    const byId = await fetchOrderById(Number(idOrNumber));
    if (byId) return withOrderMaqueteStatus(byId);
  }
  const byNumber = await fetchOrderByNumber(idOrNumber);
  return byNumber ? withOrderMaqueteStatus(byNumber) : null;
}

async function withOrderMaqueteStatus(order: Order): Promise<Order> {
  const [maqueteStatus, internalOrderStatus, driveData] = await Promise.all([
    getMaqueteStatus(order.number),
    getInternalOrderStatus(order.number),
    enrichOrdersWithDriveData([order.number]),
  ]);
  return applyDriveEnrichmentToOrder(
    {
      ...order,
      maqueteStatus,
      internalOrderStatus,
    },
    driveData[order.number],
  );
}
