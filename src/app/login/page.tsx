"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useState, Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") ?? "/encomendas";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [authReady, setAuthReady] = useState<boolean | null>(null);
  const [step, setStep] = useState<"password" | "2fa">("password");
  const [totpCode, setTotpCode] = useState("");

  useEffect(() => {
    void fetch("/api/auth/status")
      .then((r) => r.json())
      .then((d: { authConfigured?: boolean }) =>
        setAuthReady(Boolean(d.authConfigured)),
      )
      .catch(() => setAuthReady(false));
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 429 && data.retryAfterMs) {
          const min = Math.ceil(Number(data.retryAfterMs) / 60000);
          setError(
            `${data.error ?? "Bloqueado."} Aguarde cerca de ${min} min.`,
          );
        } else {
          setError(data.error ?? "Não foi possível iniciar sessão.");
        }
        return;
      }
      if (data.requires2fa) {
        setStep("2fa");
        setError(null);
        setTotpCode("");
        return;
      }
      if (data.requires2faSetup) {
        router.replace("/conta?setup2fa=1");
        router.refresh();
        return;
      }
      router.replace(next);
      router.refresh();
    } catch {
      setError("Erro de rede ao iniciar sessão.");
    } finally {
      setLoading(false);
    }
  }

  async function onSubmit2fa(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: totpCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Código inválido.");
        return;
      }
      router.replace(next);
      router.refresh();
    } catch {
      setError("Erro de rede ao verificar o código.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 dark:bg-slate-950">
      <Card className="w-full max-w-md space-y-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-blue-600">
            Companhia Portuguesa
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">
            CP Gestão
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Início de sessão do administrador
          </p>
        </div>

        {authReady === false ? (
          <p className="text-sm text-amber-800 dark:text-amber-200">
            Autenticação não configurada no servidor. Defina{" "}
            <code className="text-xs">ADMIN_USERNAME</code>,{" "}
            <code className="text-xs">ADMIN_PASSWORD_HASH</code> e{" "}
            <code className="text-xs">AUTH_SECRET</code> (ver SETUP.md).
          </p>
        ) : null}

        {step === "password" ? (
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Utilizador</label>
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
                disabled={authReady === false}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Palavra-passe</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                disabled={authReady === false}
              />
            </div>
            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            <Button
              type="submit"
              className="w-full"
              disabled={loading || authReady === false}
            >
              {loading ? "A entrar…" : "Entrar"}
            </Button>
          </form>
        ) : (
          <form onSubmit={onSubmit2fa} className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Introduza o código de 6 dígitos da aplicação de autenticação.
            </p>
            <div>
              <label className="mb-1 block text-sm font-medium">Código 2FA</label>
              <Input
                value={totpCode}
                onChange={(e) =>
                  setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 8))
                }
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000000"
                required
              />
            </div>
            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            <Button type="submit" className="w-full" disabled={loading || totpCode.length < 6}>
              {loading ? "A verificar…" : "Confirmar"}
            </Button>
            <button
              type="button"
              className="w-full text-sm text-slate-500 underline"
              onClick={() => {
                setStep("password");
                setTotpCode("");
                setError(null);
              }}
            >
              Voltar
            </button>
          </form>
        )}
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">A carregar…</div>}>
      <LoginForm />
    </Suspense>
  );
}