import React, { useState } from 'react';
import { Globe, Loader2, Send } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { AppLanguage } from '../types';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface CareerAssistantProps {
  defaultLanguage?: AppLanguage;
}

const QUICK_PROMPTS: Record<AppLanguage, string[]> = {
  en: [
    'Suggest 3 strong roles for my profile and skills to focus on next.',
    'Write 3 truthful resume bullet points for a full-stack web dashboard project.',
    'How should I structure my "Tell me about yourself" answer for interviews?',
  ],
  ta: [
    'என் skills-க்கு ஏற்ற சிறந்த IT வேலை வாய்ப்புகள் என்ன? தமிழில் விளக்குங்கள்.',
    'என் resume-க்கான professional English summary உருவாக்கி, தமிழில் விளக்கவும்.',
    'HR interview-ல் "Tell me about yourself" கேள்விக்கு எப்படி பதில் சொல்லலாம்?',
  ],
};

export const CareerAssistant: React.FC<CareerAssistantProps> = ({ defaultLanguage = 'en' }) => {
  const [language, setLanguage] = useState<AppLanguage>(defaultLanguage);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text:
        defaultLanguage === 'ta'
          ? 'வணக்கம்! நான் ResuVexa AI Career Mentor. உங்கள் resume, skill development, அல்லது interview தயாரிப்பு குறித்து தமிழில் அல்லது ஆங்கிலத்தில் கேளுங்கள்.'
          : 'Hello! I am your ResuVexa AI Career Mentor. Ask about career paths, resume improvements, skill building, or interview prep in English or Tamil.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const nextHistory: ChatMessage[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(nextHistory);
    setInput('');
    setError(null);
    setLoading(true);

    try {
      const res = await apiFetch<{ reply: string }>('/api/ai/career-chat', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          language,
          history: nextHistory.slice(-8),
        }),
      });
      setMessages([...nextHistory, { role: 'assistant', text: res.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach career assistant.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col h-[76vh]">
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">AI Career Assistant</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ask in Tamil or English · Generates professional English resume content on request
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          <Globe className="w-3.5 h-3.5 text-slate-500 ml-2 mr-1" />
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              language === 'en' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLanguage('ta')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              language === 'ta' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            தமிழ் (Tamil)
          </button>
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="px-6 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap gap-2 bg-slate-50/70 dark:bg-slate-950/40">
        {QUICK_PROMPTS[language].map((qp, i) => (
          <button
            key={i}
            type="button"
            onClick={() => sendMessage(qp)}
            className="text-left px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-300 hover:border-blue-500 cursor-pointer"
          >
            {qp}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                m.role === 'user'
                  ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{language === 'ta' ? 'பதில் தயாராகிறது...' : 'Thinking...'}</span>
          </div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="p-4 border-t border-slate-200 dark:border-slate-800 flex gap-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            language === 'ta'
              ? 'தமிழில் அல்லது ஆங்கிலத்தில் உங்கள் கேள்வியை தட்டச்சு செய்யவும்...'
              : 'Ask about career paths, skills, resume tips, or interview prep...'
          }
          className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
};
