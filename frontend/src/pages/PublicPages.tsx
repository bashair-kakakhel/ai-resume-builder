import { useQuery } from "@tanstack/react-query";
import { api } from "../services/api";

export function TemplatesGalleryPage() {
  const { data = [] } = useQuery({
    queryKey: ["templates"],
    queryFn: async () => (await api.get("/templates")).data,
  });
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="font-display text-3xl font-semibold">Template Gallery</h1>
      <p className="mt-2 text-muted">Six working resume templates. Changing a template preserves resume content.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.map((template: any) => (
          <article key={template.id} className="card p-5">
            <div className="mb-4 h-36 rounded-xl border" style={{ borderColor: template.preview_accent, background: `${template.preview_accent}12` }} />
            <h2 className="font-medium">{template.name}</h2>
            <p className="mt-2 text-sm text-muted">{template.description}</p>
            <p className="mt-2 text-xs">{template.is_ats_friendly ? "Text-first / ATS-oriented layout" : "Designed layout with sidebar or accent styling"}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-display text-3xl font-semibold">About ResumeForge AI</h1>
      <p className="mt-4 text-muted">
        ResumeForge AI is a full-stack academic and product prototype that helps students, graduates, and professionals create factual, role-specific resumes.
        The system analyzes entered information, recommends improvements, and never invents qualifications or experience.
      </p>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-display text-3xl font-semibold">Privacy Policy</h1>
      <div className="mt-4 space-y-3 text-muted">
        <p>Account data and resumes are stored for the signed-in user only. Passwords are hashed with Argon2id and are never returned by the API.</p>
        <p>Optional generative AI is used only after you grant consent in Settings. Without consent or an API key, the application uses local rules and the synthetic dataset.</p>
        <p>You can download your data or delete your account from Settings.</p>
      </div>
    </div>
  );
}
