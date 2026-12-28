import { getTemplateTheme } from "../templates/catalog";

export function TemplateThumb({ templateId, accent }: { templateId: string; accent: string }) {
  const theme = getTemplateTheme(templateId);
  const twoCol = theme.layout === "two-column";
  const dark = theme.sidebar === "dark";
  const banner = theme.header === "banner";
  const centered = theme.header === "centered" || theme.header === "academic";

  return (
    <div className="h-full overflow-hidden rounded-lg bg-white shadow-sm">
      {theme.header === "creative" ? <div className="h-1.5" style={{ background: accent }} /> : null}
      {banner ? (
        <div className="px-3 py-2 text-white" style={{ background: accent }}>
          <div className="h-2 w-20 rounded bg-white/90" />
          <div className="mt-1 h-1.5 w-14 rounded bg-white/50" />
        </div>
      ) : null}
      <div className={`p-3 ${twoCol ? "grid grid-cols-[34%_1fr] gap-2" : ""}`}>
        {twoCol ? (
          <div className="rounded-md p-2" style={{ background: dark ? accent : `${accent}14`, color: dark ? "#fff" : undefined }}>
            <div className="h-2 w-12 rounded" style={{ background: dark ? "#fff" : accent }} />
            <div className={`mt-2 h-1.5 w-full rounded ${dark ? "bg-white/40" : "bg-slate-200"}`} />
            <div className={`mt-1.5 h-1.5 w-4/5 rounded ${dark ? "bg-white/40" : "bg-slate-200"}`} />
            <div className="mt-3 space-y-1">
              <div className={`h-1.5 rounded ${dark ? "bg-white/40" : "bg-slate-200"}`} />
              <div className={`h-1.5 w-5/6 rounded ${dark ? "bg-white/40" : "bg-slate-200"}`} />
            </div>
          </div>
        ) : null}
        <div>
          {theme.header === "student" ? <div className="mb-1 h-1 w-10 rounded" style={{ background: accent }} /> : null}
          {!banner ? (
            <div className={`h-2 rounded ${theme.heading === "plain" ? "w-20 bg-slate-800" : "w-24"} ${centered ? "mx-auto" : ""}`} style={theme.heading === "plain" ? undefined : { background: accent }} />
          ) : (
            <div className="h-1.5 w-16 rounded bg-slate-300" />
          )}
          {theme.header === "tech" ? <div className="mt-2 h-8 border-l-2 pl-2" style={{ borderColor: accent }}><div className="h-1.5 w-16 rounded bg-slate-200" /></div> : <div className={`mt-2 h-1.5 w-16 rounded bg-slate-200 ${centered ? "mx-auto" : ""}`} />}
          {centered ? <div className="mx-auto mt-2 h-px w-10" style={{ background: accent }} /> : null}
          <div className={`mt-3 space-y-1.5 ${theme.timeline ? "border-l-2 pl-2" : ""}`} style={theme.timeline ? { borderColor: accent } : undefined}>
            <div className="h-1.5 w-14 rounded" style={{ background: theme.heading === "plain" ? "#111827" : accent }} />
            <div className="h-1.5 w-full rounded bg-slate-200" />
            <div className="h-1.5 w-5/6 rounded bg-slate-200" />
          </div>
          {theme.header === "student" || theme.header === "tech" || theme.compact ? (
            <div className="mt-3 flex flex-wrap gap-1">
              {["React", "SQL", "Git"].map((item) => (
                <span key={item} className="rounded-full border px-1.5 py-0.5 text-[9px] text-slate-500">{item}</span>
              ))}
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="h-8 rounded bg-slate-100" />
              <div className="h-8 rounded bg-slate-100" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
