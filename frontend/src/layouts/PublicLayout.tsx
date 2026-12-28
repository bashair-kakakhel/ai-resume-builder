import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { Brand } from "../components/Brand";
import { useAuth } from "../store/auth";

const navClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm ${isActive ? "font-medium text-ink dark:text-white" : "text-muted hover:text-ink dark:hover:text-white"}`;

export function PublicLayout() {
  const user = useAuth((state) => state.user);
  const loading = useAuth((state) => state.loading);
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="sticky top-0 z-30 border-b border-line/80 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Brand />
          <nav className="hidden items-center gap-7 md:flex">
            <a href="/#features" className="text-sm text-muted hover:text-ink dark:hover:text-white">Features</a>
            <NavLink to="/templates" className={navClass}>Templates</NavLink>
            <a href="/#how" className="text-sm text-muted hover:text-ink dark:hover:text-white">How it works</a>
            <NavLink to="/about" className={navClass}>About</NavLink>
          </nav>
          <div className="flex items-center gap-2">
            {loading ? (
              <span className="btn-secondary pointer-events-none opacity-70">Checking session…</span>
            ) : user ? (
              <Link className="btn-primary" to="/app">Open workspace</Link>
            ) : (
              <>
                <Link className="btn-secondary hidden sm:inline-flex" to="/login">Sign in</Link>
                <Link className="btn-primary" to="/signup">Get started</Link>
              </>
            )}
            <button className="btn-secondary md:hidden" onClick={() => setOpen((value) => !value)} aria-label="Toggle navigation">
              {open ? <X size={16} /> : <Menu size={16} />}
            </button>
          </div>
        </div>
        {open ? (
          <div className="border-t border-line px-4 py-3 md:hidden dark:border-slate-800">
            <div className="flex flex-col gap-3 text-sm">
              <a href="/#features" onClick={() => setOpen(false)}>Features</a>
              <Link to="/templates" onClick={() => setOpen(false)}>Templates</Link>
              <a href="/#how" onClick={() => setOpen(false)}>How it works</a>
              <Link to="/about" onClick={() => setOpen(false)}>About</Link>
              {loading ? null : !user ? <Link to="/login" onClick={() => setOpen(false)}>Sign in</Link> : <Link to="/app" onClick={() => setOpen(false)}>Open workspace</Link>}
            </div>
          </div>
        ) : null}
      </header>
      <main id="main">
        <Outlet />
      </main>
      <footer className="mt-20 border-t border-line bg-white py-12 text-sm text-muted dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Brand />
            <p className="mt-3 max-w-sm leading-6">ResumeForge helps candidates present factual experience clearly, without invented qualifications.</p>
          </div>
          <div className="space-y-2">
            <p className="font-medium text-ink dark:text-white">Product</p>
            <Link className="block hover:text-ink" to="/templates">Templates</Link>
            <Link className="block hover:text-ink" to={user ? "/app/resumes/new" : "/signup"}>Create resume</Link>
            <Link className="block hover:text-ink" to={user ? "/app" : "/login"}>{loading ? "Account" : user ? "Workspace" : "Sign in"}</Link>
          </div>
          <div className="space-y-2">
            <p className="font-medium text-ink dark:text-white">Company</p>
            <Link className="block hover:text-ink" to="/about">About</Link>
            <Link className="block hover:text-ink" to="/privacy">Privacy</Link>
            <Link className="block hover:text-ink" to="/terms">Terms</Link>
          </div>
          <div className="space-y-2">
            <p className="font-medium text-ink dark:text-white">Trust</p>
            <p>Private account storage</p>
            <p>Argon2 password hashing</p>
            <p>Factual writing assistance</p>
          </div>
        </div>
        <div className="mx-auto mt-8 max-w-6xl border-t border-line px-4 pt-6 text-xs dark:border-slate-800">
          © {new Date().getFullYear()} ResumeForge AI. Developed by Bashair Shah Kakakhel.
        </div>
      </footer>
    </div>
  );
}
