"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Files,
  History,
  Menu,
  Settings,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";

const nav = [
  { href: "/encomendas", label: "Encomendas", icon: ShoppingBag },
  { href: "/ficheiros", label: "Ficheiros associados", icon: Files },
  { href: "/configuracao", label: "Configuração", icon: Settings },
  { href: "/estado-ligacoes", label: "Estado das ligações", icon: Activity },
  { href: "/registos-login", label: "Registos de login", icon: History },
  { href: "/conta", label: "Conta", icon: User },
];

export function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const content = (
  <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-blue-600">
            Companhia Portuguesa
          </p>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-white">
            CP Gestão
          </h1>
        </div>
        <button
          type="button"
          className="rounded-lg p-2 lg:hidden"
          onClick={() => setOpen(false)}
          aria-label="Fechar menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {nav.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                active
                  ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-200"
                  : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800",
              )}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );

  return (
    <>
      <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:hidden dark:border-slate-800 dark:bg-slate-950">
        <Button
          variant="ghost"
          className="px-2"
          onClick={() => setOpen(true)}
          aria-label="Abrir menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <p className="font-semibold">CP Gestão</p>
      </div>

      <aside className="hidden w-72 shrink-0 border-r border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-950">
        {content}
      </aside>

      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label="Fechar sobreposição"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute left-0 top-0 h-full w-[min(20rem,85vw)] bg-white shadow-xl dark:bg-slate-950">
            {content}
          </aside>
        </div>
      ) : null}
    </>
  );
}