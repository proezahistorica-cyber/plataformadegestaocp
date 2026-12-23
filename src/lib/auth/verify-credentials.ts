import { getServerEnv, isAuthConfigured } from "@/lib/config/env";
import { getAdminPasswordHash } from "@/lib/auth/admin-env";
import { verifyPassword } from "@/lib/auth/password";
import { timingSafeEqualStrings } from "@/lib/auth/secure-compare";

/**
 * Valida administrador a partir de variáveis de ambiente (sem base de dados).
 * Sempre verifica o hash da palavra-passe, mesmo se o utilizador estiver errado.
 */
export async function verifyAdminCredentials(
  username: string,
  password: string,
): Promise<boolean> {
  if (!isAuthConfigured()) return false;

  const env = getServerEnv();
  const hash = getAdminPasswordHash();
  if (!hash) return false;
  const expectedUser = env.ADMIN_USERNAME!;

  const passwordOk = await verifyPassword(password, hash);
  const usernameOk = timingSafeEqualStrings(username, expectedUser);

  return usernameOk && passwordOk;
}