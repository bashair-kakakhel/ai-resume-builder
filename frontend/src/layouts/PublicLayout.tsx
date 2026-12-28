import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../store/auth";

export function PublicLayout() {
  const user = useAuth((state) => state.user);
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link to="/" className="font-display text-lg font-semibold text-primary">ResumeForge AI</Link>
          <nav className="hidden items-center gap-6 text-sm md:flex">
            <a href="/#features">Features</a>
            <NavLink to="/templates">Templates</NavLink>
            <a href="/#how">How It Works</a>
            <NavLink to="/about">About</NavLink>
          </nav>
          <div className="flex items-center gap-2">
            {user ? <Link className="btn-primary" to="/app">Dashboard</Link> : (
              <>
                <Link className="btn-secondary" to="/login">Login</Link>
                <Link className="btn-primary" to="/signup">Get Started</Link>
              </>
            )}
          </div>
        </div>
      </header>
      <Outlet />
      <footer className="mt-16 border-t border-slate-200 py-8 text-sm text-muted dark:border-slate-800">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-4">
          <p>ResumeForge AI helps candidates present factual experience clearly.</p>
          <div className="flex gap-4">
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/about">About</Link>
            <Link to="/templates">Templates</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
