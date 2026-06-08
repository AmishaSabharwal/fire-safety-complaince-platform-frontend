import { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth, type AppRole } from "@/hooks/useAuth";
import { Loader2 } from "lucide-react";

interface ProtectedRouteProps {
  children: ReactNode;
  /**
   * Optional list of roles that are allowed to access this route.
   * When omitted, any authenticated user is allowed (legacy behaviour).
   * When provided, any user whose roles do not intersect with this list
   * is redirected to the 404 page.
   */
  allowedRoles?: AppRole[];
}

export const ProtectedRoute = ({
  children,
  allowedRoles,
}: ProtectedRouteProps) => {
  const { user, loading, hasAnyRole } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Role guard — redirect to 404 when the user's roles don't match.
  if (allowedRoles && !hasAnyRole(allowedRoles)) {
    return <Navigate to="/404" replace />;
  }

  return <>{children}</>;
};
