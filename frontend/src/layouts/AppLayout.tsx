import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { FileText, LayoutDashboard, PlusSquare, Sparkles, BarChart3, History, User, Settings, LogOut, Menu } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../store/auth";
import { useTheme } from "../store/theme";

const links = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard },
  { to: "/app/resumes", label: "My Resumes", icon: FileText },
  { to: "/app/resumes/new", label: "Create Resume", icon: PlusSquare },
  { to: "/app/templates", label: "Templates", icon: FileText },
  { to: "/app/assistant", label: "AI Assistant", icon: Sparkles },
  { to: "/app/analysis", label: "Resume Analysis", icon: BarChart3 },
  { to: "/app/versions", label: "Version History", icon: History },
  { to: "/app/profile", label: "My Profile", icon: User },
  { to: "/app/settings", label: "Settings", icon: Settings },
  { to: "/app/help", label: "Help", icon: FileText },
];

export function AppLayout() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_1fr]">
      <aside className={`${open ? "block" : "hidden"} border-r border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950 md:block`}>
        <div className="mb-6 font-display text-lg font-semibold text-primary">ResumeForge AI</div>
        <nav className="space-y-1">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/app"}
              className={({ isActive }) => `flex items-center gap-2 rounded-xl px-3 py-2 text-sm ${isActive ? "bg-indigo-50 text-primary dark:bg-slate-800" : "hover:bg-slate-50 dark:hover:bg-slate-900"}`}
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
          <LogOut size={16} /> Logout
        </button>
      </aside>
      <div>
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-950">
          <button className="btn-secondary md:hidden" onClick={() => setOpen((value) => !value)} aria-label="Toggle sidebar">
            <Menu size={16} />
          </button>
          <div>
            <p className="text-sm text-muted">Welcome back</p>
            <p className="font-medium">{user?.full_name}</p>
          </div>
          <div className="flex items-center gap-2">
            <select className="input w-auto" value={theme} onChange={(event) => setTheme(event.target.value as "light" | "dark" | "system")} aria-label="Theme">
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="system">System</option>
            </select>
            <button className="btn-primary" onClick={() => navigate("/app/resumes/new")}>Create New Resume</button>
          </div>
        </header>
        <main className="p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
