import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createDefaultDesign } from '../src/data/templates.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'resuvexa.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT DEFAULT '',
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      email_verified INTEGER NOT NULL DEFAULT 0,
      plan TEXT NOT NULL DEFAULT 'free',
      language TEXT NOT NULL DEFAULT 'en',
      avatar_url TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      remember_me INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS otp_tokens (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      purpose TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_profiles (
      user_id TEXT PRIMARY KEY,
      headline TEXT DEFAULT '',
      location TEXT DEFAULT '',
      linkedin TEXT DEFAULT '',
      github TEXT DEFAULT '',
      portfolio TEXT DEFAULT '',
      summary TEXT DEFAULT '',
      education_json TEXT NOT NULL DEFAULT '[]',
      experience_json TEXT NOT NULL DEFAULT '[]',
      technical_skills_json TEXT NOT NULL DEFAULT '[]',
      soft_skills_json TEXT NOT NULL DEFAULT '[]',
      projects_json TEXT NOT NULL DEFAULT '[]',
      certifications_json TEXT NOT NULL DEFAULT '[]',
      languages_json TEXT NOT NULL DEFAULT '[]',
      completion_pct INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS resumes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      target_role TEXT DEFAULT '',
      template_id TEXT NOT NULL,
      share_token TEXT UNIQUE,
      is_shared INTEGER NOT NULL DEFAULT 0,
      personal_json TEXT NOT NULL,
      sections_json TEXT NOT NULL,
      design_json TEXT NOT NULL,
      version_number INTEGER NOT NULL DEFAULT 1,
      parent_resume_id TEXT,
      updated_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ats_reports (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      resume_id TEXT,
      file_name TEXT NOT NULL,
      overall_score INTEGER NOT NULL,
      category_scores_json TEXT NOT NULL,
      strengths_json TEXT NOT NULL,
      weaknesses_json TEXT NOT NULL,
      missing_keywords_json TEXT NOT NULL,
      recommendations_json TEXT NOT NULL,
      before_after_json TEXT NOT NULL,
      raw_text TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS job_descriptions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      resume_id TEXT,
      company TEXT DEFAULT '',
      role_title TEXT NOT NULL,
      description_text TEXT NOT NULL,
      match_pct INTEGER NOT NULL,
      matching_skills_json TEXT NOT NULL,
      missing_skills_json TEXT NOT NULL,
      explanation TEXT NOT NULL,
      improvements_json TEXT NOT NULL,
      tailored_summary TEXT DEFAULT '',
      tailored_bullets_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS skill_assessments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      target_role TEXT NOT NULL,
      readiness_score INTEGER NOT NULL,
      existing_skills_json TEXT NOT NULL,
      missing_skills_json TEXT NOT NULL,
      roadmap_json TEXT NOT NULL,
      growth_paths_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS mock_interviews (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      interview_type TEXT NOT NULL,
      target_role TEXT NOT NULL,
      questions_json TEXT NOT NULL,
      evaluations_json TEXT NOT NULL,
      overall_score INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS job_applications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      company_name TEXT NOT NULL,
      job_title TEXT NOT NULL,
      job_description TEXT DEFAULT '',
      application_date TEXT NOT NULL,
      resume_id TEXT,
      resume_title TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Applied',
      interview_date TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      updated_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'info',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      plan TEXT NOT NULL,
      billing_cycle TEXT NOT NULL DEFAULT 'monthly',
      status TEXT NOT NULL DEFAULT 'active',
      price_usd REAL NOT NULL DEFAULT 0,
      started_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS pricing_plans (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      audience TEXT NOT NULL,
      price_monthly REAL NOT NULL,
      price_annual REAL NOT NULL,
      description TEXT NOT NULL,
      features_json TEXT NOT NULL,
      limits_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS feedback (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_email TEXT NOT NULL,
      category TEXT NOT NULL,
      message TEXT NOT NULL,
      rating INTEGER NOT NULL DEFAULT 5,
      status TEXT NOT NULL DEFAULT 'Open',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS error_logs (
      id TEXT PRIMARY KEY,
      route TEXT NOT NULL,
      message TEXT NOT NULL,
      user_id TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_usage_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      feature TEXT NOT NULL,
      model TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_config (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  seedInitialData();
}

function seedInitialData() {
  const now = new Date().toISOString();

  // Seed configurable pricing plans if empty
  const planCount = db.prepare('SELECT COUNT(*) as c FROM pricing_plans').get() as { c: number };
  if (planCount.c === 0) {
    const insertPlan = db.prepare(`
      INSERT INTO pricing_plans (id, name, audience, price_monthly, price_annual, description, features_json, limits_json, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertPlan.run(
      'free',
      'Free',
      'For students & first-time applicants',
      0,
      0,
      'Essential resume building and introductory ATS diagnostics.',
      JSON.stringify([
        '2 active resume versions',
        '15 core ATS-friendly templates',
        '3 ATS score analyses per month',
        'Selectable-text A4 PDF download',
        'Job application tracker (up to 10 entries)',
      ]),
      JSON.stringify({
        maxResumes: 2,
        maxAtsChecks: 3,
        allTemplates: false,
        aiRewrite: false,
        jobMatch: false,
        mockInterview: false,
        skillGap: false,
      }),
      now
    );

    insertPlan.run(
      'pro',
      'Pro',
      'For active job seekers',
      14,
      11,
      'Full template library, AI rewriting, and job description tailoring.',
      JSON.stringify([
        '10 tailored resume versions',
        'All 50+ resume templates & 22 fonts',
        '25 ATS checks per month + before/after rewrites',
        'AI Resume Writer, Truth Checker & Project-to-Resume',
        'Job Description Matcher & DOCX export',
      ]),
      JSON.stringify({
        maxResumes: 10,
        maxAtsChecks: 25,
        allTemplates: true,
        aiRewrite: true,
        jobMatch: true,
        mockInterview: false,
        skillGap: false,
      }),
      now
    );

    insertPlan.run(
      'premium',
      'Premium',
      'For career switchers & intensive prep',
      29,
      23,
      'Complete career suite with mock interviews, skill roadmaps, and unlimited tailoring.',
      JSON.stringify([
        'Unlimited tailored resume versions',
        'All 50+ templates, 22 fonts & 16 palettes',
        'Unlimited ATS checks & Job Readiness diagnostics',
        'Voice & text AI Mock Interviews with feedback',
        'Skill Gap Analyzer, Career Growth Predictor & Tamil/English AI Mentor',
      ]),
      JSON.stringify({
        maxResumes: 999,
        maxAtsChecks: 999,
        allTemplates: true,
        aiRewrite: true,
        jobMatch: true,
        mockInterview: true,
        skillGap: true,
      }),
      now
    );
  }

  // Seed demo user for testing if no users exist
  const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number };
  if (userCount.c === 0) {
    const demoUserId = 'usr-demo-001';
    db.prepare(`
      INSERT INTO users (id, full_name, email, phone, password_hash, role, email_verified, plan, language, avatar_url, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      demoUserId,
      'Ananya Krishnan',
      'demo@resuvexa.ai',
      '+1 (415) 555-0192',
      hashPassword('DemoUser@2026'),
      'user',
      1,
      'premium',
      'en',
      '/src/assets/images/avatar_demo_priya_1796223523938.jpg',
      now,
      now
    );

    db.prepare(`
      INSERT INTO subscriptions (id, user_id, plan, billing_cycle, status, price_usd, started_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run('sub-demo-001', demoUserId, 'premium', 'monthly', 'active', 29, now, now);

    const sampleEducation = [
      {
        id: 'edu-1',
        institution: 'Anna University — College of Engineering, Guindy',
        degree: 'B.E. Computer Science and Engineering',
        field: 'Computer Science',
        startDate: '2019',
        endDate: '2023',
        grade: '8.9 / 10 CGPA',
        location: 'Chennai, India',
      },
    ];

    const sampleExperience = [
      {
        id: 'exp-1',
        company: 'CloudScale Systems',
        role: 'Full-Stack Software Engineer',
        location: 'Bengaluru, India',
        startDate: 'Jul 2023',
        endDate: 'Present',
        current: true,
        bullets: [
          'Architected React and Node.js analytics dashboards serving 42,000+ monthly active users with 99.94% uptime.',
          'Reduced PostgreSQL reporting query latency by 48% through composite indexing and Redis query caching.',
          'Implemented automated CI/CD checks and TypeScript strict typing, cutting production UI regressions by 35%.',
        ],
      },
    ];

    const sampleProjects = [
      {
        id: 'proj-1',
        name: 'FinTrack Ledger Engine',
        role: 'Lead Developer',
        technologies: 'TypeScript, React, Express, PostgreSQL, Docker',
        link: 'https://github.com/ananya-k/fintrack',
        description: 'Multi-currency expense reconciliation web application with automated CSV ingestion.',
        bullets: [
          'Built streaming CSV parser capable of reconciling 25,000 transaction rows in under 1.8 seconds.',
          'Designed role-based approval workflows and audit logs for finance reviewers.',
        ],
      },
    ];

    const sampleCerts = [
      {
        id: 'cert-1',
        name: 'AWS Certified Developer – Associate',
        issuer: 'Amazon Web Services',
        date: '2025',
        credentialUrl: '',
      },
    ];

    const sampleLangs = [
      { id: 'lang-1', name: 'English', proficiency: 'Fluent (Professional)' },
      { id: 'lang-2', name: 'Tamil', proficiency: 'Native' },
    ];

    const techSkills = ['TypeScript', 'React', 'Node.js', 'Express', 'PostgreSQL', 'Tailwind CSS', 'Docker', 'AWS', 'REST APIs', 'Git'];
    const softSkills = ['Cross-Functional Collaboration', 'Technical Mentorship', 'Structured Problem Solving', 'Stakeholder Communication'];

    db.prepare(`
      INSERT INTO user_profiles (user_id, headline, location, linkedin, github, portfolio, summary, education_json, experience_json, technical_skills_json, soft_skills_json, projects_json, certifications_json, languages_json, completion_pct, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      demoUserId,
      'Full-Stack Software Engineer · TypeScript, React & Cloud Systems',
      'Bengaluru, India',
      'linkedin.com/in/ananya-krishnan',
      'github.com/ananya-k',
      'ananyak.dev',
      'Full-Stack Software Engineer with 3+ years of experience building high-throughput React and Node.js web platforms. Proven track record optimizing database query performance by 48% and shipping accessible enterprise interfaces.',
      JSON.stringify(sampleEducation),
      JSON.stringify(sampleExperience),
      JSON.stringify(techSkills),
      JSON.stringify(softSkills),
      JSON.stringify(sampleProjects),
      JSON.stringify(sampleCerts),
      JSON.stringify(sampleLangs),
      92,
      now
    );

    const personal = {
      fullName: 'Ananya Krishnan',
      professionalTitle: 'Full-Stack Software Engineer',
      email: 'demo@resuvexa.ai',
      phone: '+1 (415) 555-0192',
      location: 'Bengaluru, India',
      linkedin: 'linkedin.com/in/ananya-krishnan',
      github: 'github.com/ananya-k',
      portfolio: 'ananyak.dev',
      photoUrl: '',
    };

    const sections = {
      summary: 'Full-Stack Software Engineer with 3+ years of experience designing scalable React, TypeScript, and Node.js applications. Focused on clean system architecture, measurable latency reduction, and reliable cloud delivery.',
      objective: '',
      experience: sampleExperience,
      internships: [
        {
          id: 'int-1',
          company: 'Zoho Corp',
          role: 'Software Developer Intern',
          location: 'Chennai, India',
          startDate: 'Jan 2023',
          endDate: 'May 2023',
          current: false,
          bullets: [
            'Built reusable accessible form components in React for internal customer support workflows.',
            'Wrote 40+ unit and integration tests improving module coverage from 54% to 86%.',
          ],
        },
      ],
      education: sampleEducation,
      technicalSkills: techSkills,
      softSkills,
      projects: sampleProjects,
      certifications: sampleCerts,
      achievements: [
        'Winner — Smart India Hackathon Regional FinTech Track (2022)',
        'Reduced cloud build pipeline duration from 11m to 4m via parallel caching',
      ],
      languages: sampleLangs,
      volunteer: [],
      publications: [],
      references: [],
      sectionOrder: [
        'summary',
        'experience',
        'internships',
        'projects',
        'technicalSkills',
        'softSkills',
        'education',
        'certifications',
        'achievements',
        'languages',
        'objective',
        'volunteer',
        'publications',
        'references',
      ],
      hiddenSections: ['objective', 'volunteer', 'publications', 'references'],
    };

    db.prepare(`
      INSERT INTO resumes (id, user_id, title, target_role, template_id, share_token, is_shared, personal_json, sections_json, design_json, version_number, parent_resume_id, updated_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'res-demo-001',
      demoUserId,
      'Senior Software Developer Resume',
      'Full-Stack Software Engineer',
      'tpl-it-and-software-developer-1',
      'demo-share-ananya-swe',
      1,
      JSON.stringify(personal),
      JSON.stringify(sections),
      JSON.stringify(createDefaultDesign('tpl-it-and-software-developer-1')),
      1,
      null,
      now,
      now
    );

    db.prepare(`
      INSERT INTO resumes (id, user_id, title, target_role, template_id, share_token, is_shared, personal_json, sections_json, design_json, version_number, parent_resume_id, updated_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'res-demo-002',
      demoUserId,
      'Frontend React Specialist',
      'Senior Frontend Engineer',
      'tpl-modern-2',
      null,
      0,
      JSON.stringify({ ...personal, professionalTitle: 'Senior Frontend Engineer' }),
      JSON.stringify(sections),
      JSON.stringify(createDefaultDesign('tpl-modern-2')),
      2,
      'res-demo-001',
      now,
      now
    );

    db.prepare(`
      INSERT INTO ats_reports (id, user_id, resume_id, file_name, overall_score, category_scores_json, strengths_json, weaknesses_json, missing_keywords_json, recommendations_json, before_after_json, raw_text, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'ats-demo-001',
      demoUserId,
      'res-demo-001',
      'Senior Software Developer Resume (Sample Demo Report)',
      84,
      JSON.stringify({
        keywords: 82,
        skillsMatch: 88,
        experience: 86,
        education: 90,
        grammar: 92,
        formatting: 88,
        completeness: 85,
        contactValidation: 95,
        actionVerbs: 80,
      }),
      JSON.stringify([
        'Strong quantified engineering outcomes (48% latency reduction, 42,000+ MAU)',
        'Complete contact details with LinkedIn, GitHub, and portfolio links',
        'Clean single-column ATS-readable structure',
      ]),
      JSON.stringify([
        'Could include explicit CI/CD tool names (GitHub Actions, Jenkins) if used',
        'Add test framework keywords (Jest, Playwright) where truthfully applicable',
      ]),
      JSON.stringify(['GraphQL', 'Kubernetes', 'Observability', 'Terraform']),
      JSON.stringify([
        'Specify exact testing tools used when describing the 35% UI regression reduction.',
        'Group technical skills by Frontend, Backend, and Cloud Infrastructure for faster recruiter scanning.',
      ]),
      JSON.stringify([
        {
          section: 'Experience Bullet',
          before: 'Worked on improving database queries and caching.',
          after: 'Reduced PostgreSQL reporting query latency by 48% through composite indexing and Redis query caching.',
        },
      ]),
      'Sample demo ATS report for testing.',
      now
    );

    const upcomingDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const insertApp = db.prepare(`
      INSERT INTO job_applications (id, user_id, company_name, job_title, job_description, application_date, resume_id, resume_title, status, interview_date, notes, updated_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertApp.run(
      'app-demo-001',
      demoUserId,
      'Atlassian',
      'Full-Stack Software Engineer (L4)',
      'Building collaborative cloud developer workflows with React, TypeScript, and distributed Node.js services.',
      '2026-11-24',
      'res-demo-001',
      'Senior Software Developer Resume',
      'Interview',
      upcomingDate,
      'System design + React architecture round scheduled at 10:30 AM.',
      now,
      now
    );
    insertApp.run(
      'app-demo-002',
      demoUserId,
      'Razorpay',
      'Senior Frontend Engineer',
      'Payment checkout SDKs, TypeScript design systems, and performance optimization.',
      '2026-11-18',
      'res-demo-002',
      'Frontend React Specialist',
      'Shortlisted',
      '',
      'Recruiter screened profile; awaiting technical round slot.',
      now,
      now
    );
    insertApp.run(
      'app-demo-003',
      demoUserId,
      'Freshworks',
      'Software Engineer II',
      'SaaS CRM workflows, REST APIs, and micro-frontends.',
      '2026-11-10',
      'res-demo-001',
      'Senior Software Developer Resume',
      'Applied',
      '',
      'Submitted via careers portal.',
      now,
      now
    );

    db.prepare(`
      INSERT INTO notifications (id, user_id, title, message, type, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      'notif-demo-001',
      demoUserId,
      'Upcoming Interview Reminder',
      `Your Atlassian Full-Stack Software Engineer interview is scheduled for ${upcomingDate}. Try a Role-Specific Mock Interview to warm up.`,
      'reminder',
      0,
      now
    );

    db.prepare(`
      INSERT INTO feedback (id, user_id, user_email, category, message, rating, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'fb-demo-001',
      demoUserId,
      'demo@resuvexa.ai',
      'ATS Checker',
      'The before/after bullet suggestions helped clarify my database optimization impact.',
      5,
      'Reviewed',
      now
    );
  }
}

export function calculateProfileCompletion(profile: {
  headline: string;
  location: string;
  summary: string;
  education: unknown[];
  experience: unknown[];
  technicalSkills: unknown[];
  projects: unknown[];
  certifications: unknown[];
}): number {
  let score = 0;
  if (profile.headline?.trim()) score += 15;
  if (profile.location?.trim()) score += 10;
  if (profile.summary?.trim()) score += 15;
  if (profile.education.length > 0) score += 15;
  if (profile.experience.length > 0) score += 15;
  if (profile.technicalSkills.length >= 3) score += 15;
  if (profile.projects.length > 0) score += 10;
  if (profile.certifications.length > 0) score += 5;
  return Math.min(100, score);
}
