import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageHeader } from "../components/PageHeader";
import { TemplateThumb } from "../components/TemplateThumb";
import { api, apiError } from "../services/api";
import { useAuth } from "../store/auth";
import { useTheme } from "../store/theme";
import { TEMPLATE_OPTIONS } from "../templates/catalog";

const FONT_OPTIONS = ["Inter", "Georgia", "Garamond", "Calibri", "Times New Roman"];

const PROFILE_FIELDS: Array<[string, string]> = [
  ["full_name", "Full name"],
  ["headline", "Headline"],
  ["phone", "Phone"],
  ["city", "City"],
  ["country", "Country"],
  ["linkedin_url", "LinkedIn URL"],
  ["github_url", "GitHub URL"],
  ["portfolio_url", "Portfolio URL"],
  ["website_url", "Website URL"],
];

function ResultPanel({ result, resumeId }: { result: any; resumeId?: string }) {
  if (!result) return null;
  const issues = Array.isArray(result.issues) ? result.issues : Array.isArray(result.missing) ? result.missing : null;
  return (
    <div className="card space-y-3 p-5 text-sm">
      {result.text ? <p className="whitespace-pre-wrap">{result.text}</p> : null}
      {result.suggested ? <p className="whitespace-pre-wrap">{result.suggested}</p> : null}
      {result.summary ? <p className="whitespace-pre-wrap">{result.summary}</p> : null}
      {Array.isArray(result.recommended) ? (
        <ul className="space-y-2">
          {result.recommended.length ? result.recommended.map((item: any) => (
            <li key={item.skill}><span className="font-medium">{item.skill}</span> — {item.reason}</li>
          )) : <li>No additional skills were recommended for this resume.</li>}
        </ul>
      ) : null}
      {issues ? (
        <ul className="space-y-2">
          {issues.length ? issues.map((item: any, index: number) => (
            <li key={index}>
              {resumeId && item.section ? (
                <Link className="text-primary" to={`/app/resumes/${resumeId}?section=${item.section}`}>{typeof item === "string" ? item : item.message || item.section}</Link>
              ) : (typeof item === "string" ? item : item.message || item.section)}
            </li>
          )) : <li>No missing sections were detected.</li>}
        </ul>
      ) : null}
      {result.message ? <p>{result.message}</p> : null}
      {result.needs_more_information ? <p className="text-muted">Add education, skills, projects, or experience, then generate again.</p> : null}
      {Array.isArray(result.bullets) ? (
        <ul className="list-disc space-y-1 pl-5">
          {result.bullets.map((item: string) => <li key={item}>{item}</li>)}
        </ul>
      ) : null}
      {Array.isArray(result.suggestions) ? result.suggestions.map((item: any, index: number) => (
        <div key={index}>
          <p><strong>Original:</strong> {item.original}</p>
          <p><strong>Suggested:</strong> {item.suggested}</p>
        </div>
      )) : null}
      {!result.text && !result.suggested && !result.summary && !result.recommended && !issues && !result.message && !result.bullets && !result.suggestions ? (
        <p>The assistant returned a suggestion. Open the editor to review and insert it.</p>
      ) : null}
    </div>
  );
}

function EmptyResumeState({ message }: { message: string }) {
  return (
    <div className="card p-8 text-center">
      <h2 className="font-medium">Create a resume first</h2>
      <p className="mt-2 text-sm text-muted">{message}</p>
      <Link className="btn-primary mt-4" to="/app/resumes/new">Create resume</Link>
    </div>
  );
}

