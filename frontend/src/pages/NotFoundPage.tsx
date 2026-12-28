import { Link } from "react-router-dom";
import { useAuth } from "../store/auth";

export function NotFoundPage() {
  const user = useAuth((state) => state.user);
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <p className="badge">404</p>
      <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight">This page is not available</h1>
      <p className="mt-3 text-muted">The link may be outdated, or the page may have moved. Return to a known starting point and continue from there.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link className="btn-primary" to={user ? "/app" : "/"}>{user ? "Open workspace" : "Go home"}</Link>
        <Link className="btn-secondary" to="/templates">Browse templates</Link>
      </div>
    </div>
  );
}
