import { Link } from "react-router-dom";

export function Brand({ to = "/", compact = false }: { to?: string; compact?: boolean }) {
  return (
    <Link to={to} className="flex items-center gap-2.5">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-[11px] font-bold tracking-wide text-white">RF</span>
      {compact ? null : (
        <span className="leading-tight">
          <span className="block font-display text-[15px] font-semibold tracking-tight">ResumeForge</span>
          <span className="hidden text-[11px] text-muted sm:block">Professional resume studio</span>
        </span>
      )}
    </Link>
  );
}
