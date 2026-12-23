import { readFileSync } from "node:fs";
import { verifyPassword } from "../src/lib/auth/password";
import { verifyAdminCredentials } from "../src/lib/auth/verify-credentials";

function loadEnvLocal(): Record<string, string> {
  const raw = readFileSync(".env.local", "utf8").replace(/^\uFEFF/, "");
  const out: Record<string, string> = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

async function main() {
  const env = loadEnvLocal();
  const pass = process.argv[2];

  console.log("ADMIN_USERNAME:", JSON.stringify(env.ADMIN_USERNAME));
  console.log("HASH prefix:", (env.ADMIN_PASSWORD_HASH ?? "").slice(0, 40));
  console.log("HASH length:", (env.ADMIN_PASSWORD_HASH ?? "").length);

  if (!env.ADMIN_PASSWORD_HASH?.startsWith("$argon2")) {
    console.error(
      "Hash inválido no ficheiro — use aspas em ADMIN_PASSWORD_HASH no .env.local",
    );
    process.exit(1);
  }

  if (pass) {
    const ok = await verifyPassword(pass, env.ADMIN_PASSWORD_HASH);
    console.log("verifyPassword:", ok);
  }

  process.env.ADMIN_USERNAME = env.ADMIN_USERNAME;
  process.env.ADMIN_PASSWORD_HASH = env.ADMIN_PASSWORD_HASH;
  process.env.AUTH_SECRET = env.AUTH_SECRET;
  process.env.CP_GESTAO_DEMO_MODE = env.CP_GESTAO_DEMO_MODE ?? "false";

  const { getServerEnv } = await import("../src/lib/config/env");
  (getServerEnv as { cached?: null }).cached = null;

  if (pass) {
    const ok2 = await verifyAdminCredentials(env.ADMIN_USERNAME!, pass);
    console.log("verifyAdminCredentials:", ok2);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});