import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, Loader2, SearchCheck } from 'lucide-react';
import { apiFetch, getAuthToken } from '../lib/api';
import { ATSReport, ResumeRecord } from '../types';

export const ATSChecker: React.FC = () => {
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [reports, setReports] = useState<ATSReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<ATSReport | null>(null);

  const [mode, setMode] = useState<'file' | 'resume' | 'paste'>('file');
  const [file, setFile] = useState<File | null>(null);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [rawText, setRawText] = useState('');
  const [targetRole, setTargetRole] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([apiFetch<ResumeRecord[]>('/api/resumes'), apiFetch<ATSReport[]>('/api/ats/reports')])
      .then(([resList, repList]) => {
        setResumes(resList);
        if (resList[0]) setSelectedResumeId(resList[0].id);
        setReports(repList);
        if (repList[0]) setSelectedReport(repList[0]);
      })
      .catch(() => {});
  }, []);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      let report: ATSReport;
      if (mode === 'file') {
        if (!file) throw new Error('Please choose a PDF or DOCX resume file.');
        const formData = new FormData();
        formData.append('file', file);
        formData.append('targetRole', targetRole);
        const token = getAuthToken();
        const res = await fetch('/api/ats/analyze', {
          method: 'POST',
          headers: {
            'X-Requested-With': 'ResuVexa',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: formData,
          credentials: 'include',
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'ATS analysis failed.');
        report = data;
      } else {
        report = await apiFetch<ATSReport>('/api/ats/analyze', {
          method: 'POST',
          body: JSON.stringify({
            resumeId: mode === 'resume' ? selectedResumeId : undefined,
            rawText: mode === 'paste' ? rawText : undefined,
            targetRole,
          }),
        });
      }
      setReports((prev) => [report, ...prev]);
      setSelectedReport(report);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete ATS analysis.');
    } finally {
      setLoading(false);
    }
  };

  const categories = selectedReport
    ? [
        { label: 'Keyword Relevance', val: selectedReport.categoryScores.keywords },
        { label: 'Skills Match', val: selectedReport.categoryScores.skillsMatch },
        { label: 'Experience Impact', val: selectedReport.categoryScores.experience },
        { label: 'Education Clarity', val: selectedReport.categoryScores.education },
        { label: 'Grammar & Spelling', val: selectedReport.categoryScores.grammar },
        { label: 'ATS Formatting', val: selectedReport.categoryScores.formatting },
        { label: 'Section Completeness', val: selectedReport.categoryScores.completeness },
        { label: 'Contact Validation', val: selectedReport.categoryScores.contactValidation },
        { label: 'Action Verbs', val: selectedReport.categoryScores.actionVerbs },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Upload & Input Card */}
        <form
          onSubmit={handleAnalyze}
          className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
        >
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">AI ATS Score Checker</h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Upload a real PDF or DOCX resume or audit a saved draft across 9 ATS readiness dimensions.
            </p>
          </div>

          <div className="flex gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {[
              { id: 'file', label: 'Upload PDF/DOCX' },
              { id: 'resume', label: 'Saved Resume' },
              { id: 'paste', label: 'Paste Text' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id as 'file' | 'resume' | 'paste')}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  mode === tab.id ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {mode === 'file' && (
            <label className="block border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-6 text-center hover:border-blue-500 transition-colors cursor-pointer">
              <FileUp className="w-7 h-7 text-blue-600 mx-auto mb-2" />
              <div className="text-sm font-medium text-slate-800 dark:text-slate-100">
                {file ? file.name : 'Choose PDF or DOCX resume (max 10 MB)'}
              </div>
              <div className="text-xs text-slate-500 mt-1">Selectable text is extracted and audited server-side.</div>
              <input
                type="file"
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          )}

          {mode === 'resume' && (
            <div>
              <label className="block text-xs font-medium mb-1">Select Saved Resume</label>
              <select
                value={selectedResumeId}
                onChange={(e) => setSelectedResumeId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} (v{r.versionNumber})
                  </option>
                ))}
              </select>
            </div>
          )}

          {mode === 'paste' && (
            <div>
              <label className="block text-xs font-medium mb-1">Paste Resume Text</label>
              <textarea
                rows={6}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Paste your full resume text here..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium mb-1">Target Job Role (optional)</label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g., Backend Software Engineer"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <SearchCheck className="w-4 h-4" />}
            <span>{loading ? 'Analyzing Document...' : 'Run ATS Audit'}</span>
          </button>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Disclaimer: ATS compatibility scores are diagnostic estimates based on industry parsing patterns and do not guarantee passing every company’s proprietary ATS.
          </p>

          {reports.length > 0 && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <h3 className="text-xs font-semibold text-slate-500 mb-2">Previous ATS Reports</h3>
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {reports.map((rep) => (
                  <button
                    key={rep.id}
                    type="button"
                    onClick={() => setSelectedReport(rep)}
                    className={`w-full px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between gap-2 cursor-pointer ${
                      selectedReport?.id === rep.id
                        ? 'bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <span className="truncate font-medium">{rep.fileName}</span>
                    <span className="font-mono font-bold tabular-nums text-blue-600 dark:text-blue-400">{rep.overallScore}/100</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>

        {/* Detailed ATS Report View */}
        <div className="lg:col-span-7 space-y-6">
          {!selectedReport ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center text-sm text-slate-500">
              Upload a PDF or DOCX resume or select a saved resume on the left to view your full 9-category ATS diagnostic report.
            </div>
          ) : (
            <>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <div className="text-xs text-slate-500">ATS Diagnostic Report · {new Date(selectedReport.createdAt).toLocaleDateString()}</div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">{selectedReport.fileName}</h2>
                  </div>
                  <div className="text-right">
                    <div className="text-4xl font-extrabold tabular-nums bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                      {selectedReport.overallScore}
                      <span className="text-lg text-slate-400 font-medium">/100</span>
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-4 mt-5">
                  {categories.map((cat) => (
                    <div key={cat.label} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-slate-600 dark:text-slate-300 font-medium">{cat.label}</span>
                        <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">{cat.val}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${cat.val >= 75 ? 'bg-emerald-600' : cat.val >= 55 ? 'bg-blue-600' : 'bg-amber-600'}`}
                          style={{ width: `${cat.val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Strengths</span>
                  </h3>
                  <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                    {selectedReport.strengths.map((s, i) => (
                      <li key={i} className="pb-2 border-b last:border-b-0 border-slate-100 dark:border-slate-800">{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                    <span>Weaknesses</span>
                  </h3>
                  <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                    {selectedReport.weaknesses.map((w, i) => (
                      <li key={i} className="pb-2 border-b last:border-b-0 border-slate-100 dark:border-slate-800">{w}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">Missing Keywords Identified</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {selectedReport.missingKeywords.length > 0
                      ? selectedReport.missingKeywords.join(' · ')
                      : 'No critical keywords flagged as missing.'}
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">Improvement Recommendations</h3>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc ml-4">
                    {selectedReport.recommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>

                {selectedReport.beforeAfter?.length > 0 && (
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">Before &amp; After Comparison</h3>
                    <div className="space-y-3">
                      {selectedReport.beforeAfter.map((ba, i) => (
                        <div key={i} className="grid sm:grid-cols-2 gap-3 text-xs">
                          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                            <div className="font-semibold text-slate-500 mb-1">Before ({ba.section})</div>
                            <p className="text-slate-700 dark:text-slate-300">{ba.before}</p>
                          </div>
                          <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
                            <div className="font-semibold text-blue-700 dark:text-blue-300 mb-1">After (Suggested)</div>
                            <p className="text-slate-900 dark:text-slate-100">{ba.after}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
