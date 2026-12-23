"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function TwoFactorSettings() {
  const searchParams = useSearchParams();
  const forceSetup = searchParams.get("setup2fa") === "1";
  const autoStarted = useRef(false);
  const [enabled, setEnabled] = useState(false);
  const [mandatory, setMandatory] = useState(false);
  const [pendingSetup, setPendingSetup] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [manualSecret, setManualSecret] = useState<string | null>(null);
  const [confirmCode, setConfirmCode] = useState("");
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [addDevicePassword, setAddDevicePassword] = useState("");
  const [addDeviceCode, setAddDeviceCode] = useState("");
  const [addDeviceQr, setAddDeviceQr] = useState<string | null>(null);
  const [addDeviceSecret, setAddDeviceSecret] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadStatus = useCallback(async () => {
    const res = await fetch("/api/auth/2fa/status");
    const data = await res.json();
    if (res.ok) {
      setEnabled(Boolean(data.enabled));
      setMandatory(Boolean(data.mandatory));
      setPendingSetup(Boolean(data.pendingSetup));
      setStorageAvailable(Boolean(data.storageAvailable));
    }
  }, []);

  const startSetup = useCallback(async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/auth/2fa/setup", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Não foi possível gerar o QR.");
        return;
      }
      setQrDataUrl(data.qrDataUrl);
      setManualSecret(data.manualSecret);
      setPendingSetup(true);
      setMessage(
        "Leia o QR no Google Authenticator, Microsoft Authenticator ou similar e introduza o código de 6 dígitos.",
      );
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    if (
      forceSetup &&
      !enabled &&
      storageAvailable &&
      !autoStarted.current &&
      !busy
    ) {
      autoStarted.current = true;
      void startSetup();
    }
  }, [forceSetup, enabled, storageAvailable, busy, startSetup]);

  async function confirmSetup() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/2fa/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: confirmCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Código inválido.");
        return;
      }
      setQrDataUrl(null);
      setManualSecret(null);
      setConfirmCode("");
      setMessage("Autenticação de 2 fatores ativada.");
      await loadStatus();
      if (forceSetup) {
        window.location.href = "/encomendas";
      }
    } finally {
      setBusy(false);
    }
  }

  async function revealEnrollmentForNewDevice() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/auth/2fa/enrollment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password: addDevicePassword,
          code: addDeviceCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Não foi possível mostrar o QR.");
        setAddDeviceQr(null);
        setAddDeviceSecret(null);
        return;
      }
      setAddDeviceQr(data.qrDataUrl);
      setAddDeviceSecret(data.manualSecret);
      setAddDevicePassword("");
      setAddDeviceCode("");
      setMessage(
        "Leia este QR (ou a chave manual) no novo telemóvel. Os códigos passam a funcionar em todos os dispositivos registados.",
      );
    } finally {
      setBusy(false);
    }
  }

  function closeAddDeviceEnrollment() {
    setAddDeviceQr(null);
    setAddDeviceSecret(null);
    setMessage(null);
  }

  async function disable() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/2fa/disable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password: disablePassword,
          code: disableCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Não foi possível desativar.");
        return;
      }
      setDisablePassword("");
      setDisableCode("");
      setMessage("Autenticação de 2 fatores desativada.");
      await loadStatus();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-4 p-5">
      <div>
        <h2 className="text-lg font-semibold">Autenticação de 2 fatores (2FA)</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Código temporário (TOTP) na aplicação de autenticação após a palavra-passe.
        </p>
        {forceSetup && !enabled ? (
          <p className="mt-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/40 dark:text-blue-100">
            O 2FA é obrigatório para esta conta. Configure o QR abaixo para aceder ao resto da
            plataforma.
          </p>
        ) : null}
      </div>

      <p className="text-sm">
        Estado:{" "}
        <strong className={enabled ? "text-emerald-600" : "text-slate-700 dark:text-slate-200"}>
          {enabled ? "Ativo" : "Inativo"}
        </strong>
      </p>

      {!storageAvailable ? (
        <p className="text-sm text-amber-800 dark:text-amber-200">
          Configure Firebase para guardar o 2FA de forma segura em produção.
        </p>
      ) : null}

      {message ? <p className="text-sm text-emerald-700 dark:text-emerald-300">{message}</p> : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {!enabled && !pendingSetup ? (
        <Button disabled={busy || !storageAvailable} onClick={() => void startSetup()}>
          Configurar 2FA
        </Button>
      ) : null}

      {pendingSetup && !enabled ? (
        <div className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          {qrDataUrl ? (
            <Image
              src={qrDataUrl}
              alt="QR code para autenticação de 2 fatores"
              width={220}
              height={220}
              className="rounded-lg border border-slate-200 dark:border-slate-700"
              unoptimized
            />
          ) : null}
          {manualSecret ? (
            <p className="break-all font-mono text-xs text-slate-600 dark:text-slate-400">
              Chave manual: {manualSecret}
            </p>
          ) : null}
          <div>
            <label className="mb-1 block text-sm font-medium">Código da app</label>
            <Input
              value={confirmCode}
              onChange={(e) => setConfirmCode(e.target.value.replace(/\D/g, "").slice(0, 8))}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
            />
          </div>
          <Button disabled={busy || confirmCode.length < 6} onClick={() => void confirmSetup()}>
            Confirmar ativação
          </Button>
        </div>
      ) : null}

      {enabled ? (
        <div className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          <div>
            <h3 className="text-sm font-semibold">Adicionar outro telemóvel</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Use o mesmo QR ou chave num segundo telemóvel. Confirme a palavra-passe
              e um código atual da app que já tem configurada.
            </p>
          </div>
          {!addDeviceQr ? (
            <>
              <Input
                type="password"
                placeholder="Palavra-passe"
                value={addDevicePassword}
                onChange={(e) => setAddDevicePassword(e.target.value)}
                autoComplete="current-password"
              />
              <Input
                value={addDeviceCode}
                onChange={(e) =>
                  setAddDeviceCode(e.target.value.replace(/\D/g, "").slice(0, 8))
                }
                inputMode="numeric"
                placeholder="Código 2FA atual"
                autoComplete="one-time-code"
              />
              <Button
                disabled={
                  busy || addDevicePassword.length < 1 || addDeviceCode.length < 6
                }
                onClick={() => void revealEnrollmentForNewDevice()}
              >
                Mostrar QR para novo telemóvel
              </Button>
            </>
          ) : (
            <div className="space-y-3">
              <Image
                src={addDeviceQr}
                alt="QR code para adicionar outro telemóvel ao 2FA"
                width={220}
                height={220}
                className="rounded-lg border border-slate-200 dark:border-slate-700"
                unoptimized
              />
              {addDeviceSecret ? (
                <p className="break-all font-mono text-xs text-slate-600 dark:text-slate-400">
                  Chave manual: {addDeviceSecret}
                </p>
              ) : null}
              <Button variant="secondary" onClick={closeAddDeviceEnrollment}>
                Fechar
              </Button>
            </div>
          )}
        </div>
      ) : null}

      {enabled && mandatory ? (
        <p className="text-sm text-slate-600 dark:text-slate-400">
          O 2FA está ativo e é obrigatório para esta plataforma.
        </p>
      ) : null}

      {enabled && !mandatory ? (
        <div className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Para desativar, confirme a palavra-passe e um código atual da app.
          </p>
          <Input
            type="password"
            placeholder="Palavra-passe"
            value={disablePassword}
            onChange={(e) => setDisablePassword(e.target.value)}
            autoComplete="current-password"
          />
          <Input
            value={disableCode}
            onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, "").slice(0, 8))}
            inputMode="numeric"
            placeholder="Código 2FA"
            autoComplete="one-time-code"
          />
          <Button variant="danger" disabled={busy} onClick={() => void disable()}>
            Desativar 2FA
          </Button>
        </div>
      ) : null}
    </Card>
  );
}