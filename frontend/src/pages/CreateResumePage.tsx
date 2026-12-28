import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "../components/PageHeader";
import { api } from "../services/api";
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
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    title: "Untitled Resume",
    target_role: "Frontend Developer",
    experience_level: "student",
    preferred_industry: "Technology",
    resume_type: "student",
    template_id: "professional-classic",
  });
  const templates = useQuery({ queryKey: ["templates"], queryFn: async () => (await api.get("/templates")).data });

  async function create(event?: FormEvent) {
    event?.preventDefault();
    const { data } = await api.post("/resumes", form);
    navigate(`/app/resumes/${data.id}`);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Create resume" description="Set the role and template before opening the editor." />
      <div className="mb-6 flex gap-2">
        {[1, 2].map((item) => (
          <div key={item} className={`h-1.5 flex-1 rounded-full ${step >= item ? "bg-primary" : "bg-slate-200 dark:bg-slate-800"}`} />
        ))}
      </div>
      <p className="mb-4 text-sm text-muted">Step {step} of 2</p>
      {step === 1 ? (
        <form className="card space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); setStep(2); }}>
          <div><label className="label">Resume title</label><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
          <div><label className="label">Target job role</label>
            <select className="input" value={form.target_role} onChange={(e) => setForm({ ...form, target_role: e.target.value })}>
              {TARGET_ROLES.map((role) => <option key={role}>{role}</option>)}
            </select>
          </div>
          <div><label className="label">Experience level</label>
            <select className="input" value={form.experience_level} onChange={(e) => setForm({ ...form, experience_level: e.target.value })}>
              <option value="student">University student</option>
              <option value="internship">Internship applicant</option>
              <option value="fresh-graduate">Fresh graduate</option>
              <option value="junior">Junior professional</option>
              <option value="experienced">Experienced professional</option>
            </select>
          </div>
          <div><label className="label">Preferred industry</label><input className="input" value={form.preferred_industry} onChange={(e) => setForm({ ...form, preferred_industry: e.target.value })} /></div>
          <div><label className="label">Resume type</label>
            <select className="input" value={form.resume_type} onChange={(e) => setForm({ ...form, resume_type: e.target.value })}>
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
              <button key={template.id} className={`card p-4 text-left ${form.template_id === template.id ? "ring-2 ring-primary" : ""}`} onClick={() => setForm({ ...form, template_id: template.id })}>
                <p className="font-medium">{template.name}</p>
                <p className="mt-1 text-sm text-muted">{template.description}</p>
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button className="btn-secondary" onClick={() => setStep(1)}>Back</button>
            <button className="btn-primary" onClick={() => create()}>Open editor</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
