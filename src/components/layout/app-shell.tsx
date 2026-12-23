"use client";

import { Sidebar } from "@/components/layout/sidebar";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { RealtimeToaster } from "@/components/realtime/realtime-toaster";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <div className="flex min-h-screen flex-col bg-slate-50 lg:flex-row dark:bg-slate-950">
        <Sidebar />
        <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
      </div>
      <RealtimeToaster />
    </ThemeProvider>
  );
}