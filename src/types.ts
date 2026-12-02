export type PlanTier = 'free' | 'pro' | 'premium';
export type UserRole = 'user' | 'admin';
export type AppLanguage = 'en' | 'ta';

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  emailVerified: boolean;
  plan: PlanTier;
  language: AppLanguage;
  avatarUrl: string;
  createdAt: string;
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  field: string;
  startDate: string;
  endDate: string;
  grade: string;
  location: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  bullets: string[];
}

export interface ProjectItem {
  id: string;
  name: string;
  role: string;
  technologies: string;
  link: string;
  description: string;
  bullets: string[];
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  date: string;
  credentialUrl: string;
}

export interface LanguageSkill {
  id: string;
  name: string;
  proficiency: string;
}

export interface PublicationItem {
  id: string;
  title: string;
  publisher: string;
  date: string;
  url: string;
}

export interface ReferenceItem {
  id: string;
  name: string;
  title: string;
  company: string;
  contact: string;
}

export interface UserProfile {
  userId: string;
  headline: string;
  location: string;
  linkedin: string;
  github: string;
  portfolio: string;
  summary: string;
  education: EducationItem[];
  experience: ExperienceItem[];
  technicalSkills: string[];
  softSkills: string[];
  projects: ProjectItem[];
  certifications: CertificationItem[];
  languages: LanguageSkill[];
  completionPct: number;
  updatedAt: string;
}

export interface ResumePersonal {
  fullName: string;
  professionalTitle: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  portfolio: string;
  photoUrl: string;
}

export type ResumeSectionKey =
  | 'summary'
  | 'objective'
  | 'experience'
  | 'internships'
  | 'education'
  | 'technicalSkills'
  | 'softSkills'
  | 'projects'
  | 'certifications'
  | 'achievements'
  | 'languages'
  | 'volunteer'
  | 'publications'
  | 'references';

export interface ResumeSections {
  summary: string;
  objective: string;
  experience: ExperienceItem[];
  internships: ExperienceItem[];
  education: EducationItem[];
  technicalSkills: string[];
  softSkills: string[];
  projects: ProjectItem[];
  certifications: CertificationItem[];
  achievements: string[];
  languages: LanguageSkill[];
  volunteer: ExperienceItem[];
  publications: PublicationItem[];
  references: ReferenceItem[];
  sectionOrder: ResumeSectionKey[];
  hiddenSections: ResumeSectionKey[];
}

export interface ResumeDesign {
  fontFamily: string;
  headingSize: number;
  bodySize: number;
  fontWeight: '400' | '500' | '600';
  lineSpacing: number;
  sectionSpacing: number;
  margins: number;
  layout: 'single-column' | 'two-column';
  headingColor: string;
  accentColor: string;
  backgroundColor: string;
  sectionStyle: 'underline' | 'filled-bar' | 'clean' | 'boxed' | 'dotted';
  dividerStyle: 'solid' | 'dashed' | 'double' | 'none';
  showIcons: boolean;
}

export interface ResumeRecord {
  id: string;
  userId: string;
  title: string;
  targetRole: string;
  templateId: string;
  shareToken: string | null;
  isShared: boolean;
  personal: ResumePersonal;
  sections: ResumeSections;
  design: ResumeDesign;
  versionNumber: number;
  parentResumeId: string | null;
  updatedAt: string;
  createdAt: string;
}

export interface ATSCategoryScores {
  keywords: number;
  skillsMatch: number;
  experience: number;
  education: number;
  grammar: number;
  formatting: number;
  completeness: number;
  contactValidation: number;
  actionVerbs: number;
}

export interface ATSReport {
  id: string;
  userId: string;
  resumeId: string | null;
  fileName: string;
  overallScore: number;
  categoryScores: ATSCategoryScores;
  strengths: string[];
  weaknesses: string[];
  missingKeywords: string[];
  recommendations: string[];
  beforeAfter: { section: string; before: string; after: string }[];
  createdAt: string;
}

export interface JobMatchRecord {
  id: string;
  userId: string;
  resumeId: string | null;
  company: string;
  roleTitle: string;
  descriptionText: string;
  matchPct: number;
  matchingSkills: string[];
  missingSkills: string[];
  explanation: string;
  improvements: string[];
  tailoredSummary: string;
  tailoredBullets: string[];
  createdAt: string;
}

export interface SkillAssessmentRecord {
  id: string;
  userId: string;
  targetRole: string;
  readinessScore: number;
  existingSkills: string[];
  missingSkills: { skill: string; priority: 'High' | 'Medium' | 'Low'; reason: string }[];
  roadmap: { level: 'Beginner' | 'Intermediate' | 'Advanced'; topics: string[]; milestone: string }[];
  growthPaths: { role: string; timeline: string; requiredSkills: string[]; rationale: string }[];
  createdAt: string;
}

export interface MockInterviewQuestion {
  id: string;
  question: string;
  focusArea: string;
}

export interface MockInterviewAnswerEval {
  questionId: string;
  question: string;
  answer: string;
  relevance: number;
  clarity: number;
  completeness: number;
  communication: number;
  suggestedImprovements: string[];
  idealOutline: string;
}

export interface MockInterviewRecord {
  id: string;
  userId: string;
  interviewType: 'Resume-Based' | 'Technical' | 'HR' | 'Behavioral' | 'Role-Specific';
  targetRole: string;
  questions: MockInterviewQuestion[];
  evaluations: MockInterviewAnswerEval[];
  overallScore: number;
  createdAt: string;
}

export type ApplicationStatus = 'Applied' | 'Shortlisted' | 'Interview' | 'Selected' | 'Rejected';

export interface JobApplicationRecord {
  id: string;
  userId: string;
  companyName: string;
  jobTitle: string;
  jobDescription: string;
  applicationDate: string;
  resumeId: string | null;
  resumeTitle: string;
  status: ApplicationStatus;
  interviewDate: string;
  notes: string;
  updatedAt: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'reminder' | 'success' | 'warning';
  isRead: boolean;
  createdAt: string;
}

export interface PricingPlanConfig {
  id: PlanTier;
  name: string;
  audience: string;
  priceMonthly: number;
  priceAnnual: number;
  description: string;
  features: string[];
  limits: {
    maxResumes: number;
    maxAtsChecks: number;
    allTemplates: boolean;
    aiRewrite: boolean;
    jobMatch: boolean;
    mockInterview: boolean;
    skillGap: boolean;
  };
}

export interface FeedbackItem {
  id: string;
  userId: string;
  userEmail: string;
  category: string;
  message: string;
  rating: number;
  status: 'Open' | 'Reviewed' | 'Resolved';
  createdAt: string;
}
