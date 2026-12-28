import { FormEvent, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeader } from "../components/PageHeader";
import { api } from "../services/api";
import { useAuth } from "../store/auth";
import { useTheme } from "../store/theme";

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

function ResultPanel({ result }: { result: any }) {
  if (!result) return null;
  return (
    <div className="card space-y-3 p-5 text-sm">
      {result.text ? <p className="whitespace-pre-wrap">{result.text}</p> : null}
      {result.suggested ? <p className="whitespace-pre-wrap">{result.suggested}</p> : null}
      {result.summary ? <p className="whitespace-pre-wrap">{result.summary}</p> : null}
      {Array.isArray(result.recommended) ? (
        <ul className="space-y-2">
          {result.recommended.map((item: any) => (
            <li key={item.skill}><span className="font-medium">{item.skill}</span> — {item.reason}</li>
          ))}
        </ul>
      ) : null}
      {Array.isArray(result.missing) ? (
        <ul className="list-disc space-y-1 pl-5">
          {result.missing.map((item: any, index: number) => <li key={index}>{typeof item === "string" ? item : item.message || item.section}</li>)}
        </ul>
      ) : null}
      {!result.text && !result.suggested && !result.summary && !result.recommended && !result.missing ? (
        <pre className="overflow-auto text-xs">{JSON.stringify(result, null, 2)}</pre>
      ) : null}
    </div>
  );
}

