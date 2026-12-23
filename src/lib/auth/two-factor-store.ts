import { isDemoMode, isFirebaseMaqueteConfigured } from "@/lib/config/env";
import { getMaqueteFirestore } from "@/lib/firebase/admin";
import { decryptTotpSecret, encryptTotpSecret } from "@/lib/auth/totp-crypto";
import {
  createTotpSecret,
  verifyTotpToken,
} from "@/lib/auth/totp";

const CONFIG_COLLECTION = "cpGestaoConfig";
const CONFIG_DOC_ID = "twoFactorAuth";

interface TwoFactorDoc {
  enabled?: boolean;
  secretEnc?: string | null;
  pendingSecretEnc?: string | null;
  enabledAt?: string | null;
}

let demoState: TwoFactorDoc = {
  enabled: false,
  secretEnc: null,
  pendingSecretEnc: null,
};

async function readDoc(): Promise<TwoFactorDoc> {
  if (isDemoMode() || !isFirebaseMaqueteConfigured()) {
    return { ...demoState };
  }
  const db = getMaqueteFirestore();
  const snap = await db.collection(CONFIG_COLLECTION).doc(CONFIG_DOC_ID).get();
  if (!snap.exists) return {};
  return snap.data() as TwoFactorDoc;
}

async function writeDoc(data: Partial<TwoFactorDoc>): Promise<void> {
  if (isDemoMode() || !isFirebaseMaqueteConfigured()) {
    demoState = { ...demoState, ...data };
    return;
  }
  const db = getMaqueteFirestore();
  await db
    .collection(CONFIG_COLLECTION)
    .doc(CONFIG_DOC_ID)
    .set(data, { merge: true });
}

function secretFromEnc(enc: string | null | undefined): string | null {
  if (!enc) return null;
  return decryptTotpSecret(enc);
}

export async function getTwoFactorPublicStatus(): Promise<{
  enabled: boolean;
  pendingSetup: boolean;
  storageAvailable: boolean;
}> {
  const storageAvailable = isDemoMode() || isFirebaseMaqueteConfigured();
  const doc = await readDoc();
  return {
    enabled: Boolean(doc.enabled && doc.secretEnc),
    pendingSetup: Boolean(doc.pendingSecretEnc && !doc.enabled),
    storageAvailable,
  };
}

export async function isTwoFactorRequiredForLogin(): Promise<boolean> {
  const doc = await readDoc();
  return Boolean(doc.enabled && doc.secretEnc);
}

export async function getActiveTotpSecret(): Promise<string | null> {
  const doc = await readDoc();
  if (!doc.enabled || !doc.secretEnc) return null;
  return secretFromEnc(doc.secretEnc);
}

export async function beginTwoFactorSetup(): Promise<{ secret: string }> {
  if (!isDemoMode() && !isFirebaseMaqueteConfigured()) {
    throw new Error("FIREBASE_NOT_CONFIGURED");
  }
  const secret = createTotpSecret();
  const pendingSecretEnc = encryptTotpSecret(secret);
  await writeDoc({
    pendingSecretEnc,
    enabled: false,
    secretEnc: null,
    enabledAt: null,
  });
  return { secret };
}

export async function getPendingTotpSecret(): Promise<string | null> {
  const doc = await readDoc();
  return secretFromEnc(doc.pendingSecretEnc);
}

export async function confirmTwoFactorSetup(code: string): Promise<void> {
  const doc = await readDoc();
  const pending = secretFromEnc(doc.pendingSecretEnc);
  if (!pending) throw new Error("NO_PENDING_SETUP");
  if (!(await verifyTotpToken(pending, code))) throw new Error("INVALID_CODE");
  await writeDoc({
    enabled: true,
    secretEnc: doc.pendingSecretEnc,
    pendingSecretEnc: null,
    enabledAt: new Date().toISOString(),
  });
}

export async function verifyActiveTwoFactorCode(code: string): Promise<boolean> {
  const secret = await getActiveTotpSecret();
  if (!secret) return false;
  return verifyTotpToken(secret, code);
}

export async function disableTwoFactor(code: string): Promise<void> {
  const doc = await readDoc();
  if (!doc.enabled || !doc.secretEnc) throw new Error("NOT_ENABLED");
  if (!(await verifyActiveTwoFactorCode(code))) throw new Error("INVALID_CODE");
  await writeDoc({
    enabled: false,
    secretEnc: null,
    pendingSecretEnc: null,
    enabledAt: null,
  });
}

export async function cancelPendingTwoFactorSetup(): Promise<void> {
  await writeDoc({ pendingSecretEnc: null });
}