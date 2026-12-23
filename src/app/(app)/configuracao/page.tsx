import { DatabaseBackupSettings } from "@/components/settings/database-backup-settings";
import { OrderInternalStatusSettings } from "@/components/settings/order-internal-status-settings";
import { SetupWizard } from "@/components/setup/setup-wizard";
import { isSetupWizardEnabled } from "@/lib/config/features";

export default function ConfiguracaoPage() {
  const showWizard = isSetupWizardEnabled();

  return (
    <div className="space-y-8">
      {showWizard ? null : (
        <div>
          <h1 className="text-2xl font-semibold">Configuração</h1>
          <p className="mt-1 text-sm text-slate-500">
            Definições da plataforma. Ligações ao WooCommerce e Google Drive são
            geridas nas variáveis de ambiente do servidor.
          </p>
        </div>
      )}
      <OrderInternalStatusSettings />
      <DatabaseBackupSettings />
      {showWizard ? <SetupWizard /> : null}
    </div>
  );
}