import React, { useEffect, useState } from 'react';
import { Download, Loader2, Printer } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { exportResumeToPdf } from '../lib/pdfExport';
import { ResumeRecord } from '../types';
import { ResumePreview } from './ResumePreview';

interface SharedResumeViewProps {
  shareToken: string;
  onExit: () => void;
}

export const SharedResumeView: React.FC<SharedResumeViewProps> = ({ shareToken, onExit }) => {
  const [resume, setResume] = useState<ResumeRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<ResumeRecord>(`/api/public/resumes/${encodeURIComponent(shareToken)}`)
      .then(setResume)
      .catch((err) => setError(err instanceof Error ? err.message : 'Shared resume not found.'))
      .finally(() => setLoading(false));
  }, [shareToken]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin mr-2" />
        <span>Loading shared resume...</span>
      </div>
    );
  }

  if (error || !resume) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Link Unavailable</h1>
        <p className="mt-2 text-sm text-slate-500">{error || 'This shared resume link is no longer active.'}</p>
        <button onClick={onExit} className="mt-6 px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer">
          Go to ResuVexa AI
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-[#0B1120] py-8 px-4">
      <div className="no-print max-w-4xl mx-auto mb-6 flex items-center justify-between bg-white dark:bg-slate-900 px-5 py-3 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div>
          <span className="text-sm font-bold text-slate-900 dark:text-white">{resume.personal.fullName}</span>
          <span className="text-xs text-slate-500 ml-2">Shared via ResuVexa AI</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => exportResumeToPdf(resume)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> PDF
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      </div>
      <div className="flex justify-center overflow-x-auto">
        <ResumePreview resume={resume} />
      </div>
    </div>
  );
};
