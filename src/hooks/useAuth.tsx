import {
  useState,
  useEffect,
  createContext,
  useContext,
  ReactNode,
  useCallback,
} from "react";
import { getTokens, clearTokens } from "@/lib/api";
import { getProfile, signOut as authSignOut } from "@/lib/auth";
import type { AuthProfile } from "@/lib/auth";

type PermissionType = "all" | "own" | "none";

interface ModulePermission {
  can_create: boolean;
  can_list: PermissionType;
  can_change: PermissionType;
  can_view: PermissionType;
  can_delete: PermissionType;
  allow_hard_delete: boolean;
}

export type AppRole =
  | "admin"
  | "management"
  | "surveyor"
  | "projects"
  | "compliance_officer"
  | "operations"
  | "site_team"
  | "finance"
  | "customer";

interface AuthUser {
  id: string;
  email: string;
}

interface AuthContextType {
  user: AuthUser | null;
  profile: AuthProfile | null;
  roles: AppRole[];
  loading: boolean;
  hasRole: (role: AppRole) => boolean;
  hasAnyRole: (roles: AppRole[]) => boolean;
  isAdmin: boolean;
  isManagement: boolean;
  isSurveyor: boolean;
  isComplianceOfficer: boolean;
  isOperations: boolean;
  isSiteTeam: boolean;
  isFinance: boolean;
  isCustomer: boolean;
  refreshAuth: () => Promise<void>;
  signOut: () => Promise<void>;
  permissions: Record<string, ModulePermission>;
  canCreate: (module: string) => boolean;
  canView: (module: string) => boolean;
  canEdit: (module: string) => boolean;
  canDelete: (module: string) => boolean;
  canList: (module: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Decode JWT payload without verification (just to read claims).
 */
function decodeTokenPayload(token: string): Record<string, any> | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = JSON.parse(
      atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")),
    );
    return payload;
  } catch {
    return null;
  }
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [permissions, setPermissions] = useState<
    Record<string, ModulePermission>
  >({});

  const fetchUserData = useCallback(async () => {
    const tokens = getTokens();
    if (!tokens?.access) {
      setUser(null);
      setProfile(null);
      setRoles([]);
      return;
    }

    // Extract user info from the JWT token directly
    const payload = decodeTokenPayload(tokens.access);
    if (!payload) {
      clearTokens();
      setUser(null);
      setProfile(null);
      setRoles([]);
      return;
    }

    // Set user info from token claims immediately
    setUser({
      id: String(payload.user_id || payload.sub || ""),
      email: payload.email || "",
    });

    // Set roles from token claims
    if (payload.roles && Array.isArray(payload.roles)) {
      setRoles(payload.roles as AppRole[]);
    }

    // Try to fetch full profile from API (non-blocking)
    // Note: user.id always comes from JWT (the actual User PK),
    // never from the profile (which has its own UUID PK).
    try {
      const { data: profileData } = await getProfile();
      if (profileData) {
        setProfile(profileData);
      }
      if (profileData.roles && Array.isArray(profileData.roles)) {
        setRoles(profileData.roles as AppRole[]);
      }
      if (profileData.permissions) {
        setPermissions(profileData.permissions);
      }
    } catch {
      // Profile fetch failed — that's OK, we have token data
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    await fetchUserData();
  }, [fetchUserData]);

  const handleSignOut = useCallback(async () => {
    await authSignOut();
    setUser(null);
    setProfile(null);
    setRoles([]);
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      await fetchUserData();
      setLoading(false);
    };
    initAuth();
  }, [fetchUserData]);

  // Listen for storage events (token changes from other tabs)
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "fire_safety_tokens") {
        if (!e.newValue) {
          setUser(null);
          setProfile(null);
          setRoles([]);
        } else {
          fetchUserData();
        }
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [fetchUserData]);

  const hasRole = (role: AppRole) => roles.includes(role);
  const hasAnyRole = (checkRoles: AppRole[]) =>
    checkRoles.some((role) => roles.includes(role));

  const getModulePermission = (module: string): ModulePermission => {
    return (
      permissions[module] ?? {
        can_create: false,
        can_list: "none",
        can_change: "none",
        can_view: "none",
        can_delete: "none",
        allow_hard_delete: false,
      }
    );
  };

  const canCreate = (module: string): boolean =>
    getModulePermission(module).can_create;

  const canView = (module: string): boolean =>
    getModulePermission(module).can_view !== "none";

  const canEdit = (module: string): boolean =>
    getModulePermission(module).can_change !== "none";

  const canDelete = (module: string): boolean =>
    getModulePermission(module).can_delete !== "none";

  const canList = (module: string): boolean =>
    getModulePermission(module).can_list !== "none";

  const value: AuthContextType = {
    user,
    profile,
    roles,
    permissions,
    loading,
    hasRole,
    hasAnyRole,
    isAdmin: hasRole("admin"),
    isManagement: hasRole("management"),
    isSurveyor: hasRole("surveyor"),
    isComplianceOfficer: hasRole("compliance_officer"),
    isOperations: hasRole("operations"),
    isSiteTeam: hasRole("site_team"),
    isFinance: hasRole("finance"),
    isCustomer: hasRole("customer"),
    refreshAuth,
    signOut: handleSignOut,
    canCreate,
    canView,
    canEdit,
    canDelete,
    canList,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
