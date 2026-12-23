import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { listOrders } from "@/lib/orders/service";
import type { OrderSortField } from "@/types/orders";

const querySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  perPage: z.coerce.number().int().min(5).max(100).default(25),
  search: z.string().optional(),
  status: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  customer: z.string().optional(),
  product: z.string().optional(),
  orderNumber: z.string().optional(),
  minQuantity: z.coerce.number().optional(),
  hasPersonalization: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "true")),
  hasDriveFolder: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "true")),
  sortField: z
    .enum(["number", "dateCreated", "customer", "status", "quantity"])
    .default("dateCreated"),
  sortDir: z.enum(["asc", "desc"]).default("desc"),
});

async function requireAuth() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }
  return null;
}

export async function GET(request: Request) {
  const denied = await requireAuth();
  if (denied) return denied;

  const url = new URL(request.url);
  const raw = Object.fromEntries(url.searchParams.entries());
  const parsed = querySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Parâmetros inválidos." }, { status: 400 });
  }

  const q = parsed.data;
  const result = await listOrders({
    page: q.page,
    perPage: q.perPage,
    filters: {
      search: q.search,
      status: q.status,
      dateFrom: q.dateFrom,
      dateTo: q.dateTo,
      customer: q.customer,
      product: q.product,
      orderNumber: q.orderNumber,
      minQuantity: q.minQuantity,
      hasPersonalization: q.hasPersonalization,
      hasDriveFolder: q.hasDriveFolder,
    },
    sort: {
      field: q.sortField as OrderSortField,
      direction: q.sortDir,
    },
  });

  return NextResponse.json(result);
}