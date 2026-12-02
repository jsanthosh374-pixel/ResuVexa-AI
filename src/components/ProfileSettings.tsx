import React, { useEffect, useState } from 'react';
import { Check, KeyRound, Loader2, MailCheck, Plus, Save, ShieldCheck, Trash2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { AppLanguage, PlanTier, PricingPlanConfig, User, UserProfile } from '../types';

interface ProfileSettingsProps {
  user: User;
  pricingPlans: PricingPlanConfig[];
  onUserUpdated: (user: User) => void;
  onAccountDeleted: () => void;
}

export const ProfileSettings: React.FC<ProfileSettingsProps> = ({
  user,
  pricingPlans,
  onUserUpdated,
  onAccountDeleted,
}) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl);
  const [language, setLanguage] = useState<AppLanguage>(user.language);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [otpPreview, setOtpPreview] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState('');

  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');
  const [fbCategory, setFbCategory] = useState('Resume Builder');
  const [fbMessage, setFbMessage] = useState('');
  const [fbRating, setFbRating] = useState(5);

  const [adminPasscode, setAdminPasscode] = useState('');
  const [adminStatus, setAdminStatus] = useState<{ hasAdmin: boolean; passcodeConfigured: boolean } | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiFetch<UserProfile>('/api/profile'),
      apiFetch<{ hasAdmin: boolean; passcodeConfigured: boolean }>('/api/auth/admin-status'),
    ])
      .then(([p, aStatus]) => {
        setProfile(p);
        setAdminStatus(aStatus);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await apiFetch<{ ok: boolean; completionPct: number }>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...profile,
          fullName,
          phone,
          avatarUrl,
          language,
        }),
      });
      setProfile({ ...profile, completionPct: res.completionPct });
      onUserUpdated({ ...user, fullName, phone, avatarUrl, language });
      setMessage(`Master profile saved (${res.completionPct}% complete).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setMessage('Password updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to change password.');
    }
  };

  const handleSendVerificationOtp = async () => {
    setError(null);
    try {
      const res = await apiFetch<{ otpPreview?: string; message: string }>('/api/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ email: user.email, purpose: 'verify_email' }),
      });
      setOtpPreview(res.otpPreview || null);
      setMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send verification code.');
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ email: user.email, code: otpInput }),
      });
      onUserUpdated({ ...user, emailVerified: true });
      setOtpPreview(null);
      setOtpInput('');
      setMessage('Email address verified.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid OTP.');
    }
  };

  const handlePlanChange = async (plan: PlanTier) => {
    setError(null);
    setMessage(null);
    try {
      await apiFetch('/api/subscriptions/checkout', {
        method: 'POST',
        body: JSON.stringify({ plan, billingCycle }),
      });
      onUserUpdated({ ...user, plan });
      setMessage(`Subscription updated to ${plan.toUpperCase()} (${billingCycle}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update subscription.');
    }
  };

  const handleFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/api/feedback', {
        method: 'POST',
        body: JSON.stringify({ category: fbCategory, message: fbMessage, rating: fbRating }),
      });
      setFbMessage('');
      setMessage('Thank you! Your feedback has been logged for administrators.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send feedback.');
    }
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/api/auth/claim-admin', {
        method: 'POST',
        body: JSON.stringify({ passcode: adminPasscode }),
      });
      onUserUpdated({ ...user, role: 'admin' });
      setAdminPasscode('');
      setMessage('Admin role activated for your account.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid admin passcode.');
    }
  };

  const handleDeleteAccount = async () => {
    setError(null);
    try {
      await apiFetch('/api/account', { method: 'DELETE' });
      onAccountDeleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete account.');
    }
  };

  if (loading || !profile) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin mr-2" />
        <span>Loading profile &amp; settings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {message && (
        <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 text-xs text-emerald-700 dark:text-emerald-300">
          {message}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* One Master Profile */}
      <form onSubmit={handleSaveProfile} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">Master Career Profile</h1>
            <p className="text-xs text-slate-500">
              One master profile auto-populates new tailored resumes across roles ({profile.completionPct}% complete).
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-semibold cursor-pointer"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save Master Profile</span>
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Full Name</label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Professional Headline</label>
            <input value={profile.headline} onChange={(e) => setProfile({ ...profile, headline: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Location</label>
            <input value={profile.location} onChange={(e) => setProfile({ ...profile, location: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">LinkedIn</label>
            <input value={profile.linkedin} onChange={(e) => setProfile({ ...profile, linkedin: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">GitHub</label>
            <input value={profile.github} onChange={(e) => setProfile({ ...profile, github: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Portfolio URL</label>
            <input value={profile.portfolio} onChange={(e) => setProfile({ ...profile, portfolio: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Preferred Assistant Language</label>
            <select value={language} onChange={(e) => setLanguage(e.target.value as AppLanguage)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm">
              <option value="en">English</option>
              <option value="ta">தமிழ் (Tamil)</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1">Profile Picture URL (optional)</label>
            <input value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1">Master Summary</label>
            <textarea rows={3} value={profile.summary} onChange={(e) => setProfile({ ...profile, summary: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Technical Skills (comma-separated)</label>
            <input
              value={profile.technicalSkills.join(', ')}
              onChange={(e) =>
                setProfile({ ...profile, technicalSkills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Soft Skills (comma-separated)</label>
            <input
              value={profile.softSkills.join(', ')}
              onChange={(e) =>
                setProfile({ ...profile, softSkills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
          </div>
        </div>

        {/* Master Education & Experience quick editor */}
        <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">Education ({profile.education.length})</span>
              <button
                type="button"
                onClick={() =>
                  setProfile({
                    ...profile,
                    education: [
                      ...profile.education,
                      { id: `edu-${Date.now()}`, institution: '', degree: '', field: '', startDate: '', endDate: '', grade: '', location: '' },
                    ],
                  })
                }
                className="text-xs text-blue-600 font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            {profile.education.map((ed, idx) => (
              <div key={ed.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-1.5 text-xs">
                <input
                  placeholder="Degree"
                  value={ed.degree}
                  onChange={(e) => {
                    const arr = [...profile.education];
                    arr[idx] = { ...ed, degree: e.target.value };
                    setProfile({ ...profile, education: arr });
                  }}
                  className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <input
                  placeholder="Institution"
                  value={ed.institution}
                  onChange={(e) => {
                    const arr = [...profile.education];
                    arr[idx] = { ...ed, institution: e.target.value };
                    setProfile({ ...profile, education: arr });
                  }}
                  className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">Experience ({profile.experience.length})</span>
              <button
                type="button"
                onClick={() =>
                  setProfile({
                    ...profile,
                    experience: [
                      ...profile.experience,
                      { id: `exp-${Date.now()}`, company: '', role: '', location: '', startDate: '', endDate: '', current: false, bullets: [''] },
                    ],
                  })
                }
                className="text-xs text-blue-600 font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            {profile.experience.map((ex, idx) => (
              <div key={ex.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-1.5 text-xs">
                <input
                  placeholder="Role"
                  value={ex.role}
                  onChange={(e) => {
                    const arr = [...profile.experience];
                    arr[idx] = { ...ex, role: e.target.value };
                    setProfile({ ...profile, experience: arr });
                  }}
                  className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <input
                  placeholder="Company"
                  value={ex.company}
                  onChange={(e) => {
                    const arr = [...profile.experience];
                    arr[idx] = { ...ex, company: e.target.value };
                    setProfile({ ...profile, experience: arr });
                  }}
                  className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            ))}
          </div>
        </div>
      </form>

      {/* Subscription & Plans */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Subscription &amp; Plan Management</h2>
            <p className="text-xs text-slate-500">Current plan: <strong className="uppercase text-blue-600">{user.plan}</strong></p>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${billingCycle === 'monthly' ? 'bg-white dark:bg-slate-900 shadow-sm' : ''}`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('annual')}
              className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${billingCycle === 'annual' ? 'bg-white dark:bg-slate-900 shadow-sm' : ''}`}
            >
              Annual
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {pricingPlans.map((p) => {
            const isCurrent = user.plan === p.id;
            const price = billingCycle === 'annual' ? p.priceAnnual : p.priceMonthly;
            return (
              <div
                key={p.id}
                className={`p-5 rounded-xl border flex flex-col justify-between ${
                  isCurrent ? 'border-blue-600 bg-blue-50/30 dark:bg-blue-950/20' : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <strong className="text-sm">{p.name}</strong>
                    <span className="text-lg font-bold tabular-nums">${price}/mo</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{p.description}</p>
                  <ul className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {p.features.map((f, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-blue-600 mt-0.5 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => handlePlanChange(p.id)}
                  className={`mt-4 w-full py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                    isCurrent
                      ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-default'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  {isCurrent ? 'Current Plan' : `Activate ${p.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Security, Email Verification, Feedback & Admin Access */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Account Security</h2>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs flex items-center justify-between">
            <div>
              <div className="font-semibold">{user.email}</div>
              <div className={user.emailVerified ? 'text-emerald-600' : 'text-amber-600'}>
                {user.emailVerified ? 'Email verified' : 'Email verification pending'}
              </div>
            </div>
            {!user.emailVerified && (
              <button
                type="button"
                onClick={handleSendVerificationOtp}
                className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold cursor-pointer"
              >
                Send OTP
              </button>
            )}
          </div>

          {otpPreview && (
            <form onSubmit={handleVerifyOtp} className="p-3 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/30 space-y-2 text-xs">
              <div>Preview OTP: <strong className="font-mono">{otpPreview}</strong></div>
              <div className="flex gap-2">
                <input
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder="Enter 6-digit OTP"
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <button type="submit" className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold inline-flex items-center gap-1 cursor-pointer">
                  <MailCheck className="w-3.5 h-3.5" /> Verify
                </button>
              </div>
            </form>
          )}

          <form onSubmit={handleChangePassword} className="space-y-3">
            <div className="text-xs font-semibold">Change Password</div>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (8+ chars)"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
            <button type="submit" className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
              <KeyRound className="w-3.5 h-3.5" /> Update Password
            </button>
          </form>

          {user.role !== 'admin' && (
            <form onSubmit={handleClaimAdmin} className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="text-xs font-semibold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span>{adminStatus?.passcodeConfigured ? 'Activate Administrator Access' : 'First-Run Admin Setup (Choose Passcode)'}</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="password"
                  required
                  minLength={6}
                  value={adminPasscode}
                  onChange={(e) => setAdminPasscode(e.target.value)}
                  placeholder={adminStatus?.passcodeConfigured ? 'Enter admin passcode' : 'Set initial admin passcode (6+ chars)'}
                  className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                />
                <button type="submit" className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold cursor-pointer">
                  Activate
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="space-y-6">
          <form onSubmit={handleFeedback} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Submit Platform Feedback</h2>
            <div className="grid grid-cols-2 gap-3">
              <select value={fbCategory} onChange={(e) => setFbCategory(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs">
                <option>Resume Builder</option>
                <option>ATS Checker</option>
                <option>Career Assistant</option>
                <option>Mock Interview</option>
              </select>
              <select value={fbRating} onChange={(e) => setFbRating(Number(e.target.value))} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs">
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    Rating: {r} / 5
                  </option>
                ))}
              </select>
            </div>
            <textarea
              required
              rows={3}
              value={fbMessage}
              onChange={(e) => setFbMessage(e.target.value)}
              placeholder="Share suggestions or report an issue..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold cursor-pointer">
              Send Feedback
            </button>
          </form>

          <div className="rounded-2xl border border-red-200 dark:border-red-900/60 bg-white dark:bg-slate-900 p-6 space-y-3">
            <h2 className="text-base font-bold text-red-700 dark:text-red-400">Delete Account</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Permanently deletes your profile, saved resumes, ATS reports, mock interviews, and job application history.
            </p>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete My Account</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
