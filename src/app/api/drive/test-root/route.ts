import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { testDriveRootAccess } from "@/lib/drive/client";

export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const result = await testDriveRootAccess();
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}