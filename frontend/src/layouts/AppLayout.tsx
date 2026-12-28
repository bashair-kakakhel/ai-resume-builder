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
import { useState } from "react";
import { Brand } from "../components/Brand";
import { useAuth } from "../store/auth";
import { useTheme } from "../store/theme";

const links = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard },
  { to: "/app/resumes", label: "My resumes", icon: FileText },
  { to: "/app/resumes/new", label: "Create resume", icon: PlusSquare },
  { to: "/app/templates", label: "Templates", icon: LayoutTemplate },
  { to: "/app/assistant", label: "AI assistant", icon: Sparkles },
  { to: "/app/analysis", label: "Resume analysis", icon: BarChart3 },
  { to: "/app/versions", label: "Version history", icon: History },
  { to: "/app/profile", label: "My profile", icon: User },
  { to: "/app/settings", label: "Settings", icon: Settings },
  { to: "/app/help", label: "Help", icon: CircleHelp },
];

export function AppLayout() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const initials = (user?.full_name || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className={`${open ? "block" : "hidden"} border-r border-line bg-white p-4 dark:border-slate-800 dark:bg-slate-950 lg:block`}>
        <div className="mb-6 px-1">
          <Brand to="/app" />
        </div>
        <nav className="space-y-1">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/app" || link.to === "/app/resumes"}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm ${
                  isActive ? "bg-primary/10 font-medium text-primary" : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-900"
                }`
              }
            >
              <link.icon size={16} />
              {link.label}
            </NavLink>
          ))}
        </nav>
        <button
          className="btn-secondary mt-6 w-full"
          onClick={async () => {
            await logout();
            navigate("/login");
          }}
        >
          <LogOut size={16} /> Sign out
        </button>
      </aside>
      <div className="min-w-0">
        <header className="flex items-center justify-between gap-3 border-b border-line bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center gap-3">
            <button className="btn-secondary lg:hidden" onClick={() => setOpen((value) => !value)} aria-label="Toggle sidebar">
              <Menu size={16} />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs uppercase tracking-wide text-muted">Workspace</p>
              <p className="font-medium">{user?.full_name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select className="input w-auto py-2" value={theme} onChange={(event) => setTheme(event.target.value as "light" | "dark" | "system")} aria-label="Theme">
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="system">System</option>
            </select>
            <div className="hidden h-9 w-9 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary sm:grid">{initials}</div>
            <button className="btn-primary" onClick={() => navigate("/app/resumes/new")}>New resume</button>
          </div>
        </header>
        <main className="p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
