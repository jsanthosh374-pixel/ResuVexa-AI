import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FilePlus2,
  LayoutGrid,
  Loader2,
  Palette,
  Plus,
  Printer,
  Save,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { apiDownloadBlob, apiFetch } from '../lib/api';
import { exportResumeToPdf } from '../lib/pdfExport';
import {
  COLOR_COMBINATIONS,
  RESUME_FONTS,
  RESUME_TEMPLATES,
  SECTION_LABELS,
  TEMPLATE_CATEGORIES,
  createDefaultDesign,
} from '../data/templates';
import { ResumeRecord, ResumeSectionKey, User } from '../types';
import { ResumePreview } from './ResumePreview';

interface ResumeBuilderProps {
  user: User;
  initialResumeId?: string;
}

const ROLE_PRESETS = [
  'Software Developer',
  'Web Developer',
  'Data Analyst',
  'UI/UX Designer',
  'Business Analyst',
  'Digital Marketing',
  'Custom Role',
];

export const ResumeBuilder: React.FC<ResumeBuilderProps> = ({ user, initialResumeId }) => {
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [active, setActive] = useState<ResumeRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [rightMode, setRightMode] = useState<'preview' | 'templates' | 'design'>('preview');
  const [editorTab, setEditorTab] = useState<'personal' | 'sections'>('personal');
  const [tplCategory, setTplCategory] = useState<string>('All');
  const [newRoleModal, setNewRoleModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newRole, setNewRole] = useState('Software Developer');

  const [shareUrl, setShareUrl] = useState<string | null>(null);

  const loadResumes = async () => {
    setLoading(true);
    try {
      const list = await apiFetch<ResumeRecord[]>('/api/resumes');
      setResumes(list);
      if (initialResumeId) {
        const found = list.find((r) => r.id === initialResumeId);
        setActive(found || list[0] || null);
      } else {
        setActive(list[0] || null);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load resumes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResumes();
  }, [initialResumeId]);

  // Auto-save debounce when user edits
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(async () => {
      try {
        setSaving(true);
        await apiFetch(`/api/resumes/${active.id}`, {
          method: 'PUT',
          body: JSON.stringify(active),
        });
      } catch {
        // silent background autosave; explicit Save reports error
      } finally {
        setSaving(false);
      }
    }, 1800);
    return () => clearTimeout(timer);
  }, [active]);

  const handleManualSave = async () => {
    if (!active) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const updated = await apiFetch<ResumeRecord>(`/api/resumes/${active.id}`, {
        method: 'PUT',
        body: JSON.stringify(active),
      });
      setResumes((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setStatusMsg('Resume saved.');
      setTimeout(() => setStatusMsg(null), 2500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save resume.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateResume = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const created = await apiFetch<ResumeRecord>('/api/resumes', {
        method: 'POST',
        body: JSON.stringify({
          title: newTitle.trim() || `${newRole} Resume`,
          targetRole: newRole,
          templateId: 'tpl-professional-1',
          prefillFromProfile: true,
        }),
      });
      setResumes((prev) => [created, ...prev]);
      setActive(created);
      setNewRoleModal(false);
      setNewTitle('');
      setStatusMsg('New tailored resume created from your Master Profile.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create resume.');
    }
  };

  const handleDuplicate = async () => {
    if (!active) return;
    setErrorMsg(null);
    try {
      const dup = await apiFetch<ResumeRecord>(`/api/resumes/${active.id}/duplicate`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setResumes((prev) => [dup, ...prev]);
      setActive(dup);
      setStatusMsg(`Created version ${dup.versionNumber}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to duplicate resume.');
    }
  };

  const handleDelete = async (id: string) => {
    setErrorMsg(null);
    try {
      await apiFetch(`/api/resumes/${id}`, { method: 'DELETE' });
      const remaining = resumes.filter((r) => r.id !== id);
      setResumes(remaining);
      if (active?.id === id) setActive(remaining[0] || null);
      setStatusMsg('Resume deleted.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete resume.');
    }
  };

  const handleShareToggle = async () => {
    if (!active) return;
    try {
      const res = await apiFetch<{ isShared: boolean; shareToken: string | null }>(
        `/api/resumes/${active.id}/share`,
        {
          method: 'POST',
          body: JSON.stringify({ enable: !active.isShared }),
        }
      );
      setActive({ ...active, isShared: res.isShared, shareToken: res.shareToken });
      if (res.isShared && res.shareToken) {
        const url = `${window.location.origin}/?share=${res.shareToken}`;
        setShareUrl(url);
        navigator.clipboard?.writeText(url).catch(() => {});
        setStatusMsg('Share link enabled and copied to clipboard.');
      } else {
        setShareUrl(null);
        setStatusMsg('Share link disabled.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Share update failed.');
    }
  };

  const handleDocxDownload = async () => {
    if (!active) return;
    try {
      await handleManualSave();
      const blob = await apiDownloadBlob(`/api/resumes/${active.id}/export/docx`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(active.title || 'resume').replace(/[^a-zA-Z0-9_-]+/g, '_')}.docx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'DOCX download failed.');
    }
  };

  const handleSwitchTemplate = (tplId: string) => {
    if (!active) return;
    const tpl = RESUME_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    if (tpl.tier !== 'free' && user.plan === 'free') {
      setErrorMsg(`Template "${tpl.name}" requires Pro or Premium. Upgrade in Profile & Plans.`);
      return;
    }
    const baseDesign = createDefaultDesign(tpl.id);
    setActive({
      ...active,
      templateId: tpl.id,
      design: {
        ...active.design,
        layout: baseDesign.layout,
        fontFamily: baseDesign.fontFamily,
        headingColor: baseDesign.headingColor,
        accentColor: baseDesign.accentColor,
        backgroundColor: baseDesign.backgroundColor,
        sectionStyle: baseDesign.sectionStyle,
        dividerStyle: baseDesign.dividerStyle,
      },
    });
    setStatusMsg(`Switched to "${tpl.name}" template.`);
    setRightMode('preview');
  };

  const runAiAssist = async (
    action:
      | 'generate_summary'
      | 'generate_objective'
      | 'improve_bullets'
      | 'rewrite_professional'
      | 'fix_grammar'
      | 'achievement_focus'
      | 'suggest_skills'
      | 'generate_project_desc',
    content: string,
    onResult: (data: { resultText: string; items: string[]; explanation: string }) => void
  ) => {
    if (!active) return;
    setAiLoading(action);
    setErrorMsg(null);
    try {
      const res = await apiFetch<{ resultText: string; items: string[]; explanation: string }>('/api/ai/resume-assist', {
        method: 'POST',
        body: JSON.stringify({
          action,
          targetRole: active.targetRole || active.personal.professionalTitle,
          content: content || `${active.personal.fullName} — ${active.targetRole}`,
          context: `Skills: ${active.sections.technicalSkills.join(', ')}`,
        }),
      });
      onResult(res);
      setStatusMsg(res.explanation || 'AI suggestion applied.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI assist failed.');
    } finally {
      setAiLoading(null);
    }
  };

  const moveSection = (key: ResumeSectionKey, dir: -1 | 1) => {
    if (!active) return;
    const order = [...active.sections.sectionOrder];
    const idx = order.indexOf(key);
    const next = idx + dir;
    if (idx === -1 || next < 0 || next >= order.length) return;
    [order[idx], order[next]] = [order[next], order[idx]];
    setActive({ ...active, sections: { ...active.sections, sectionOrder: order } });
  };

  const toggleSectionVisibility = (key: ResumeSectionKey) => {
    if (!active) return;
    const hidden = new Set(active.sections.hiddenSections || []);
    if (hidden.has(key)) hidden.delete(key);
    else hidden.add(key);
    setActive({ ...active, sections: { ...active.sections, hiddenSections: Array.from(hidden) } });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin mr-2" />
        <span>Loading Resume Builder...</span>
      </div>
    );
  }

  const filteredTemplates =
    tplCategory === 'All'
      ? RESUME_TEMPLATES
      : RESUME_TEMPLATES.filter((t) => t.category === tplCategory);

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="no-print rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={active?.id || ''}
            onChange={(e) => {
              const found = resumes.find((r) => r.id === e.target.value);
              if (found) setActive(found);
            }}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-medium max-w-xs"
          >
            {resumes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title} (v{r.versionNumber})
              </option>
            ))}
          </select>

          <button
            onClick={() => setNewRoleModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>New Version</span>
          </button>

          {active && (
            <>
              <button
                onClick={handleDuplicate}
                title="Duplicate version"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:border-blue-500 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Duplicate</span>
              </button>
              <button
                onClick={() => handleDelete(active.id)}
                title="Delete resume"
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>

        {active && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400 mr-1">{saving ? 'Saving...' : 'Synced'}</span>
            <button
              onClick={handleManualSave}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:border-blue-500 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
            <button
              onClick={() => exportResumeToPdf(active)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PDF</span>
            </button>
            <button
              onClick={handleDocxDownload}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:border-blue-500 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>DOCX</span>
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:border-blue-500 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button
              onClick={handleShareToggle}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                active.isShared
                  ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{active.isShared ? 'Shared' : 'Share'}</span>
            </button>
          </div>
        )}
      </div>

      {statusMsg && (
        <div className="no-print p-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 text-xs text-emerald-700 dark:text-emerald-300 flex items-center justify-between">
          <span>{statusMsg}</span>
          {shareUrl && (
            <a href={shareUrl} target="_blank" rel="noreferrer" className="underline font-semibold ml-3">
              Open Shared Link
            </a>
          )}
        </div>
      )}

      {errorMsg && (
        <div className="no-print p-3 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* New Resume Modal */}
      {newRoleModal && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateResume}
            className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Create Tailored Resume</h3>
            <p className="text-xs text-slate-500">
              Automatically pre-fills from your Master Profile while keeping each resume version independently editable.
            </p>
            <div>
              <label className="block text-xs font-medium mb-1">Resume Title</label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Frontend Engineer — Product Teams"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Target Job Role</label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                {ROLE_PRESETS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewRoleModal(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-blue-600 text-white cursor-pointer"
              >
                Create Resume
              </button>
            </div>
          </form>
        </div>
      )}

      {!active ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <p className="text-slate-600 dark:text-slate-300 mb-4">You don't have any resumes yet.</p>
          <button
            onClick={() => setNewRoleModal(true)}
            className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
          >
            Create Your First Resume
          </button>
        </div>
      ) : (
        <div className="grid xl:grid-cols-12 gap-6 items-start">
          {/* Left Editor Column */}
          <div className="no-print xl:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5 max-h-[82vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex gap-2">
                <button
                  onClick={() => setEditorTab('personal')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    editorTab === 'personal' ? 'bg-slate-900 text-white dark:bg-blue-600' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Personal &amp; Info
                </button>
                <button
                  onClick={() => setEditorTab('sections')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    editorTab === 'sections' ? 'bg-slate-900 text-white dark:bg-blue-600' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  14 Resume Sections
                </button>
              </div>
            </div>

            {editorTab === 'personal' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">Resume Version Title</label>
                    <input
                      value={active.title}
                      onChange={(e) => setActive({ ...active, title: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">Target Role</label>
                    <input
                      value={active.targetRole}
                      onChange={(e) => setActive({ ...active, targetRole: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                  </div>
                </div>

                {[
                  { key: 'fullName', label: 'Full Name' },
                  { key: 'professionalTitle', label: 'Professional Title' },
                  { key: 'email', label: 'Email' },
                  { key: 'phone', label: 'Phone' },
                  { key: 'location', label: 'Location' },
                  { key: 'linkedin', label: 'LinkedIn URL' },
                  { key: 'github', label: 'GitHub URL' },
                  { key: 'portfolio', label: 'Portfolio Website' },
                  { key: 'photoUrl', label: 'Profile Photo URL (optional)' },
                ].map((f) => (
                  <div key={f.key}>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">{f.label}</label>
                    <input
                      value={(active.personal as unknown as Record<string, string>)[f.key] || ''}
                      onChange={(e) =>
                        setActive({
                          ...active,
                          personal: { ...active.personal, [f.key]: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                  </div>
                ))}
              </div>
            )}

            {editorTab === 'sections' && (
              <div className="space-y-5">
                {active.sections.sectionOrder.map((secKey) => {
                  const isHidden = (active.sections.hiddenSections || []).includes(secKey);
                  return (
                    <div key={secKey} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">{SECTION_LABELS[secKey]}</span>
                        <div className="flex items-center gap-1">
                          <button onClick={() => moveSection(secKey, -1)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer" title="Move up">
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => moveSection(secKey, 1)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer" title="Move down">
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => toggleSectionVisibility(secKey)} className="p-1 text-slate-400 hover:text-blue-600 cursor-pointer" title="Toggle visibility">
                            {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      {!isHidden && (
                        <>
                          {secKey === 'summary' && (
                            <div className="space-y-2">
                              <textarea
                                rows={3}
                                value={active.sections.summary}
                                onChange={(e) => setActive({ ...active, sections: { ...active.sections, summary: e.target.value } })}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                placeholder="Concise professional summary..."
                              />
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  disabled={aiLoading !== null}
                                  onClick={() =>
                                    runAiAssist('generate_summary', active.sections.summary || active.targetRole, (res) =>
                                      setActive({ ...active, sections: { ...active.sections, summary: res.resultText } })
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-[11px] font-semibold cursor-pointer"
                                >
                                  <Sparkles className="w-3 h-3" />
                                  <span>{aiLoading === 'generate_summary' ? 'Generating...' : 'AI Generate Summary'}</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={aiLoading !== null || !active.sections.summary}
                                  onClick={() =>
                                    runAiAssist('fix_grammar', active.sections.summary, (res) =>
                                      setActive({ ...active, sections: { ...active.sections, summary: res.resultText } })
                                    )
                                  }
                                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-medium cursor-pointer"
                                >
                                  Fix Grammar
                                </button>
                              </div>
                            </div>
                          )}

                          {secKey === 'objective' && (
                            <div className="space-y-2">
                              <textarea
                                rows={2}
                                value={active.sections.objective}
                                onChange={(e) => setActive({ ...active, sections: { ...active.sections, objective: e.target.value } })}
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                placeholder="Career objective..."
                              />
                              <button
                                type="button"
                                disabled={aiLoading !== null}
                                onClick={() =>
                                  runAiAssist('generate_objective', active.sections.objective || active.targetRole, (res) =>
                                    setActive({ ...active, sections: { ...active.sections, objective: res.resultText } })
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-[11px] font-semibold cursor-pointer"
                              >
                                <Sparkles className="w-3 h-3" />
                                <span>AI Generate Objective</span>
                              </button>
                            </div>
                          )}

                          {(secKey === 'experience' || secKey === 'internships' || secKey === 'volunteer') && (
                            <div className="space-y-3">
                              {active.sections[secKey].map((item, idx) => (
                                <div key={item.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 space-y-2">
                                  <div className="grid grid-cols-2 gap-2">
                                    <input
                                      placeholder="Role / Title"
                                      value={item.role}
                                      onChange={(e) => {
                                        const arr = [...active.sections[secKey]];
                                        arr[idx] = { ...item, role: e.target.value };
                                        setActive({ ...active, sections: { ...active.sections, [secKey]: arr } });
                                      }}
                                      className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                    />
                                    <input
                                      placeholder="Company / Organization"
                                      value={item.company}
                                      onChange={(e) => {
                                        const arr = [...active.sections[secKey]];
                                        arr[idx] = { ...item, company: e.target.value };
                                        setActive({ ...active, sections: { ...active.sections, [secKey]: arr } });
                                      }}
                                      className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                    />
                                    <input
                                      placeholder="Start Date"
                                      value={item.startDate}
                                      onChange={(e) => {
                                        const arr = [...active.sections[secKey]];
                                        arr[idx] = { ...item, startDate: e.target.value };
                                        setActive({ ...active, sections: { ...active.sections, [secKey]: arr } });
                                      }}
                                      className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                    />
                                    <input
                                      placeholder="End Date (or Present)"
                                      value={item.endDate}
                                      onChange={(e) => {
                                        const arr = [...active.sections[secKey]];
                                        arr[idx] = { ...item, endDate: e.target.value };
                                        setActive({ ...active, sections: { ...active.sections, [secKey]: arr } });
                                      }}
                                      className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                    />
                                  </div>
                                  <textarea
                                    rows={3}
                                    placeholder="Bullets (one per line)"
                                    value={item.bullets.join('\n')}
                                    onChange={(e) => {
                                      const arr = [...active.sections[secKey]];
                                      arr[idx] = { ...item, bullets: e.target.value.split('\n') };
                                      setActive({ ...active, sections: { ...active.sections, [secKey]: arr } });
                                    }}
                                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                  />
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex gap-1.5">
                                      <button
                                        type="button"
                                        disabled={aiLoading !== null}
                                        onClick={() =>
                                          runAiAssist('improve_bullets', `${item.role} at ${item.company}:\n${item.bullets.join('\n')}`, (res) => {
                                            const arr = [...active.sections[secKey]];
                                            arr[idx] = { ...item, bullets: res.items.length ? res.items : [res.resultText] };
                                            setActive({ ...active, sections: { ...active.sections, [secKey]: arr } });
                                          })
                                        }
                                        className="px-2 py-1 rounded bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-[11px] font-semibold cursor-pointer"
                                      >
                                        AI Improve Bullets
                                      </button>
                                      <button
                                        type="button"
                                        disabled={aiLoading !== null}
                                        onClick={() =>
                                          runAiAssist('achievement_focus', `${item.role}:\n${item.bullets.join('\n')}`, (res) => {
                                            const arr = [...active.sections[secKey]];
                                            arr[idx] = { ...item, bullets: res.items.length ? res.items : [res.resultText] };
                                            setActive({ ...active, sections: { ...active.sections, [secKey]: arr } });
                                          })
                                        }
                                        className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] cursor-pointer"
                                      >
                                        Achievement Focus
                                      </button>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const arr = active.sections[secKey].filter((_, i) => i !== idx);
                                        setActive({ ...active, sections: { ...active.sections, [secKey]: arr } });
                                      }}
                                      className="text-[11px] text-red-600 cursor-pointer"
                                    >
                                      Remove
                                    </button>
                                  </div>
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() => {
                                  const arr = [
                                    ...active.sections[secKey],
                                    {
                                      id: `${secKey}-${Date.now()}`,
                                      company: '',
                                      role: '',
                                      location: '',
                                      startDate: '',
                                      endDate: '',
                                      current: false,
                                      bullets: [''],
                                    },
                                  ];
                                  setActive({ ...active, sections: { ...active.sections, [secKey]: arr } });
                                }}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" /> Add Entry
                              </button>
                            </div>
                          )}

                          {secKey === 'education' && (
                            <div className="space-y-3">
                              {active.sections.education.map((edu, idx) => (
                                <div key={edu.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 space-y-2">
                                  <input
                                    placeholder="Institution"
                                    value={edu.institution}
                                    onChange={(e) => {
                                      const arr = [...active.sections.education];
                                      arr[idx] = { ...edu, institution: e.target.value };
                                      setActive({ ...active, sections: { ...active.sections, education: arr } });
                                    }}
                                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                  />
                                  <div className="grid grid-cols-2 gap-2">
                                    <input
                                      placeholder="Degree"
                                      value={edu.degree}
                                      onChange={(e) => {
                                        const arr = [...active.sections.education];
                                        arr[idx] = { ...edu, degree: e.target.value };
                                        setActive({ ...active, sections: { ...active.sections, education: arr } });
                                      }}
                                      className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                    />
                                    <input
                                      placeholder="Grade / GPA"
                                      value={edu.grade}
                                      onChange={(e) => {
                                        const arr = [...active.sections.education];
                                        arr[idx] = { ...edu, grade: e.target.value };
                                        setActive({ ...active, sections: { ...active.sections, education: arr } });
                                      }}
                                      className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                    />
                                    <input
                                      placeholder="Start Year"
                                      value={edu.startDate}
                                      onChange={(e) => {
                                        const arr = [...active.sections.education];
                                        arr[idx] = { ...edu, startDate: e.target.value };
                                        setActive({ ...active, sections: { ...active.sections, education: arr } });
                                      }}
                                      className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                    />
                                    <input
                                      placeholder="End Year"
                                      value={edu.endDate}
                                      onChange={(e) => {
                                        const arr = [...active.sections.education];
                                        arr[idx] = { ...edu, endDate: e.target.value };
                                        setActive({ ...active, sections: { ...active.sections, education: arr } });
                                      }}
                                      className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActive({
                                        ...active,
                                        sections: { ...active.sections, education: active.sections.education.filter((_, i) => i !== idx) },
                                      })
                                    }
                                    className="text-[11px] text-red-600 cursor-pointer"
                                  >
                                    Remove
                                  </button>
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() =>
                                  setActive({
                                    ...active,
                                    sections: {
                                      ...active.sections,
                                      education: [
                                        ...active.sections.education,
                                        { id: `edu-${Date.now()}`, institution: '', degree: '', field: '', startDate: '', endDate: '', grade: '', location: '' },
                                      ],
                                    },
                                  })
                                }
                                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" /> Add Education
                              </button>
                            </div>
                          )}

                          {secKey === 'projects' && (
                            <div className="space-y-3">
                              {active.sections.projects.map((proj, idx) => (
                                <div key={proj.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 space-y-2">
                                  <div className="grid grid-cols-2 gap-2">
                                    <input
                                      placeholder="Project Name"
                                      value={proj.name}
                                      onChange={(e) => {
                                        const arr = [...active.sections.projects];
                                        arr[idx] = { ...proj, name: e.target.value };
                                        setActive({ ...active, sections: { ...active.sections, projects: arr } });
                                      }}
                                      className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                    />
                                    <input
                                      placeholder="Technologies"
                                      value={proj.technologies}
                                      onChange={(e) => {
                                        const arr = [...active.sections.projects];
                                        arr[idx] = { ...proj, technologies: e.target.value };
                                        setActive({ ...active, sections: { ...active.sections, projects: arr } });
                                      }}
                                      className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                    />
                                  </div>
                                  <textarea
                                    rows={2}
                                    placeholder="Description"
                                    value={proj.description}
                                    onChange={(e) => {
                                      const arr = [...active.sections.projects];
                                      arr[idx] = { ...proj, description: e.target.value };
                                      setActive({ ...active, sections: { ...active.sections, projects: arr } });
                                    }}
                                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                  />
                                  <div className="flex justify-between">
                                    <button
                                      type="button"
                                      disabled={aiLoading !== null}
                                      onClick={() =>
                                        runAiAssist('generate_project_desc', `${proj.name} (${proj.technologies}): ${proj.description}`, (res) => {
                                          const arr = [...active.sections.projects];
                                          arr[idx] = { ...proj, description: res.resultText, bullets: res.items };
                                          setActive({ ...active, sections: { ...active.sections, projects: arr } });
                                        })
                                      }
                                      className="px-2 py-1 rounded bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-[11px] font-semibold cursor-pointer"
                                    >
                                      AI Polish Project
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setActive({
                                          ...active,
                                          sections: { ...active.sections, projects: active.sections.projects.filter((_, i) => i !== idx) },
                                        })
                                      }
                                      className="text-[11px] text-red-600 cursor-pointer"
                                    >
                                      Remove
                                    </button>
                                  </div>
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() =>
                                  setActive({
                                    ...active,
                                    sections: {
                                      ...active.sections,
                                      projects: [
                                        ...active.sections.projects,
                                        { id: `proj-${Date.now()}`, name: '', role: '', technologies: '', link: '', description: '', bullets: [] },
                                      ],
                                    },
                                  })
                                }
                                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" /> Add Project
                              </button>
                            </div>
                          )}

                          {(secKey === 'technicalSkills' || secKey === 'softSkills') && (
                            <div className="space-y-2">
                              <input
                                value={active.sections[secKey].join(', ')}
                                onChange={(e) =>
                                  setActive({
                                    ...active,
                                    sections: {
                                      ...active.sections,
                                      [secKey]: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                                    },
                                  })
                                }
                                placeholder="Comma-separated skills..."
                                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                              />
                              {secKey === 'technicalSkills' && (
                                <button
                                  type="button"
                                  disabled={aiLoading !== null}
                                  onClick={() =>
                                    runAiAssist('suggest_skills', `${active.targetRole} — Current: ${active.sections.technicalSkills.join(', ')}`, (res) => {
                                      const merged = Array.from(new Set([...active.sections.technicalSkills, ...res.items]));
                                      setActive({ ...active, sections: { ...active.sections, technicalSkills: merged } });
                                    })
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-[11px] font-semibold cursor-pointer"
                                >
                                  AI Suggest Role Skills
                                </button>
                              )}
                            </div>
                          )}

                          {secKey === 'certifications' && (
                            <div className="space-y-2">
                              {active.sections.certifications.map((c, idx) => (
                                <div key={c.id} className="grid grid-cols-3 gap-2">
                                  <input
                                    placeholder="Certification"
                                    value={c.name}
                                    onChange={(e) => {
                                      const arr = [...active.sections.certifications];
                                      arr[idx] = { ...c, name: e.target.value };
                                      setActive({ ...active, sections: { ...active.sections, certifications: arr } });
                                    }}
                                    className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                  />
                                  <input
                                    placeholder="Issuer"
                                    value={c.issuer}
                                    onChange={(e) => {
                                      const arr = [...active.sections.certifications];
                                      arr[idx] = { ...c, issuer: e.target.value };
                                      setActive({ ...active, sections: { ...active.sections, certifications: arr } });
                                    }}
                                    className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                  />
                                  <input
                                    placeholder="Year"
                                    value={c.date}
                                    onChange={(e) => {
                                      const arr = [...active.sections.certifications];
                                      arr[idx] = { ...c, date: e.target.value };
                                      setActive({ ...active, sections: { ...active.sections, certifications: arr } });
                                    }}
                                    className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                  />
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() =>
                                  setActive({
                                    ...active,
                                    sections: {
                                      ...active.sections,
                                      certifications: [...active.sections.certifications, { id: `cert-${Date.now()}`, name: '', issuer: '', date: '', credentialUrl: '' }],
                                    },
                                  })
                                }
                                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" /> Add Certification
                              </button>
                            </div>
                          )}

                          {secKey === 'achievements' && (
                            <textarea
                              rows={3}
                              placeholder="One achievement per line"
                              value={active.sections.achievements.join('\n')}
                              onChange={(e) =>
                                setActive({ ...active, sections: { ...active.sections, achievements: e.target.value.split('\n') } })
                              }
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                            />
                          )}

                          {secKey === 'languages' && (
                            <div className="space-y-2">
                              {active.sections.languages.map((l, idx) => (
                                <div key={l.id} className="grid grid-cols-2 gap-2">
                                  <input
                                    placeholder="Language"
                                    value={l.name}
                                    onChange={(e) => {
                                      const arr = [...active.sections.languages];
                                      arr[idx] = { ...l, name: e.target.value };
                                      setActive({ ...active, sections: { ...active.sections, languages: arr } });
                                    }}
                                    className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                  />
                                  <input
                                    placeholder="Proficiency"
                                    value={l.proficiency}
                                    onChange={(e) => {
                                      const arr = [...active.sections.languages];
                                      arr[idx] = { ...l, proficiency: e.target.value };
                                      setActive({ ...active, sections: { ...active.sections, languages: arr } });
                                    }}
                                    className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                  />
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() =>
                                  setActive({
                                    ...active,
                                    sections: {
                                      ...active.sections,
                                      languages: [...active.sections.languages, { id: `lang-${Date.now()}`, name: '', proficiency: 'Professional' }],
                                    },
                                  })
                                }
                                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" /> Add Language
                              </button>
                            </div>
                          )}

                          {secKey === 'publications' && (
                            <div className="space-y-2">
                              {active.sections.publications.map((pub, idx) => (
                                <div key={pub.id} className="grid grid-cols-3 gap-2">
                                  <input
                                    placeholder="Title"
                                    value={pub.title}
                                    onChange={(e) => {
                                      const arr = [...active.sections.publications];
                                      arr[idx] = { ...pub, title: e.target.value };
                                      setActive({ ...active, sections: { ...active.sections, publications: arr } });
                                    }}
                                    className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                  />
                                  <input
                                    placeholder="Publisher"
                                    value={pub.publisher}
                                    onChange={(e) => {
                                      const arr = [...active.sections.publications];
                                      arr[idx] = { ...pub, publisher: e.target.value };
                                      setActive({ ...active, sections: { ...active.sections, publications: arr } });
                                    }}
                                    className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                  />
                                  <input
                                    placeholder="Date"
                                    value={pub.date}
                                    onChange={(e) => {
                                      const arr = [...active.sections.publications];
                                      arr[idx] = { ...pub, date: e.target.value };
                                      setActive({ ...active, sections: { ...active.sections, publications: arr } });
                                    }}
                                    className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                  />
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() =>
                                  setActive({
                                    ...active,
                                    sections: {
                                      ...active.sections,
                                      publications: [...active.sections.publications, { id: `pub-${Date.now()}`, title: '', publisher: '', date: '', url: '' }],
                                    },
                                  })
                                }
                                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" /> Add Publication
                              </button>
                            </div>
                          )}

                          {secKey === 'references' && (
                            <div className="space-y-2">
                              {active.sections.references.map((ref, idx) => (
                                <div key={ref.id} className="grid grid-cols-2 gap-2">
                                  <input
                                    placeholder="Name"
                                    value={ref.name}
                                    onChange={(e) => {
                                      const arr = [...active.sections.references];
                                      arr[idx] = { ...ref, name: e.target.value };
                                      setActive({ ...active, sections: { ...active.sections, references: arr } });
                                    }}
                                    className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                  />
                                  <input
                                    placeholder="Title & Company"
                                    value={ref.title}
                                    onChange={(e) => {
                                      const arr = [...active.sections.references];
                                      arr[idx] = { ...ref, title: e.target.value };
                                      setActive({ ...active, sections: { ...active.sections, references: arr } });
                                    }}
                                    className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                                  />
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() =>
                                  setActive({
                                    ...active,
                                    sections: {
                                      ...active.sections,
                                      references: [...active.sections.references, { id: `ref-${Date.now()}`, name: '', title: '', company: '', contact: '' }],
                                    },
                                  })
                                }
                                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" /> Add Reference
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Live Preview / Templates / Design Studio */}
          <div className="xl:col-span-7 space-y-4">
            <div className="no-print flex items-center gap-2 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 w-fit">
              <button
                onClick={() => setRightMode('preview')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  rightMode === 'preview' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Live A4 Preview</span>
              </button>
              <button
                onClick={() => setRightMode('templates')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  rightMode === 'templates' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>{RESUME_TEMPLATES.length} Templates</span>
              </button>
              <button
                onClick={() => setRightMode('design')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  rightMode === 'design' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Fonts &amp; Design</span>
              </button>
            </div>

            {rightMode === 'preview' && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-4 overflow-x-auto flex justify-center">
                <ResumePreview resume={active} scale={0.78} />
              </div>
            )}

            {rightMode === 'templates' && (
              <div className="no-print rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 max-h-[78vh] overflow-y-auto">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setTplCategory('All')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                      tplCategory === 'All' ? 'bg-slate-900 text-white dark:bg-blue-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    All ({RESUME_TEMPLATES.length})
                  </button>
                  {TEMPLATE_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setTplCategory(cat)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                        tplCategory === cat ? 'bg-slate-900 text-white dark:bg-blue-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredTemplates.map((tpl) => {
                    const isCurrent = active.templateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleSwitchTemplate(tpl.id)}
                        className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                          isCurrent
                            ? 'border-blue-600 ring-1 ring-blue-600/30 bg-blue-50/40 dark:bg-blue-950/20'
                            : 'border-slate-200 dark:border-slate-800 hover:border-blue-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{tpl.name}</span>
                          {isCurrent && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                        </div>
                        <div className="h-24 rounded border border-slate-200 dark:border-slate-700 p-2 bg-white flex flex-col justify-between overflow-hidden">
                          <div className="h-2 w-1/2 rounded" style={{ backgroundColor: tpl.headingColor }} />
                          <div className="space-y-1">
                            <div className="h-1.5 w-full rounded" style={{ backgroundColor: tpl.accentColor, opacity: 0.7 }} />
                            <div className="h-1 w-5/6 rounded bg-slate-200" />
                            <div className="h-1 w-4/6 rounded bg-slate-200" />
                          </div>
                          <div className="text-[9px] text-slate-500">
                            {tpl.layout === 'two-column' ? '2-Col' : '1-Col'} · {tpl.atsFriendly ? 'ATS' : 'Creative'} · {tpl.tier.toUpperCase()}
                          </div>
                        </div>
                        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">{tpl.category}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {rightMode === 'design' && (
              <div className="no-print rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Font Family ({RESUME_FONTS.length} Fonts)</label>
                    <select
                      value={active.design.fontFamily}
                      onChange={(e) => setActive({ ...active, design: { ...active.design, fontFamily: e.target.value } })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    >
                      {RESUME_FONTS.map((f) => (
                        <option key={f.name} value={f.name}>
                          {f.name} ({f.category})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Page Layout</label>
                    <select
                      value={active.design.layout}
                      onChange={(e) =>
                        setActive({ ...active, design: { ...active.design, layout: e.target.value as 'single-column' | 'two-column' } })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    >
                      <option value="single-column">Single-Column (Classic ATS)</option>
                      <option value="two-column">Two-Column Sidebar</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Heading Size: {active.design.headingSize}pt</label>
                    <input
                      type="range"
                      min={10}
                      max={16}
                      step={0.5}
                      value={active.design.headingSize}
                      onChange={(e) => setActive({ ...active, design: { ...active.design, headingSize: Number(e.target.value) } })}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Body Size: {active.design.bodySize}pt</label>
                    <input
                      type="range"
                      min={8.5}
                      max={12}
                      step={0.5}
                      value={active.design.bodySize}
                      onChange={(e) => setActive({ ...active, design: { ...active.design, bodySize: Number(e.target.value) } })}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Line Spacing: {active.design.lineSpacing}</label>
                    <input
                      type="range"
                      min={1.15}
                      max={1.8}
                      step={0.05}
                      value={active.design.lineSpacing}
                      onChange={(e) => setActive({ ...active, design: { ...active.design, lineSpacing: Number(e.target.value) } })}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Section Gap: {active.design.sectionSpacing}px</label>
                    <input
                      type="range"
                      min={8}
                      max={24}
                      step={1}
                      value={active.design.sectionSpacing}
                      onChange={(e) => setActive({ ...active, design: { ...active.design, sectionSpacing: Number(e.target.value) } })}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">A4 Margins: {active.design.margins}mm</label>
                    <input
                      type="range"
                      min={10}
                      max={26}
                      step={1}
                      value={active.design.margins}
                      onChange={(e) => setActive({ ...active, design: { ...active.design, margins: Number(e.target.value) } })}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Font Weight</label>
                    <select
                      value={active.design.fontWeight}
                      onChange={(e) => setActive({ ...active, design: { ...active.design, fontWeight: e.target.value as '400' | '500' | '600' } })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    >
                      <option value="400">Regular (400)</option>
                      <option value="500">Medium (500)</option>
                      <option value="600">SemiBold (600)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-2">Color Combinations ({COLOR_COMBINATIONS.length} Presets)</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {COLOR_COMBINATIONS.map((combo) => (
                      <button
                        key={combo.id}
                        type="button"
                        onClick={() =>
                          setActive({
                            ...active,
                            design: {
                              ...active.design,
                              headingColor: combo.headingColor,
                              accentColor: combo.accentColor,
                              backgroundColor: combo.backgroundColor,
                            },
                          })
                        }
                        className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 flex items-center gap-2 text-left cursor-pointer"
                      >
                        <span className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: combo.accentColor }} />
                        <span className="text-[11px] font-medium truncate">{combo.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div>
                    <label className="block text-xs font-medium mb-1">Heading Color</label>
                    <input
                      type="color"
                      value={active.design.headingColor}
                      onChange={(e) => setActive({ ...active, design: { ...active.design, headingColor: e.target.value } })}
                      className="w-full h-9 rounded cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Accent Color</label>
                    <input
                      type="color"
                      value={active.design.accentColor}
                      onChange={(e) => setActive({ ...active, design: { ...active.design, accentColor: e.target.value } })}
                      className="w-full h-9 rounded cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Section Style</label>
                    <select
                      value={active.design.sectionStyle}
                      onChange={(e) =>
                        setActive({
                          ...active,
                          design: { ...active.design, sectionStyle: e.target.value as ResumeRecord['design']['sectionStyle'] },
                        })
                      }
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    >
                      <option value="underline">Underline</option>
                      <option value="filled-bar">Filled Accent Bar</option>
                      <option value="boxed">Boxed Header</option>
                      <option value="dotted">Dotted Rule</option>
                      <option value="clean">Clean Minimal</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={active.design.showIcons}
                      onChange={(e) => setActive({ ...active, design: { ...active.design, showIcons: e.target.checked } })}
                    />
                    <span>Show contact icons on header</span>
                  </label>
                  <button
                    onClick={() => setRightMode('preview')}
                    className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Apply &amp; View Preview
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
