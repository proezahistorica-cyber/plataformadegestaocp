import {
  getMaquetePersistenceMode,
  isMaquetePersistenceReady,
} from "@/lib/maquete/store";
import {
  getServerEnv,
  hasRealtimeBroadcast,
  isAuthConfigured,
  isDemoMode,
  isDriveConfigured,
  isFirebaseMaqueteConfigured,
  isWebhookConfigured,
  isWooCommerceConfigured,
} from "@/lib/config/env";

export interface SetupStepStatus {
  id: string;
  title: string;
  complete: boolean;
  optional?: boolean;
}

export function getSetupSteps(): SetupStepStatus[] {
  return [
    {
      id: "admin",
      title: "Administrador",
      complete: isAuthConfigured() || isDemoMode(),
    },
    {
      id: "woocommerce",
      title: "WooCommerce",
      complete: isWooCommerceConfigured() || isDemoMode(),
    },
    {
      id: "woocommerce-test",
      title: "Teste WooCommerce",
      complete: isWooCommerceConfigured() || isDemoMode(),
    },
    {
      id: "webhooks",
      title: "Webhooks",
      complete: isWebhookConfigured() || isDemoMode(),
      optional: isDemoMode(),
    },
    {
      id: "drive",
      title: "Google Drive",
      complete: isDriveConfigured() || isDemoMode(),
    },
    {
      id: "drive-test",
      title: "Teste de pastas",
      complete: isDriveConfigured() || isDemoMode(),
    },
    {
      id: "realtime",
      title: "Atualização automática",
      complete:
        isWebhookConfigured() ||
        isDemoMode() ||
        Boolean(getServerEnv().POLLING_INTERVAL_MS),
    },
    {
      id: "maquete-store",
      title: "Estado da maquete (Firestore)",
      complete: isMaquetePersistenceReady(),
    },
  ];
}

export function isSetupComplete(): boolean {
  if (isDemoMode()) return true;
  return getSetupSteps().every((s) => s.complete || s.optional);
}

export function getConnectionSummary() {
  return {
    demoMode: isDemoMode(),
    auth: isAuthConfigured(),
    woocommerce: isWooCommerceConfigured(),
    webhooks: isWebhookConfigured(),
    drive: isDriveConfigured(),
    realtimeBroadcast: hasRealtimeBroadcast(),
    pollingIntervalMs: getServerEnv().POLLING_INTERVAL_MS,
    maquetePersistence: getMaquetePersistenceMode(),
    maquetePersistenceReady: isMaquetePersistenceReady(),
    firebaseMaqueteConfigured: isFirebaseMaqueteConfigured(),
  };
}