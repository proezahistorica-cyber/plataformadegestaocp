import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { findOrderFolders } from "@/lib/drive/client";
import { isDriveConfigured, isDemoMode } from "@/lib/config/env";

const schema = z.object({
  orderNumber: z.string().min(1).max(32),
});

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  if (!isDriveConfigured() && !isDemoMode()) {
    return NextResponse.json(
      { ok: false, message: "Google Drive não configurado no servidor." },
      { status: 503 },
    );
  }

  let body: z.infer<typeof schema>;
  try {
    body = schema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  const result = await findOrderFolders(body.orderNumber);
  const { match } = result;

  if (match.type === "none") {
    return NextResponse.json({
      ok: true,
      found: false,
      message: "Nenhuma pasta encontrada para este número de encomenda.",
    });
  }

  if (match.type === "duplicate") {
    return NextResponse.json({
      ok: true,
      found: true,
      duplicate: true,
      folders: match.folders,
      message: "Foram encontradas várias pastas com o mesmo número.",
    });
  }

  return NextResponse.json({
    ok: true,
    found: true,
    folder: match.folders[0],
    fileCounts: result.fileCounts,
    permissions: isDemoMode() ? "demo-readonly" : "readonly-service-account",
    message: "Pasta encontrada.",
  });
}