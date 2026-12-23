#!/usr/bin/env npx tsx
import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { hashPassword } from "../src/lib/auth/password";

async function main() {
  const rl = readline.createInterface({ input, output });
  const password = await rl.question(
    "Introduza a palavra-passe do administrador: ",
  );
  rl.close();
  if (!password || password.length < 12) {
    console.error(
      "Use uma palavra-passe com pelo menos 12 caracteres para produção.",
    );
    process.exit(1);
  }
  const hash = await hashPassword(password);
  const b64 = Buffer.from(hash, "utf8").toString("base64");
  console.log("\nAdicione às variáveis de ambiente:\n");
  console.log(`ADMIN_PASSWORD_HASH_B64=${b64}\n`);
  console.log(
    "(Não use ADMIN_PASSWORD_HASH em texto simples no .env — o Next.js corrompe os caracteres $.)",
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});