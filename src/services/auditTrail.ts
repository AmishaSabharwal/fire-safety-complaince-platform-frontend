import { api } from "@/lib/api";

export interface AuditLog {
  id: string;
  user: string | null;
  user_email?: string;
  user_name?: string;
  action: string;
  model_name: string;
  object_id: string | null;
  object_repr: string | null;
  changes: any;
  ip_address: string | null;
  timestamp: string;
  created_at: string;
}

export async function listAuditLogs(
  params?: Record<string, any>,
): Promise<{ results: AuditLog[]; count: number }> {
  const res = await api.get<{ count: number; results: AuditLog[] }>(
    "/api/audit-logs/",
    params,
  );
  return { results: res.results || [], count: res.count || 0 };
}

export async function getAuditLog(id: string): Promise<AuditLog> {
  const res = await api.get<{ data: AuditLog }>(`/api/audit-logs/${id}/`);
  return res.data;
}
