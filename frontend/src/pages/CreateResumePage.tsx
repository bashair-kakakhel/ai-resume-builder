import { FormEvent, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "../components/PageHeader";
import { TemplateThumb } from "../components/TemplateThumb";
import { api, apiError } from "../services/api";
import { useAuth } from "../store/auth";
import { TARGET_ROLES } from "../types/resume";

const types = [
  ["student", "Student CV"],
  ["internship", "Internship Resume"],
  ["fresh-graduate", "Fresh Graduate Resume"],
  ["professional", "Professional Resume"],
  ["academic", "Academic CV"],
];

export function CreateResumePage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const user = useAuth((state) => state.user);
  const [step, setStep] = useState(params.get("template") ? 2 : 1);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: user?.full_name ? `${user.full_name} Resume` : "Untitled Resume",
    target_role: "Frontend Developer",
    experience_level: "student",
    preferred_industry: "Technology",
    resume_type: "student",
    template_id: params.get("template") || user?.default_template_id || "professional-classic",
  });
  const templates = useQuery({ queryKey: ["templates"], queryFn: async () => (await api.get("/templates")).data });

  useEffect(() => {
    const template = params.get("template") || user?.default_template_id;
    if (template) setForm((current) => ({ ...current, template_id: template }));
  }, [params, user?.default_template_id]);

  async function create(event?: FormEvent) {
    event?.preventDefault();
    setSaving(true);
    setError("");
    try {
      const { data } = await api.post("/resumes", form);
      navigate(`/app/resumes/${data.id}`);
    } catch (err: any) {
      setError(apiError(err, "Unable to create this resume."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow="New draft" title="Create resume" description="Set the role and template before opening the editor." />
      <div className="mb-6 flex gap-2">
        {[1, 2].map((item) => (
          <div key={item} className={`h-1.5 flex-1 rounded-full ${step >= item ? "bg-primary" : "bg-slate-200 dark:bg-slate-800"}`} />
        ))}
      </div>
      <p className="mb-4 text-sm text-muted">Step {step} of 2</p>
      {step === 1 ? (
        <form className="card space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); setStep(2); }}>
          <div><label className="label" htmlFor="resume-title">Resume title</label><input id="resume-title" className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
          <div><label className="label" htmlFor="target-role">Target job role</label>
            <select id="target-role" className="input" value={form.target_role} onChange={(e) => setForm({ ...form, target_role: e.target.value })}>
              {TARGET_ROLES.map((role) => <option key={role}>{role}</option>)}
            </select>
          </div>
          <div><label className="label" htmlFor="experience-level">Experience level</label>
            <select id="experience-level" className="input" value={form.experience_level} onChange={(e) => setForm({ ...form, experience_level: e.target.value })}>
              <option value="student">University student</option>
              <option value="internship">Internship applicant</option>
              <option value="fresh-graduate">Fresh graduate</option>
              <option value="junior">Junior professional</option>
              <option value="experienced">Experienced professional</option>
            </select>
          </div>
          <div><label className="label" htmlFor="preferred-industry">Preferred industry</label><input id="preferred-industry" className="input" value={form.preferred_industry} onChange={(e) => setForm({ ...form, preferred_industry: e.target.value })} /></div>
          <div><label className="label" htmlFor="resume-type">Resume type</label>
            <select id="resume-type" className="input" value={form.resume_type} onChange={(e) => setForm({ ...form, resume_type: e.target.value })}>
              {types.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <button className="btn-primary">Continue</button>
        </form>
      ) : null}
      {step === 2 ? (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            {(templates.data || []).map((template: any) => (
              <button key={template.id} className={`card overflow-hidden text-left ${form.template_id === template.id ? "ring-2 ring-primary" : ""}`} onClick={() => setForm({ ...form, template_id: template.id })}>
                <div className="h-28 border-b border-line p-3" style={{ background: `${template.preview_accent}10` }}>
                  <TemplateThumb templateId={template.id} accent={template.preview_accent} />
                </div>
                <div className="p-4">
                  <p className="font-medium">{template.name}</p>
                  <p className="mt-1 text-sm text-muted">{template.description}</p>
                </div>
              </button>
            ))}
          </div>
          {templates.isLoading ? <div className="card h-32 animate-pulse" /> : null}
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <div className="flex gap-2">
            <button className="btn-secondary" onClick={() => setStep(1)}>Back</button>
            <button className="btn-primary" disabled={saving} onClick={() => create()}>{saving ? "Creating…" : "Open editor"}</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
