import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getWebhookDiagnostics } from "@/lib/realtime/events";
import {
  getConnectionSummary,
  getSetupSteps,
  isSetupComplete,
} from "@/lib/setup/status";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  return NextResponse.json({
    steps: getSetupSteps(),
    complete: isSetupComplete(),
    connections: getConnectionSummary(),
    webhooks: getWebhookDiagnostics(),
    realtime: {
      sseAvailable: true,
      note:
        "As notificações SSE funcionam por instância serverless. Em produção com várias instâncias, configure Upstash ou utilize o polling de recuperação.",
    },
  });
}