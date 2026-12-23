export const SESSION_ISSUER = "cp-gestao";
export const SESSION_AUDIENCE = "cp-gestao-app";

export function getAuthSecret(): string {
  const fromEnv = process.env.AUTH_SECRET;
  if (fromEnv && fromEnv.length >= 32) return fromEnv;

  throw new Error("AUTH_SECRET em falta ou demasiado curto (mín. 32 caracteres).");
}

export function getAuthSecretKey(): Uint8Array {
  return new TextEncoder().encode(getAuthSecret());
}

export function canIssueSessions(): boolean {
  try {
    getAuthSecret();
    return true;
  } catch {
    return false;
  }
}