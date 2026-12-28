import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { GripVertical } from "lucide-react";
import { DndContext, closestCenter } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { api } from "../services/api";
import { ResumePreview } from "../templates/ResumePreview";
import type { Resume, ResumeContent } from "../types/resume";
import { SECTION_LABELS } from "../types/resume";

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
  const [params] = useSearchParams();
  const [resume, setResume] = useState<Resume | null>(null);
  const [section, setSection] = useState(params.get("section") || "personal");
  const [tab, setTab] = useState<"editor" | "preview">(params.get("preview") ? "preview" : "editor");
  const [saveState, setSaveState] = useState("Saved");
  const [zoom, setZoom] = useState(0.72);
  const [history, setHistory] = useState<ResumeContent[]>([]);
  const [future, setFuture] = useState<ResumeContent[]>([]);
  const [aiPreview, setAiPreview] = useState<any>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    api.get(`/resumes/${id}`).then(({ data }) => setResume(data));
  }, [id]);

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
    const { data } = await api.patch(`/resumes/${resume.id}`, { content: resume.content, title: resume.title });
    setResume(data);
    setSaveState("Saved");
    toast.success("Resume saved");
  }

  async function runAI(path: string, payload: object) {
    const { data } = await api.post(path, payload);
    setAiPreview(data);
    return data;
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
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Export failed");
    }
  }

  const order = content?.sectionOrder?.length ? content.sectionOrder : Object.keys(SECTION_LABELS);

  if (!resume || !content) return <div className="card h-64 animate-pulse" />;

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-2 p-3">
        <input className="input max-w-xs" value={resume.title} onChange={(e) => setResume({ ...resume, title: e.target.value })} onBlur={saveNow} />
        <button className="btn-secondary" onClick={() => { const prev = history.at(-1); if (!prev) return; setFuture([content, ...future]); setHistory(history.slice(0, -1)); updateContent(prev, false); }}>Undo</button>
        <button className="btn-secondary" onClick={() => { const next = future[0]; if (!next) return; setHistory([...history, content]); setFuture(future.slice(1)); updateContent(next, false); }}>Redo</button>
        <button className="btn-primary" onClick={saveNow}>Save</button>
        <span className="text-sm text-muted">{saveState}</span>
        <select className="input w-auto" value={resume.template_id} onChange={async (e) => {
          const { data } = await api.patch(`/resumes/${resume.id}/template`, { template_id: e.target.value });
          setResume(data);
        }}>
          <option value="professional-classic">Professional Classic</option>
          <option value="modern-executive">Modern Executive</option>
          <option value="minimal">Minimal</option>
          <option value="tech-developer">Tech Developer</option>
          <option value="student">Student</option>
          <option value="creative-professional">Creative Professional</option>
        </select>
        <div className="ml-auto flex flex-wrap gap-2">
          <button className="btn-secondary" onClick={() => setSection("summary")}>AI assistant</button>
          <button className="btn-secondary" onClick={() => setTab("preview")}>Preview</button>
          <button className="btn-secondary" onClick={() => download("pdf")}>PDF</button>
          <button className="btn-secondary" onClick={() => download("docx")}>DOCX</button>
          <button className="btn-secondary" onClick={async () => { await api.post(`/resumes/${resume.id}/versions`, { label: "Manual save" }); toast.success("Version saved"); }}>Save version</button>
        </div>
      </div>

      <div className="flex gap-2 md:hidden">
        <button className={tab === "editor" ? "btn-primary" : "btn-secondary"} onClick={() => setTab("editor")}>Editor</button>
        <button className={tab === "preview" ? "btn-primary" : "btn-secondary"} onClick={() => setTab("preview")}>Preview</button>
      </div>

      <div className="grid gap-4 xl:grid-cols-[220px_1fr_420px]">
        <aside className={`card p-3 ${tab === "preview" ? "hidden xl:block" : ""}`}>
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
        </aside>

        <section className={`card p-4 ${tab === "preview" ? "hidden xl:block" : ""}`}>
          {section === "personal" ? (
            <div className="grid gap-3 md:grid-cols-2">
              {Object.entries({ fullName: "Full Name", jobTitle: "Professional Job Title", email: "Email Address", phone: "Phone Number", city: "City", country: "Country", linkedin: "LinkedIn URL", github: "GitHub URL", portfolio: "Portfolio URL", website: "Personal Website" }).map(([key, label]) => (
                <div key={key}>
                  <label className="label">{label}</label>
                  <input className="input" value={(content.personal as any)[key] || ""} onChange={(e) => updateContent({ ...content, personal: { ...content.personal, [key]: e.target.value } })} />
                </div>
              ))}
            </div>
          ) : null}

          {section === "summary" ? (
            <div>
              <label className="label">Professional Summary</label>
              <textarea className="input min-h-40" value={content.summary} onChange={(e) => updateContent({ ...content, summary: e.target.value })} />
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
                <div key={index} className="space-y-2">
                  <input className="input" value={item.title} onChange={(e) => {
                    const customSections = content.customSections.slice();
                    customSections[index] = { ...item, title: e.target.value };
                    updateContent({ ...content, customSections });
                  }} />
                  <textarea className="input min-h-24" value={item.content} onChange={(e) => {
                    const customSections = content.customSections.slice();
                    customSections[index] = { ...item, content: e.target.value };
                    updateContent({ ...content, customSections });
                  }} />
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
                        if (confirm(`Add ${item.skill} to this resume?`)) {
                          updateContent({ ...content, skills: [...content.skills, { name: item.skill, category: "technical" }] });
                        }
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
        <input className="input" placeholder="Add a skill" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn-primary" onClick={() => {
          if (!name.trim()) return;
          onChange({ ...content, skills: [...content.skills, { name: name.trim(), category: "technical" }] });
          setName("");
        }}>Add</button>
        <button className="btn-secondary" onClick={async () => setRecs((await api.post("/ai/recommend-skills", { resume_id: resumeId })).data)}>Recommend skills</button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {content.skills.map((skill, index) => (
          <span key={`${skill.name}-${index}`} className="rounded-full border border-line bg-slate-50 px-3 py-1 text-sm dark:border-slate-700 dark:bg-slate-800">
            {skill.name}
            <button className="ml-2" onClick={() => onChange({ ...content, skills: content.skills.filter((_, i) => i !== index) })}>×</button>
          </span>
        ))}
      </div>
      {recs ? (
        <div className="mt-4 space-y-2 text-sm">
          <p className="font-medium">Recommended skills — confirm before adding</p>
          {recs.recommended.map((item: any) => (
            <div key={item.skill} className="flex justify-between gap-2">
              <span>{item.skill}: {item.reason}</span>
              <button className="btn-secondary" onClick={() => { if (confirm(`Add ${item.skill}?`)) onChange({ ...content, skills: [...content.skills, { name: item.skill, category: "technical" }] }); }}>Confirm</button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function RepeatableEditor({ section, content, onChange, resumeId }: { section: string; content: ResumeContent; onChange: (content: ResumeContent) => void; resumeId: string }) {
  const items = ((content as any)[section] || []) as Record<string, any>[];
  const blank = useMemo(() => {
    if (section === "education") return { id: uid(), institution: "", degree: "", fieldOfStudy: "", startDate: "", endDate: "", currentlyStudying: false, gpa: "", location: "", coursework: "", description: "" };
    if (section === "projects") return { id: uid(), name: "", role: "", startDate: "", endDate: "", technologies: "", description: "", contributions: "", githubUrl: "", liveUrl: "" };
    if (section === "experience") return { id: uid(), company: "", jobTitle: "", employmentType: "", location: "", startDate: "", endDate: "", currentlyWorking: false, responsibilities: "", achievements: "" };
    return { id: uid(), title: "", name: "", organization: "", description: "", responsibilities: "" };
  }, [section]);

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
                const { data } = await api.post("/ai/generate-bullets", { resume_id: resumeId, text });
                const next = items.slice();
                const bullets = (data.bullets || []).join("\n");
                next[index] = section === "projects" ? { ...item, description: bullets } : { ...item, responsibilities: bullets };
                onChange({ ...content, [section]: next });
              }}>Improve bullets</button>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}
