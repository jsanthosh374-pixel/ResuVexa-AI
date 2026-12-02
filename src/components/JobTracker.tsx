import React, { useEffect, useState } from 'react';
import { Calendar, Loader2, Plus, Search, Trash2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { ApplicationStatus, JobApplicationRecord, ResumeRecord } from '../types';

const STATUSES: ApplicationStatus[] = ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected'];

export const JobTracker: React.FC = () => {
  const [apps, setApps] = useState<JobApplicationRecord[]>([]);
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [search, setSearch] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [applicationDate, setApplicationDate] = useState(new Date().toISOString().slice(0, 10));
  const [resumeId, setResumeId] = useState('');
  const [status, setStatus] = useState<ApplicationStatus>('Applied');
  const [interviewDate, setInterviewDate] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    Promise.all([apiFetch<JobApplicationRecord[]>('/api/applications'), apiFetch<ResumeRecord[]>('/api/resumes')])
      .then(([aList, rList]) => {
        setApps(aList);
        setResumes(rList);
        if (rList[0]) setResumeId(rList[0].id);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await apiFetch<JobApplicationRecord>('/api/applications', {
      method: 'POST',
      body: JSON.stringify({
        companyName,
        jobTitle,
        jobDescription,
        applicationDate,
        resumeId: resumeId || null,
        status,
        interviewDate,
        notes,
      }),
    });
    setApps((prev) => [created, ...prev]);
    setShowForm(false);
    setCompanyName('');
    setJobTitle('');
    setJobDescription('');
    setInterviewDate('');
    setNotes('');
  };

  const handleStatusChange = async (app: JobApplicationRecord, nextStatus: ApplicationStatus) => {
    const updated = await apiFetch<JobApplicationRecord>(`/api/applications/${app.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status: nextStatus }),
    });
    setApps((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/applications/${id}`, { method: 'DELETE' });
    setApps((prev) => prev.filter((a) => a.id !== id));
  };

  const filtered = apps.filter((a) => {
    if (filterStatus !== 'All' && a.status !== filterStatus) return false;
    if (
      search.trim() &&
      !`${a.companyName} ${a.jobTitle} ${a.notes}`.toLowerCase().includes(search.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin mr-2" />
        <span>Loading applications...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Job Application Tracker</h1>
          <p className="text-xs text-slate-500">Track submitted resume versions, interview dates, and pipeline outcomes.</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Log Application</span>
        </button>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {STATUSES.map((st) => (
          <div key={st} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="text-xs text-slate-500">{st}</div>
            <div className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
              {apps.filter((a) => a.status === st).length}
            </div>
          </div>
        ))}
      </div>

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 grid sm:grid-cols-2 gap-4"
        >
          <input
            required
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Company Name"
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <input
            required
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="Job Title"
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Application Date</label>
            <input
              type="date"
              value={applicationDate}
              onChange={(e) => setApplicationDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Interview Date (optional)</label>
            <input
              type="date"
              value={interviewDate}
              onChange={(e) => setInterviewDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
          <select
            value={resumeId}
            onChange={(e) => setResumeId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          >
            <option value="">Linked Resume Version (optional)</option>
            {resumes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          >
            {STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes or interview prep links..."
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
          />
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold cursor-pointer">
              Save Application
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['All', ...STATUSES].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                filterStatus === st
                  ? 'bg-slate-900 text-white dark:bg-blue-600'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company or role..."
            className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
          />
        </div>
      </div>

      {/* Applications Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">No applications match your filter.</div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-3 px-4 font-semibold">Company &amp; Role</th>
                <th className="py-3 px-4 font-semibold">Resume Version</th>
                <th className="py-3 px-4 font-semibold">Applied</th>
                <th className="py-3 px-4 font-semibold">Interview</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((app) => (
                <tr key={app.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900 dark:text-white">{app.companyName}</div>
                    <div className="text-slate-500">{app.jobTitle}</div>
                    {app.notes && <div className="text-[11px] text-slate-400 mt-0.5 truncate max-w-xs">{app.notes}</div>}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{app.resumeTitle || '—'}</td>
                  <td className="py-3 px-4 tabular-nums text-slate-500">{app.applicationDate}</td>
                  <td className="py-3 px-4 tabular-nums">
                    {app.interviewDate ? (
                      <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-medium">
                        <Calendar className="w-3 h-3" />
                        {app.interviewDate}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={app.status}
                      onChange={(e) => handleStatusChange(app, e.target.value as ApplicationStatus)}
                      className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium"
                    >
                      {STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button onClick={() => handleDelete(app.id)} className="text-slate-400 hover:text-red-600 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
