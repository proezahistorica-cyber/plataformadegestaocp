import { LoginLogsClient } from "@/components/auth/login-logs-client";

export default function RegistosLoginPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <h1 className="text-2xl font-semibold">Registos de login</h1>
      <LoginLogsClient />
    </div>
  );
}