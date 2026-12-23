import type { ServiceAccount } from "firebase-admin/app";

export type FirebaseCredentialEnv = {
  FIREBASE_SERVICE_ACCOUNT_CREDENTIALS?: string;
  FIREBASE_PROJECT_ID?: string;
  FIREBASE_CLIENT_EMAIL?: string;
  FIREBASE_PRIVATE_KEY?: string;
};

export function buildFirebaseServiceAccount(
  env: FirebaseCredentialEnv,
): ServiceAccount | null {
  const json = env.FIREBASE_SERVICE_ACCOUNT_CREDENTIALS?.trim();
  if (json) {
    try {
      return JSON.parse(json) as ServiceAccount;
    } catch {
      return null;
    }
  }

  const projectId = env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKeyRaw = env.FIREBASE_PRIVATE_KEY?.trim();
  if (!projectId || !clientEmail || !privateKeyRaw) {
    return null;
  }

  return {
    projectId,
    clientEmail,
    privateKey: privateKeyRaw.replace(/\\n/g, "\n"),
  };
}

export function isFirebaseServiceAccountValid(
  account: ServiceAccount | null,
): account is ServiceAccount {
  if (!account) return false;
  const projectId =
    "projectId" in account && account.projectId
      ? account.projectId
      : (account as { project_id?: string }).project_id;
  const clientEmail =
    "clientEmail" in account && account.clientEmail
      ? account.clientEmail
      : (account as { client_email?: string }).client_email;
  const privateKey =
    "privateKey" in account && account.privateKey
      ? account.privateKey
      : (account as { private_key?: string }).private_key;
  return Boolean(projectId && clientEmail && privateKey);
}