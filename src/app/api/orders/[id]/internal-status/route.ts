import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { isAllowedInternalOrderStatus } from "@/lib/order-internal-status/options";
import { setInternalOrderStatus } from "@/lib/order-internal-status/status";
import type { InternalOrderStatus } from "@/types/orders";
import { InternalOrderStoreUnavailableError } from "@/lib/order-internal-status/store";

const schema = z.object({
  status: z.string().min(1).max(64),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json(
      { error: "Número de encomenda inválido." },
      { status: 400 },
    );
  }

  let body: z.infer<typeof schema>;
  try {
    body = schema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  if (!(await isAllowedInternalOrderStatus(body.status))) {
    return NextResponse.json(
      { error: "Estado interno inválido." },
      { status: 400 },
    );
  }

  try {
    const status = await setInternalOrderStatus(
      id,
      body.status as InternalOrderStatus,
      session.sub,
    );
    return NextResponse.json({ orderNumber: id, status });
  } catch (err) {
    if (err instanceof InternalOrderStoreUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    throw err;
  }
}