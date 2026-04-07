import { useState, useEffect, createContext, useContext, ReactNode, useCallback } from "react";
import { getTokens, clearTokens } from "@/lib/api";
import { getProfile, signOut as authSignOut } from "@/lib/auth";
import type { AuthProfile } from "@/lib/auth";
import { api } from "@/lib/api";

type AppRole = "admin" | "management" | "surveyor" | "compliance_officer" | "operations" | "site_team";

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
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUserData = useCallback(async () => {
    try {
      // Fetch profile (which includes user info)
      const { data: profileData } = await getProfile();
      if (profileData) {
        setProfile(profileData);
        setUser({
          id: profileData.user_id || profileData.id,
          email: profileData.email,
        });
      }

      // Fetch roles
      try {
        const rolesRes = await api.get<{ status: string; data: { roles: string[] } }>('/api/auth/profile/');
        const userRoles = rolesRes.data?.roles || [];
        setRoles(userRoles as AppRole[]);
      } catch {
        // If roles endpoint fails, try extracting from profile response
        setRoles([]);
      }
    } catch {
      // Token might be invalid
      clearTokens();
      setUser(null);
      setProfile(null);
      setRoles([]);
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    const tokens = getTokens();
    if (tokens?.access) {
      await fetchUserData();
    }
  }, [fetchUserData]);

  useEffect(() => {
    const initAuth = async () => {
      const tokens = getTokens();
      if (tokens?.access) {
        await fetchUserData();
      }
      setLoading(false);
    };

    initAuth();
  }, [fetchUserData]);

  // Listen for storage events (token changes from other tabs)
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'fire_safety_tokens') {
        if (!e.newValue) {
          setUser(null);
          setProfile(null);
          setRoles([]);
        } else {
          fetchUserData();
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [fetchUserData]);

  const hasRole = (role: AppRole) => roles.includes(role);
  const hasAnyRole = (checkRoles: AppRole[]) =>
    checkRoles.some((role) => roles.includes(role));

  const value: AuthContextType = {
    user,
    profile,
    roles,
    loading,
    hasRole,
    hasAnyRole,
    isAdmin: hasRole("admin"),
    isManagement: hasRole("management"),
    isSurveyor: hasRole("surveyor"),
    isComplianceOfficer: hasRole("compliance_officer"),
    isOperations: hasRole("operations"),
    isSiteTeam: hasRole("site_team"),
    refreshAuth,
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
