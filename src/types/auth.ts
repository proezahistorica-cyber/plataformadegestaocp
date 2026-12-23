export type LoginAuditReason =
  | "success"
  | "invalid_credentials"
  | "invalid_2fa"
  | "locked"
  | "origin_rejected"
  | "invalid_request"
  | "auth_not_configured";

export interface LoginAuditRecord {
  id: string;
  at: string;
  username: string;
  success: boolean;
  ip: string;
  userAgent: string | null;
  reason: LoginAuditReason;
}