export function AssistantPage() {
  const queryClient = useQueryClient();
  const resumes = useQuery({ queryKey: ["resumes"], queryFn: async () => (await api.get("/resumes")).data.items });
  const [resumeId, setResumeId] = useState("");
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState("");
  const selected = (resumes.data || []).find((item: any) => item.id === resumeId);
  useEffect(() => { if (resumes.data?.[0] && !resumeId) setResumeId(resumes.data[0].id); }, [resumes.data, resumeId]);

  async function run(label: string, path: string, payload: object) {
    if (!resumeId) return;
    setBusy(label);
    try {
      const { data } = await api.post(path, payload);
      setResult(data);
    } catch (err: any) {
      toast.error(apiError(err, "The assistant could not complete that action."));
    } finally {
      setBusy("");
    }
  }

  async function insertSummary() {
    const text = result?.text || result?.suggested;
    if (!resumeId || !text) return;
    try {
      const current = (await api.get(`/resumes/${resumeId}`)).data;
      await api.patch(`/resumes/${resumeId}`, { content: { ...current.content, summary: text }, summary: text });
      queryClient.invalidateQueries({ queryKey: ["resumes"] });
      toast.success("Summary inserted into the resume");
    } catch (err: any) {
      toast.error(apiError(err, "Unable to insert this summary."));
    }
  }

  async function addSkill(skill: string) {
    try {
      const current = (await api.get(`/resumes/${resumeId}`)).data;
      const exists = (current.content.skills || []).some((item: any) => item.name.toLowerCase() === skill.toLowerCase());
      if (exists) {
        toast.success(`${skill} is already on this resume`);
        return;
      }
      const skills = [...(current.content.skills || []), { name: skill, category: "technical" }];
      await api.patch(`/resumes/${resumeId}`, { content: { ...current.content, skills } });
      queryClient.invalidateQueries({ queryKey: ["resumes"] });
      toast.success(`${skill} added`);
    } catch (err: any) {
      toast.error(apiError(err, `Unable to add ${skill}.`));
    }
  }

  if (resumes.isLoading) return <div className="card h-40 animate-pulse" />;
  if (!resumes.data?.length) return <EmptyResumeState message="The assistant works from a saved resume. Create one, add your facts, then generate suggestions." />;

  return (
    <div>
      <PageHeader eyebrow="Intelligence" title="AI resume assistant" description="Generate factual suggestions, then confirm them before they are saved." />
      <div className="card space-y-4 p-5">
        <select className="input max-w-md" aria-label="Resume" value={resumeId} onChange={(e) => { setResumeId(e.target.value); setResult(null); }}>
          {(resumes.data || []).map((item: any) => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" disabled={!!busy} onClick={() => run("summary", "/ai/generate-summary", { resume_id: resumeId, style: "professional" })}>{busy === "summary" ? "Working…" : "Generate summary"}</button>
          <button className="btn-secondary" disabled={!!busy} onClick={() => run("improve", "/ai/improve-summary", { resume_id: resumeId, text: selected?.summary || selected?.content?.summary || "" })}>{busy === "improve" ? "Working…" : "Improve summary"}</button>
          <button className="btn-secondary" disabled={!!busy} onClick={() => run("skills", "/ai/recommend-skills", { resume_id: resumeId })}>{busy === "skills" ? "Working…" : "Recommend skills"}</button>
          <button className="btn-secondary" disabled={!!busy} onClick={() => run("missing", "/ai/detect-missing-sections", { resume_id: resumeId })}>{busy === "missing" ? "Working…" : "Detect missing sections"}</button>
        </div>
      </div>
      <div className="mt-4">
        {result ? <ResultPanel result={result} resumeId={resumeId} /> : <p className="text-sm text-muted">Suggestions appear here after you run an action. Nothing is inserted until you confirm it.</p>}
      </div>
      {result?.text || result?.suggested ? <button className="btn-primary mt-4" onClick={insertSummary}>Insert summary into resume</button> : null}
      {Array.isArray(result?.recommended) ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {result.recommended.map((item: any) => (
            <button key={item.skill} className="btn-secondary" onClick={() => addSkill(item.skill)}>Add {item.skill}</button>
          ))}
        </div>
      ) : null}
      {resumeId ? <Link className="btn-secondary mt-4" to={`/app/resumes/${resumeId}`}>Open editor</Link> : null}
    </div>
  );
}

export function AnalysisPage() {
  const [params] = useSearchParams();
  const resumes = useQuery({ queryKey: ["resumes"], queryFn: async () => (await api.get("/resumes")).data.items });
  const [resumeId, setResumeId] = useState(params.get("resume") || "");
  const [analysis, setAnalysis] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!resumeId && resumes.data?.[0]) setResumeId(resumes.data[0].id); }, [resumeId, resumes.data]);
  if (resumes.isLoading) return <div className="card h-40 animate-pulse" />;
  if (!resumes.data?.length) return <EmptyResumeState message="Analysis needs a saved resume. Create one first, then run a quality review." />;
  return (
    <div>
      <PageHeader eyebrow="Intelligence" title="Resume analysis" description="Internal quality and readability estimate. This score does not guarantee ATS acceptance, interviews, or employment." />
      <div className="card flex flex-wrap gap-2 p-4">
        <select className="input max-w-md" aria-label="Resume" value={resumeId} onChange={(e) => { setResumeId(e.target.value); setAnalysis(null); }}>
          {(resumes.data || []).map((item: any) => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
        <button className="btn-primary" disabled={!resumeId || busy} onClick={async () => {
          setBusy(true);
          try {
            setAnalysis((await api.post("/ai/analyze-resume", { resume_id: resumeId })).data);
          } catch (err: any) {
            toast.error(apiError(err, "Unable to analyze this resume."));
          } finally {
            setBusy(false);
          }
        }}>{busy ? "Analyzing…" : "Analyze"}</button>
      </div>
      {analysis ? (
        <div className="mt-4 space-y-4">
          <div className="card p-5">
            <p className="text-sm text-muted">{analysis.label}</p>
            <p className="font-display text-4xl font-semibold">{analysis.overall_score}/100</p>
            <div className="mt-3 h-2 rounded-full bg-slate-200 dark:bg-slate-800"><div className="h-2 rounded-full bg-primary" style={{ width: `${analysis.overall_score}%` }} /></div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {Object.values(analysis.breakdown).map((item: any) => (
              <div key={item.label} className="card p-4">
                <p className="text-sm text-muted">{item.label}</p>
                <p className="mt-1 font-medium">{item.score}/{item.max}</p>
              </div>
            ))}
          </div>
          <div className="card p-5">
            <h2 className="font-medium">Recommendations</h2>
            <ul className="mt-3 space-y-2">
              {analysis.recommendations.map((item: any, index: number) => (
                <li key={index}><Link className="text-primary" to={`/app/resumes/${resumeId}?section=${item.section}`}>{item.message}</Link></li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function VersionsPage() {
  const resumes = useQuery({ queryKey: ["resumes"], queryFn: async () => (await api.get("/resumes")).data.items });
  const [resumeId, setResumeId] = useState("");
  const [versions, setVersions] = useState<any[]>([]);
  const [compare, setCompare] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  useEffect(() => { if (resumes.data?.[0] && !resumeId) setResumeId(resumes.data[0].id); }, [resumes.data, resumeId]);
  useEffect(() => {
    if (!resumeId) return;
    api.get(`/resumes/${resumeId}/versions`).then(({ data }) => setVersions(data)).catch((err) => toast.error(apiError(err, "Unable to load versions.")));
  }, [resumeId]);
  if (resumes.isLoading) return <div className="card h-40 animate-pulse" />;
  if (!resumes.data?.length) return <EmptyResumeState message="Version history appears after you create a resume and save a snapshot from the editor." />;
  const snapshot = compare?.snapshot || {};
  const content = snapshot.content || snapshot.content_json || {};
  return (
    <div>
      <PageHeader eyebrow="History" title="Saved versions" description="Restore an earlier snapshot before making major edits." />
      <select className="input mb-4 max-w-md" aria-label="Resume" value={resumeId} onChange={(e) => { setResumeId(e.target.value); setCompare(null); }}>
        {(resumes.data || []).map((item: any) => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select>
      {!versions.length ? <div className="card p-6 text-muted">No saved versions yet. Open the editor and choose Save version.</div> : null}
      <div className="space-y-3">
        {versions.map((item) => (
          <div key={item.id} className="card flex flex-wrap items-center justify-between gap-2 p-4">
            <div>
              <p className="font-medium">{item.label}</p>
              <p className="text-sm text-muted">{new Date(item.created_at).toLocaleString()}</p>
            </div>
            <div className="flex gap-2">
              <button className="btn-secondary" onClick={async () => {
                try {
                  setCompare((await api.get(`/resumes/${resumeId}/versions/${item.id}`)).data);
                } catch (err: any) {
                  toast.error(apiError(err, "Unable to load this version."));
                }
              }}>Compare</button>
              <button className="btn-secondary" onClick={async () => {
                try {
                  await api.post(`/resumes/${resumeId}/versions/${item.id}/restore`);
                  toast.success("Version restored");
                } catch (err: any) {
                  toast.error(apiError(err, "Unable to restore this version."));
                }
              }}>Restore</button>
              <button className="btn-ghost text-danger" onClick={() => setDeleteTarget(item)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
      {compare ? (
        <div className="card mt-4 space-y-2 p-5 text-sm">
          <h2 className="font-medium">Snapshot preview</h2>
          <p><span className="text-muted">Title:</span> {snapshot.title || "Untitled"}</p>
          <p><span className="text-muted">Template:</span> {snapshot.template_id || "—"}</p>
          <p><span className="text-muted">Summary:</span> {content.summary || snapshot.summary || "No summary saved"}</p>
          <p><span className="text-muted">Skills:</span> {(content.skills || []).map((item: any) => item.name).join(", ") || "None"}</p>
        </div>
      ) : null}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete version"
        description={`Delete “${deleteTarget?.label || "this version"}”? This cannot be undone.`}
        confirmLabel="Delete version"
        danger
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await api.delete(`/resumes/${resumeId}/versions/${deleteTarget.id}`);
            setVersions((rows) => rows.filter((row) => row.id !== deleteTarget.id));
            setCompare(null);
            toast.success("Version deleted");
          } catch (err: any) {
            toast.error(apiError(err, "Unable to delete this version."));
          } finally {
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}

export function TemplatesAppPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ["templates"], queryFn: async () => (await api.get("/templates")).data });
  const resumes = useQuery({ queryKey: ["resumes"], queryFn: async () => (await api.get("/resumes")).data.items });
  const [resumeId, setResumeId] = useState("");
  const [busy, setBusy] = useState("");
  useEffect(() => { if (resumes.data?.[0] && !resumeId) setResumeId(resumes.data[0].id); }, [resumes.data, resumeId]);

  async function applyTemplate(templateId: string) {
    if (!resumeId) {
      navigate(`/app/resumes/new?template=${encodeURIComponent(templateId)}`);
      return;
    }
    setBusy(templateId);
    try {
      await api.patch(`/resumes/${resumeId}/template`, { template_id: templateId });
      queryClient.invalidateQueries({ queryKey: ["resumes"] });
      toast.success("Template applied. Resume content was kept.");
    } catch (err: any) {
      toast.error(apiError(err, "Unable to apply this template."));
    } finally {
      setBusy("");
    }
  }

  return (
    <div>
      <PageHeader eyebrow="Library" title="Resume templates" description="Apply a layout to an existing resume or start a new draft with it. Content stays in place when the template changes." />
      {resumes.data?.length ? (
        <div className="card mb-5 flex flex-wrap items-center gap-3 p-4">
          <label className="text-sm text-muted">Apply to resume</label>
          <select className="input max-w-md" aria-label="Apply to resume" value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
            {resumes.data.map((item: any) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
        </div>
      ) : (
        <div className="card mb-5 p-4 text-sm text-muted">No resumes yet. Choosing a template will start a new draft.</div>
      )}
      {isLoading ? <div className="card h-40 animate-pulse" /> : null}
      <div className="grid gap-4 md:grid-cols-3">
        {data.map((template: any) => (
          <article key={template.id} className="card overflow-hidden">
            <div className="h-36 border-b border-line p-3" style={{ background: `${template.preview_accent}10` }}>
              <TemplateThumb templateId={template.id} accent={template.preview_accent} />
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-medium">{template.name}</h2>
                <span className="badge">{template.is_ats_friendly ? "ATS-oriented" : "Designed"}</span>
              </div>
              <p className="mt-1 text-sm text-muted">{template.description}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button className="btn-primary" disabled={busy === template.id} onClick={() => applyTemplate(template.id)}>{busy === template.id ? "Applying…" : resumeId ? "Use this template" : "Start with this template"}</button>
                <button className="btn-secondary" onClick={() => navigate(`/app/resumes/new?template=${encodeURIComponent(template.id)}`)}>New resume</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState(user);
  if (!form) return null;
  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    try {
      const { data } = await api.patch("/profile", form);
      setUser(data);
      toast.success("Profile updated");
    } catch (err: any) {
      toast.error(apiError(err, "Unable to save your profile."));
    }
  }
  return (
    <div className="max-w-2xl">
      <PageHeader eyebrow="Account" title="My profile" description="These details can prefill new resumes and keep your account information current." />
      <div className="card mb-4 flex flex-wrap items-center gap-4 p-5">
        {form.avatar_url ? <img src={form.avatar_url} alt="" className="h-16 w-16 rounded-full object-cover" /> : <div className="grid h-16 w-16 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{(form.full_name || "U").slice(0, 1)}</div>}
        <div>
          <p className="font-medium">Profile photo</p>
          <p className="text-sm text-muted">JPEG, PNG, or WebP. Used in the workspace and optional resume photo layouts.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <label className="btn-secondary cursor-pointer">
              Upload photo
              <input className="hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const body = new FormData();
                body.append("file", file);
                try {
                  const { data } = await api.post("/profile/avatar", body);
                  setUser(data);
                  setForm(data);
                  toast.success("Profile photo updated");
                } catch (err: any) {
                  toast.error(apiError(err, "Unable to upload this photo."));
                }
              }} />
            </label>
            {form.avatar_url ? <button type="button" className="btn-ghost" onClick={async () => {
              try {
                const { data } = await api.delete("/profile/avatar");
                setUser(data);
                setForm(data);
                toast.success("Profile photo removed");
              } catch (err: any) {
                toast.error(apiError(err, "Unable to remove this photo."));
              }
            }}>Remove</button> : null}
          </div>
        </div>
      </div>
      <form className="card space-y-3 p-6" onSubmit={onSubmit}>
        {PROFILE_FIELDS.map(([key, label]) => (
          <div key={key}>
            <label className="label" htmlFor={`profile-${key}`}>{label}</label>
            <input id={`profile-${key}`} className="input" value={(form as any)[key] || ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
          </div>
        ))}
        <button className="btn-primary">Save profile</button>
      </form>
    </div>
  );
}

export function SettingsPage() {
  const { user, setUser, hydrate } = useAuth();
  const { theme, setTheme } = useTheme();
  const [sessions, setSessions] = useState<any[]>([]);
  const [deleteOpen, setDeleteOpen] = useState(false);
  useEffect(() => {
    api.get("/profile/sessions").then(({ data }) => setSessions(data)).catch((err) => toast.error(apiError(err, "Unable to load sessions.")));
  }, []);
  async function savePreference(payload: object) {
    try {
      setUser((await api.patch("/profile", payload)).data);
      toast.success("Settings saved");
    } catch (err: any) {
      toast.error(apiError(err, "Unable to save this setting."));
    }
  }
  if (!user) return null;
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Account" title="Settings" description="Manage appearance, resume defaults, privacy, and account security." />
      <section className="card p-6">
        <h2 className="font-medium">Appearance</h2>
        <select className="input mt-3 max-w-xs" aria-label="Theme" value={theme} onChange={(e) => setTheme(e.target.value as any)}>
          <option value="light">Light mode</option>
          <option value="dark">Dark mode</option>
          <option value="system">System theme</option>
        </select>
      </section>
      <section className="card space-y-3 p-6">
        <h2 className="font-medium">Resume preferences</h2>
        <div>
          <label className="label" htmlFor="default-template">Default template</label>
          <select id="default-template" className="input" value={user.default_template_id} onChange={(e) => savePreference({ default_template_id: e.target.value })}>
            {TEMPLATE_OPTIONS.map((template) => <option key={template.id} value={template.id}>{template.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="default-font">Default font</label>
          <select id="default-font" className="input" value={user.default_font} onChange={(e) => savePreference({ default_font: e.target.value })}>
            {FONT_OPTIONS.map((font) => <option key={font}>{font}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="default-page-size">Default page size</label>
          <select id="default-page-size" className="input" value={user.default_page_size} onChange={(e) => savePreference({ default_page_size: e.target.value })}>
            <option>A4</option>
            <option>Letter</option>
          </select>
        </div>
        <div><label className="label" htmlFor="default-accent">Accent color</label><input id="default-accent" className="input" type="color" value={user.default_accent_color || "#1D4E89"} onChange={(e) => savePreference({ default_accent_color: e.target.value })} /></div>
      </section>
      <section className="card p-6">
        <h2 className="font-medium">Privacy</h2>
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={user.external_ai_consent} onChange={(e) => savePreference({ external_ai_consent: e.target.checked })} />
          Allow sending resume text to an external AI provider when an API key is configured
        </label>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-secondary" onClick={async () => {
            try {
              const { data } = await api.get("/profile/export-data");
              const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
              const url = URL.createObjectURL(blob);
              const link = document.createElement("a");
              link.href = url;
              link.download = "resumeforge-data.json";
              link.click();
              URL.revokeObjectURL(url);
            } catch (err: any) {
              toast.error(apiError(err, "Unable to download your data."));
            }
          }}>Download personal data</button>
          <button className="btn-secondary text-danger" onClick={() => setDeleteOpen(true)}>Delete account</button>
        </div>
      </section>
      <ConfirmDialog
        open={deleteOpen}
        title="Delete account"
        description="This permanently deletes your account, resumes, versions, and exports."
        confirmLabel="Delete account"
        danger
        onCancel={() => setDeleteOpen(false)}
        onConfirm={async () => {
          try {
            await api.delete("/profile/account");
            await hydrate();
          } catch (err: any) {
            toast.error(apiError(err, "Unable to delete this account."));
          } finally {
            setDeleteOpen(false);
          }
        }}
      />
      <section className="card p-6">
        <h2 className="font-medium">Security</h2>
        <form className="mt-3 grid gap-2 md:grid-cols-3" onSubmit={async (event) => {
          event.preventDefault();
          const form = event.target as HTMLFormElement;
          const data = new FormData(form);
          try {
            await api.post("/profile/change-password", {
              current_password: data.get("current"),
              new_password: data.get("next"),
              confirm_password: data.get("confirm"),
            });
            toast.success("Password updated");
            form.reset();
          } catch (err: any) {
            toast.error(apiError(err, "Unable to update password."));
          }
        }}>
          <input className="input" name="current" type="password" autoComplete="current-password" aria-label="Current password" placeholder="Current password" required />
          <input className="input" name="next" type="password" autoComplete="new-password" aria-label="New password" placeholder="New password" required />
          <input className="input" name="confirm" type="password" autoComplete="new-password" aria-label="Confirm password" placeholder="Confirm password" required />
          <button className="btn-primary md:col-span-3 md:w-fit">Change password</button>
        </form>
        <ul className="mt-4 space-y-2 text-sm text-muted">
          {sessions.map((item) => <li key={item.id}>{item.current ? "Current session" : "Other session"} · {item.ip_address} · {item.user_agent}</li>)}
        </ul>
        <button className="btn-secondary mt-3" onClick={async () => {
          try {
            await api.post("/profile/logout-all");
            await hydrate();
            toast.success("Signed out of all devices");
          } catch (err: any) {
            toast.error(apiError(err, "Unable to sign out of all devices."));
          }
        }}>Sign out from all devices</button>
      </section>
    </div>
  );
}

export function HelpPage() {
  return (
    <div className="max-w-3xl">
      <PageHeader eyebrow="Support" title="Help and support" description="A short path from a blank draft to an exported resume." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card p-6">
          <h2 className="font-medium">Getting a draft ready</h2>
          <ol className="mt-3 list-decimal space-y-3 pl-5 text-sm leading-6">
            <li>Create a resume and complete personal information, education, and skills.</li>
            <li>Use the AI assistant to generate a factual summary or improve bullet points.</li>
            <li>Review skill recommendations and confirm each skill before adding it.</li>
            <li>Analyze quality, choose a template, then export PDF or DOCX. The download uses the same template and design settings as the preview.</li>
            <li>Save versions before major edits so you can restore earlier work.</li>
          </ol>
        </div>
        <div className="card p-6">
          <h2 className="font-medium">If something is blocked</h2>
          <ul className="mt-3 space-y-3 text-sm leading-6 text-muted">
            <li>Export needs a full name, email, and target role.</li>
            <li>The assistant works from a saved resume. Create one first.</li>
            <li>If a save fails, stay on the editor and try Save again. Your latest edits remain on the page.</li>
            <li>Password resets are issued by email. In local development, the reset link is written to the backend log.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
