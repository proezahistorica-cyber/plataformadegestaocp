"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Step {
  id: string;
  title: string;
  complete: boolean;
  optional?: boolean;
}

export function SetupWizard() {
  const [steps, setSteps] = useState<Step[]>([]);
  const [complete, setComplete] = useState(false);
  const [testOrder, setTestOrder] = useState("15347");
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    void fetch("/api/setup/status")
      .then((r) => r.json())
      .then((data) => {
        setSteps(data.steps ?? []);
        setComplete(Boolean(data.complete));
      });
  }, []);

  async function testWoo() {
    const res = await fetch("/api/woocommerce/test", { method: "POST" });
    const data = await res.json();
    setMessages((m) => ({
      ...m,
      woocommerce: data.message ?? (data.ok ? "OK" : "Falha"),
    }));
  }

  async function testDriveRoot() {
    const res = await fetch("/api/drive/test-root", { method: "POST" });
    const data = await res.json();
    setMessages((m) => ({
      ...m,
      drive: data.message ?? (data.ok ? "OK" : "Falha"),
    }));
  }

  async function testFolder() {
    const res = await fetch("/api/drive/test-folder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderNumber: testOrder }),
    });
    const data = await res.json();
    setMessages((m) => ({
      ...m,
      folder: data.message ?? JSON.stringify(data),
    }));
  }

  const panels = [
    <AdminPanel key="admin" />,
    <WooPanel key="woo" onTest={testWoo} message={messages.woocommerce} />,
    <WooTestPanel key="wootest" onTest={testWoo} message={messages.woocommerce} />,
    <WebhookPanel key="wh" />,
    <DrivePanel key="drive" onTest={testDriveRoot} message={messages.drive} />,
    <FolderTestPanel
      key="folder"
      order={testOrder}
      setOrder={setTestOrder}
      onTest={testFolder}
      message={messages.folder}
    />,
    <RealtimePanel key="rt" />,
    <CompletePanel key="done" complete={complete} steps={steps} />,
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Assistente de configuração</h1>
        <p className="text-sm text-slate-500">
          Configure credenciais apenas nas variáveis de ambiente do servidor (Vercel ou ficheiro{" "}
          <code className="text-xs">.env.local</code>). Esta interface nunca mostra segredos.
        </p>
      </div>

      <ol className="grid gap-2 md:grid-cols-4 xl:grid-cols-8">
        {steps.map((s, i) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => setActiveStep(i)}
              className={`flex w-full items-center gap-2 rounded-xl border px-2 py-2 text-left text-xs ${
                activeStep === i
                  ? "border-blue-600 bg-blue-50 dark:bg-blue-950/30"
                  : "border-slate-200 dark:border-slate-800"
              }`}
            >
              {s.complete ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : (
                <Circle className="h-4 w-4 text-slate-400" />
              )}
              <span>{s.title}</span>
            </button>
          </li>
        ))}
      </ol>

      <Card>{panels[activeStep] ?? panels[0]}</Card>
    </div>
  );
}

function AdminPanel() {
  return (
    <div className="space-y-3 text-sm">
      <h2 className="text-lg font-semibold">1. Configurar administrador</h2>
      <p>
        Defina no servidor: <code>ADMIN_USERNAME</code>,{" "}
        <code>ADMIN_PASSWORD_HASH</code> (Argon2id) e <code>AUTH_SECRET</code>{" "}
        (mín. 32 caracteres).
      </p>
      <p>
        Gere o hash localmente com:{" "}
        <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">npm run hash-password</code>
      </p>
      <p className="text-slate-500">Não existe registo público nem contas predefinidas em produção.</p>
    </div>
  );
}

function WooPanel({
  onTest,
  message,
}: {
  onTest: () => void;
  message?: string;
}) {
  return (
    <div className="space-y-3 text-sm">
      <h2 className="text-lg font-semibold">2. Configurar WooCommerce (READ)</h2>
      <p>
        WooCommerce → Definições → Avançado → API REST → Adicionar chave.
        Descrição: <strong>CP Gestão — Leitura</strong>. Permissões:{" "}
        <strong>Leitura</strong>.
      </p>
      <p>
        Variáveis: <code>WOOCOMMERCE_URL</code> (HTTPS),{" "}
        <code>WOOCOMMERCE_CONSUMER_KEY</code>,{" "}
        <code>WOOCOMMERCE_CONSUMER_SECRET</code>.
      </p>
      <Button onClick={onTest}>Testar ligação</Button>
      {message ? <p className="text-slate-600">{message}</p> : null}
    </div>
  );
}

