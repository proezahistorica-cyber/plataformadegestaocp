import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { hashPassword } from "../src/lib/auth/password";

const username = "admin";

async function main() {
  const password = randomBytes(16).toString("base64url");
  const secret = randomBytes(32).toString("base64url");
  const passwordHash = await hashPassword(password);
  const passwordHashB64 = Buffer.from(passwordHash, "utf8").toString("base64");

  const content = `# Credenciais — hash em Base64 (evita corrupção do $ no Next.js)
CP_GESTAO_DEMO_MODE=false
ADMIN_USERNAME=${username}
ADMIN_PASSWORD_HASH_B64=${passwordHashB64}
AUTH_SECRET=${secret}
`;

  const envPath = join(process.cwd(), ".env.local");
  writeFileSync(envPath, content, "utf8");

  console.log("Ficheiro .env.local atualizado.");
  console.log(`Utilizador: ${username}`);
  console.log(`Palavra-passe temporária: ${password}`);
  console.log("Reinicie npm run dev após alterar o .env.local.");
  console.log("Nova palavra-passe: npm run hash-password (usa ADMIN_PASSWORD_HASH_B64).");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});