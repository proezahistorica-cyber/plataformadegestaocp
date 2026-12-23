import { getServerEnv, isDemoMode } from "@/lib/config/env";

/** 2FA obrigatório para sessão completa (exceto modo demonstração). */
export function isTwoFactorMandatory(): boolean {
  if (isDemoMode()) return false;
  return getServerEnv().CP_GESTAO_REQUIRE_2FA;
}

export const MFA_SETUP_ALLOWED_PREFIXES = [
  "/conta",
  "/api/auth/me",
  "/api/auth/logout",
  "/api/auth/2fa/status",
  "/api/auth/2fa/setup",
  "/api/auth/2fa/confirm",
] as const;

export function isPathAllowedDuringMfaSetup(pathname: string): boolean {
  return MFA_SETUP_ALLOWED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}