export function AssistantPage() {
  const resumes = useQuery({ queryKey: ["resumes"], queryFn: async () => (await api.get("/resumes")).data.items });
  const [resumeId, setResumeId] = useState("");
  const [result, setResult] = useState<any>(null);
  useEffect(() => { if (resumes.data?.[0] && !resumeId) setResumeId(resumes.data[0].id); }, [resumes.data, resumeId]);
  return (
    <div>
      <PageHeader title="AI resume assistant" description="Generate factual suggestions, then confirm them in the editor before they are saved." />
      <div className="card space-y-4 p-5">
        <select className="input max-w-md" value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
          {(resumes.data || []).map((item: any) => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={async () => setResult((await api.post("/ai/generate-summary", { resume_id: resumeId, style: "professional" })).data)}>Generate summary</button>
          <button className="btn-secondary" onClick={async () => setResult((await api.post("/ai/recommend-skills", { resume_id: resumeId })).data)}>Recommend skills</button>
          <button className="btn-secondary" onClick={async () => setResult((await api.post("/ai/detect-missing-sections", { resume_id: resumeId })).data)}>Detect missing sections</button>
        </div>
      </div>
      <div className="mt-4">
        {result ? <ResultPanel result={result} /> : <p className="text-sm text-muted">Suggestions appear here after you run an action. Nothing is inserted until you confirm it in the editor.</p>}
      </div>
      {resumeId ? <Link className="btn-secondary mt-4" to={`/app/resumes/${resumeId}`}>Open editor</Link> : null}
    </div>
  );
}

export function AnalysisPage() {
  const [params] = useSearchParams();
  const resumes = useQuery({ queryKey: ["resumes"], queryFn: async () => (await api.get("/resumes")).data.items });
  const [resumeId, setResumeId] = useState(params.get("resume") || "");
  const [analysis, setAnalysis] = useState<any>(null);
  useEffect(() => { if (!resumeId && resumes.data?.[0]) setResumeId(resumes.data[0].id); }, [resumeId, resumes.data]);
  return (
    <div>
      <PageHeader title="Resume analysis" description="Internal quality and readability estimate. This score does not guarantee ATS acceptance, interviews, or employment." />
      <div className="card flex flex-wrap gap-2 p-4">
        <select className="input max-w-md" value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
          {(resumes.data || []).map((item: any) => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
        <button className="btn-primary" onClick={async () => setAnalysis((await api.post("/ai/analyze-resume", { resume_id: resumeId })).data)}>Analyze</button>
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
  useEffect(() => { if (resumes.data?.[0] && !resumeId) setResumeId(resumes.data[0].id); }, [resumes.data, resumeId]);
  useEffect(() => { if (resumeId) api.get(`/resumes/${resumeId}/versions`).then(({ data }) => setVersions(data)); }, [resumeId]);
  return (
    <div>
      <PageHeader title="Saved versions" description="Restore an earlier snapshot before making major edits." />
      <select className="input mb-4 max-w-md" value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
        {(resumes.data || []).map((item: any) => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select>
      {!versions.length ? <div className="card p-6 text-muted">No saved versions yet. Save a version from the editor.</div> : null}
      <div className="space-y-3">
        {versions.map((item) => (
          <div key={item.id} className="card flex flex-wrap items-center justify-between gap-2 p-4">
            <div>
              <p className="font-medium">{item.label}</p>
              <p className="text-sm text-muted">{new Date(item.created_at).toLocaleString()}</p>
            </div>
            <div className="flex gap-2">
              <button className="btn-secondary" onClick={async () => setCompare((await api.get(`/resumes/${resumeId}/versions/${item.id}`)).data)}>Compare</button>
              <button className="btn-secondary" onClick={async () => { await api.post(`/resumes/${resumeId}/versions/${item.id}/restore`); toast.success("Version restored"); }}>Restore</button>
              <button className="btn-ghost text-danger" onClick={async () => { await api.delete(`/resumes/${resumeId}/versions/${item.id}`); setVersions(versions.filter((row) => row.id !== item.id)); }}>Delete</button>
            </div>
          </div>
        ))}
      </div>
      {compare ? <pre className="card mt-4 overflow-auto p-4 text-xs">{JSON.stringify(compare.snapshot, null, 2)}</pre> : null}
    </div>
  );
}

export function TemplatesAppPage() {
  const { data = [] } = useQuery({ queryKey: ["templates"], queryFn: async () => (await api.get("/templates")).data });
  return (
    <div>
      <PageHeader title="Resume templates" description="Choose a layout in the editor. Content stays in place when the template changes." />
      <div className="grid gap-4 md:grid-cols-3">
        {data.map((template: any) => (
          <article key={template.id} className="card overflow-hidden">
            <div className="h-28" style={{ background: `${template.preview_accent}14` }} />
            <div className="p-4">
              <h2 className="font-medium">{template.name}</h2>
              <p className="mt-1 text-sm text-muted">{template.description}</p>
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
    const { data } = await api.patch("/profile", form);
    setUser(data);
    toast.success("Profile updated");
  }
  return (
    <div className="max-w-2xl">
      <PageHeader title="My profile" description="These details can prefill new resumes and keep your account information current." />
      <form className="card space-y-3 p-6" onSubmit={onSubmit}>
        {PROFILE_FIELDS.map(([key, label]) => (
          <div key={key}>
            <label className="label">{label}</label>
            <input className="input" value={(form as any)[key] || ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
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
  useEffect(() => { api.get("/profile/sessions").then(({ data }) => setSessions(data)); }, []);
  if (!user) return null;
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Manage appearance, resume defaults, privacy, and account security." />
      <section className="card p-6">
        <h2 className="font-medium">Appearance</h2>
        <select className="input mt-3 max-w-xs" value={theme} onChange={(e) => setTheme(e.target.value as any)}>
          <option value="light">Light mode</option>
          <option value="dark">Dark mode</option>
          <option value="system">System theme</option>
        </select>
      </section>
      <section className="card space-y-3 p-6">
        <h2 className="font-medium">Resume preferences</h2>
        <div><label className="label">Default template</label><input className="input" defaultValue={user.default_template_id} onBlur={async (e) => setUser((await api.patch("/profile", { default_template_id: e.target.value })).data)} /></div>
        <div><label className="label">Default font</label><input className="input" defaultValue={user.default_font} onBlur={async (e) => setUser((await api.patch("/profile", { default_font: e.target.value })).data)} /></div>
        <div><label className="label">Default page size</label><input className="input" defaultValue={user.default_page_size} onBlur={async (e) => setUser((await api.patch("/profile", { default_page_size: e.target.value })).data)} /></div>
        <div><label className="label">Accent color</label><input className="input" defaultValue={user.default_accent_color} onBlur={async (e) => setUser((await api.patch("/profile", { default_accent_color: e.target.value })).data)} /></div>
      </section>
      <section className="card p-6">
        <h2 className="font-medium">Privacy</h2>
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={user.external_ai_consent} onChange={async (e) => setUser((await api.patch("/profile", { external_ai_consent: e.target.checked })).data)} />
          Allow sending resume text to an external AI provider when an API key is configured
        </label>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-secondary" onClick={async () => {
            const { data } = await api.get("/profile/export-data");
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "resumeforge-data.json";
            link.click();
          }}>Download personal data</button>
          <button className="btn-secondary text-danger" onClick={async () => {
            if (confirm("Delete your account and all resumes?")) {
              await api.delete("/profile/account");
              await hydrate();
            }
          }}>Delete account</button>
        </div>
      </section>
      <section className="card p-6">
        <h2 className="font-medium">Security</h2>
        <form className="mt-3 grid gap-2 md:grid-cols-3" onSubmit={async (event) => {
          event.preventDefault();
          const form = event.target as HTMLFormElement;
          const data = new FormData(form);
          await api.post("/profile/change-password", {
            current_password: data.get("current"),
            new_password: data.get("next"),
            confirm_password: data.get("confirm"),
          });
          toast.success("Password updated");
        }}>
          <input className="input" name="current" type="password" placeholder="Current password" required />
          <input className="input" name="next" type="password" placeholder="New password" required />
          <input className="input" name="confirm" type="password" placeholder="Confirm password" required />
          <button className="btn-primary md:col-span-3 md:w-fit">Change password</button>
        </form>
        <ul className="mt-4 space-y-2 text-sm text-muted">
          {sessions.map((item) => <li key={item.id}>{item.current ? "Current session" : "Other session"} · {item.ip_address} · {item.user_agent}</li>)}
        </ul>
        <button className="btn-secondary mt-3" onClick={async () => { await api.post("/profile/logout-all"); toast.success("Signed out of all devices"); }}>Sign out from all devices</button>
      </section>
    </div>
  );
}

export function HelpPage() {
  return (
    <div className="max-w-3xl">
      <PageHeader title="Help and support" description="A short path from a blank draft to an exported resume." />
      <div className="card p-6">
        <ol className="list-decimal space-y-3 pl-5 text-sm leading-6">
          <li>Create a resume and complete personal information, education, and skills.</li>
          <li>Use the AI assistant to generate a factual summary or improve bullet points.</li>
          <li>Review skill recommendations and confirm each skill before adding it.</li>
          <li>Analyze quality, choose a template, then export PDF or DOCX.</li>
          <li>Save versions before major edits so you can restore earlier work.</li>
        </ol>
      </div>
    </div>
  );
}
