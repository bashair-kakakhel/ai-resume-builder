import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { TemplateThumb } from "../components/TemplateThumb";
import { api } from "../services/api";
import { useAuth } from "../store/auth";

export function TemplatesGalleryPage() {
  const user = useAuth((state) => state.user);
  const { data = [], isLoading } = useQuery({
    queryKey: ["templates"],
    queryFn: async () => (await api.get("/templates")).data,
  });
  const templateHref = (templateId: string) => user
    ? `/app/resumes/new?template=${encodeURIComponent(templateId)}`
    : `/signup?template=${encodeURIComponent(templateId)}`;
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Templates</p>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Template gallery</h1>
      <p className="mt-2 max-w-2xl text-muted">{data.length || 12} working resume templates. Preview and download follow the same layout, colors, and design settings used on the resume.</p>
      {isLoading ? <div className="card mt-8 h-40 animate-pulse" /> : null}
      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.map((template: any) => (
          <article key={template.id} className="card overflow-hidden">
            <div className="h-44 border-b border-line p-4" style={{ background: `${template.preview_accent}10` }}>
              <TemplateThumb templateId={template.id} accent={template.preview_accent} />
            </div>
            <div className="p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-medium">{template.name}</h2>
                <span className="badge">{template.is_ats_friendly ? "ATS-oriented" : "Designed"}</span>
              </div>
              <p className="mt-2 text-sm text-muted">{template.description}</p>
              <Link className="btn-secondary mt-4" to={templateHref(template.id)}>Use this template</Link>
            </div>
          </article>
        ))}
      </div>
      <div className="mt-8">
        <Link className="btn-primary" to={user ? "/app/templates" : "/signup"}>Use a template</Link>
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Company</p>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">About ResumeForge AI</h1>
      <div className="card mt-6 space-y-4 p-6 text-muted">
        <p>
          ResumeForge AI helps students, graduates, and professionals create factual, role-specific resumes.
          The system analyzes entered information, recommends improvements, and never invents qualifications or experience.
        </p>
        <p>Writing assistance can use local rules or an optional generative provider after consent. Recommendations stay grounded in the resume and the synthetic knowledge base.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {[["Private drafts", "Each account sees only its own resumes."], ["Review before save", "AI suggestions wait for confirmation."], ["Print-ready export", "PDF and DOCX when required fields are complete."]].map(([title, text]) => (
            <div key={title} className="rounded-xl border border-line p-3 dark:border-slate-800">
              <p className="font-medium text-ink dark:text-white">{title}</p>
              <p className="mt-1 text-sm">{text}</p>
            </div>
          ))}
        </div>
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
        <p>You can download your data or delete your account from Settings. Session cookies are used to keep you signed in, and CSRF protection is required for account changes.</p>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-display text-3xl font-semibold tracking-tight">Terms of use</h1>
      <div className="card mt-6 space-y-3 p-6 text-muted">
        <p>ResumeForge is a drafting workspace. You are responsible for the accuracy of every fact on a resume you create or export.</p>
        <p>The quality score is an internal completeness and readability estimate. It does not guarantee interviews, ATS acceptance, or employment.</p>
        <p>Do not upload content you do not have the right to use. You can stop using the service at any time by deleting your account from Settings.</p>
      </div>
    </div>
  );
}
