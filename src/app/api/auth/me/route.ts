import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getConnectionSummary, isSetupComplete } from "@/lib/setup/status";
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  return NextResponse.json({
    authenticated: true,
    username: session.sub,
    mfa: session.mfa,
    setupComplete: isSetupComplete(),
    connections: getConnectionSummary(),
  });
}