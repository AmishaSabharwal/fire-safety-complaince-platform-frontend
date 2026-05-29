import { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Loader2 } from "lucide-react";
import type { AppRole } from "@/hooks/useAuth";

interface ProtectedRouteProps {
  children: ReactNode;
  roles?: AppRole[];
}

export const ProtectedRoute = ({ children, roles: requiredRoles }: ProtectedRouteProps) => {
  const { user, loading, hasAnyRole } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  if (requiredRoles && !hasAnyRole(requiredRoles)) {
    return <Navigate to="/" replace />;  // redirect to dashboard, not logout
  }

  return <>{children}</>;
};