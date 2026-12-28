import { Link } from "react-router-dom";
import { CheckCircle2, FileOutput, LayoutTemplate, Lock, ScanSearch, Sparkles, Wand2 } from "lucide-react";
import { ResumePreview } from "../templates/ResumePreview";
import { useAuth } from "../store/auth";
import type { ResumeContent, ResumeSettings } from "../types/resume";

const sampleContent: ResumeContent = {
  personal: {
    fullName: "Sample Candidate",
    jobTitle: "Frontend Developer",
    email: "sample@example.com",
    phone: "+92 300 0000000",
    city: "Lahore",
    country: "Pakistan",
    linkedin: "",
    github: "https://github.com/sample",
    portfolio: "",
    website: "",
    photoUrl: "",
  },
  summary: "Computer science student building accessible web interfaces with HTML, CSS, JavaScript, and React.",
  education: [{ institution: "National University of Technology", degree: "BS", fieldOfStudy: "Computer Science", startDate: "2023", endDate: "", currentlyStudying: true, gpa: "", location: "", coursework: "Web Engineering", description: "" }],
  skills: [{ name: "HTML", category: "technical" }, { name: "CSS", category: "technical" }, { name: "JavaScript", category: "technical" }, { name: "React", category: "technical" }],
  projects: [{ name: "Campus Event Portal", role: "Developer", startDate: "2025", endDate: "2025", technologies: "React, CSS", description: "Developed a student event listing interface using React.", contributions: "", githubUrl: "", liveUrl: "" }],
  experience: [],
  internships: [],
  certifications: [],
  achievements: [],
  languages: [],
  volunteer: [],
  leadership: [],
  publications: [],
  workshops: [],
  conferences: [],
  references: [],
  interests: [],
  customSections: [],
  sectionOrder: [],
  hiddenSections: [],
  collapsedSections: [],
};

const sampleSettings: ResumeSettings = {
  font_family: "Inter",
  font_size: 11,
  heading_size: 14,
  accent_color: "#1D4E89",
  line_spacing: 1.35,
  page_margin: 16,
  page_size: "A4",
  show_photo: false,
  section_order: [],
  hidden_sections: [],
};

const features = [
  { title: "Factual AI writing", text: "Improve summaries and bullet points using only the experience you entered.", icon: Sparkles },
  { title: "Role-based skills", text: "See recommended skills for the target role, then confirm each one before adding it.", icon: Wand2 },
  { title: "Live resume preview", text: "Edit on the left and review a print-ready page on the right as you type.", icon: LayoutTemplate },
  { title: "Quality analysis", text: "Get a structured score for completeness, clarity, and missing sections.", icon: ScanSearch },
  { title: "Twelve templates", text: "Switch layouts without losing content. Preview and download keep the same theme and design settings.", icon: CheckCircle2 },
  { title: "PDF and DOCX export", text: "Download a named resume file when the required contact details are complete.", icon: FileOutput },
];

const faqs = [
  ["Does the assistant invent experience?", "No. Suggestions stay grounded in the information already on the resume. You confirm every change before it is saved."],
  ["Can I switch templates later?", "Yes. Changing a template keeps the resume content and updates the layout only."],
  ["What is required before export?", "A full name, email address, and target role. The workspace will tell you if anything is missing."],
  ["Where is my data stored?", "Resumes stay in your private account. You can download your data or delete the account from Settings."],
];

export function LandingPage() {
  const user = useAuth((state) => state.user);
  const startHref = user ? "/app/resumes/new" : "/signup";
  return (
    <div>
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
        <div>
          <p className="badge">Built for students, graduates, and professionals</p>
          <h1 className="mt-4 font-display text-4xl font-semibold leading-tight tracking-tight md:text-5xl">Build a Resume That Represents Your Potential.</h1>
          <p className="mt-4 max-w-xl text-lg leading-8 text-muted">
            Create a clear, role-specific resume with live preview, factual writing assistance, and templates designed for real applications.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link className="btn-primary" to={startHref}>Create my resume</Link>
            <Link className="btn-secondary" to="/templates">Explore templates</Link>
          </div>
          <dl className="mt-8 grid max-w-lg grid-cols-3 gap-4 text-sm">
            <div><dt className="text-muted">Templates</dt><dd className="mt-1 font-semibold">12 layouts</dd></div>
            <div><dt className="text-muted">Export</dt><dd className="mt-1 font-semibold">PDF & DOCX</dd></div>
            <div><dt className="text-muted">AI policy</dt><dd className="mt-1 font-semibold">No invented facts</dd></div>
          </dl>
          <div className="mt-6 flex flex-wrap gap-4 text-sm text-muted">
            <span className="inline-flex items-center gap-2"><Lock size={15} /> Private account storage</span>
            <span className="inline-flex items-center gap-2"><CheckCircle2 size={15} /> Confirm every AI change</span>
          </div>
        </div>
        <div className="preview-frame p-5">
          <div className="mb-3 flex items-center justify-between text-xs text-muted">
            <span>Live sample preview</span>
            <span>Not a real candidate</span>
          </div>
          <div className="mx-auto h-[430px] w-full max-w-[400px] overflow-hidden rounded-xl bg-white shadow-card sm:h-[520px]">
            <div className="origin-top-left scale-[0.40] sm:scale-[0.48]">
              <ResumePreview resume={{ title: "Sample Resume", target_role: "Frontend Developer", template_id: "professional-classic" }} content={sampleContent} settings={sampleSettings} />
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="border-y border-line bg-white py-16 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="font-display text-3xl font-semibold tracking-tight">Everything needed for a complete application</h2>
          <p className="mt-2 max-w-2xl text-muted">The workspace covers drafting, review, templates, and export in one place.</p>
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div key={feature.title} className="card p-5">
                <feature.icon className="text-primary" size={20} />
                <h3 className="mt-3 font-medium">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{feature.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="font-display text-3xl font-semibold tracking-tight">How it works</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-5">
          {["Create an account.", "Enter your professional information.", "Improve the draft with AI.", "Select a template.", "Download PDF or DOCX."].map((step, index) => (
            <li key={step} className="card p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">Step {index + 1}</p>
              <p className="mt-2 font-medium leading-6">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-line bg-white py-16 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="font-display text-3xl font-semibold tracking-tight">Questions candidates usually ask</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {faqs.map(([question, answer]) => (
              <article key={question} className="card p-5">
                <h3 className="font-medium">{question}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{answer}</p>
              </article>
            ))}
          </div>
          <div className="card mt-10 flex flex-wrap items-center justify-between gap-4 p-6">
            <div>
              <h3 className="font-display text-xl font-semibold">Start with a structured resume, then refine it.</h3>
              <p className="mt-1 text-sm text-muted">Your account keeps drafts, versions, and exports in one workspace.</p>
            </div>
            <Link className="btn-primary" to={startHref}>Get started</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
