import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, Play, Volume2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { MockInterviewAnswerEval, MockInterviewRecord, ResumeRecord } from '../types';

type InterviewType = 'Resume-Based' | 'Technical' | 'HR' | 'Behavioral' | 'Role-Specific';

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const MockInterview: React.FC = () => {
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [sessions, setSessions] = useState<MockInterviewRecord[]>([]);
  const [activeSession, setActiveSession] = useState<MockInterviewRecord | null>(null);

  const [interviewType, setInterviewType] = useState<InterviewType>('Technical');
  const [targetRole, setTargetRole] = useState('Full-Stack Software Engineer');
  const [resumeId, setResumeId] = useState('');

  const [qIndex, setQIndex] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    setSpeechSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));

    Promise.all([apiFetch<ResumeRecord[]>('/api/resumes'), apiFetch<MockInterviewRecord[]>('/api/mock-interviews')])
      .then(([rList, mList]) => {
        setResumes(rList);
        if (rList[0]) setResumeId(rList[0].id);
        setSessions(mList);
      })
      .catch(() => {});
  }, []);

  const startSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const created = await apiFetch<MockInterviewRecord>('/api/ai/mock-interview/start', {
        method: 'POST',
        body: JSON.stringify({ interviewType, targetRole, resumeId: resumeId || undefined }),
      });
      setSessions((prev) => [created, ...prev]);
      setActiveSession(created);
      setQIndex(0);
      setAnswerText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start mock interview.');
    } finally {
      setLoading(false);
    }
  };

  const speakQuestion = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.98;
    window.speechSynthesis.speak(utter);
  };

  const toggleVoiceInput = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setError('Voice input is unavailable in this browser. Please type your answer below.');
      return;
    }

    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.onresult = (ev) => {
      let transcript = '';
      for (let i = 0; i < ev.results.length; i++) {
        transcript += ev.results[i][0].transcript + ' ';
      }
      setAnswerText(transcript.trim());
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
  };

  const submitAnswer = async () => {
    if (!activeSession || !answerText.trim()) return;
    const currentQ = activeSession.questions[qIndex];
    if (!currentQ) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    }

    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{
        evaluation: MockInterviewAnswerEval;
        evaluations: MockInterviewAnswerEval[];
        overallScore: number;
      }>(`/api/ai/mock-interview/${activeSession.id}/answer`, {
        method: 'POST',
        body: JSON.stringify({
          questionId: currentQ.id,
          question: currentQ.question,
          answer: answerText.trim(),
        }),
      });
      const updated: MockInterviewRecord = {
        ...activeSession,
        evaluations: res.evaluations,
        overallScore: res.overallScore,
      };
      setActiveSession(updated);
      setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setAnswerText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to evaluate answer.');
    } finally {
      setLoading(false);
    }
  };

  const currentQuestion = activeSession?.questions[qIndex];
  const currentEval = activeSession?.evaluations.find((ev) => ev.questionId === currentQuestion?.id);

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Setup & History */}
      <div className="lg:col-span-4 space-y-5">
        <form onSubmit={startSession} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">AI Mock Interview</h1>
          <p className="text-xs text-slate-500">
            Voice or text practice across Resume-Based, Technical, HR, Behavioral, and Role-Specific questions.
          </p>

          <div>
            <label className="block text-xs font-medium mb-1">Interview Mode</label>
            <select
              value={interviewType}
              onChange={(e) => setInterviewType(e.target.value as InterviewType)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              {['Resume-Based', 'Technical', 'HR', 'Behavioral', 'Role-Specific'].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Target Role</label>
            <input
              required
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Context Resume</label>
            <select
              value={resumeId}
              onChange={(e) => setResumeId(e.target.value)}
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
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            <span>Start New Interview</span>
          </button>

          <p className="text-[11px] text-slate-500">
            Note: Automated interview feedback is practice guidance only—not a definitive assessment of communication ability or personality.
          </p>
        </form>

        {sessions.length > 0 && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
            <h2 className="text-xs font-bold uppercase text-slate-500">Past Sessions</h2>
            {sessions.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setActiveSession(s);
                  setQIndex(0);
                }}
                className={`w-full p-2.5 rounded-xl text-left text-xs flex items-center justify-between cursor-pointer ${
                  activeSession?.id === s.id
                    ? 'bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="truncate">
                  <div className="font-semibold text-slate-900 dark:text-white truncate">{s.targetRole}</div>
                  <div className="text-slate-500">{s.interviewType}</div>
                </div>
                <span className="font-mono font-bold tabular-nums text-blue-600">{s.overallScore || 0}%</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Active Interview Stage */}
      <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        {error && (
          <div className="p-3 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {!activeSession || !currentQuestion ? (
          <div className="py-20 text-center text-sm text-slate-500">
            Configure your interview mode on the left and start a 5-question interactive voice/text session.
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs text-blue-600 dark:text-blue-400 font-semibold">
                  {activeSession.interviewType} · Question {qIndex + 1} of {activeSession.questions.length}
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{currentQuestion.focusArea}</h2>
              </div>
              <div className="flex gap-1.5">
                {activeSession.questions.map((q, idx) => {
                  const answered = activeSession.evaluations.some((ev) => ev.questionId === q.id);
                  return (
                    <button
                      key={q.id}
                      onClick={() => {
                        setQIndex(idx);
                        setAnswerText('');
                      }}
                      className={`w-8 h-8 rounded-lg text-xs font-bold tabular-nums cursor-pointer ${
                        qIndex === idx
                          ? 'bg-blue-600 text-white'
                          : answered
                          ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-start justify-between gap-4">
              <p className="text-base font-medium text-slate-900 dark:text-white leading-relaxed">
                {currentQuestion.question}
              </p>
              <button
                type="button"
                onClick={() => speakQuestion(currentQuestion.question)}
                title="Read question aloud"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-blue-600 shrink-0 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Your Answer (Voice or Text)</label>
                {speechSupported ? (
                  <button
                    type="button"
                    onClick={toggleVoiceInput}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      isListening
                        ? 'bg-red-600 text-white'
                        : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    <span>{isListening ? 'Stop Voice Recording' : 'Speak Answer'}</span>
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-400">Voice recognition unavailable in this browser — use text input</span>
                )}
              </div>

              <textarea
                rows={5}
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                placeholder="Type or speak your structured interview response..."
                className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={loading || !answerText.trim()}
                  onClick={submitAnswer}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Submit &amp; Get Practice Feedback</span>
                </button>
              </div>
            </div>

            {currentEval && (
              <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Relevance', val: currentEval.relevance },
                    { label: 'Clarity', val: currentEval.clarity },
                    { label: 'Completeness', val: currentEval.completeness },
                    { label: 'Communication', val: currentEval.communication },
                  ].map((m) => (
                    <div key={m.label} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs">
                      <div className="text-slate-500">{m.label}</div>
                      <div className="text-xl font-bold tabular-nums text-blue-600 dark:text-blue-400 mt-0.5">{m.val}%</div>
                    </div>
                  ))}
                </div>

                <div className="text-xs space-y-2">
                  <h4 className="font-bold text-slate-900 dark:text-white">Suggested Improvements</h4>
                  <ul className="list-disc ml-4 space-y-1 text-slate-700 dark:text-slate-300">
                    {currentEval.suggestedImprovements.map((imp, i) => (
                      <li key={i}>{imp}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-xs">
                  <div className="font-bold text-blue-800 dark:text-blue-300 mb-1">Strong Answer Outline</div>
                  <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{currentEval.idealOutline}</p>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
