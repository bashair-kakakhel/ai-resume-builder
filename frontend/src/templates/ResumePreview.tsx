import type { CSSProperties, ReactNode } from "react";
import type { Resume, ResumeContent, ResumeSettings } from "../types/resume";
import { SECTION_LABELS } from "../types/resume";
import { getTemplateTheme, sectionOrderFor } from "./catalog";

type Props = {
  resume: Pick<Resume, "title" | "target_role" | "template_id">;
  content: ResumeContent;
  settings: ResumeSettings;
};

function dates(start?: string, end?: string, current?: boolean) {
  if (!start && !end && !current) return "";
  return `${start || ""} – ${current ? "Present" : end || ""}`.trim();
}

function text(value: unknown) {
  return typeof value === "string" ? value : "";
}

function heading(item: Record<string, unknown>) {
  return text(item.name) || text(item.title) || text(item.role) || text(item.organization);
}

function contactLine(personal: ResumeContent["personal"]) {
  return [personal.email, personal.phone, personal.city, personal.country].filter(Boolean).join(" · ");
}

function linkLine(personal: ResumeContent["personal"]) {
  return [personal.linkedin, personal.github, personal.portfolio, personal.website].filter(Boolean).join(" · ");
}

export function ResumePreview({ resume, content, settings }: Props) {
  const theme = getTemplateTheme(resume.template_id);
  const hidden = new Set([...(content.hiddenSections || []), ...(settings.hidden_sections || [])]);
  const personal = content.personal;
  const accent = settings.accent_color || "#1D4E89";
  const twoCol = theme.layout === "two-column";
  const pageWidth = settings.page_size === "Letter" ? 816 : 794;
  const pageHeight = settings.page_size === "Letter" ? 1056 : 1123;
  const order = sectionOrderFor(resume.template_id, content.sectionOrder, settings.section_order);
  const headingColor = theme.heading === "plain" ? "#111827" : accent;
  const headingBorder = theme.heading === "plain" ? "#e5e7eb" : accent;
  const fontFamily = theme.serif && (!settings.font_family || settings.font_family === "Inter")
    ? "Georgia, 'Times New Roman', serif"
    : settings.font_family;

  const Section = ({ title, children }: { title: string; children: ReactNode }) => (
    <section className={`${theme.compact ? "mb-2" : "mb-3"} break-inside-avoid ${theme.timeline ? "border-l-2 pl-3" : ""}`} style={theme.timeline ? { borderColor: accent } : undefined}>
      <h2
        className={`mb-1 pb-1 font-semibold ${theme.heading === "plain" || theme.heading === "compact" ? "" : "border-b"} ${theme.heading === "uppercase" ? "uppercase tracking-[0.08em]" : ""}`}
        style={{
          borderColor: headingBorder,
          color: headingColor,
          fontSize: `${theme.compact ? Math.max((settings.heading_size || 14) - 1, 11) : settings.heading_size || 14}pt`,
        }}
      >
        {title}
      </h2>
      {children}
    </section>
  );

  function renderGeneric(key: string, items: Record<string, unknown>[]) {
    const visible = items.filter((item) => heading(item) || text(item.proficiency) || text(item.description) || text(item.responsibilities) || text(item.email));
    if (!visible.length) return null;
    return (
      <Section title={SECTION_LABELS[key] || key}>
        {visible.map((item, index) => (
          <div key={index} className="mb-2">
            <div className="flex justify-between gap-3 font-medium">
              <span>{heading(item)}</span>
              <span className="text-slate-500">{dates(text(item.startDate), text(item.endDate)) || text(item.date) || text(item.duration)}</span>
            </div>
            <div className="text-slate-600">
              {[text(item.proficiency), text(item.role), text(item.organization), text(item.publisher), text(item.issuer), text(item.title) && heading(item) !== text(item.title) ? text(item.title) : ""]
                .filter(Boolean)
                .join(" · ")}
            </div>
            {text(item.email) || text(item.phone) ? <div className="text-slate-600">{[text(item.email), text(item.phone)].filter(Boolean).join(" · ")}</div> : null}
            {text(item.url) ? <div className="text-slate-600">{text(item.url)}</div> : null}
            {text(item.description) || text(item.responsibilities) ? (
              <p className="whitespace-pre-wrap">{text(item.description) || text(item.responsibilities)}</p>
            ) : null}
          </div>
        ))}
      </Section>
    );
  }

  function renderSection(key: string) {
    if (hidden.has(key)) return null;
    if (key === "summary" && content.summary) {
      return (
        <Section title="Professional Summary">
          <p className="whitespace-pre-wrap">{content.summary}</p>
        </Section>
      );
    }
    if (key === "education" && content.education?.length) {
      return (
        <Section title="Education">
          {content.education.map((item, index) => (
            <div key={index} className="mb-2">
              <div className="flex justify-between gap-3 font-medium">
                <span>{item.degree} {item.fieldOfStudy}</span>
                <span className="text-slate-500">{dates(item.startDate, item.endDate, item.currentlyStudying)}</span>
              </div>
              <div className="text-slate-600">{item.institution} {item.gpa ? `· ${item.gpa}` : ""}</div>
              {item.coursework ? <div>Coursework: {item.coursework}</div> : null}
              {item.description ? <p className="whitespace-pre-wrap">{item.description}</p> : null}
            </div>
          ))}
        </Section>
      );
    }
    if (key === "skills" && !twoCol && content.skills?.length) {
      return (
        <Section title="Skills">
          {theme.compact ? (
            <p>{content.skills.map((skill) => skill.name + (skill.proficiency ? ` (${skill.proficiency})` : "")).join(" · ")}</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {content.skills.map((skill, index) => (
                <span key={index} className="rounded-full border px-2 py-0.5 text-[11px]" style={{ borderColor: `${accent}55` }}>
                  {skill.name}{skill.proficiency ? ` · ${skill.proficiency}` : ""}
                </span>
              ))}
            </div>
          )}
        </Section>
      );
    }
    if (key === "projects" && content.projects?.length) {
      return (
        <Section title="Projects">
          {content.projects.map((item, index) => (
            <div key={index} className="mb-2">
              <div className="flex justify-between gap-3 font-medium">
                <span>{item.name}</span>
                <span className="text-slate-500">{dates(item.startDate, item.endDate)}</span>
              </div>
              <div className="text-slate-600">{[item.role, item.technologies].filter(Boolean).join(" · ")}</div>
              {item.description ? <p className="whitespace-pre-wrap">{item.description}</p> : null}
              {item.contributions ? <p className="whitespace-pre-wrap">{item.contributions}</p> : null}
              {[item.githubUrl, item.liveUrl].filter(Boolean).length ? (
                <div className="text-slate-600">{[item.githubUrl, item.liveUrl].filter(Boolean).join(" · ")}</div>
              ) : null}
            </div>
          ))}
        </Section>
      );
    }
    if (key === "experience" && content.experience?.length) {
      return (
        <Section title="Experience">
          {content.experience.map((item, index) => (
            <div key={index} className="mb-2">
              <div className="flex justify-between gap-3 font-medium">
                <span>{item.jobTitle} · {item.company}</span>
                <span className="text-slate-500">{dates(item.startDate, item.endDate, item.currentlyWorking)}</span>
              </div>
              <div className="text-slate-600">{[item.employmentType, item.location].filter(Boolean).join(" · ")}</div>
              {item.responsibilities ? <p className="whitespace-pre-wrap">{item.responsibilities}</p> : null}
              {item.achievements ? <p className="whitespace-pre-wrap">{item.achievements}</p> : null}
            </div>
          ))}
        </Section>
      );
    }
    if (key === "internships" && content.internships?.some((item) => item.title || item.organization || item.responsibilities)) {
      return (
        <Section title="Internships">
          {content.internships.filter((item) => item.title || item.organization || item.responsibilities).map((item, index) => (
            <div key={index} className="mb-2">
              <div className="flex justify-between gap-3 font-medium">
                <span>{item.title} · {item.organization}</span>
                <span className="text-slate-500">{item.duration}</span>
              </div>
              {item.technologies ? <div className="text-slate-600">{item.technologies}</div> : null}
              {item.responsibilities ? <p className="whitespace-pre-wrap">{item.responsibilities}</p> : null}
            </div>
          ))}
        </Section>
      );
    }
    if (key === "certifications" && content.certifications?.some((item) => item.name || item.issuer)) {
      return (
        <Section title="Certifications">
          {content.certifications.filter((item) => item.name || item.issuer).map((item, index) => (
            <div key={index} className="mb-1">
              <strong>{item.name}</strong> · {item.issuer}{item.issueDate ? ` · ${item.issueDate}` : ""}
            </div>
          ))}
        </Section>
      );
    }
    if (key === "achievements" && content.achievements?.some((item) => item.title || item.description)) {
      return (
        <Section title="Achievements">
          {content.achievements.filter((item) => item.title || item.description).map((item, index) => (
            <div key={index} className="mb-1">
              <strong>{item.title}</strong>
              {item.organization ? ` · ${item.organization}` : ""}
              {item.description ? <div>{item.description}</div> : null}
            </div>
          ))}
        </Section>
      );
    }
    if (["languages", "volunteer", "leadership", "publications", "workshops", "conferences", "references", "interests"].includes(key)) {
      return renderGeneric(key, ((content as any)[key] || []) as Record<string, unknown>[]);
    }
    if (key === "custom" && content.customSections?.length) {
      return (
        <>
          {content.customSections.map((item, index) => (
            item.title || item.content ? (
              <Section key={index} title={item.title || "Custom section"}>
                <p className="whitespace-pre-wrap">{item.content}</p>
              </Section>
            ) : null
          ))}
        </>
      );
    }
    return null;
  }

  const body = <>{order.map((key) => <div key={key}>{renderSection(key)}</div>)}</>;
  const photo = settings.show_photo && personal.photoUrl ? (
    <img src={personal.photoUrl} alt="" className="mb-3 h-20 w-20 rounded-lg object-cover" />
  ) : null;
  const darkSidebar = theme.sidebar === "dark";
  const sidebarStyle: CSSProperties = darkSidebar
    ? { background: accent, color: "#fff" }
    : { background: `${accent}14` };
  const banner = theme.header === "banner";
  const centered = theme.header === "centered" || theme.header === "academic";

  return (
    <article
      className="resume-page mx-auto bg-white text-slate-900 shadow-card"
      data-template={theme.id}
      style={{
        width: pageWidth,
        minHeight: pageHeight,
        padding: banner ? 0 : `${settings.page_margin}mm`,
        fontFamily,
        fontSize: `${settings.font_size}pt`,
        lineHeight: settings.line_spacing,
      }}
    >
      {twoCol ? (
        <div className="grid grid-cols-[32%_1fr] gap-4" style={{ padding: `${settings.page_margin}mm` }}>
          <aside className="rounded-lg p-3" style={sidebarStyle}>
            {photo}
            <h1 className="font-display text-2xl font-semibold">{personal.fullName || resume.title}</h1>
            <p className={darkSidebar ? "text-white/80" : "text-slate-600"}>{personal.jobTitle || resume.target_role}</p>
            <div className={`mt-3 space-y-1 text-[12px] ${darkSidebar ? "text-white/90" : ""}`}>
              <div>{personal.email}</div>
              <div>{personal.phone}</div>
              <div>{[personal.city, personal.country].filter(Boolean).join(" ")}</div>
              {personal.linkedin ? <div>{personal.linkedin}</div> : null}
              {personal.github ? <div>{personal.github}</div> : null}
              {personal.portfolio ? <div>{personal.portfolio}</div> : null}
              {personal.website ? <div>{personal.website}</div> : null}
            </div>
            {!hidden.has("skills") && content.skills?.length ? (
              <div className="mt-4">
                <h2 className="mb-1 text-[12px] font-semibold" style={{ color: darkSidebar ? "#fff" : accent }}>Skills</h2>
                <div className="flex flex-wrap gap-1">{content.skills.map((skill, index) => <span key={index} className="text-[11px]">{skill.name}</span>)}</div>
              </div>
            ) : null}
          </aside>
          <div>{body}</div>
        </div>
      ) : (
        <>
          {theme.header === "creative" ? <div className="h-2" style={{ background: accent, margin: `-${settings.page_margin}mm -${settings.page_margin}mm 16px` }} /> : null}
          <div style={{ padding: banner ? `${settings.page_margin}mm` : 0 }}>
            {banner ? (
              <header className="-mx-[length:var(--banner)] mb-4 px-[length:var(--banner)] py-5 text-white" style={{ ["--banner" as string]: `${settings.page_margin}mm`, background: accent, marginLeft: `-${settings.page_margin}mm`, marginRight: `-${settings.page_margin}mm`, paddingLeft: `${settings.page_margin}mm`, paddingRight: `${settings.page_margin}mm` }}>
                {photo}
                <h1 className="text-3xl font-semibold">{personal.fullName || resume.title}</h1>
                <p className="text-white/85">{personal.jobTitle || resume.target_role}</p>
                <p className="mt-2 text-[12px] text-white/80">{contactLine(personal)}</p>
                <p className="text-[12px] text-white/80">{linkLine(personal)}</p>
              </header>
            ) : (
              <header className={`mb-4 ${theme.header === "tech" ? "border-l-4 pl-3" : ""} ${centered ? "text-center" : ""}`} style={theme.header === "tech" ? { borderColor: accent } : undefined}>
                {theme.header === "student" ? <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: accent }}>Student resume</p> : null}
                {photo}
                <h1 className="font-display text-3xl font-semibold" style={{ color: theme.header === "creative" || centered ? accent : undefined }}>
                  {personal.fullName || resume.title}
                </h1>
                <p className="text-slate-600">{personal.jobTitle || resume.target_role}</p>
                {centered ? <div className="mx-auto my-2 h-px w-24" style={{ background: accent }} /> : null}
                <p className="text-[12px] text-slate-500">{contactLine(personal)}</p>
                <p className="text-[12px]">{linkLine(personal)}</p>
              </header>
            )}
            {body}
          </div>
        </>
      )}
    </article>
  );
}
