import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { GripVertical } from "lucide-react";
import { DndContext, closestCenter } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { api, apiError } from "../services/api";
import { useAuth } from "../store/auth";
import { ResumePreview } from "../templates/ResumePreview";
import { TEMPLATE_OPTIONS } from "../templates/catalog";
import type { Resume, ResumeContent, ResumeSettings } from "../types/resume";
import { SECTION_LABELS, TARGET_ROLES } from "../types/resume";

const FONT_OPTIONS = ["Inter", "Georgia", "Garamond", "Calibri", "Times New Roman"];

const FIELD_LABELS: Record<string, string> = {
  institution: "Institution",
  degree: "Degree",
  fieldOfStudy: "Field of study",
  startDate: "Start date",
  endDate: "End date",
  currentlyStudying: "Currently studying",
  gpa: "GPA",
  location: "Location",
  coursework: "Coursework",
  description: "Description",
  name: "Name",
  role: "Role",
  technologies: "Technologies",
  contributions: "Contributions",
  githubUrl: "GitHub URL",
  liveUrl: "Live URL",
  company: "Company",
  jobTitle: "Job title",
  employmentType: "Employment type",
  currentlyWorking: "Currently working",
  responsibilities: "Responsibilities",
  achievements: "Achievements",
  title: "Title",
  organization: "Organization",
  duration: "Duration",
  issuer: "Issuer",
  issueDate: "Issue date",
  expiryDate: "Expiry date",
  credentialId: "Credential ID",
  credentialUrl: "Credential URL",
  proficiency: "Proficiency",
  date: "Date",
};

function fieldLabel(key: string) {
  return FIELD_LABELS[key] || key.replace(/([A-Z])/g, " $1").replace(/^./, (value) => value.toUpperCase());
}

