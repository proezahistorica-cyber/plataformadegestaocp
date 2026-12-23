"use client";

import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/theme/theme-provider";
import { Moon, Sun } from "lucide-react";
import { TwoFactorSettings } from "@/components/auth/two-factor-settings";
import Link from "next/link";

export default function ContaPage() {
  const router = useRouter();
  const { theme, toggle } = useTheme();
  const [username, setUsername] = useState<string | null>(null);
  useEffect(() => {
    void fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        setUsername(d.username);
      });
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <h1 className="text-2xl font-semibold">Conta</h1>
      <Suspense fallback={<p className="text-sm text-slate-500">A carregar segurança…</p>}>
        <TwoFactorSettings />
      </Suspense>
      <Card className="space-y-3">
        <p className="text-sm">
          Utilizador: <strong>{username ?? "—"}</strong>
        </p>
        <Button variant="secondary" onClick={toggle}>
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          Alternar modo {theme === "dark" ? "claro" : "escuro"}
        </Button>
        <Link
          href="/registos-login"
          className="block text-sm font-medium text-blue-600 hover:underline"
        >
          Ver registos de login
        </Link>
        <Button variant="danger" onClick={() => void logout()}>
          Terminar sessão
        </Button>
      </Card>
    </div>
  );
}