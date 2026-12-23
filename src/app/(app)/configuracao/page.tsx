import { OrderInternalStatusSettings } from "@/components/settings/order-internal-status-settings";
import { SetupWizard } from "@/components/setup/setup-wizard";

export default function ConfiguracaoPage() {
  return (
    <div className="space-y-8">
      <OrderInternalStatusSettings />
      <SetupWizard />
    </div>
  );
}