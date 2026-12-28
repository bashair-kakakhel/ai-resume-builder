import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  BarChart3,
  CircleHelp,
  FileText,
  History,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  PlusSquare,
  Settings,
  Sparkles,
  User,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Brand } from "../components/Brand";
import { useAuth } from "../store/auth";
import { useTheme } from "../store/theme";

const groups = [
  {
    label: "Workspace",
    links: [
      { to: "/app", label: "Dashboard", icon: LayoutDashboard },
      { to: "/app/resumes", label: "My resumes", icon: FileText },
      { to: "/app/resumes/new", label: "Create resume", icon: PlusSquare },
      { to: "/app/templates", label: "Templates", icon: LayoutTemplate },
    ],
  },
  {
    label: "Intelligence",
    links: [
      { to: "/app/assistant", label: "AI assistant", icon: Sparkles },
      { to: "/app/analysis", label: "Resume analysis", icon: BarChart3 },
      { to: "/app/versions", label: "Version history", icon: History },
    ],
  },
  {
    label: "Account",
    links: [
      { to: "/app/profile", label: "My profile", icon: User },
      { to: "/app/settings", label: "Settings", icon: Settings },
      { to: "/app/help", label: "Help", icon: CircleHelp },
    ],
  },
];

export function AppLayout() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const initials = useMemo(
    () => (user?.full_name || "U").split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join(""),
    [user?.full_name],
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[272px_1fr]">
      <a className="skip-link" href="#workspace-main">Skip to workspace</a>
      {open ? <button className="fixed inset-0 z-20 bg-slate-950/30 lg:hidden" aria-label="Close navigation" onClick={() => setOpen(false)} /> : null}
      <aside className={`${open ? "fixed inset-y-0 left-0 z-30 w-[272px]" : "hidden"} border-r border-line bg-white p-4 dark:border-slate-800 dark:bg-slate-950 lg:sticky lg:top-0 lg:block lg:h-screen lg:overflow-y-auto`}>
        <div className="mb-6 px-1">
          <Brand to="/app" />
        </div>
        <nav className="space-y-5">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{group.label}</p>
              <div className="space-y-1">
                {group.links.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.to === "/app" || link.to === "/app/resumes"}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}
                  >
                    <link.icon size={16} />
                    {link.label}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="mt-6 rounded-2xl border border-line p-3 dark:border-slate-800">
          <div className="flex items-center gap-3">
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt="" className="h-9 w-9 rounded-full object-cover" />
            ) : (
              <div className="grid h-9 w-9 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{initials}</div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user?.full_name}</p>
              <p className="truncate text-xs text-muted">{user?.email}</p>
            </div>
          </div>
          <button
            className="btn-secondary mt-3 w-full"
            onClick={async () => {
              await logout();
              navigate("/login");
            }}
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-white/90 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
          <div className="flex items-center gap-3">
            <button className="btn-secondary lg:hidden" onClick={() => setOpen((value) => !value)} aria-label="Toggle sidebar">
              <Menu size={16} />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs uppercase tracking-wide text-muted">Signed in</p>
              <p className="font-medium">{user?.full_name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select className="input w-[6.5rem] py-2" value={theme} onChange={(event) => setTheme(event.target.value as "light" | "dark" | "system")} aria-label="Theme">
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="system">System</option>
            </select>
            <button className="btn-secondary hidden md:inline-flex" onClick={() => navigate("/app/assistant")}>AI assistant</button>
            <button className="btn-primary" onClick={() => navigate("/app/resumes/new")}>New resume</button>
          </div>
        </header>
        <main id="workspace-main" className="shell-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
