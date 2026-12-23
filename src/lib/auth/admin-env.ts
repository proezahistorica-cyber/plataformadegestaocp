import { getServerEnv } from "@/lib/config/env";

/**
 * Hash Argon2 contém `$`; o carregador do Next.js expande esses caracteres.
 * Use ADMIN_PASSWORD_HASH_B64 (recomendado) ou ADMIN_PASSWORD_HASH só em plataformas que não expandam `$`.
 */
export function getAdminPasswordHash(): string | undefined {
  const b64 = process.env.ADMIN_PASSWORD_HASH_B64?.trim();
  if (b64) {
    try {
      const decoded = Buffer.from(b64, "base64").toString("utf8");
      if (decoded.startsWith("$argon2")) return decoded;
    } catch {
      return undefined;
    }
  }

  const plain = getServerEnv().ADMIN_PASSWORD_HASH?.trim();
  if (plain?.startsWith("$argon2")) return plain;
  return undefined;
}

export function isAdminPasswordHashConfigured(): boolean {
  return Boolean(getAdminPasswordHash());
}