function SortableSection({ id, active, onClick }: { id: string; active: boolean; onClick: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex w-full items-center justify-between rounded-lg px-2 py-1 text-sm ${active ? "bg-primary/10 font-medium text-primary" : "hover:bg-slate-50 dark:hover:bg-slate-900"}`}
    >
      <button type="button" className="flex-1 px-1 py-1.5 text-left" onClick={onClick}>
        {SECTION_LABELS[id] || id}
      </button>
      <button type="button" className="px-1 text-muted" aria-label={`Reorder ${SECTION_LABELS[id] || id}`} {...attributes} {...listeners}>
        <GripVertical size={14} />
      </button>
    </div>
  );
}

function uid() {
  return crypto.randomUUID();
}

export function ResumeEditorPage() {
  const { id } = useParams();
  const user = useAuth((state) => state.user);
  const [params] = useSearchParams();
  const [resume, setResume] = useState<Resume | null>(null);
  const [section, setSection] = useState(params.get("section") || "personal");
  const [tab, setTab] = useState<"editor" | "preview">(params.get("preview") ? "preview" : "editor");
  const [saveState, setSaveState] = useState("Saved");
  const [zoom, setZoom] = useState(0.72);
  const [history, setHistory] = useState<ResumeContent[]>([]);
  const [future, setFuture] = useState<ResumeContent[]>([]);
  const [aiPreview, setAiPreview] = useState<any>(null);
  const [loadError, setLoadError] = useState("");
  const timer = useRef<number | null>(null);

  useEffect(() => {
    setLoadError("");
    api.get(`/resumes/${id}`).then(({ data }) => setResume(data)).catch((err) => setLoadError(apiError(err, "Unable to open this resume.")));
  }, [id]);

  useEffect(() => {
    const nextSection = params.get("section");
    if (nextSection) setSection(nextSection);
    if (params.get("preview")) setTab("preview");
  }, [params]);

  const content = resume?.content;

  function pushHistory(next: ResumeContent) {
    if (!content) return;
    setHistory((items) => [...items.slice(-30), content]);
    setFuture([]);
    updateContent(next, false);
  }

  function updateContent(next: ResumeContent, record = true) {
    if (!resume) return;
    if (record) {
      setHistory((items) => [...items.slice(-30), resume.content]);
      setFuture([]);
    }
    const updated = { ...resume, content: next, summary: next.summary };
    setResume(updated);
    setSaveState("Saving…");
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      try {
        const { data } = await api.patch(`/resumes/${resume.id}`, { content: next, summary: next.summary, title: resume.title, template_id: resume.template_id });
        setResume(data);
        setSaveState("Saved");
      } catch {
        setSaveState("Save failed — retrying");
        toast.error("Autosave failed. Your edits remain on this page.");
      }
    }, 700);
  }

  async function saveNow() {
    if (!resume) return;
    try {
      const { data } = await api.patch(`/resumes/${resume.id}`, { content: resume.content, title: resume.title });
      setResume(data);
      setSaveState("Saved");
      toast.success("Resume saved");
    } catch (err: any) {
      setSaveState("Save failed");
      toast.error(apiError(err, "Unable to save this resume."));
    }
  }

  async function runAI(path: string, payload: object) {
    try {
      const { data } = await api.post(path, payload);
      setAiPreview(data);
      return data;
    } catch (err: any) {
      toast.error(apiError(err, "The assistant could not complete that action."));
      return null;
    }
  }

  async function saveSettings(patch: Partial<ResumeSettings>) {
    if (!resume) return;
    try {
      const { data } = await api.patch(`/resumes/${resume.id}/settings`, patch);
      setResume(data);
      toast.success("Design updated");
    } catch (err: any) {
      toast.error(apiError(err, "Unable to update resume design."));
    }
  }

  async function download(format: "pdf" | "docx") {
    if (!resume) return;
    try {
      const response = await api.post(`/resumes/${resume.id}/export/${format}`, {}, { responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${resume.title}.${format}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      toast.error(apiError(err, "Add your full name, email, and target role before exporting."));
    }
  }

  const order = content?.sectionOrder?.length ? content.sectionOrder : Object.keys(SECTION_LABELS);

  if (loadError) return <div className="card p-6 text-sm text-danger">{loadError} <Link className="text-primary" to="/app/resumes">Back to resumes</Link></div>;
  if (!resume || !content) return <div className="card h-64 animate-pulse" />;

  return (
    <div className="space-y-4">
      <div className="card sticky top-[4.5rem] z-[9] flex flex-wrap items-center gap-2 p-3">
        <input className="input max-w-xs" aria-label="Resume title" value={resume.title} onChange={(e) => setResume({ ...resume, title: e.target.value })} onBlur={saveNow} />
        <button className="btn-secondary" onClick={() => { const prev = history.at(-1); if (!prev) return; setFuture([content, ...future]); setHistory(history.slice(0, -1)); updateContent(prev, false); }}>Undo</button>
        <button className="btn-secondary" onClick={() => { const next = future[0]; if (!next) return; setHistory([...history, content]); setFuture(future.slice(1)); updateContent(next, false); }}>Redo</button>
        <button className="btn-primary" onClick={saveNow}>Save</button>
        <span className="text-sm text-muted">{saveState}</span>
        <select className="input w-auto" aria-label="Target role" value={resume.target_role} onChange={async (e) => {
          try {
            const { data } = await api.patch(`/resumes/${resume.id}`, { target_role: e.target.value });
            setResume(data);
          } catch (err: any) {
            toast.error(apiError(err, "Unable to update the target role."));
          }
        }}>
          {TARGET_ROLES.map((role) => <option key={role}>{role}</option>)}
        </select>
        <select className="input w-auto" aria-label="Resume template" value={resume.template_id} onChange={async (e) => {
          try {
            const { data } = await api.patch(`/resumes/${resume.id}/template`, { template_id: e.target.value });
            setResume(data);
            toast.success("Template updated");
          } catch (err: any) {
            toast.error(apiError(err, "Unable to change this template."));
          }
        }}>
          {TEMPLATE_OPTIONS.map((template) => <option key={template.id} value={template.id}>{template.name}</option>)}
        </select>
        <div className="ml-auto flex flex-wrap gap-2">
          <Link className="btn-secondary" to="/app/assistant">AI assistant</Link>
          <button className="btn-secondary" onClick={() => setTab("preview")}>Preview</button>
          <button className="btn-secondary" onClick={() => download("pdf")}>PDF</button>
          <button className="btn-secondary" onClick={() => download("docx")}>DOCX</button>
          <button className="btn-secondary" onClick={async () => {
            try {
              await api.post(`/resumes/${resume.id}/versions`, { label: "Manual save" });
              toast.success("Version saved");
            } catch (err: any) {
              toast.error(apiError(err, "Unable to save this version."));
            }
          }}>Save version</button>
        </div>
      </div>

      <div className="flex gap-2 md:hidden">
        <button className={tab === "editor" ? "btn-primary" : "btn-secondary"} onClick={() => setTab("editor")}>Editor</button>
        <button className={tab === "preview" ? "btn-primary" : "btn-secondary"} onClick={() => setTab("preview")}>Preview</button>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {[
          ["Contact details", Boolean(content.personal.fullName && content.personal.email), "personal"],
          ["Summary", Boolean(content.summary.trim()), "summary"],
          ["Education or experience", Boolean(content.education.length || content.projects.length || content.experience.length), content.education.length ? "education" : "projects"],
        ].map(([label, done, target]) => (
          <button key={String(label)} className="card p-3 text-left" onClick={() => setSection(String(target))}>
            <p className="text-xs uppercase tracking-wide text-muted">{done ? "Complete" : "Needs attention"}</p>
            <p className="mt-1 text-sm font-medium">{label}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[240px_1fr_420px]">
        <aside className={`card space-y-4 p-3 ${tab === "preview" ? "hidden xl:block" : ""}`}>
          <DndContext collisionDetection={closestCenter} onDragEnd={(event) => {
            const { active, over } = event;
            if (!over || active.id === over.id) return;
            const oldIndex = order.indexOf(String(active.id));
            const newIndex = order.indexOf(String(over.id));
            pushHistory({ ...content, sectionOrder: arrayMove(order, oldIndex, newIndex) });
          }}>
            <SortableContext items={order} strategy={verticalListSortingStrategy}>
              {order.map((key) => <SortableSection key={key} id={key} active={section === key} onClick={() => setSection(key)} />)}
            </SortableContext>
          </DndContext>
          <div className="border-t border-line pt-3 dark:border-slate-800">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Design</p>
            <label className="label" htmlFor="resume-font">Font</label>
            <select id="resume-font" className="input mb-2" value={resume.settings.font_family} onChange={(e) => saveSettings({ font_family: e.target.value })}>
              {FONT_OPTIONS.map((font) => <option key={font}>{font}</option>)}
            </select>
            <label className="label" htmlFor="resume-page-size">Page size</label>
            <select id="resume-page-size" className="input mb-2" value={resume.settings.page_size} onChange={(e) => saveSettings({ page_size: e.target.value })}>
              <option>A4</option>
              <option>Letter</option>
            </select>
            <label className="label" htmlFor="resume-font-size">Font size (pt)</label>
            <input id="resume-font-size" className="input mb-2" type="number" min={9} max={14} value={resume.settings.font_size} onChange={(e) => saveSettings({ font_size: Number(e.target.value) })} />
            <label className="label" htmlFor="resume-heading-size">Heading size (pt)</label>
            <input id="resume-heading-size" className="input mb-2" type="number" min={11} max={18} value={resume.settings.heading_size} onChange={(e) => saveSettings({ heading_size: Number(e.target.value) })} />
            <label className="label" htmlFor="resume-line-spacing">Line spacing</label>
            <input id="resume-line-spacing" className="input mb-2" type="number" min={1} max={2} step={0.05} value={resume.settings.line_spacing} onChange={(e) => saveSettings({ line_spacing: Number(e.target.value) })} />
            <label className="label" htmlFor="resume-accent">Accent color</label>
            <input id="resume-accent" className="input mb-2 h-10" type="color" value={resume.settings.accent_color || "#1D4E89"} onChange={(e) => saveSettings({ accent_color: e.target.value })} />
            <label className="label" htmlFor="resume-margin">Margin (mm)</label>
            <input id="resume-margin" className="input" type="number" min={8} max={30} value={resume.settings.page_margin} onChange={(e) => saveSettings({ page_margin: Number(e.target.value) })} />
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={resume.settings.show_photo} onChange={(e) => saveSettings({ show_photo: e.target.checked })} />
              Show photo on resume
            </label>
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={content.hiddenSections?.includes(section) || false} onChange={(e) => {
                const hiddenSections = e.target.checked
                  ? [...(content.hiddenSections || []), section]
                  : (content.hiddenSections || []).filter((item) => item !== section);
                updateContent({ ...content, hiddenSections });
              }} />
              Hide current section in preview
            </label>
          </div>
        </aside>

        <section className={`card p-4 ${tab === "preview" ? "hidden xl:block" : ""}`}>
          {section === "personal" ? (
            <div className="grid gap-3 md:grid-cols-2">
              {Object.entries({ fullName: "Full Name", jobTitle: "Professional Job Title", email: "Email Address", phone: "Phone Number", city: "City", country: "Country", linkedin: "LinkedIn URL", github: "GitHub URL", portfolio: "Portfolio URL", website: "Personal Website", photoUrl: "Photo URL" }).map(([key, label]) => (
                <div key={key}>
                  <label className="label" htmlFor={`personal-${key}`}>{label}</label>
                  <input id={`personal-${key}`} className="input" value={(content.personal as any)[key] || ""} onChange={(e) => updateContent({ ...content, personal: { ...content.personal, [key]: e.target.value } })} />
                </div>
              ))}
              {user?.avatar_url ? (
                <div className="md:col-span-2">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      updateContent({ ...content, personal: { ...content.personal, photoUrl: user.avatar_url } });
                      saveSettings({ show_photo: true });
                    }}
                  >
                    Use profile photo
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}

          {section === "summary" ? (
            <div>
              <label className="label" htmlFor="resume-summary">Professional Summary</label>
              <textarea id="resume-summary" className="input min-h-40" value={content.summary} onChange={(e) => updateContent({ ...content, summary: e.target.value })} />
              <p className="mt-1 text-xs text-muted">{content.summary.length} characters · {content.summary.trim() ? content.summary.trim().split(/\s+/).length : 0} words</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="btn-secondary" onClick={() => runAI("/ai/generate-summary", { resume_id: resume.id, style: "professional" })}>Generate with AI</button>
                <button className="btn-secondary" onClick={() => runAI("/ai/improve-summary", { resume_id: resume.id, text: content.summary })}>Improve with AI</button>
                <button className="btn-secondary" onClick={() => runAI("/ai/check-grammar", { resume_id: resume.id, text: content.summary })}>Grammar Check</button>
                <button className="btn-secondary" onClick={() => updateContent({ ...content, summary: content.summary.split(/\s+/).slice(0, 50).join(" ") })}>Shorten</button>
              </div>
            </div>
          ) : null}

          {section === "skills" ? (
            <SkillsEditor content={content} resumeId={resume.id} onChange={updateContent} />
          ) : null}

          {["education", "projects", "experience", "internships", "certifications", "achievements", "languages", "volunteer", "leadership", "publications", "workshops", "conferences", "references", "interests"].includes(section) ? (
            <RepeatableEditor section={section} content={content} onChange={updateContent} resumeId={resume.id} />
          ) : null}

          {section === "custom" ? (
            <div className="space-y-3">
              <button className="btn-secondary" onClick={() => updateContent({ ...content, customSections: [...content.customSections, { title: "Custom Section", content: "" }] })}>Add custom section</button>
              {content.customSections.map((item, index) => (
                <div key={index} className="space-y-2 rounded-xl border border-line p-3 dark:border-slate-800">
                  <label className="label" htmlFor={`custom-title-${index}`}>Section title</label>
                  <input id={`custom-title-${index}`} className="input" value={item.title} onChange={(e) => {
                    const customSections = content.customSections.slice();
                    customSections[index] = { ...item, title: e.target.value };
                    updateContent({ ...content, customSections });
                  }} />
                  <label className="label" htmlFor={`custom-content-${index}`}>Section content</label>
                  <textarea id={`custom-content-${index}`} className="input min-h-24" value={item.content} onChange={(e) => {
                    const customSections = content.customSections.slice();
                    customSections[index] = { ...item, content: e.target.value };
                    updateContent({ ...content, customSections });
                  }} />
                  <button type="button" className="btn-secondary" onClick={() => updateContent({ ...content, customSections: content.customSections.filter((_, i) => i !== index) })}>Delete section</button>
                </div>
              ))}
            </div>
          ) : null}

          {aiPreview ? (
            <div className="mt-6 rounded-xl border border-primary/15 bg-primary/5 p-4 text-sm dark:bg-slate-900">
              <p className="font-medium">Suggestion ({aiPreview.source || "local"})</p>
              {aiPreview.text ? <p className="mt-2 whitespace-pre-wrap">{aiPreview.text}</p> : null}
              {aiPreview.suggested ? <p className="mt-2 whitespace-pre-wrap">{aiPreview.suggested}</p> : null}
              {aiPreview.bullets ? <ul className="mt-2 list-disc pl-5">{aiPreview.bullets.map((item: string) => <li key={item}>{item}</li>)}</ul> : null}
              {aiPreview.suggestions ? aiPreview.suggestions.map((item: any, index: number) => (
                <div key={index} className="mt-2">
                  <p><strong>Original:</strong> {item.original}</p>
                  <p><strong>Suggested:</strong> {item.suggested}</p>
                  <p className="text-muted">{item.reason}</p>
                  <button className="btn-secondary mt-1" onClick={() => updateContent({ ...content, summary: content.summary.replace(item.original, item.suggested) })}>Accept</button>
                </div>
              )) : null}
              {aiPreview.recommended ? (
                <div className="mt-2 space-y-2">
                  {aiPreview.recommended.map((item: any) => (
                    <div key={item.skill} className="flex items-start justify-between gap-2">
                      <p>{item.skill}: {item.reason}</p>
                      <button className="btn-secondary" onClick={() => {
                        if (content.skills.some((skill) => skill.name.toLowerCase() === item.skill.toLowerCase())) {
                          toast.success(`${item.skill} is already on this resume`);
                          return;
                        }
                        updateContent({ ...content, skills: [...content.skills, { name: item.skill, category: "technical" }] });
                      }}>Confirm add</button>
                    </div>
                  ))}
                </div>
              ) : null}
              {aiPreview.text || aiPreview.suggested ? (
                <button className="btn-primary mt-3" onClick={() => updateContent({ ...content, summary: aiPreview.text || aiPreview.suggested })}>Insert into resume</button>
              ) : null}
            </div>
          ) : null}
        </section>

        <section className={`overflow-auto ${tab === "editor" ? "hidden xl:block" : ""}`}>
          <div className="mb-2 flex gap-2">
            <button className="btn-secondary" onClick={() => setZoom((value) => Math.min(1.2, value + 0.08))}>Zoom in</button>
            <button className="btn-secondary" onClick={() => setZoom((value) => Math.max(0.4, value - 0.08))}>Zoom out</button>
            <button className="btn-secondary" onClick={() => setZoom(0.72)}>Fit</button>
          </div>
          <div style={{ transform: `scale(${zoom})`, transformOrigin: "top left" }}>
            <ResumePreview resume={resume} content={content} settings={resume.settings} />
          </div>
        </section>
      </div>
    </div>
  );
}

function SkillsEditor({ content, resumeId, onChange }: { content: ResumeContent; resumeId: string; onChange: (content: ResumeContent) => void }) {
  const [name, setName] = useState("");
  const [recs, setRecs] = useState<any>(null);
  return (
    <div>
      <div className="flex gap-2">
        <input className="input" aria-label="Add a skill" placeholder="Add a skill" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn-primary" onClick={() => {
          if (!name.trim()) return;
          onChange({ ...content, skills: [...content.skills, { name: name.trim(), category: "technical" }] });
          setName("");
        }}>Add</button>
        <button className="btn-secondary" onClick={async () => {
          try {
            setRecs((await api.post("/ai/recommend-skills", { resume_id: resumeId })).data);
          } catch (err: any) {
            toast.error(apiError(err, "Unable to recommend skills."));
          }
        }}>Recommend skills</button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {content.skills.map((skill, index) => (
          <span key={`${skill.name}-${index}`} className="rounded-full border border-line bg-slate-50 px-3 py-1 text-sm dark:border-slate-700 dark:bg-slate-800">
            {skill.name}
            <button className="ml-2" aria-label={`Remove ${skill.name}`} onClick={() => onChange({ ...content, skills: content.skills.filter((_, i) => i !== index) })}>×</button>
          </span>
        ))}
      </div>
      {recs ? (
        <div className="mt-4 space-y-2 text-sm">
          <p className="font-medium">Recommended skills — confirm before adding</p>
          {recs.recommended.map((item: any) => (
            <div key={item.skill} className="flex justify-between gap-2">
              <span>{item.skill}: {item.reason}</span>
              <button className="btn-secondary" onClick={() => {
                if (content.skills.some((skill) => skill.name.toLowerCase() === item.skill.toLowerCase())) {
                  toast.success(`${item.skill} is already on this resume`);
                  return;
                }
                onChange({ ...content, skills: [...content.skills, { name: item.skill, category: "technical" }] });
              }}>Confirm</button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

const SECTION_BLANKS: Record<string, Record<string, string | boolean>> = {
  education: { institution: "", degree: "", fieldOfStudy: "", startDate: "", endDate: "", currentlyStudying: false, gpa: "", location: "", coursework: "", description: "" },
  projects: { name: "", role: "", startDate: "", endDate: "", technologies: "", description: "", contributions: "", githubUrl: "", liveUrl: "" },
  experience: { company: "", jobTitle: "", employmentType: "", location: "", startDate: "", endDate: "", currentlyWorking: false, responsibilities: "", achievements: "" },
  internships: { title: "", organization: "", duration: "", technologies: "", responsibilities: "" },
  certifications: { name: "", issuer: "", issueDate: "", expiryDate: "", credentialId: "", credentialUrl: "" },
  achievements: { title: "", organization: "", date: "", description: "" },
  languages: { name: "", proficiency: "" },
  volunteer: { organization: "", role: "", startDate: "", endDate: "", description: "" },
  leadership: { title: "", organization: "", startDate: "", endDate: "", description: "" },
  publications: { title: "", publisher: "", date: "", url: "", description: "" },
  workshops: { title: "", organization: "", date: "", description: "" },
  conferences: { title: "", organization: "", date: "", description: "" },
  references: { name: "", title: "", organization: "", email: "", phone: "" },
  interests: { name: "" },
};

function RepeatableEditor({ section, content, onChange, resumeId }: { section: string; content: ResumeContent; onChange: (content: ResumeContent) => void; resumeId: string }) {
  const items = ((content as any)[section] || []) as Record<string, any>[];
  const blank = useMemo(() => ({ id: uid(), ...(SECTION_BLANKS[section] || { title: "", description: "" }) }), [section]);

  return (
    <div className="space-y-4">
      <button className="btn-secondary" onClick={() => onChange({ ...content, [section]: [...items, blank] })}>Add</button>
      {items.map((item, index) => (
        <div key={item.id || index} className="rounded-xl border border-line p-4 dark:border-slate-800">
          <div className="grid gap-2 md:grid-cols-2">
            {Object.keys(item).filter((key) => key !== "id").map((key) => (
              <label key={key} className="text-sm">
                <span className="label">{fieldLabel(key)}</span>
                {typeof item[key] === "boolean" ? (
                  <input type="checkbox" checked={item[key]} onChange={(e) => {
                    const next = items.slice();
                    next[index] = { ...item, [key]: e.target.checked };
                    onChange({ ...content, [section]: next });
                  }} />
                ) : ["description", "responsibilities", "achievements", "contributions", "coursework"].includes(key) ? (
                  <textarea className="input min-h-24" value={item[key] || ""} onChange={(e) => {
                    const next = items.slice();
                    next[index] = { ...item, [key]: e.target.value };
                    onChange({ ...content, [section]: next });
                  }} />
                ) : (
                  <input className="input" value={item[key] || ""} onChange={(e) => {
                    const next = items.slice();
                    next[index] = { ...item, [key]: e.target.value };
                    onChange({ ...content, [section]: next });
                  }} />
                )}
              </label>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <button className="btn-secondary" onClick={() => onChange({ ...content, [section]: [...items, { ...item, id: uid() }] })}>Duplicate</button>
            <button className="btn-secondary" onClick={() => onChange({ ...content, [section]: items.filter((_, i) => i !== index) })}>Delete</button>
            {section === "projects" || section === "experience" ? (
              <button className="btn-secondary" onClick={async () => {
                const text = item.description || item.responsibilities || "";
                if (!text.trim()) {
                  toast.error("Add notes first, then improve the bullets.");
                  return;
                }
                try {
                  const { data } = await api.post("/ai/generate-bullets", { resume_id: resumeId, text });
                  const next = items.slice();
                  const bullets = (data.bullets || []).join("\n");
                  next[index] = section === "projects" ? { ...item, description: bullets } : { ...item, responsibilities: bullets };
                  onChange({ ...content, [section]: next });
                } catch (err: any) {
                  toast.error(apiError(err, "Unable to improve these bullets."));
                }
              }}>Improve bullets</button>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}
