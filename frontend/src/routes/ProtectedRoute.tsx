import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../store/auth";

export function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="card w-full max-w-sm p-6 text-center">
          <div className="mx-auto h-10 w-10 animate-pulse rounded-xl bg-primary/15" />
          <p className="mt-3 text-sm text-muted">Loading your workspace…</p>
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  return <Outlet />;
}
