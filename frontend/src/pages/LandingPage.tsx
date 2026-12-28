import { Link } from "react-router-dom";
import { ResumePreview } from "../templates/ResumePreview";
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
  accent_color: "#4F46E5",
  line_spacing: 1.35,
  page_margin: 16,
  page_size: "A4",
  show_photo: false,
  section_order: [],
  hidden_sections: [],
};

const features = [
  "AI Professional Summary",
  "Smart Bullet Point Generator",
  "Role-Based Skill Recommendations",
  "Real-Time Resume Preview",
  "Professional Templates",
  "Resume Quality Analysis",
  "PDF and DOCX Export",
  "Multiple Resume Versions",
];

export function LandingPage() {
  return (
    <div>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2">
        <div>
          <h1 className="font-display text-4xl font-semibold leading-tight md:text-5xl">Build a Resume That Represents Your Potential.</h1>
          <p className="mt-4 max-w-xl text-lg text-muted">
            Create professional, personalized resumes with intelligent writing assistance, role-based recommendations and customizable templates.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link className="btn-primary" to="/signup">Create My Resume</Link>
            <Link className="btn-secondary" to="/templates">Explore Templates</Link>
          </div>
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 p-4 dark:border-slate-800">
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted">Sample data preview — not a real candidate</p>
          <div className="origin-top scale-[0.48] md:scale-[0.52]">
            <ResumePreview resume={{ title: "Sample Resume", target_role: "Frontend Developer", template_id: "professional-classic" }} content={sampleContent} settings={sampleSettings} />
          </div>
        </div>
      </section>
      <section id="features" className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="font-display text-3xl font-semibold">Features</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <div key={feature} className="card p-5">
              <h3 className="font-medium">{feature}</h3>
              <p className="mt-2 text-sm text-muted">Available inside the signed-in workspace and connected to the live application services.</p>
            </div>
          ))}
        </div>
      </section>
      <section id="how" className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="font-display text-3xl font-semibold">How It Works</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-5">
          {["Create an account.", "Enter your professional information.", "Improve your resume using AI.", "Select a template.", "Download your resume."].map((step, index) => (
            <li key={step} className="card p-4">
              <p className="text-sm text-primary">Step {index + 1}</p>
              <p className="mt-2 font-medium">{step}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
