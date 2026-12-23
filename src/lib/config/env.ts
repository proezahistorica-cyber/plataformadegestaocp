import { z } from "zod";
import {
  buildFirebaseServiceAccount,
  isFirebaseServiceAccountValid,
} from "@/lib/firebase/credentials";

const serverSchema = z.object({
  ADMIN_USERNAME: z.string().min(1).optional(),
  ADMIN_PASSWORD_HASH: z.string().min(1).optional(),
  ADMIN_PASSWORD_HASH_B64: z.string().min(1).optional(),
  AUTH_SECRET: z.string().min(32).optional(),
  WOOCOMMERCE_URL: z.string().url().optional(),
  WOOCOMMERCE_CONSUMER_KEY: z.string().min(1).optional(),
  WOOCOMMERCE_CONSUMER_SECRET: z.string().min(1).optional(),
  WOOCOMMERCE_WEBHOOK_SECRET: z.string().min(1).optional(),
  GOOGLE_DRIVE_ROOT_FOLDER_ID: z.string().min(1).optional(),
  GOOGLE_SERVICE_ACCOUNT_CREDENTIALS: z.string().min(1).optional(),
  CP_GESTAO_DEMO_MODE: z
    .enum(["true", "false", "1", "0"])
    .optional()
    .transform((v) => v === "true" || v === "1"),
  CP_GESTAO_REQUIRE_2FA: z
    .enum(["true", "false", "1", "0"])
    .optional()
    .transform((v) => {
      if (v === undefined) return true;
      return v === "true" || v === "1";
    }),
  SESSION_MAX_AGE_SECONDS: z.coerce.number().int().positive().default(28800),
  POLLING_INTERVAL_MS: z.coerce.number().int().positive().default(30000),
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
  FIREBASE_SERVICE_ACCOUNT_CREDENTIALS: z.string().min(1).optional(),
  FIREBASE_PROJECT_ID: z.string().min(1).optional(),
  FIREBASE_CLIENT_EMAIL: z.string().email().optional(),
  FIREBASE_PRIVATE_KEY: z.string().min(1).optional(),
});

export type ServerEnv = z.infer<typeof serverSchema>;

let cached: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (!cached) {
    cached = serverSchema.parse(process.env);
  }
  return cached;
}

export function isDemoMode(): boolean {
  return getServerEnv().CP_GESTAO_DEMO_MODE === true;
}

function hasValidAdminPasswordHash(): boolean {
  const b64 = process.env.ADMIN_PASSWORD_HASH_B64?.trim();
  if (b64) {
    try {
      return Buffer.from(b64, "base64")
        .toString("utf8")
        .startsWith("$argon2");
    } catch {
      return false;
    }
  }
  const plain = getServerEnv().ADMIN_PASSWORD_HASH?.trim();
  return Boolean(plain?.startsWith("$argon2"));
}

export function isAuthConfigured(): boolean {
  const e = getServerEnv();
  return Boolean(e.ADMIN_USERNAME && hasValidAdminPasswordHash() && e.AUTH_SECRET);
}

export function isWooCommerceConfigured(): boolean {
  const e = getServerEnv();
  return Boolean(
    e.WOOCOMMERCE_URL &&
      e.WOOCOMMERCE_CONSUMER_KEY &&
      e.WOOCOMMERCE_CONSUMER_SECRET,
  );
}

export function isDriveConfigured(): boolean {
  const e = getServerEnv();
  return Boolean(
    e.GOOGLE_DRIVE_ROOT_FOLDER_ID && e.GOOGLE_SERVICE_ACCOUNT_CREDENTIALS,
  );
}

export function isWebhookConfigured(): boolean {
  return Boolean(getServerEnv().WOOCOMMERCE_WEBHOOK_SECRET);
}

export function hasRealtimeBroadcast(): boolean {
  const e = getServerEnv();
  return Boolean(e.UPSTASH_REDIS_REST_URL && e.UPSTASH_REDIS_REST_TOKEN);
}

export function isFirebaseMaqueteConfigured(): boolean {
  return isFirebaseServiceAccountValid(
    buildFirebaseServiceAccount(getServerEnv()),
  );
}