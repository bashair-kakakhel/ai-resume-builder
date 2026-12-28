import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../store/auth";

export function ProtectedRoute() {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-sm text-muted">Loading your workspace…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}
