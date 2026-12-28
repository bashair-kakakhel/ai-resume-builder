export type Skill = { id?: string; name: string; category: string; proficiency?: string };
export type Education = {
  id?: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startDate: string;
  endDate: string;
  currentlyStudying: boolean;
  gpa: string;
  location: string;
  coursework: string;
  description: string;
};
export type Project = {
  id?: string;
  name: string;
  role: string;
  startDate: string;
  endDate: string;
  technologies: string;
  description: string;
  contributions: string;
  githubUrl: string;
  liveUrl: string;
};
export type Experience = {
  id?: string;
  company: string;
  jobTitle: string;
  employmentType: string;
  location: string;
  startDate: string;
  endDate: string;
  currentlyWorking: boolean;
  responsibilities: string;
  achievements: string;
};

export type ResumeContent = {
  personal: {
    fullName: string;
    jobTitle: string;
    email: string;
    phone: string;
    city: string;
    country: string;
    linkedin: string;
    github: string;
    portfolio: string;
    website: string;
    photoUrl: string;
  };
  summary: string;
  education: Education[];
  skills: Skill[];
  projects: Project[];
  experience: Experience[];
  internships: Record<string, string>[];
  certifications: Record<string, string>[];
  achievements: Record<string, string>[];
  languages: Record<string, string>[];
  volunteer: Record<string, string>[];
  leadership: Record<string, string>[];
  publications: Record<string, string>[];
  workshops: Record<string, string>[];
  conferences: Record<string, string>[];
  references: Record<string, string>[];
  interests: Record<string, string>[];
  customSections: { title: string; content: string }[];
  sectionOrder: string[];
  hiddenSections: string[];
  collapsedSections: string[];
};

export type ResumeSettings = {
  font_family: string;
  font_size: number;
  heading_size: number;
  accent_color: string;
  line_spacing: number;
  page_margin: number;
  page_size: string;
  show_photo: boolean;
  section_order: string[];
  hidden_sections: string[];
};

export type Resume = {
  id: string;
  title: string;
  target_role: string;
  experience_level: string;
  preferred_industry: string;
  resume_type: string;
  template_id: string;
  template_name: string;
  status: string;
  completion_percent: number;
  quality_score: number | null;
  download_count: number;
  summary: string;
  content: ResumeContent;
  settings: ResumeSettings;
  updated_at: string;
  created_at: string;
};

export type UserProfile = {
  id: string;
  email: string;
  full_name: string;
  headline: string;
  phone: string;
  city: string;
  country: string;
  linkedin_url: string;
  github_url: string;
  portfolio_url: string;
  website_url: string;
  avatar_url: string;
  theme: string;
  default_template_id: string;
  default_font: string;
  default_page_size: string;
  default_accent_color: string;
  external_ai_consent: boolean;
};

export const TARGET_ROLES = [
  "Frontend Developer",
  "Backend Developer",
  "Full-Stack Developer",
  "Software Engineer",
  "Python Developer",
  "Data Analyst",
  "Data Scientist",
  "Machine Learning Engineer",
  "AI Engineer",
  "Cybersecurity Analyst",
  "Cloud Engineer",
  "DevOps Engineer",
  "Mobile Application Developer",
  "UI/UX Designer",
  "Graphic Designer",
  "Network Engineer",
  "Database Administrator",
  "Project Manager",
  "Digital Marketing Specialist",
  "Business Analyst",
];

export const SECTION_LABELS: Record<string, string> = {
  personal: "Personal Information",
  summary: "Professional Summary",
  education: "Education",
  skills: "Skills",
  projects: "Projects",
  experience: "Work Experience",
  internships: "Internships",
  certifications: "Certifications",
  achievements: "Achievements",
  languages: "Languages",
  volunteer: "Volunteer Experience",
  leadership: "Leadership",
  publications: "Publications",
  workshops: "Workshops",
  conferences: "Conferences",
  references: "References",
  interests: "Interests",
  custom: "Custom Sections",
};
