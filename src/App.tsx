import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Compass,
  FileSearch,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Mic,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { apiFetch, setAuthToken } from './lib/api';
import { PricingPlanConfig, User } from './types';
import { LandingPage } from './components/LandingPage';
import { AuthView } from './components/AuthView';
import { DashboardHome } from './components/DashboardHome';
import { ResumeBuilder } from './components/ResumeBuilder';
import { ATSChecker } from './components/ATSChecker';
import { CareerTools } from './components/CareerTools';
import { CareerAssistant } from './components/CareerAssistant';
import { MockInterview } from './components/MockInterview';
import { JobTracker } from './components/JobTracker';
import { ProfileSettings } from './components/ProfileSettings';
import { AdminDashboard } from './components/AdminDashboard';
import { SharedResumeView } from './components/SharedResumeView';

type ViewMode = 'landing' | 'auth' | 'workspace';
type WorkspaceTab = 'dashboard' | 'builder' | 'ats' | 'tools' | 'assistant' | 'interview' | 'tracker' | 'settings' | 'admin';

export default function App() {
  const [isDark, setIsDark] = useState(false);
  const [view, setView] = useState<ViewMode>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('dashboard');
  const [builderResumeId, setBuilderResumeId] = useState<string | undefined>(undefined);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [signupOtpBanner, setSignupOtpBanner] = useState<string | null>(null);
  const [pricingPlans, setPricingPlans] = useState<PricingPlanConfig[]>([]);
  const [shareToken, setShareToken] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('share');
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const loadPricing = () => {
    apiFetch<PricingPlanConfig[]>('/api/pricing')
      .then(setPricingPlans)
      .catch(() => {});
  };

  useEffect(() => {
    loadPricing();
    apiFetch<{ user: User }>('/api/auth/me')
      .then((res) => {
        setUser(res.user);
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => setAuthChecked(true));
  }, []);

  if (shareToken) {
    return (
      <SharedResumeView
        shareToken={shareToken}
        onExit={() => {
          window.history.replaceState({}, '', '/');
          setShareToken(null);
        }}
      />
    );
  }

  const handleOpenWorkspace = (tab?: string, resumeId?: string) => {
    if (!user) {
      setAuthMode('login');
      setView('auth');
      return;
    }
    if (resumeId) setBuilderResumeId(resumeId);
    if (tab) setActiveTab(tab as WorkspaceTab);
    setView('workspace');
    setMobileNavOpen(false);
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
    setView('landing');
  };

  if (view === 'auth') {
    return (
      <AuthView
        initialMode={authMode}
        onBack={() => setView('landing')}
        onAuthenticated={(authedUser, otpPreview) => {
          setUser(authedUser);
          if (otpPreview) {
            setSignupOtpBanner(otpPreview);
          }
          setActiveTab('dashboard');
          setView('workspace');
        }}
      />
    );
  }

  if (view === 'landing' || !user) {
    return (
      <LandingPage
        isDark={isDark}
        onToggleTheme={() => setIsDark(!isDark)}
        pricingPlans={pricingPlans}
        isAuthenticated={Boolean(user && authChecked)}
        onOpenAuth={(mode) => {
          setAuthMode(mode);
          setView('auth');
        }}
        onOpenWorkspace={(tab) => handleOpenWorkspace(tab)}
      />
    );
  }

  const navItems: { id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'builder', label: 'AI Resume Builder', icon: FileText },
    { id: 'ats', label: 'ATS Score Checker', icon: FileSearch },
    { id: 'tools', label: 'Career Intelligence', icon: Compass },
    { id: 'assistant', label: 'AI Career Assistant', icon: MessageSquare },
    { id: 'interview', label: 'Mock Interview', icon: Mic },
    { id: 'tracker', label: 'Job Tracker', icon: Briefcase },
    { id: 'settings', label: 'Profile & Plans', icon: Settings },
    ...(user.role === 'admin' ? [{ id: 'admin' as WorkspaceTab, label: 'Admin Console', icon: ShieldCheck }] : []),
  ];

  const activeNavLabel = navItems.find((n) => n.id === activeTab)?.label || 'Dashboard';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 sticky top-0 h-screen">
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            onClick={() => setView('landing')}
            className="text-base font-bold tracking-tight bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent cursor-pointer"
          >
            ResuVexa AI
          </button>
          <button
            onClick={() => setView('landing')}
            title="Marketing Home"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-3">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center text-xs font-bold">
                {user.fullName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs font-bold truncate text-slate-900 dark:text-white">{user.fullName}</div>
              <div className="text-[11px] text-slate-500 uppercase">{user.plan} Plan</div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-red-600 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileNavOpen(false)} />
          <div className="relative w-72 max-w-full bg-white dark:bg-slate-900 h-full p-4 flex flex-col justify-between z-10">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
                <span className="font-bold text-blue-600">ResuVexa AI</span>
                <button onClick={() => setMobileNavOpen(false)} className="p-1 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium cursor-pointer ${
                        activeTab === item.id
                          ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              onClick={handleLogout}
              className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print h-16 px-6 border-b border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
              ResuVexa AI <span className="text-slate-400 font-normal mx-1.5">/</span> {activeNavLabel}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => setIsDark(!isDark)}
              aria-label="Toggle theme"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-blue-600 cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setActiveTab('builder')}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              Open Builder
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
          {signupOtpBanner && !user.emailVerified && (
            <div className="no-print mb-5 p-3.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 text-xs text-blue-800 dark:text-blue-200 flex flex-wrap items-center justify-between gap-2">
              <span>
                Your email verification OTP is <strong className="font-mono">{signupOtpBanner}</strong>. Verify anytime in Profile &amp; Plans.
              </span>
              <button
                onClick={() => {
                  setActiveTab('settings');
                  setSignupOtpBanner(null);
                }}
                className="font-semibold underline cursor-pointer"
              >
                Verify Now
              </button>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
            >
              {activeTab === 'dashboard' && (
                <DashboardHome
                  user={user}
                  onNavigate={(tab, resumeId) => handleOpenWorkspace(tab, resumeId)}
                />
              )}
              {activeTab === 'builder' && <ResumeBuilder user={user} initialResumeId={builderResumeId} />}
              {activeTab === 'ats' && <ATSChecker />}
              {activeTab === 'tools' && (
                <CareerTools
                  onResumeCreated={(newId) => {
                    setBuilderResumeId(newId);
                    setActiveTab('builder');
                  }}
                />
              )}
              {activeTab === 'assistant' && <CareerAssistant defaultLanguage={user.language} />}
              {activeTab === 'interview' && <MockInterview />}
              {activeTab === 'tracker' && <JobTracker />}
              {activeTab === 'settings' && (
                <ProfileSettings
                  user={user}
                  pricingPlans={pricingPlans}
                  onUserUpdated={setUser}
                  onAccountDeleted={() => {
                    setAuthToken(null);
                    setUser(null);
                    setView('landing');
                  }}
                />
              )}
              {activeTab === 'admin' && user.role === 'admin' && (
                <AdminDashboard pricingPlans={pricingPlans} onRefreshPricing={loadPricing} />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
