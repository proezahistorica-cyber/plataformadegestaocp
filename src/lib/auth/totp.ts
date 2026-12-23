import { generateSecret, generateURI, verify } from "otplib";

const ISSUER = "CP Gestão";

export function createTotpSecret(): string {
  return generateSecret();
}

export function buildTotpAuthUri(username: string, secret: string): string {
  return generateURI({
    issuer: ISSUER,
    label: username,
    secret,
  });
}

export async function verifyTotpToken(
  secret: string,
  token: string,
): Promise<boolean> {
  const normalized = token.replace(/\s/g, "");
  if (!/^\d{6,8}$/.test(normalized)) return false;
  try {
    const result = await verify({ secret, token: normalized });
    return result.valid === true;
  } catch {
    return false;
  }
}