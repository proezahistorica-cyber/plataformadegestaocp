import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getOrderDetail } from "@/lib/orders/service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { id } = await context.params;
  const order = await getOrderDetail(id);
  if (!order) {
    return NextResponse.json(
      { error: "Encomenda não encontrada." },
      { status: 404 },
    );
  }

  return NextResponse.json({ order });
}