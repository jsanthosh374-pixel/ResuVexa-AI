import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
  Globe,
  Mic,
  Moon,
  ShieldCheck,
  Sliders,
  Sun,
  Target,
} from 'lucide-react';
import { PricingPlanConfig, ResumeRecord } from '../types';
import { RESUME_TEMPLATES, TEMPLATE_CATEGORIES, TemplateCategory, createDefaultDesign } from '../data/templates';
import { ResumePreview } from './ResumePreview';

interface LandingPageProps {
  isDark: boolean;
  onToggleTheme: () => void;
  pricingPlans: PricingPlanConfig[];
  isAuthenticated: boolean;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onOpenWorkspace: (tab?: string) => void;
}

const SAMPLE_PREVIEW_RESUME: ResumeRecord = {
  id: 'preview',
  userId: 'preview',
  title: 'Sample Software Engineer',
  targetRole: 'Full-Stack Developer',
  templateId: 'tpl-modern-1',
  shareToken: null,
  isShared: false,
  personal: {
    fullName: 'Ananya Krishnan',
    professionalTitle: 'Full-Stack Software Engineer',
    email: 'ananya.k@example.com',
    phone: '+91 98400 12345',
    location: 'Bengaluru, India',
    linkedin: 'linkedin.com/in/ananya-k',
    github: 'github.com/ananya-k',
    portfolio: '',
    photoUrl: '',
  },
  sections: {
    summary:
      'Full-Stack Software Engineer with 3+ years of experience building scalable React, TypeScript, and Node.js platforms with measurable latency improvements.',
    objective: '',
    experience: [
      {
        id: '1',
        company: 'CloudScale Systems',
        role: 'Software Engineer',
        location: 'Bengaluru',
        startDate: '2023',
        endDate: 'Present',
        current: true,
        bullets: [
          'Reduced PostgreSQL reporting latency by 48% via composite indexing and caching.',
          'Built accessible analytics dashboards serving 42,000+ monthly active users.',
        ],
      },
    ],
    internships: [],
    education: [
      {
        id: 'e1',
        institution: 'Anna University, CEG',
        degree: 'B.E. Computer Science',
        field: '',
        startDate: '2019',
        endDate: '2023',
        grade: '8.9 CGPA',
        location: 'Chennai',
      },
    ],
    technicalSkills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Docker', 'AWS'],
    softSkills: ['Technical Leadership', 'Cross-Team Communication'],
    projects: [
      {
        id: 'p1',
        name: 'FinTrack Ledger Engine',
        role: 'Lead Developer',
        technologies: 'TypeScript, React, Express',
        link: '',
        description: 'Automated multi-currency reconciliation platform.',
        bullets: ['Reconciled 25,000 CSV entries in under 1.8 seconds.'],
      },
    ],
    certifications: [],
    achievements: ['Winner — Smart India Hackathon FinTech Track'],
    languages: [{ id: 'l1', name: 'English', proficiency: 'Fluent' }],
    volunteer: [],
    publications: [],
    references: [],
    sectionOrder: ['summary', 'experience', 'projects', 'technicalSkills', 'education', 'achievements'],
    hiddenSections: [],
  },
  design: createDefaultDesign('tpl-modern-1'),
  versionNumber: 1,
  parentResumeId: null,
  updatedAt: '',
  createdAt: '',
};

