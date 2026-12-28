import { Link } from "react-router-dom";

export function Brand({ to = "/", compact = false }: { to?: string; compact?: boolean }) {
  return (
    <Link to={to} className="flex items-center gap-2.5" aria-label="ResumeForge home">
      <span className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-xl bg-primary text-white shadow-sm">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
          <path d="M7 5.5h7.5A2.5 2.5 0 0 1 17 8v11.5H9.5A2.5 2.5 0 0 1 7 17V5.5Z" stroke="currentColor" strokeWidth="1.7" />
          <path d="M9.5 9h5M9.5 12h5M9.5 15h3.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      </span>
      {compact ? null : (
        <span className="leading-tight">
          <span className="block font-display text-[15px] font-semibold tracking-tight">ResumeForge</span>
          <span className="hidden text-[11px] text-muted sm:block">Professional resume studio</span>
        </span>
      )}
    </Link>
  );
}
