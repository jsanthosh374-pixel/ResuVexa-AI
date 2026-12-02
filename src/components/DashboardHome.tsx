import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Calendar,
  FilePlus2,
  FileSearch,
  Loader2,
  MessageSquare,
  Mic,
  Sparkles,
  Target,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { ATSReport, NotificationItem, ResumeRecord, User } from '../types';

interface DashboardData {
  profileCompletion: number;
  jobReadinessScore: number | null;
  jobReadinessRole: string | null;
  recentResumes: ResumeRecord[];
  recentAtsReports: ATSReport[];
  appStats: {
    total: number;
    applied: number;
    shortlisted: number;
    interview: number;
    selected: number;
    rejected: number;
  };
  upcomingInterviews: {
    id: string;
    companyName: string;
    jobTitle: string;
    interviewDate: string;
    notes: string;
  }[];
  notifications: NotificationItem[];
}

interface DashboardHomeProps {
  user: User;
  onNavigate: (tab: string, resumeId?: string) => void;
}

export const DashboardHome: React.FC<DashboardHomeProps> = ({ user, onNavigate }) => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<DashboardData>('/api/dashboard');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const markRead = async (id: string) => {
    try {
      await apiFetch(`/api/notifications/${id}/read`, { method: 'POST' });
      setData((prev) =>
        prev
          ? {
              ...prev,
              notifications: prev.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
            }
          : prev
      );
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin mr-2" />
        <span>Loading your career workspace...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-300">
        {error || 'Could not load dashboard.'}
        <button onClick={loadDashboard} className="ml-4 underline font-semibold cursor-pointer">
          Retry
        </button>
      </div>
    );
  }

  const suggestions: string[] = [];
  if (data.profileCompletion < 80) {
    suggestions.push('Complete your Master Profile (currently ' + data.profileCompletion + '%) so new resumes auto-populate cleanly.');
  }
  if (data.recentAtsReports.length === 0) {
    suggestions.push('Run your first ATS Score Check on an uploaded PDF/DOCX or saved resume.');
  } else if (data.recentAtsReports[0].overallScore < 80) {
    suggestions.push(`Your latest ATS score is ${data.recentAtsReports[0].overallScore}/100. Review missing keywords and before/after rewrites.`);
  }
  if (data.jobReadinessScore === null) {
    suggestions.push('Calculate your Job Readiness Score under Career Intelligence to map skill gaps.');
  }
  if (data.upcomingInterviews.length > 0) {
    suggestions.push(`Prepare for your ${data.upcomingInterviews[0].companyName} interview using Role-Specific Mock Interview.`);
  }
  if (suggestions.length === 0) {
    suggestions.push('Tailor a resume version to your next target job description using the Job Matcher.');
  }

  return (
    <div className="space-y-8">
      {/* Welcome Banner + Quick Shortcuts */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-blue-600/10 via-white to-violet-600/10 dark:from-blue-950/40 dark:via-slate-900 dark:to-violet-950/40 p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-300 tracking-wide">
            Career Workspace · {user.plan.toUpperCase()} Plan
          </p>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Welcome back, {user.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Don't Just Build a Resume. Build Your Career. Track progress across resumes, ATS audits, skills, and interviews.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => onNavigate('builder')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white text-sm font-semibold transition-all cursor-pointer whitespace-nowrap"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>New Resume</span>
          </button>
          <button
            onClick={() => onNavigate('ats')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-blue-500 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileSearch className="w-4 h-4 text-blue-600" />
            <span>Check ATS Score</span>
          </button>
        </div>
      </div>

      {/* Top Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Profile Completion</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold tabular-nums text-slate-900 dark:text-white">{data.profileCompletion}%</span>
            <button onClick={() => onNavigate('settings')} className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">
              Update →
            </button>
          </div>
          <div className="mt-3 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-600 to-violet-600 rounded-full"
              style={{ width: `${data.profileCompletion}%` }}
            />
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Job Readiness Estimate</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
              {data.jobReadinessScore !== null ? `${data.jobReadinessScore}/100` : '—'}
            </span>
            <button onClick={() => onNavigate('tools')} className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">
              Assess →
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 truncate">
            {data.jobReadinessRole || 'Run an estimate for your target role'}
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Latest ATS Score</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
              {data.recentAtsReports[0] ? `${data.recentAtsReports[0].overallScore}/100` : '—'}
            </span>
            <button onClick={() => onNavigate('ats')} className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">
              Analyze →
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 truncate">
            {data.recentAtsReports[0]?.fileName || 'No ATS audit yet'}
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Job Applications</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold tabular-nums text-slate-900 dark:text-white">{data.appStats.total}</span>
            <button onClick={() => onNavigate('tracker')} className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">
              Tracker →
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {data.appStats.interview} Interview · {data.appStats.shortlisted} Shortlisted · {data.appStats.selected} Selected
          </p>
        </div>
      </div>

      {/* Quick Action Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Job JD Matcher', tab: 'tools', icon: Target },
          { label: 'Bilingual AI Chat', tab: 'assistant', icon: MessageSquare },
          { label: 'Mock Interview', tab: 'interview', icon: Mic },
          { label: 'Track Application', tab: 'tracker', icon: Briefcase },
        ].map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              onClick={() => onNavigate(action.tab)}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500 transition-colors flex items-center justify-between text-left cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Icon className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <span className="text-sm font-medium text-slate-800 dark:text-slate-100">{action.label}</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
          );
        })}
      </div>

      {/* Main Content Split */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Recent Resumes & ATS Reports */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Recent Resumes</h2>
              <button onClick={() => onNavigate('builder')} className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">
                Manage All →
              </button>
            </div>
            {data.recentResumes.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">
                No resumes created yet.{' '}
                <button onClick={() => onNavigate('builder')} className="text-blue-600 font-semibold underline cursor-pointer">
                  Create your first resume
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.recentResumes.map((r) => (
                  <div key={r.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{r.title}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {r.targetRole || 'General'} · v{r.versionNumber} · Updated {new Date(r.updatedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <button
                      onClick={() => onNavigate('builder', r.id)}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 cursor-pointer shrink-0"
                    >
                      Edit
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Recent ATS Reports</h2>
              <button onClick={() => onNavigate('ats')} className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">
                New Audit →
              </button>
            </div>
            {data.recentAtsReports.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">Upload a PDF/DOCX or scan a saved resume to see detailed ATS insights.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.recentAtsReports.map((rep) => (
                  <div key={rep.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{rep.fileName}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {new Date(rep.createdAt).toLocaleDateString()} · {rep.missingKeywords.length} missing keywords flagged
                      </div>
                    </div>
                    <span className="text-sm font-bold tabular-nums text-blue-600 dark:text-blue-400 shrink-0">
                      {rep.overallScore}/100
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Reminders, Career Suggestions & Notifications */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Upcoming Interviews</h2>
            </div>
            {data.upcomingInterviews.length === 0 ? (
              <p className="text-sm text-slate-500">No upcoming interview dates logged.</p>
            ) : (
              <div className="space-y-3">
                {data.upcomingInterviews.map((item) => (
                  <div key={item.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">{item.companyName}</span>
                      <span className="text-xs font-mono text-blue-600 dark:text-blue-400 tabular-nums">{item.interviewDate}</span>
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{item.jobTitle}</div>
                    {item.notes && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{item.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Career Improvement Suggestions</h2>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              {suggestions.map((s, i) => (
                <li key={i} className="pb-2.5 border-b last:border-b-0 border-slate-100 dark:border-slate-800">
                  {s}
                </li>
              ))}
            </ul>
          </div>

          {data.notifications.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">Notifications</h2>
              <div className="space-y-2.5">
                {data.notifications.slice(0, 4).map((n) => (
                  <div
                    key={n.id}
                    className={`p-3 rounded-xl border text-xs ${
                      n.isRead
                        ? 'border-slate-100 dark:border-slate-800 text-slate-500'
                        : 'border-blue-200 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/20 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong className="font-semibold">{n.title}</strong>
                      {!n.isRead && (
                        <button onClick={() => markRead(n.id)} className="text-blue-600 hover:underline cursor-pointer">
                          Mark read
                        </button>
                      )}
                    </div>
                    <p className="mt-1">{n.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
