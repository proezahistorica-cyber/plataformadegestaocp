import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { isMaqueteStatus } from "@/lib/maquete/status-options";
import {
  MaqueteStoreUnavailableError,
  setMaqueteStatus,
} from "@/lib/maquete/status";

const schema = z.object({
  status: z.string().min(1).max(32),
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

  if (!isMaqueteStatus(body.status)) {
    return NextResponse.json(
      { error: "Estado da maquete inválido." },
      { status: 400 },
    );
  }

  try {
    const status = await setMaqueteStatus(id, body.status, session.sub);
    return NextResponse.json({ orderNumber: id, status });
  } catch (err) {
    if (err instanceof MaqueteStoreUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    throw err;
  }
}
