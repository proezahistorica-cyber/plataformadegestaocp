import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, isFullSession } from "@/lib/auth/session";
import {
  buildOrdersExcelBuffer,
  exportOrdersFilename,
} from "@/lib/orders/export-excel";
import { listOrdersForExport } from "@/lib/orders/service";
import type { OrderSortField } from "@/types/orders";

const querySchema = z.object({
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

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }
  if (!isFullSession(session)) {
    return NextResponse.json(
      { error: "Conclua a configuração do 2FA antes de exportar." },
      { status: 403 },
    );
  }

  const url = new URL(request.url);
  const raw = Object.fromEntries(url.searchParams.entries());
  const parsed = querySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Parâmetros inválidos." }, { status: 400 });
  }

  const q = parsed.data;
  const orders = await listOrdersForExport({
    filters: {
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

  const buffer = await buildOrdersExcelBuffer(orders);
  const filename = exportOrdersFilename();

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}