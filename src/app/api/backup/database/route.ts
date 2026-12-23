import { NextResponse } from "next/server";
import {
  backupFilename,
  buildFirestoreBackup,
} from "@/lib/backup/firestore-backup";
import { getSession, isFullSession } from "@/lib/auth/session";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }
  if (!isFullSession(session)) {
    return NextResponse.json(
      { error: "Conclua a configuração do 2FA antes de fazer backup." },
      { status: 403 },
    );
  }

  try {
    const { json, payload } = await buildFirestoreBackup();
    const filename = backupFilename(new Date(payload.exportedAt));

    if (payload.source === "demo") {
      return NextResponse.json(
        {
          error:
            "Firebase/Firestore não está configurado no servidor. Não há dados para exportar.",
        },
        { status: 503 },
      );
    }

    return new NextResponse(json, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[backup/database]", err);
    return NextResponse.json(
      { error: "Não foi possível gerar o backup." },
      { status: 500 },
    );
  }
}