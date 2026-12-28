import type { ReactNode } from "react";
import type { Resume, ResumeContent, ResumeSettings } from "../types/resume";

type Props = {
  resume: Pick<Resume, "title" | "target_role" | "template_id">;
  content: ResumeContent;
  settings: ResumeSettings;
};

function dates(start?: string, end?: string, current?: boolean) {
  if (!start && !end && !current) return "";
  return `${start || ""} – ${current ? "Present" : end || ""}`.trim();
}

export function ResumePreview({ resume, content, settings }: Props) {
  const hidden = new Set(content.hiddenSections || settings.hidden_sections || []);
  const personal = content.personal;
  const accent = settings.accent_color || "#1D4E89";
  const twoCol = resume.template_id === "modern-executive";
  const pageWidth = settings.page_size === "Letter" ? 816 : 794;
  const pageHeight = settings.page_size === "Letter" ? 1056 : 1123;

  const Section = ({ title, children }: { title: string; children: ReactNode }) => (
    <section className="mb-3 break-inside-avoid">
      <h2 className="mb-1 border-b pb-1 text-[13px] font-semibold" style={{ borderColor: accent, color: resume.template_id === "minimal" ? "#111827" : accent }}>
        {title}
      </h2>
      {children}
    </section>
  );

  const body = (
    <>
      {!hidden.has("summary") && content.summary ? (
        <Section title="Professional Summary">
          <p className="whitespace-pre-wrap">{content.summary}</p>
        </Section>
      ) : null}
      {!hidden.has("education") && content.education?.length ? (
        <Section title="Education">
          {content.education.map((item, index) => (
            <div key={index} className="mb-2">
              <div className="flex justify-between gap-3 font-medium">
                <span>{item.degree} {item.fieldOfStudy}</span>
                <span className="text-slate-500">{dates(item.startDate, item.endDate, item.currentlyStudying)}</span>
              </div>
              <div className="text-slate-600">{item.institution} {item.gpa ? `· ${item.gpa}` : ""}</div>
              {item.coursework ? <div>Coursework: {item.coursework}</div> : null}
            </div>
          ))}
        </Section>
      ) : null}
      {!twoCol && !hidden.has("skills") && content.skills?.length ? (
        <Section title="Skills">
          <div className="flex flex-wrap gap-1.5">
            {content.skills.map((skill, index) => (
              <span key={index} className="rounded-full border px-2 py-0.5 text-[11px]">{skill.name}</span>
            ))}
          </div>
        </Section>
      ) : null}
      {!hidden.has("projects") && content.projects?.length ? (
        <Section title="Projects">
          {content.projects.map((item, index) => (
            <div key={index} className="mb-2">
              <div className="font-medium">{item.name}</div>
              <div className="text-slate-600">{item.technologies}</div>
              <p className="whitespace-pre-wrap">{item.description}</p>
            </div>
          ))}
        </Section>
      ) : null}
      {!hidden.has("experience") && content.experience?.length ? (
        <Section title="Experience">
          {content.experience.map((item, index) => (
            <div key={index} className="mb-2">
              <div className="flex justify-between gap-3 font-medium">
                <span>{item.jobTitle} · {item.company}</span>
                <span className="text-slate-500">{dates(item.startDate, item.endDate, item.currentlyWorking)}</span>
              </div>
              <p className="whitespace-pre-wrap">{item.responsibilities}</p>
            </div>
          ))}
        </Section>
      ) : null}
      {!hidden.has("internships") && content.internships?.length ? (
        <Section title="Internships">
          {content.internships.map((item, index) => (
            <div key={index} className="mb-2">
              <div className="font-medium">{item.title} · {item.organization}</div>
              <p className="whitespace-pre-wrap">{item.responsibilities}</p>
            </div>
          ))}
        </Section>
      ) : null}
      {!hidden.has("certifications") && content.certifications?.length ? (
        <Section title="Certifications">
          {content.certifications.map((item, index) => (
            <div key={index}>{item.name} · {item.issuer}</div>
          ))}
        </Section>
      ) : null}
      {!hidden.has("achievements") && content.achievements?.length ? (
        <Section title="Achievements">
          {content.achievements.map((item, index) => (
            <div key={index}><strong>{item.title}</strong> {item.description}</div>
          ))}
        </Section>
      ) : null}
    </>
  );

  return (
    <article
      className="resume-page mx-auto bg-white text-slate-900 shadow-card"
      style={{
        width: pageWidth,
        minHeight: pageHeight,
        padding: `${settings.page_margin}mm`,
        fontFamily: settings.font_family,
        fontSize: `${settings.font_size}pt`,
        lineHeight: settings.line_spacing,
      }}
    >
      {twoCol ? (
        <div className="grid grid-cols-[32%_1fr] gap-4">
          <aside className="rounded-lg p-3" style={{ background: `${accent}14` }}>
            {settings.show_photo && personal.photoUrl ? <img src={personal.photoUrl} alt="" className="mb-3 h-20 w-20 rounded-lg object-cover" /> : null}
            <h1 className="font-display text-2xl font-semibold">{personal.fullName || resume.title}</h1>
            <p className="text-slate-600">{personal.jobTitle || resume.target_role}</p>
            <div className="mt-3 space-y-1 text-[12px]">
              <div>{personal.email}</div>
              <div>{personal.phone}</div>
              <div>{personal.city} {personal.country}</div>
            </div>
            {!hidden.has("skills") && content.skills?.length ? (
              <div className="mt-4">
                <h2 className="mb-1 text-[12px] font-semibold" style={{ color: accent }}>Skills</h2>
                <div className="flex flex-wrap gap-1">{content.skills.map((skill, index) => <span key={index} className="text-[11px]">{skill.name}</span>)}</div>
              </div>
            ) : null}
          </aside>
          <div>{body}</div>
        </div>
      ) : (
        <>
          <header className="mb-4">
            {settings.show_photo && personal.photoUrl ? <img src={personal.photoUrl} alt="" className="mb-3 h-20 w-20 rounded-lg object-cover" /> : null}
            <h1 className="font-display text-3xl font-semibold" style={{ color: resume.template_id === "creative-professional" ? accent : undefined }}>
              {personal.fullName || resume.title}
            </h1>
            <p className="text-slate-600">{personal.jobTitle || resume.target_role}</p>
            <p className="text-[12px] text-slate-500">
              {[personal.email, personal.phone, personal.city, personal.country].filter(Boolean).join(" · ")}
            </p>
            <p className="text-[12px]">
              {[personal.linkedin, personal.github, personal.portfolio, personal.website].filter(Boolean).join(" · ")}
            </p>
          </header>
          {body}
        </>
      )}
    </article>
  );
}