function WooTestPanel({
  onTest,
  message,
}: {
  onTest: () => void;
  message?: string;
}) {
  return (
    <div className="space-y-3 text-sm">
      <h2 className="text-lg font-semibold">3. Testar WooCommerce</h2>
      <p>Valida conectividade, HTTPS, autenticação e permissões de leitura.</p>
      <Button onClick={onTest}>Testar ligação</Button>
      {message ? <p>{message}</p> : null}
    </div>
  );
}

function WebhookPanel() {
  return (
    <div className="space-y-3 text-sm">
      <h2 className="text-lg font-semibold">4. Configurar webhooks</h2>
      <p>
        Crie dois webhooks em WooCommerce → Definições → Avançado → Webhooks, ambos com destino{" "}
        <code>/api/webhooks/woocommerce</code> na sua instância CP Gestão:
      </p>
      <ul className="list-disc pl-5">
        <li>CP Gestão — Encomenda criada (<code>order.created</code>)</li>
        <li>CP Gestão — Encomenda atualizada (<code>order.updated</code>)</li>
      </ul>
      <p>
        Defina <code>WOOCOMMERCE_WEBHOOK_SECRET</code> e use o mesmo segredo no WordPress.
      </p>
    </div>
  );
}

function DrivePanel({
  onTest,
  message,
}: {
  onTest: () => void;
  message?: string;
}) {
  return (
    <div className="space-y-3 text-sm">
      <h2 className="text-lg font-semibold">5. Ligação ao Google Drive</h2>
      <ol className="list-decimal space-y-1 pl-5">
        <li>Criar/selecionar projeto Google Cloud e ativar Drive API.</li>
        <li>Conta de serviço com acesso de leitor à pasta principal (recomendado).</li>
        <li>
          Variáveis: <code>GOOGLE_DRIVE_ROOT_FOLDER_ID</code>,{" "}
          <code>GOOGLE_SERVICE_ACCOUNT_CREDENTIALS</code> (JSON numa única linha).
        </li>
        <li>Nunca tornar ficheiros públicos.</li>
      </ol>
      <Button onClick={onTest}>Testar pasta raiz</Button>
      {message ? <p>{message}</p> : null}
    </div>
  );
}

function FolderTestPanel({
  order,
  setOrder,
  onTest,
  message,
}: {
  order: string;
  setOrder: (v: string) => void;
  onTest: () => void;
  message?: string;
}) {
  return (
    <div className="space-y-3 text-sm">
      <h2 className="text-lg font-semibold">6. Testar pastas por número</h2>
      <p>Padrão Make: <code>NUMERO -- CLIENTE -- DATA</code></p>
      <Input value={order} onChange={(e) => setOrder(e.target.value)} />
      <Button onClick={onTest}>Procurar pasta</Button>
      {message ? <p className="whitespace-pre-wrap">{message}</p> : null}
    </div>
  );
}

function RealtimePanel() {
  return (
    <div className="space-y-3 text-sm">
      <h2 className="text-lg font-semibold">7. Atualização automática</h2>
      <p>
        Os webhooks validados alimentam notificações SSE. Em ambientes serverless com várias instâncias,
        configure opcionalmente Upstash Redis ou utilize o polling de recuperação (
        <code>POLLING_INTERVAL_MS</code>).
      </p>
      <p>
        Consulte a página <strong>Estado das ligações</strong> para diagnóstico honesto (sem prometer
        tempo real se não estiver verificado).
      </p>
    </div>
  );
}

function CompletePanel({
  complete,
  steps,
}: {
  complete: boolean;
  steps: Step[];
}) {
  const pending = steps.filter((s) => !s.complete && !s.optional);
  return (
    <div className="space-y-3 text-sm">
      <h2 className="text-lg font-semibold">8. Concluir</h2>
      {complete ? (
        <p className="text-emerald-700 dark:text-emerald-300">
          CP Gestão configurada com sucesso.
        </p>
      ) : (
        <>
          <p>Faltam etapas obrigatórias:</p>
          <ul className="list-disc pl-5">
            {pending.map((s) => (
              <li key={s.id}>{s.title}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}