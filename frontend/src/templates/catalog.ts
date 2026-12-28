export type TemplateTheme = {
  id: string;
  name: string;
  layout: "single" | "two-column";
  header: "standard" | "tech" | "student" | "creative" | "banner" | "centered" | "academic";
  sidebar: "none" | "tint" | "dark";
  heading: "accent" | "plain" | "uppercase" | "compact";
  timeline: boolean;
  compact: boolean;
  serif: boolean;
};

export const DEFAULT_SECTION_ORDER = [
  "summary",
  "education",
  "skills",
  "projects",
  "experience",
  "internships",
  "certifications",
  "achievements",
  "languages",
  "volunteer",
  "leadership",
  "publications",
  "workshops",
  "conferences",
  "references",
  "interests",
  "custom",
];

export const STUDENT_SECTION_ORDER = [
  "summary",
  "education",
  "skills",
  "projects",
  "internships",
  "experience",
  "certifications",
  "achievements",
  "languages",
  "volunteer",
  "leadership",
  "publications",
  "workshops",
  "conferences",
  "references",
  "interests",
  "custom",
];

export const TEMPLATE_THEMES: TemplateTheme[] = [
  { id: "professional-classic", name: "Professional Classic", layout: "single", header: "standard", sidebar: "none", heading: "accent", timeline: false, compact: false, serif: false },
  { id: "modern-executive", name: "Modern Executive", layout: "two-column", header: "standard", sidebar: "tint", heading: "accent", timeline: false, compact: false, serif: false },
  { id: "minimal", name: "Minimal", layout: "single", header: "standard", sidebar: "none", heading: "plain", timeline: false, compact: false, serif: false },
  { id: "tech-developer", name: "Tech Developer", layout: "single", header: "tech", sidebar: "none", heading: "uppercase", timeline: false, compact: false, serif: false },
  { id: "student", name: "Student", layout: "single", header: "student", sidebar: "none", heading: "accent", timeline: false, compact: false, serif: false },
  { id: "creative-professional", name: "Creative Professional", layout: "single", header: "creative", sidebar: "none", heading: "accent", timeline: false, compact: false, serif: false },
  { id: "corporate-banner", name: "Corporate Banner", layout: "single", header: "banner", sidebar: "none", heading: "accent", timeline: false, compact: false, serif: false },
  { id: "academic-scholar", name: "Academic Scholar", layout: "single", header: "academic", sidebar: "none", heading: "plain", timeline: false, compact: false, serif: true },
  { id: "ats-compact", name: "ATS Compact", layout: "single", header: "standard", sidebar: "none", heading: "compact", timeline: false, compact: true, serif: false },
  { id: "slate-sidebar", name: "Slate Sidebar", layout: "two-column", header: "standard", sidebar: "dark", heading: "accent", timeline: false, compact: false, serif: false },
  { id: "timeline-pro", name: "Timeline Professional", layout: "single", header: "standard", sidebar: "none", heading: "accent", timeline: true, compact: false, serif: false },
  { id: "elegant-centered", name: "Elegant Centered", layout: "single", header: "centered", sidebar: "none", heading: "accent", timeline: false, compact: false, serif: true },
];

export const TEMPLATE_OPTIONS = TEMPLATE_THEMES.map((item) => ({ id: item.id, name: item.name }));

export function getTemplateTheme(templateId?: string): TemplateTheme {
  return TEMPLATE_THEMES.find((item) => item.id === templateId) || TEMPLATE_THEMES[0];
}

export function sectionOrderFor(templateId: string | undefined, contentOrder?: string[], settingsOrder?: string[]) {
  const custom = (contentOrder?.length ? contentOrder : settingsOrder) || [];
  const cleaned = custom.filter((key) => key && key !== "personal");
  if (cleaned.length && cleaned.join() !== DEFAULT_SECTION_ORDER.join()) return cleaned;
  return templateId === "student" ? STUDENT_SECTION_ORDER : (cleaned.length ? cleaned : DEFAULT_SECTION_ORDER);
}
