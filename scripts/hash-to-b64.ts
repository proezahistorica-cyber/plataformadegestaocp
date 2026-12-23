import { readFileSync } from "node:fs";
import { hashPassword } from "../src/lib/auth/password";

function parseEnvLocal(): Record<string, string> {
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
  const pass = process.argv[2];
  if (pass) {
    const hash = await hashPassword(pass);
    console.log("ADMIN_PASSWORD_HASH_B64=" + Buffer.from(hash, "utf8").toString("base64"));
    return;
  }
  const env = parseEnvLocal();
  const hash = env.ADMIN_PASSWORD_HASH;
  if (!hash?.startsWith("$argon2")) {
    console.error("Hash Argon2 em falta no .env.local");
    process.exit(1);
  }
  console.log(Buffer.from(hash, "utf8").toString("base64"));
}

main();