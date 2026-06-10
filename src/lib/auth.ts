import { AppRole } from "@/hooks/useAuth";
import { api, setTokens, clearTokens, getTokens } from "./api";

export interface AuthUser {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  is_active: boolean;
}

export type PermissionType = "all" | "own" | "none";

export interface ModulePermission {
  can_create: boolean;
  can_list: PermissionType;
  can_change: PermissionType;
  can_view: PermissionType;
  can_delete: PermissionType;
  allow_hard_delete: boolean;
}

export interface AuthProfile {
  id: string;
  user_id: string;
  email: string;
  first_name?: string | null;
  last_name?: string | null;
  full_name: string | null;
  avatar_url: string | null;
  phone?: string | null;
  address?: string | null;
  town?: string | null;
  county?: string | null;
  country?: string | null;
  post_code?: string | null;
  roles?: AppRole[];
  permissions?: Record<string, ModulePermission>;
}

export interface SignInResponse {
  user: AuthUser;
  profile: AuthProfile;
  roles: string[];
  tokens: {
    access: string;
    refresh: string;
  };
}

export interface SignUpResponse {
  user: AuthUser;
  profile: AuthProfile;
  roles: string[];
  tokens: {
    access: string;
    refresh: string;
  };
  message: string;
}

type ApiError = {
  message: string;
  data?: Record<string, string[]>;
};

export async function signIn(
  email: string,
  password: string,
): Promise<{ data: SignInResponse | null; error: ApiError | null }> {
  try {
    const res = await api.post<{
      status: string;
      message: string;
      data: SignInResponse;
    }>("/api/auth/signin/", { email, password });
    const data = res.data;
    if (data.tokens) {
      setTokens(data.tokens);
    }
    return { data, error: null };
  } catch (err: any) {
    return { data: null, error: err };
  }
}

export async function signUp(
  email: string,
  password: string,
  fullName: string,
): Promise<{ data: SignUpResponse | null; error: Error | null }> {
  try {
    const [firstName, ...rest] = fullName.trim().split(" ");
    const lastName = rest.join(" ");
    const res = await api.post<{
      status: string;
      message: string;
      data: SignUpResponse;
    }>("/api/auth/signup/", {
      email,
      password,
      first_name: firstName,
      last_name: lastName,
      full_name: fullName,
    });
    const data = res.data;
    if (data.tokens) {
      setTokens(data.tokens);
    }
    return { data, error: null };
  } catch (err: any) {
    return { data: null, error: err };
  }
}

export interface RegisterCompanyPayload {
  name: string;
  company_reg_number?: string;
  owner_first_name: string;
  owner_last_name: string;
  owner_email: string;
  owner_password: string;
  owner_confirm_password: string;
}

export interface RegisterCompanyResponse {
  id: number;
  name: string;
  schema_name: string;
  owner_email: string;
  domain_url: string;
  message: string;
}

export async function registerCompany(
  payload: RegisterCompanyPayload,
): Promise<{ data: RegisterCompanyResponse | null; error: ApiError | null }> {
  try {
    const res = await api.post<{
      status: string;
      message: string;
      data: RegisterCompanyResponse;
    }>("/api/companies/register/", payload);
    return { data: res.data, error: null };
  } catch (err: any) {
    return { data: null, error: err };
  }
}

export async function signOut(): Promise<{ error: Error | null }> {
  try {
    const tokens = getTokens();
    if (tokens?.refresh) {
      await api
        .post("/api/auth/signout/", { refresh: tokens.refresh })
        .catch(() => {});
    }
    clearTokens();
    return { error: null };
  } catch (err: any) {
    clearTokens();
    return { error: err };
  }
}

export async function getProfile(): Promise<{
  data: AuthProfile | null;
  error: Error | null;
}> {
  try {
    const res = await api.get<{
      status: string;
      message: string;
      data: AuthProfile;
    }>("/api/auth/profile/");
    return { data: res.data, error: null };
  } catch (err: any) {
    return { data: null, error: err };
  }
}

export async function updateProfile(
  data: Partial<AuthProfile>,
): Promise<{ data: AuthProfile | null; error: Error | null }> {
  try {
    const res = await api.patch<{
      status: string;
      message: string;
      data: AuthProfile;
    }>("/api/auth/profile/", data);
    return { data: res.data, error: null };
  } catch (err: any) {
    return { data: null, error: err };
  }
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
  confirmPassword?: string,
): Promise<{ error: Error | null }> {
  try {
    await api.post("/api/auth/change-password/", {
      current_password: currentPassword,
      new_password: newPassword,
      confirm_password: confirmPassword || newPassword,
    });
    return { error: null };
  } catch (err: any) {
    return { error: err };
  }
}

export async function forgotPassword(
  email: string,
): Promise<{ error: Error | null }> {
  try {
    await api.post("/api/auth/forgot-password/", { email });
    return { error: null };
  } catch (err: any) {
    return { error: err };
  }
}

export async function resetPassword(
  token: string,
  password: string,
  confirmPassword?: string,
): Promise<{ error: Error | null }> {
  try {
    await api.post("/api/auth/reset-password/", {
      token,
      new_password: password,
      confirm_password: confirmPassword || password,
    });
    return { error: null };
  } catch (err: any) {
    return { error: err };
  }
}

/**
 * Check if the user is currently authenticated (has valid tokens).
 */
export function isAuthenticated(): boolean {
  return getTokens() !== null;
}
