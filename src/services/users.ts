import { api, extractResults } from "@/lib/api";

export interface UserProfile {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  phone: string | null;
  job_title: string | null;
  is_active: boolean;
  roles: string[];
  survey_count?: number;
  work_order_count?: number;
  total_hours?: number;
  created_at: string;
}

export async function listUsers(
  params?: Record<string, any>,
): Promise<UserProfile[]> {
  const res = await api.get<{ count: number; results: UserProfile[] }>(
    "/api/users/",
    params,
  );
  return extractResults(res);
}

export async function getUser(id: string): Promise<UserProfile> {
  const res = await api.get<{ data: UserProfile }>(`/api/users/${id}/`);
  return res.data;
}

export async function createUser(data: {
  email: string;
  first_name: string;
  last_name: string;
  role: string;
}): Promise<UserProfile> {
  const res = await api.post<{ data: UserProfile }>("/api/users/create/", data);
  return res.data;
}

export async function updateUserRole(
  id: string,
  role: string,
): Promise<UserProfile> {
  const res = await api.patch<{ data: UserProfile }>(`/api/users/${id}/role/`, {
    role,
  });
  return res.data;
}

export async function updateUserStatus(
  id: string,
  isActive: boolean,
): Promise<UserProfile> {
  const res = await api.patch<{ data: UserProfile }>(
    `/api/users/${id}/status/`,
    { is_active: isActive },
  );
  return res.data;
}

export async function resetUserPassword(id: string): Promise<void> {
  await api.post(`/api/users/${id}/reset-password/`);
}
