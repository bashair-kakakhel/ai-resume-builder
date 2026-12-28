import { FormEvent, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "../services/api";
import { useAuth } from "../store/auth";
import { useTheme } from "../store/theme";

export function AssistantPage() {
  const resumes = useQuery({ queryKey: ["resumes"], queryFn: async () => (await api.get("/resumes")).data.items });
  const [resumeId, setResumeId] = useState("");
  const [result, setResult] = useState<any>(null);
  useEffect(() => { if (resumes.data?.[0] && !resumeId) setResumeId(resumes.data[0].id); }, [resumes.data, resumeId]);
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">AI Resume Assistant</h1>
      <select className="input max-w-md" value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
        {(resumes.data || []).map((item: any) => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select>
      <div className="flex flex-wrap gap-2">
        <button className="btn-primary" onClick={async () => setResult((await api.post("/ai/generate-summary", { resume_id: resumeId, style: "professional" })).data)}>Generate summary</button>
        <button className="btn-secondary" onClick={async () => setResult((await api.post("/ai/recommend-skills", { resume_id: resumeId })).data)}>Recommend skills</button>
        <button className="btn-secondary" onClick={async () => setResult((await api.post("/ai/detect-missing-sections", { resume_id: resumeId })).data)}>Detect missing sections</button>
      </div>
      {result ? <pre className="card overflow-auto p-4 text-sm">{JSON.stringify(result, null, 2)}</pre> : <p className="text-sm text-muted">Suggestions appear here after you run an action. Nothing is inserted until you confirm it in the editor.</p>}
      {resumeId ? <Link className="btn-secondary" to={`/app/resumes/${resumeId}`}>Open editor</Link> : null}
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
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">Resume Analysis</h1>
      <p className="text-sm text-muted">Internal resume quality and readability estimate. This score does not guarantee ATS acceptance, interviews, or employment.</p>
      <div className="flex gap-2">
        <select className="input max-w-md" value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
          {(resumes.data || []).map((item: any) => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
        <button className="btn-primary" onClick={async () => setAnalysis((await api.post("/ai/analyze-resume", { resume_id: resumeId })).data)}>Analyze</button>
      </div>
      {analysis ? (
        <div className="space-y-4">
          <div className="card p-5">
            <p className="text-sm text-muted">{analysis.label}</p>
            <p className="text-4xl font-semibold">{analysis.overall_score}/100</p>
            <div className="mt-3 h-2 rounded-full bg-slate-200"><div className="h-2 rounded-full bg-primary" style={{ width: `${analysis.overall_score}%` }} /></div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {Object.values(analysis.breakdown).map((item: any) => (
              <div key={item.label} className="card p-4">
                <p className="text-sm text-muted">{item.label}</p>
                <p className="font-medium">{item.score}/{item.max}</p>
              </div>
            ))}
          </div>
          <div className="card p-4">
            <h2 className="font-medium">Recommendations</h2>
            <ul className="mt-2 space-y-2">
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
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">Saved Versions</h1>
      <select className="input max-w-md" value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
        {(resumes.data || []).map((item: any) => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select>
      {!versions.length ? <div className="card p-6">No saved versions yet. Save a version from the editor.</div> : null}
      {versions.map((item) => (
        <div key={item.id} className="card flex flex-wrap items-center justify-between gap-2 p-4">
          <div>
            <p className="font-medium">{item.label}</p>
            <p className="text-sm text-muted">{new Date(item.created_at).toLocaleString()}</p>
          </div>
          <div className="flex gap-2">
            <button className="btn-secondary" onClick={async () => setCompare((await api.get(`/resumes/${resumeId}/versions/${item.id}`)).data)}>Compare</button>
            <button className="btn-secondary" onClick={async () => { await api.post(`/resumes/${resumeId}/versions/${item.id}/restore`); toast.success("Version restored"); }}>Restore</button>
            <button className="btn-secondary" onClick={async () => { await api.delete(`/resumes/${resumeId}/versions/${item.id}`); setVersions(versions.filter((row) => row.id !== item.id)); }}>Delete</button>
          </div>
        </div>
      ))}
      {compare ? <pre className="card overflow-auto p-4 text-xs">{JSON.stringify(compare.snapshot, null, 2)}</pre> : null}
    </div>
  );
}

export function TemplatesAppPage() {
  const { data = [] } = useQuery({ queryKey: ["templates"], queryFn: async () => (await api.get("/templates")).data });
  return (
    <div>
      <h1 className="font-display text-2xl font-semibold">Resume Templates</h1>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {data.map((template: any) => (
          <article key={template.id} className="card p-4">
            <div className="mb-3 h-28 rounded-xl" style={{ background: `${template.preview_accent}18` }} />
            <h2 className="font-medium">{template.name}</h2>
            <p className="text-sm text-muted">{template.description}</p>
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
    <form className="card max-w-2xl space-y-3 p-6" onSubmit={onSubmit}>
      <h1 className="font-display text-2xl font-semibold">Profile Management</h1>
      {["full_name", "headline", "phone", "city", "country", "linkedin_url", "github_url", "portfolio_url", "website_url"].map((key) => (
        <div key={key}>
          <label className="label">{key.replaceAll("_", " ")}</label>
          <input className="input" value={(form as any)[key] || ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
        </div>
      ))}
      <button className="btn-primary">Save profile</button>
    </form>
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
      <section className="card p-6">
        <h2 className="font-medium">Appearance</h2>
        <select className="input mt-3 max-w-xs" value={theme} onChange={(e) => setTheme(e.target.value as any)}>
          <option value="light">Light mode</option>
          <option value="dark">Dark mode</option>
          <option value="system">System theme</option>
        </select>
      </section>
      <section className="card p-6 space-y-3">
        <h2 className="font-medium">Resume preferences</h2>
        <input className="input" defaultValue={user.default_template_id} onBlur={async (e) => setUser((await api.patch("/profile", { default_template_id: e.target.value })).data)} />
        <input className="input" defaultValue={user.default_font} onBlur={async (e) => setUser((await api.patch("/profile", { default_font: e.target.value })).data)} />
        <input className="input" defaultValue={user.default_page_size} onBlur={async (e) => setUser((await api.patch("/profile", { default_page_size: e.target.value })).data)} />
        <input className="input" defaultValue={user.default_accent_color} onBlur={async (e) => setUser((await api.patch("/profile", { default_accent_color: e.target.value })).data)} />
      </section>
      <section className="card p-6">
        <h2 className="font-medium">Privacy</h2>
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={user.external_ai_consent} onChange={async (e) => setUser((await api.patch("/profile", { external_ai_consent: e.target.checked })).data)} />
          Allow sending resume text to an external AI provider when an API key is configured
        </label>
        <div className="mt-3 flex gap-2">
          <button className="btn-secondary" onClick={async () => {
            const { data } = await api.get("/profile/export-data");
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "resumeforge-data.json";
            link.click();
          }}>Download personal data</button>
          <button className="btn-secondary" onClick={async () => {
            if (confirm("Delete your account and all resumes?")) {
              await api.delete("/profile/account");
              await hydrate();
            }
          }}>Delete account</button>
        </div>
      </section>
      <section className="card p-6">
        <h2 className="font-medium">Security</h2>
        <form className="mt-3 flex flex-wrap gap-2" onSubmit={async (event) => {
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
          <button className="btn-primary">Change password</button>
        </form>
        <ul className="mt-4 space-y-2 text-sm">
          {sessions.map((item) => <li key={item.id}>{item.current ? "Current session" : "Other session"} · {item.ip_address} · {item.user_agent}</li>)}
        </ul>
        <button className="btn-secondary mt-3" onClick={async () => { await api.post("/profile/logout-all"); toast.success("Signed out of all devices"); }}>Logout from all devices</button>
      </section>
    </div>
  );
}

export function HelpPage() {
  return (
    <div className="card max-w-3xl p-6">
      <h1 className="font-display text-2xl font-semibold">Help and Support</h1>
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm">
        <li>Create a resume and complete personal information, education, and skills.</li>
        <li>Use the AI assistant to generate a factual summary or improve bullet points.</li>
        <li>Review skill recommendations and confirm each skill before adding it.</li>
        <li>Analyze quality, choose a template, then export PDF or DOCX.</li>
        <li>Save versions before major edits so you can restore earlier work.</li>
      </ol>
    </div>
  );
}
