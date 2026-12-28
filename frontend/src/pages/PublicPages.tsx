import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../services/api";

export function TemplatesGalleryPage() {
  const { data = [] } = useQuery({
    queryKey: ["templates"],
    queryFn: async () => (await api.get("/templates")).data,
  });
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="font-display text-3xl font-semibold tracking-tight">Template gallery</h1>
      <p className="mt-2 max-w-2xl text-muted">Six working resume templates. Changing a template keeps the resume content intact.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.map((template: any) => (
          <article key={template.id} className="card overflow-hidden">
            <div className="h-40 border-b border-line p-4" style={{ background: `${template.preview_accent}10` }}>
              <div className="h-full rounded-md bg-white p-3 shadow-sm">
                <div className="h-2 w-24 rounded" style={{ background: template.preview_accent }} />
                <div className="mt-3 h-1.5 w-full rounded bg-slate-200" />
                <div className="mt-2 h-1.5 w-5/6 rounded bg-slate-200" />
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <div className="h-10 rounded bg-slate-100" />
                  <div className="col-span-2 h-10 rounded bg-slate-100" />
                </div>
              </div>
            </div>
            <div className="p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-medium">{template.name}</h2>
                <span className="badge">{template.is_ats_friendly ? "ATS-oriented" : "Designed"}</span>
              </div>
              <p className="mt-2 text-sm text-muted">{template.description}</p>
            </div>
          </article>
        ))}
      </div>
      <div className="mt-8">
        <Link className="btn-primary" to="/signup">Use a template</Link>
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-display text-3xl font-semibold tracking-tight">About ResumeForge AI</h1>
      <div className="card mt-6 space-y-4 p-6 text-muted">
        <p>
          ResumeForge AI helps students, graduates, and professionals create factual, role-specific resumes.
          The system analyzes entered information, recommends improvements, and never invents qualifications or experience.
        </p>
        <p>Writing assistance can use local rules or an optional generative provider after consent. Recommendations stay grounded in the resume and the synthetic knowledge base.</p>
        <p className="border-t border-line pt-4 text-sm font-medium text-ink dark:border-slate-800 dark:text-slate-100">
          Developed by Bashair Shah Kakakhel
        </p>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-display text-3xl font-semibold tracking-tight">Privacy policy</h1>
      <div className="card mt-6 space-y-3 p-6 text-muted">
        <p>Account data and resumes are stored for the signed-in user only. Passwords are hashed with Argon2id and are never returned by the API.</p>
        <p>Optional generative AI is used only after you grant consent in Settings. Without consent or an API key, the application uses local rules and the synthetic dataset.</p>
        <p>You can download your data or delete your account from Settings.</p>
      </div>
    </div>
  );
}
