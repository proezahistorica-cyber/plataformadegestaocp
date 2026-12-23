import { NextResponse } from "next/server";
import { isAuthConfigured } from "@/lib/config/env";

/** Público: metadados de login sem segredos. */
export async function GET() {
  return NextResponse.json({
    authConfigured: isAuthConfigured(),
    storage: "none",
    method: "env-credentials-jwt-cookie",
  });
}