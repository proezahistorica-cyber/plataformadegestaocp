import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { listFolderFiles, loadTextContent } from "@/lib/drive/client";

const schema = z.object({
  folderId: z.string().min(1).max(256),
});

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const folderId = new URL(request.url).searchParams.get("folderId");
  const parsed = schema.safeParse({ folderId });
  if (!parsed.success) {
    return NextResponse.json({ error: "Pasta inválida." }, { status: 400 });
  }

  try {
    const files = await listFolderFiles(parsed.data.folderId, 0);
    const withText = await Promise.all(
      files.map(async (f) => {
        if (f.kind === "text" || f.kind === "document") {
          try {
            const textContent = await loadTextContent(f);
            return { ...f, textContent };
          } catch {
            return f;
          }
        }
        return f;
      }),
    );
    return NextResponse.json({
      files: withText,
      fetchedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { error: "Não foi possível listar ficheiros." },
      { status: 502 },
    );
  }
}