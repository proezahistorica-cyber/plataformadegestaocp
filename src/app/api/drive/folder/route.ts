import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { findOrderFolders } from "@/lib/drive/client";

const schema = z.object({
  orderNumber: z.string().min(1).max(32),
});

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const orderNumber = new URL(request.url).searchParams.get("orderNumber");
  const parsed = schema.safeParse({ orderNumber });
  if (!parsed.success) {
    return NextResponse.json({ error: "Número de encomenda inválido." }, { status: 400 });
  }

  try {
    const result = await findOrderFolders(parsed.data.orderNumber);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Não foi possível consultar o Google Drive." },
      { status: 502 },
    );
  }
}