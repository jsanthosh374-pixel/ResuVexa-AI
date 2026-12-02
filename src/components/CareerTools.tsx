import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Compass,
  FolderGit2,
  Gauge,
  Layers,
  Loader2,
  ShieldAlert,
  Target,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { JobMatchRecord, ResumeRecord } from '../types';

type ToolSubTab = 'matcher' | 'readiness' | 'project' | 'truth' | 'skillgap';

interface CareerToolsProps {
  onResumeCreated?: (resumeId: string) => void;
}

export const CareerTools: React.FC<CareerToolsProps> = ({ onResumeCreated }) => {
  const [subTab, setSubTab] = useState<ToolSubTab>('matcher');
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // 1. Job Description Matcher state
  const [jdCompany, setJdCompany] = useState('');
  const [jdRole, setJdRole] = useState('');
  const [jdText, setJdText] = useState('');
  const [matchResult, setMatchResult] = useState<JobMatchRecord | null>(null);

  // 2. Job Readiness state
  const [readyRole, setReadyRole] = useState('Full-Stack Software Engineer');
  const [readyResult, setReadyResult] = useState<{
    readinessScore: number;
    breakdown: Record<string, number>;
    strengths: string[];
    skillGaps: string[];
    missingQualifications: string[];
    improvementPlan: { phase: string; action: string; impact: string }[];
  } | null>(null);

  // 3. Project-to-Resume state
  const [projName, setProjName] = useState('');
  const [projRole, setProjRole] = useState('');
  const [projTech, setProjTech] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projOutcomes, setProjOutcomes] = useState('');
  const [projResult, setProjResult] = useState<{
    professionalDescription: string;
    resumeBullets: string[];
    technicalSkills: string[];
    projectSummary: string;
    interviewQuestions: string[];
  } | null>(null);

  // 4. Truth Checker state
  const [truthResult, setTruthResult] = useState<{
    overallIntegrityScore: number;
    summary: string;
    findings: {
      category: string;
      severity: string;
      excerpt: string;
      issue: string;
      truthfulAlternative: string;
    }[];
  } | null>(null);

  // 5. Skill Gap & Growth Predictor state
  const [gapRole, setGapRole] = useState('Senior Frontend Engineer');
  const [gapSkillsInput, setGapSkillsInput] = useState('');
  const [gapResult, setGapResult] = useState<{
    existingSkills: string[];
    missingSkills: { skill: string; priority: string; reason: string }[];
    recommendedSkills: string[];
    roadmap: { level: string; topics: string[]; milestone: string }[];
    learningResources: { topic: string; resourceName: string; type: string }[];
  } | null>(null);
  const [growthInterests, setGrowthInterests] = useState('Technical architecture, product engineering, team mentoring');
  const [growthResult, setGrowthResult] = useState<{
    currentTrajectorySummary: string;
    growthPaths: { role: string; timeline: string; fitReason: string; requiredSkills: string[]; actionSteps: string[] }[];
  } | null>(null);

  useEffect(() => {
    apiFetch<ResumeRecord[]>('/api/resumes')
      .then((list) => {
        setResumes(list);
        if (list[0]) setSelectedResumeId(list[0].id);
      })
      .catch(() => {});
  }, []);

  const runJobMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const res = await apiFetch<JobMatchRecord>('/api/ai/job-match', {
        method: 'POST',
        body: JSON.stringify({
          resumeId: selectedResumeId,
          company: jdCompany,
          roleTitle: jdRole,
          jobDescription: jdText,
        }),
      });
      setMatchResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Job matching failed.');
    } finally {
      setLoading(false);
    }
  };

  const createTailoredResumeVersion = async () => {
    if (!matchResult || !selectedResumeId) return;
    const base = resumes.find((r) => r.id === selectedResumeId);
    if (!base) return;
    setLoading(true);
    try {
      const created = await apiFetch<ResumeRecord>('/api/resumes', {
        method: 'POST',
        body: JSON.stringify({
          title: `${jdRole}${jdCompany ? ` — ${jdCompany}` : ''} (Tailored)`,
          targetRole: jdRole,
          templateId: base.templateId,
          personal: { ...base.personal, professionalTitle: jdRole },
          sections: {
            ...base.sections,
            summary: matchResult.tailoredSummary || base.sections.summary,
          },
          design: base.design,
          parentResumeId: base.id,
          versionNumber: base.versionNumber + 1,
        }),
      });
      setNotice(`Created tailored version "${created.title}".`);
      if (onResumeCreated) onResumeCreated(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save tailored resume.');
    } finally {
      setLoading(false);
    }
  };

  const runReadiness = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<typeof readyResult>('/api/ai/job-readiness', {
        method: 'POST',
        body: JSON.stringify({ targetRole: readyRole, resumeId: selectedResumeId || undefined }),
      });
      setReadyResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Readiness score failed.');
    } finally {
      setLoading(false);
    }
  };

  const runProjectToResume = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<typeof projResult>('/api/ai/project-to-resume', {
        method: 'POST',
        body: JSON.stringify({
          projectName: projName,
          role: projRole,
          technologies: projTech,
          description: projDesc,
          outcomes: projOutcomes,
        }),
      });
      setProjResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Project conversion failed.');
    } finally {
      setLoading(false);
    }
  };

  const runTruthCheck = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<typeof truthResult>('/api/ai/truth-checker', {
        method: 'POST',
        body: JSON.stringify({ resumeId: selectedResumeId }),
      });
      setTruthResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Truth check failed.');
    } finally {
      setLoading(false);
    }
  };

  const runSkillGapAndGrowth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const skillsArr = gapSkillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const [gap, growth] = await Promise.all([
        apiFetch<typeof gapResult>('/api/ai/skill-gap', {
          method: 'POST',
          body: JSON.stringify({ targetRole: gapRole, currentSkills: skillsArr }),
        }),
        apiFetch<typeof growthResult>('/api/ai/career-growth', {
          method: 'POST',
          body: JSON.stringify({ interests: growthInterests, resumeId: selectedResumeId || undefined }),
        }),
      ]);
      setGapResult(gap);
      setGrowthResult(growth);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Skill gap or growth analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const subTabs: { id: ToolSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'matcher', label: 'Job Description Matcher', icon: Target },
    { id: 'readiness', label: 'Job Readiness Score', icon: Gauge },
    { id: 'project', label: 'Project-to-Resume AI', icon: FolderGit2 },
    { id: 'truth', label: 'Resume Truth Checker', icon: ShieldAlert },
    { id: 'skillgap', label: 'Skill Gap & Growth', icon: Compass },
  ];

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        {subTabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => {
                setSubTab(t.id);
                setError(null);
                setNotice(null);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                subTab === t.id
                  ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 text-xs text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {/* 1. Job Description Matcher */}
      {subTab === 'matcher' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={runJobMatch} className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Job Description Matcher</h2>
            <p className="text-xs text-slate-500">
              Truthfully compare your resume against any job description without fabricating skills or experience.
            </p>
            <div>
              <label className="block text-xs font-medium mb-1">Resume Version</label>
              <select
                value={selectedResumeId}
                onChange={(e) => setSelectedResumeId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Company</label>
                <input
                  value={jdCompany}
                  onChange={(e) => setJdCompany(e.target.value)}
                  placeholder="Atlassian"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Role Title</label>
                <input
                  required
                  value={jdRole}
                  onChange={(e) => setJdRole(e.target.value)}
                  placeholder="Frontend Engineer"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Job Description</label>
              <textarea
                required
                rows={7}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Paste the full job description..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !selectedResumeId}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Compare &amp; Calculate Match</span>
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            {!matchResult ? (
              <div className="py-16 text-center text-sm text-slate-500">
                Paste a job description on the left to compute keyword alignment and generate a truthful tailored version.
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">{matchResult.roleTitle}</h3>
                    <p className="text-xs text-slate-500">{matchResult.company || 'Target Employer'}</p>
                  </div>
                  <div className="text-3xl font-extrabold tabular-nums text-blue-600 dark:text-blue-400">
                    {matchResult.matchPct}% Match
                  </div>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{matchResult.explanation}</p>
                <div className="grid sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900">
                    <div className="font-bold text-emerald-800 dark:text-emerald-300 mb-2">Matching Skills</div>
                    <p>{matchResult.matchingSkills.join(' · ') || 'None detected'}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900">
                    <div className="font-bold text-amber-800 dark:text-amber-300 mb-2">Missing Skills</div>
                    <p>{matchResult.missingSkills.join(' · ') || 'None detected'}</p>
                  </div>
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Tailored Summary (Truthful)</h4>
                  <p className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-800 dark:text-slate-200">
                    {matchResult.tailoredSummary}
                  </p>
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Actionable Improvements</h4>
                  <ul className="list-disc ml-4 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                    {matchResult.improvements.map((imp, i) => (
                      <li key={i}>{imp}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={createTailoredResumeVersion}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Generate Job-Specific Resume Version
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* 2. Job Readiness Score */}
      {subTab === 'readiness' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={runReadiness} className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">AI Job Readiness Score</h2>
            <p className="text-xs text-slate-500">
              Evaluates technical skills, soft skills, education, projects, internships, certifications, and role fit.
            </p>
            <div>
              <label className="block text-xs font-medium mb-1">Target Role</label>
              <input
                required
                value={readyRole}
                onChange={(e) => setReadyRole(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Source Resume (optional, defaults to Master Profile)</label>
              <select
                value={selectedResumeId}
                onChange={(e) => setSelectedResumeId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="">Master Profile</option>
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Calculate Job Readiness</span>
            </button>
            <p className="text-[11px] text-slate-500">
              Note: This score is an advisory readiness estimate for personal planning—not an employer hiring decision.
            </p>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            {!readyResult ? (
              <div className="py-16 text-center text-sm text-slate-500">
                Enter your target role and click Calculate Job Readiness to see your personalized improvement plan.
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">{readyRole}</h3>
                    <p className="text-xs text-slate-500">Readiness Estimate (Not an Employer Decision)</p>
                  </div>
                  <div className="text-4xl font-extrabold tabular-nums text-blue-600 dark:text-blue-400">
                    {readyResult.readinessScore}/100
                  </div>
                </div>
                <div className="grid sm:grid-cols-3 gap-3">
                  {Object.entries(readyResult.breakdown).map(([k, v]) => (
                    <div key={k} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs">
                      <div className="text-slate-500 capitalize">{k.replace(/([A-Z])/g, ' $1')}</div>
                      <div className="text-lg font-bold tabular-nums mt-0.5">{v}%</div>
                    </div>
                  ))}
                </div>
                <div className="grid sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white mb-2">Strengths</h4>
                    <ul className="list-disc ml-4 space-y-1 text-slate-600 dark:text-slate-300">
                      {readyResult.strengths.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white mb-2">Skill Gaps &amp; Missing Qualifications</h4>
                    <ul className="list-disc ml-4 space-y-1 text-slate-600 dark:text-slate-300">
                      {[...readyResult.skillGaps, ...readyResult.missingQualifications].map((g, i) => (
                        <li key={i}>{g}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Personalized Improvement Plan</h4>
                  <div className="space-y-2">
                    {readyResult.improvementPlan.map((p, i) => (
                      <div key={i} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                        <div className="font-bold text-blue-600 dark:text-blue-400">{p.phase}</div>
                        <div className="mt-0.5 text-slate-800 dark:text-slate-200">{p.action}</div>
                        <div className="mt-0.5 text-slate-500">Expected benefit: {p.impact}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 3. Project-to-Resume AI */}
      {subTab === 'project' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={runProjectToResume} className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3.5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Project-to-Resume AI</h2>
            <p className="text-xs text-slate-500">
              Convert real project notes into crisp bullets and interview prep questions without fabricating outcomes.
            </p>
            <input
              required
              value={projName}
              onChange={(e) => setProjName(e.target.value)}
              placeholder="Project Name (e.g., Inventory Forecasting Tool)"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <input
              value={projRole}
              onChange={(e) => setProjRole(e.target.value)}
              placeholder="Your Role (e.g., Backend Developer)"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <input
              value={projTech}
              onChange={(e) => setProjTech(e.target.value)}
              placeholder="Technologies Used (e.g., Python, FastAPI, PostgreSQL)"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <textarea
              required
              rows={4}
              value={projDesc}
              onChange={(e) => setProjDesc(e.target.value)}
              placeholder="What you built and how it worked..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
            <textarea
              rows={2}
              value={projOutcomes}
              onChange={(e) => setProjOutcomes(e.target.value)}
              placeholder="Actual observed outcomes (optional — AI never invents metrics)"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Generate Resume Content</span>
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            {!projResult ? (
              <div className="py-16 text-center text-sm text-slate-500">
                Enter your project details on the left to generate resume bullets, skills, and likely interview questions.
              </div>
            ) : (
              <>
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-500 mb-1">Project Summary</h4>
                  <p className="text-sm text-slate-800 dark:text-slate-200">{projResult.projectSummary}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-500 mb-1">Professional Description</h4>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{projResult.professionalDescription}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-500 mb-1">Resume Bullet Points</h4>
                  <ul className="list-disc ml-4 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                    {projResult.resumeBullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-500 mb-1">Technical Skills</h4>
                  <p className="text-xs font-medium text-blue-600 dark:text-blue-400">{projResult.technicalSkills.join(' · ')}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-500 mb-1">Likely Project Interview Questions</h4>
                  <ul className="list-decimal ml-4 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                    {projResult.interviewQuestions.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 4. Resume Truth Checker */}
      {subTab === 'truth' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Resume Truth &amp; Consistency Checker</h2>
              <p className="text-xs text-slate-500">
                Detects unsupported skill claims, vague descriptions, unclear achievements, repetition, date inconsistencies, and exaggerations.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <select
                value={selectedResumeId}
                onChange={(e) => setSelectedResumeId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={runTruthCheck}
                disabled={loading || !selectedResumeId}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Audit Credibility</span>
              </button>
            </div>
          </div>

          {truthResult && (
            <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-700 dark:text-slate-300">{truthResult.summary}</p>
                <span className="text-2xl font-extrabold tabular-nums text-blue-600">{truthResult.overallIntegrityScore}/100</span>
              </div>
              <div className="space-y-3">
                {truthResult.findings.map((f, i) => (
                  <div key={i} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                        {f.category}
                      </span>
                      <span className="font-semibold text-slate-500">Severity: {f.severity}</span>
                    </div>
                    <p className="text-slate-500 italic">"{f.excerpt}"</p>
                    <p className="text-slate-700 dark:text-slate-300"><strong>Issue:</strong> {f.issue}</p>
                    <p className="text-blue-700 dark:text-blue-300"><strong>Truthful Alternative:</strong> {f.truthfulAlternative}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. Skill Gap Analyzer & Career Growth Predictor */}
      {subTab === 'skillgap' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={runSkillGapAndGrowth} className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Skill Gap &amp; Career Growth</h2>
            <p className="text-xs text-slate-500">
              Compare your current skills against a target role, build a learning roadmap, and explore realistic next roles.
            </p>
            <div>
              <label className="block text-xs font-medium mb-1">Target Role</label>
              <input
                required
                value={gapRole}
                onChange={(e) => setGapRole(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Current Skills (optional — uses Master Profile if blank)</label>
              <textarea
                rows={3}
                value={gapSkillsInput}
                onChange={(e) => setGapSkillsInput(e.target.value)}
                placeholder="React, TypeScript, SQL, REST APIs..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Career Interests</label>
              <input
                value={growthInterests}
                onChange={(e) => setGrowthInterests(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Analyze Skill Gaps &amp; Growth</span>
            </button>
            <p className="text-[11px] text-slate-500">
              Disclaimer: Career trajectories are guidance only and do not guarantee employment, salary, or promotion.
            </p>
          </form>

          <div className="lg:col-span-7 space-y-6">
            {!gapResult ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center text-sm text-slate-500">
                Submit a target role on the left to generate your prioritized skill gap roadmap and career trajectory options.
              </div>
            ) : (
              <>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Layers className="w-4 h-4 text-blue-600" />
                    <span>Skill Gap Breakdown ({gapRole})</span>
                  </h3>
                  <div className="text-xs">
                    <strong className="text-emerald-700 dark:text-emerald-400">Existing Skills:</strong>{' '}
                    {gapResult.existingSkills.join(' · ')}
                  </div>
                  <div className="space-y-2">
                    {gapResult.missingSkills.map((ms, i) => (
                      <div key={i} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs flex justify-between gap-4">
                        <div>
                          <strong className="text-slate-900 dark:text-white">{ms.skill}</strong>
                          <p className="text-slate-600 dark:text-slate-300 mt-0.5">{ms.reason}</p>
                        </div>
                        <span className="font-semibold text-blue-600 shrink-0">{ms.priority} Priority</span>
                      </div>
                    ))}
                  </div>

                  <div>
                    <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">Beginner-to-Advanced Learning Roadmap</h4>
                    <div className="grid sm:grid-cols-3 gap-3">
                      {gapResult.roadmap.map((step, i) => (
                        <div key={i} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                          <div className="font-bold text-blue-600">{step.level}</div>
                          <ul className="list-disc ml-4 mt-1.5 space-y-1 text-slate-700 dark:text-slate-300">
                            {step.topics.map((t, j) => (
                              <li key={j}>{t}</li>
                            ))}
                          </ul>
                          <p className="mt-2 text-slate-500">Milestone: {step.milestone}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {growthResult && (
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">Career Growth Predictor</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{growthResult.currentTrajectorySummary}</p>
                    <div className="space-y-3">
                      {growthResult.growthPaths.map((gp, i) => (
                        <div key={i} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
                          <div className="flex items-center justify-between">
                            <strong className="text-sm text-slate-900 dark:text-white">{gp.role}</strong>
                            <span className="text-blue-600 font-medium">{gp.timeline}</span>
                          </div>
                          <p className="text-slate-600 dark:text-slate-300">{gp.fitReason}</p>
                          <p><strong>Skills Needed:</strong> {gp.requiredSkills.join(', ')}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