const FAQ_ITEMS = [
  {
    q: 'Does a high ATS score on ResuVexa AI guarantee passing every company ATS?',
    a: 'No tool can guarantee passing every employer’s proprietary Applicant Tracking System. Our ATS analyzer scores formatting, section completeness, contact clarity, action verbs, and keyword alignment against best practices so you can fix real structural gaps before applying.',
  },
  {
    q: 'Does ResuVexa AI ever invent experience, metrics, or fake skills?',
    a: 'No. Our AI Resume Builder, Job Description Matcher, and Project-to-Resume tools are instructed to refine only your factual history. Our dedicated Truth Checker also flags unsupported claims and vague dates.',
  },
  {
    q: 'Can I ask career questions in Tamil and generate an English resume?',
    a: 'Yes. The AI Career Assistant supports both English and Tamil. You can ask questions and receive clear Tamil explanations while generating crisp, professional English resume bullets and summaries.',
  },
  {
    q: 'What export formats are supported?',
    a: 'You can export selectable-text A4 PDFs, editable Microsoft Word (.docx) documents, print directly with A4 CSS formatting, duplicate tailored versions per job role, and share read-only links.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  isDark,
  onToggleTheme,
  pricingPlans,
  isAuthenticated,
  onOpenAuth,
  onOpenWorkspace,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<TemplateCategory>('Modern');
  const [annualBilling, setAnnualBilling] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroImgErr, setHeroImgErr] = useState(false);
  const [atsImgErr, setAtsImgErr] = useState(false);

  const visibleTemplates = RESUME_TEMPLATES.filter((t) => t.category === selectedCategory).slice(0, 3);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-[#0B1120]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            ResuVexa AI
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#templates" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0">
              Templates
            </a>
            <a href="#pricing" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0">
              Pricing
            </a>
            <a href="#faq" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => (isAuthenticated ? onOpenWorkspace('dashboard') : onOpenAuth('signup'))}
              className="px-4 py-2 text-sm font-semibold text-white rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAuthenticated ? 'Open Workspace' : 'Build My Resume'}
            </button>
          </div>
        </div>
      </header>

      {/* 1. Hero Section */}
      <section id="top" className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50/90 via-white to-violet-50/80 dark:from-blue-950/30 dark:via-[#0B1120] dark:to-violet-950/30 pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-6 py-16 lg:py-22 grid lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="flex items-center justify-between mb-6">
              <p className="text-xs font-medium text-blue-700 dark:text-blue-300 tracking-wide">
                ResuVexa AI · Don't Just Build a Resume. Build Your Career.
              </p>
              <button
                onClick={onToggleTheme}
                aria-label="Toggle color theme"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-colors cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.08] text-balance">
              Your Career Deserves More Than Just a Resume.
            </h1>

            <p className="mt-6 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Build professional resumes, optimize your ATS score, improve your skills and prepare for your dream job with ResuVexa AI.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                onClick={() => (isAuthenticated ? onOpenWorkspace('builder') : onOpenAuth('signup'))}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 shadow-sm transition-all cursor-pointer whitespace-nowrap"
              >
                <span>Build My Resume</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => (isAuthenticated ? onOpenWorkspace('ats') : onOpenAuth('login'))}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-blue-500 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Check ATS Score</span>
              </button>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <span>50+ A4 Templates</span>
              <span aria-hidden="true">·</span>
              <span>PDF &amp; DOCX Export</span>
              <span aria-hidden="true">·</span>
              <span>English &amp; Tamil AI Mentor</span>
              <span aria-hidden="true">·</span>
              <span>Truthful Role Tailoring</span>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex">
              {!heroImgErr ? (
                <img
                  src="/src/assets/images/hero_career_workspace_1796223524221.jpg"
                  alt="Modern career workspace with executive resume on oak desk"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgErr(true)}
                  className="w-full h-full min-h-[320px] object-cover"
                />
              ) : (
                <div className="w-full min-h-[320px] p-10 bg-gradient-to-br from-blue-600/10 to-violet-600/10 flex flex-col justify-center">
                  <FileText className="w-10 h-10 text-blue-600 mb-3" />
                  <p className="font-semibold text-lg">Executive A4 Resume Studio</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Build Your Resume With AI */}
      <section id="features" className="max-w-7xl mx-auto px-6 py-20 border-b border-slate-200 dark:border-slate-800">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 tracking-wide mb-2">
              01. AI Resume Builder
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              Turn raw project notes into achievement-focused resume sections.
            </h2>
            <p className="mt-4 text-slate-600 dark:text-slate-300 leading-relaxed">
              Manage 14 structured resume sections, reorder layouts dynamically, customize 22 professional fonts and 16 color palettes, and keep multiple role-specific versions synced to one master profile.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                <span>AI summary, career objective, grammar refinement, and bullet strengthening without inventing facts.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                <span>Resume Truth Checker flags vague claims, unsupported skills, and inconsistent dates.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                <span>Selectable-text A4 PDF, editable Word (.docx), print view, and secure share links.</span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
            <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">Before · Draft Note</div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                "I worked on backend SQL queries and made the dashboard load faster for users using Node and Redis."
              </p>
            </div>
            <div className="p-6 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-gradient-to-br from-blue-50/70 to-violet-50/70 dark:from-blue-950/30 dark:to-violet-950/30">
              <div className="text-xs font-medium text-blue-700 dark:text-blue-300 mb-3">After · ResuVexa AI Rewrite</div>
              <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed font-medium">
                "Optimized Node.js analytics reporting queries with Redis caching and composite SQL indexing, accelerating dashboard load performance while preserving factual scope."
              </p>
            </div>
            <div className="sm:col-span-2 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Sliders className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">Full Typography &amp; Layout Studio</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">22 fonts · 16 palettes · Single &amp; Two-column A4 margins</div>
                </div>
              </div>
              <button
                onClick={() => (isAuthenticated ? onOpenWorkspace('builder') : onOpenAuth('signup'))}
                className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Open Builder →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. ATS Score Checker */}
      <section className="max-w-7xl mx-auto px-6 py-20 border-b border-slate-200 dark:border-slate-800">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 order-2 lg:order-1">
            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              {!atsImgErr ? (
                <img
                  src="/src/assets/images/feature_ats_analytics_1796223523525.jpg"
                  alt="Document typography and ATS analytics view"
                  referrerPolicy="no-referrer"
                  onError={() => setAtsImgErr(true)}
                  className="w-full h-80 object-cover"
                />
              ) : (
                <div className="h-80 p-8 flex items-center justify-center bg-slate-100 dark:bg-slate-800">
                  <Target className="w-10 h-10 text-blue-600" />
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2">
            <p className="text-xs font-semibold text-violet-600 dark:text-violet-400 tracking-wide mb-2">
              02. ATS &amp; Job Alignment Diagnostics
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              Real PDF &amp; DOCX parsing with transparent 9-dimension ATS audits.
            </h2>
            <p className="mt-4 text-slate-600 dark:text-slate-300 leading-relaxed">
              Upload your PDF or Word resume directly. ResuVexa AI extracts actual document text, analyzes keyword density, skills matching, experience clarity, education, grammar, formatting, contact validation, and action verbs.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">Job Description Matcher</div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Compare against any pasted JD and generate a truthful tailored version.
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">Job Readiness Estimate</div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Pinpoint skill gaps and get a beginner-to-advanced study roadmap.
                </p>
              </div>
            </div>
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              Note: ATS and readiness scores are diagnostic estimates to guide improvement, never a guarantee of passing every employer system.
            </p>
          </div>
        </div>
      </section>

      {/* 4. Resume Template Showcase */}
      <section id="templates" className="max-w-7xl mx-auto px-6 py-20 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 tracking-wide mb-2">
              03. Template Library
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {RESUME_TEMPLATES.length} A4 Templates Across 10 Career Categories
            </h2>
          </div>
          <button
            onClick={() => (isAuthenticated ? onOpenWorkspace('builder') : onOpenAuth('signup'))}
            className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
          >
            Browse All {RESUME_TEMPLATES.length} Templates →
          </button>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          {TEMPLATE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white dark:bg-blue-600'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-blue-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {visibleTemplates.map((tpl) => {
            const previewResume: ResumeRecord = {
              ...SAMPLE_PREVIEW_RESUME,
              templateId: tpl.id,
              design: createDefaultDesign(tpl.id),
            };
            return (
              <div
                key={tpl.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col"
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{tpl.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {tpl.layout === 'two-column' ? 'Two-Column' : 'Single-Column'} · {tpl.atsFriendly ? 'ATS-Friendly' : 'Creative'}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-blue-600 dark:text-blue-400 capitalize">{tpl.tier}</span>
                </div>
                <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 flex justify-center p-2">
                  <ResumePreview resume={previewResume} scale={0.36} />
                </div>
                <button
                  onClick={() => (isAuthenticated ? onOpenWorkspace('builder') : onOpenAuth('signup'))}
                  className="mt-4 w-full py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-600 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                >
                  Use {tpl.name}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5 & 6. AI Career Assistant (English & Tamil) + Mock Interview Feature */}
      <section className="max-w-7xl mx-auto px-6 py-20 border-b border-slate-200 dark:border-slate-800">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* 5. AI Career Assistant */}
          <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 text-blue-600 dark:text-blue-400 mb-3">
                <Globe className="w-5 h-5" />
                <span className="text-xs font-semibold tracking-wide">04. Bilingual AI Career Assistant</span>
              </div>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                Guidance in English &amp; Tamil (தமிழ்)
              </h3>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Ask career questions naturally in Tamil or English. Receive clear Tamil explanations for skill roadmaps and interview strategy, while generating polished English resume content on demand.
              </p>
              <div className="mt-6 space-y-3 border-t border-slate-100 dark:border-slate-800 pt-5 text-xs">
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200">
                  <strong>User (Tamil):</strong> Data Analyst வேலைக்கு என் resume-ல என்ன skills சேர்க்கலாம்?
                </div>
                <div className="p-3 rounded-lg bg-blue-50/80 dark:bg-blue-950/30 text-slate-800 dark:text-slate-200">
                  <strong>ResuVexa AI:</strong> SQL, Python (Pandas), Power BI/Tableau மற்றும் data cleaning அனுபவத்தை அளவிடக்கூடிய முடிவுகளுடன் சேர்க்கவும்...
                </div>
              </div>
            </div>
            <button
              onClick={() => (isAuthenticated ? onOpenWorkspace('assistant') : onOpenAuth('signup'))}
              className="mt-6 self-start text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Try Bilingual Career Chat →
            </button>
          </div>

          {/* 6. Mock Interview Feature */}
          <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 text-violet-600 dark:text-violet-400 mb-3">
                <Mic className="w-5 h-5" />
                <span className="text-xs font-semibold tracking-wide">05. Voice &amp; Text Mock Interviews</span>
              </div>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                Practice Resume-Based, Technical &amp; HR Interviews
              </h3>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Answer tailored questions via browser voice recognition or text. Review structured practice feedback on answer relevance, clarity, completeness, and communication with ideal answer outlines.
              </p>
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-slate-100 dark:border-slate-800 pt-5">
                {[
                  { label: 'Relevance', val: 'Practice' },
                  { label: 'Clarity', val: 'Structured' },
                  { label: 'Completeness', val: 'STAR Guide' },
                  { label: 'Voice / Text', val: 'Dual Mode' },
                ].map((item) => (
                  <div key={item.label} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.label}</div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-white mt-0.5">{item.val}</div>
                  </div>
                ))}
              </div>
            </div>
            <button
              onClick={() => (isAuthenticated ? onOpenWorkspace('interview') : onOpenAuth('signup'))}
              className="mt-6 self-start text-sm font-semibold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
            >
              Launch Mock Interview →
            </button>
          </div>
        </div>
      </section>

      {/* 7. How It Works */}
      <section className="max-w-7xl mx-auto px-6 py-20 border-b border-slate-200 dark:border-slate-800">
        <div className="mb-12">
          <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 tracking-wide mb-2">06. Workflow</p>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">How ResuVexa AI Works</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              step: '01. Build Your Master Profile',
              desc: 'Enter your factual education, projects, skills, and work history once. Spawn multiple role-specific resumes effortlessly.',
            },
            {
              step: '02. Audit & Tailor Truthfully',
              desc: 'Run real PDF/DOCX ATS checks, compare against target job descriptions, and fix vague claims with the Truth Checker.',
            },
            {
              step: '03. Upskill, Practice & Track',
              desc: 'Bridge skill gaps with a structured roadmap, rehearse voice/text mock interviews, and track every application deadline.',
            },
          ].map((s) => (
            <div key={s.step} className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{s.step}</h3>
              <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Pricing Plans */}
      <section id="pricing" className="max-w-7xl mx-auto px-6 py-20 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 tracking-wide mb-2">07. Transparent Plans</p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Plans Built for Every Career Stage</h2>
          </div>
          <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
            <button
              onClick={() => setAnnualBilling(false)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                !annualBilling ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setAnnualBilling(true)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                annualBilling ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Annual (Save 20%)
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {pricingPlans.map((plan) => {
            const price = annualBilling ? plan.priceAnnual : plan.priceMonthly;
            const isPopular = plan.id === 'pro';
            return (
              <div
                key={plan.id}
                className={`p-7 rounded-2xl border flex flex-col justify-between bg-white dark:bg-slate-900 ${
                  isPopular
                    ? 'border-blue-600 dark:border-blue-500 ring-1 ring-blue-600/20'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">{plan.name}</h3>
                    <span className="text-xs text-slate-500 dark:text-slate-400">{plan.audience}</span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-1 tabular-nums">
                    <span className="text-4xl font-extrabold text-slate-900 dark:text-white">${price}</span>
                    <span className="text-sm text-slate-500 dark:text-slate-400">/ month</span>
                  </div>
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{plan.description}</p>
                  <ul className="mt-6 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                    {plan.features.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={() => (isAuthenticated ? onOpenWorkspace('settings') : onOpenAuth('signup'))}
                  className={`mt-8 w-full py-2.5 text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
                    isPopular
                      ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white hover:from-blue-700 hover:to-violet-700'
                      : 'border border-slate-300 dark:border-slate-700 hover:border-blue-500 text-slate-900 dark:text-white'
                  }`}
                >
                  {price === 0 ? 'Start Free' : `Choose ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 9. Testimonials (Clearly Identified Demo Content) */}
      <section className="max-w-7xl mx-auto px-6 py-20 border-b border-slate-200 dark:border-slate-800">
        <div className="mb-10">
          <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 tracking-wide mb-2">
            08. Illustrative Sample User Stories (Demo Content)
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Designed Around Real Job-Seeker Workflows
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <div className="p-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex gap-5 items-start">
            <img
              src="/src/assets/images/avatar_demo_priya_1796223523938.jpg"
              alt="Priya Natarajan illustrative demo profile"
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
            />
            <div>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                "Sample Scenario: Using the Truth Checker and Project-to-Resume tool helped convert scattered university project notes into clear, verifiable backend engineering bullets without exaggerating outcomes."
              </p>
              <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                <strong className="text-slate-900 dark:text-white">Priya Natarajan</strong> · Software Engineer · Demo Persona
              </div>
            </div>
          </div>

          <div className="p-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex gap-5 items-start">
            <img
              src="/src/assets/images/avatar_demo_marcus_1796223524910.jpg"
              alt="Marcus Chen illustrative demo profile"
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
            />
            <div>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                "Sample Scenario: Keeping one master profile and generating separate tailored versions for Data Analyst and Product Analytics roles saved hours while keeping every application tracked."
              </p>
              <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                <strong className="text-slate-900 dark:text-white">Marcus Chen</strong> · Senior Data Analyst · Demo Persona
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. FAQ */}
      <section id="faq" className="max-w-4xl mx-auto px-6 py-20">
        <div className="mb-10 text-center">
          <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 tracking-wide mb-2">09. Questions &amp; Clarity</p>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Frequently Asked Questions</h2>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx}>
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                >
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 transition-transform shrink-0 ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.a}</div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 11. Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            <span className="font-semibold text-slate-900 dark:text-white">ResuVexa AI</span>
            <span>· Don't Just Build a Resume. Build Your Career.</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#features" className="hover:text-slate-900 dark:hover:text-white">Features</a>
            <a href="#templates" className="hover:text-slate-900 dark:hover:text-white">Templates</a>
            <a href="#pricing" className="hover:text-slate-900 dark:hover:text-white">Pricing</a>
            <button onClick={() => onOpenAuth('login')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
              Sign In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
