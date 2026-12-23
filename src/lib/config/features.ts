/**
 * Assistente de configuração (passos WooCommerce/Drive) — só em desenvolvimento local.
 * Em produção (Vercel) use variáveis de ambiente e SETUP.md.
 */
export function isSetupWizardEnabled(): boolean {
  if (process.env.NODE_ENV === "production") {
    return process.env.CP_GESTAO_SHOW_SETUP_WIZARD === "true";
  }
  return process.env.CP_GESTAO_SHOW_SETUP_WIZARD !== "false";
}