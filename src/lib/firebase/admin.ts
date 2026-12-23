import { cert, getApps, initializeApp, type ServiceAccount } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import {
  getServerEnv,
  isFirebaseMaqueteConfigured,
} from "@/lib/config/env";
import {
  buildFirebaseServiceAccount,
  isFirebaseServiceAccountValid,
} from "@/lib/firebase/credentials";
import { MaqueteStoreUnavailableError } from "@/lib/maquete/store/types";

let firestore: Firestore | null = null;

export function getMaqueteFirestore(): Firestore {
  if (!isFirebaseMaqueteConfigured()) {
    throw new MaqueteStoreUnavailableError(
      "Configure Firebase na Vercel: FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL e FIREBASE_PRIVATE_KEY (ou o JSON da conta de serviço só no servidor).",
    );
  }
  if (!firestore) {
    const serviceAccount = buildFirebaseServiceAccount(getServerEnv());
    if (!isFirebaseServiceAccountValid(serviceAccount)) {
      throw new MaqueteStoreUnavailableError(
        "Credenciais Firebase inválidas.",
      );
    }
    if (getApps().length === 0) {
      initializeApp({ credential: cert(serviceAccount) });
    }
    firestore = getFirestore();
  }
  return firestore;
}