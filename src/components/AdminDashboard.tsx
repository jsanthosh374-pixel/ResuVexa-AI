import React, { useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { PricingPlanConfig } from '../types';

interface AdminOverview {
  stats: {
    totalUsers: number;
    resumesGenerated: number;
    atsAnalyses: number;
    mockInterviews: number;
    paidUsers: number;
  };
  users: {
    id: string;
    fullName: string;
    email: string;
    role: string;
    emailVerified: boolean;
    plan: string;
    createdAt: string;
  }[];
  aiUsage: { feature: string; count: number }[];
  errorLogs: { id: string; route: string; message: string; user_id: string; created_at: string }[];
  feedbackList: { id: string; user_email: string; category: string; message: string; rating: number; status: string; created_at: string }[];
  subscriptions: { id: string; user_id: string; plan: string; billing_cycle: string; status: string; price_usd: number; updated_at: string }[];
}

interface AdminDashboardProps {
  pricingPlans: PricingPlanConfig[];
  onRefreshPricing: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ pricingPlans, onRefreshPricing }) => {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [plansDraft, setPlansDraft] = useState<PricingPlanConfig[]>(pricingPlans);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<AdminOverview>('/api/admin/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    setPlansDraft(pricingPlans);
  }, [pricingPlans]);

  const updateUser = async (id: string, patch: { role?: string; plan?: string }) => {
    await apiFetch(`/api/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    load();
  };

  const updateFeedbackStatus = async (id: string, status: string) => {
    await apiFetch(`/api/admin/feedback/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    load();
  };

  const savePlanConfig = async (plan: PricingPlanConfig) => {
    await apiFetch(`/api/admin/pricing/${plan.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        priceMonthly: Number(plan.priceMonthly),
        priceAnnual: Number(plan.priceAnnual),
        description: plan.description,
      }),
    });
    onRefreshPricing();
    setSavedNotice(`Updated ${plan.name} pricing.`);
    setTimeout(() => setSavedNotice(null), 2500);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin mr-2" />
        <span>Loading admin analytics...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-2xl border border-red-200 bg-red-50 text-xs text-red-700">
        {error || 'Admin access required.'}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Admin Operations Dashboard</h1>
          <p className="text-xs text-slate-500">Role-protected monitoring for users, resumes, ATS audits, pricing, and feedback.</p>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {savedNotice && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300">
          {savedNotice}
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {[
          { label: 'Registered Users', val: data.stats.totalUsers },
          { label: 'Paid Subscribers', val: data.stats.paidUsers },
          { label: 'Resumes Created', val: data.stats.resumesGenerated },
          { label: 'ATS Audits', val: data.stats.atsAnalyses },
          { label: 'Mock Interviews', val: data.stats.mockInterviews },
        ].map((k) => (
          <div key={k.label} className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="text-xs text-slate-500">{k.label}</div>
            <div className="text-2xl font-bold tabular-nums mt-1 text-slate-900 dark:text-white">{k.val}</div>
          </div>
        ))}
      </div>

      {/* Registered Users & Subscription Control */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 overflow-x-auto">
        <h2 className="text-base font-bold mb-4">Registered Users &amp; Subscriptions</h2>
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <th className="py-2.5 px-3">User</th>
              <th className="py-2.5 px-3">Role</th>
              <th className="py-2.5 px-3">Plan</th>
              <th className="py-2.5 px-3">Verified</th>
              <th className="py-2.5 px-3">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.users.map((u) => (
              <tr key={u.id}>
                <td className="py-2.5 px-3">
                  <div className="font-semibold text-slate-900 dark:text-white">{u.fullName}</div>
                  <div className="text-slate-500">{u.email}</div>
                </td>
                <td className="py-2.5 px-3">
                  <select
                    value={u.role}
                    onChange={(e) => updateUser(u.id, { role: e.target.value })}
                    className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="user">user</option>
                    <option value="admin">admin</option>
                  </select>
                </td>
                <td className="py-2.5 px-3">
                  <select
                    value={u.plan}
                    onChange={(e) => updateUser(u.id, { plan: e.target.value })}
                    className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="free">free</option>
                    <option value="pro">pro</option>
                    <option value="premium">premium</option>
                  </select>
                </td>
                <td className="py-2.5 px-3">{u.emailVerified ? 'Yes' : 'Pending'}</td>
                <td className="py-2.5 px-3 tabular-nums text-slate-500">{new Date(u.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Configurable Pricing Plans */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <h2 className="text-base font-bold">Configurable Pricing Plans</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {plansDraft.map((pl, idx) => (
            <div key={pl.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
              <div className="font-bold text-sm">{pl.name}</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-slate-500">Monthly ($)</label>
                  <input
                    type="number"
                    value={pl.priceMonthly}
                    onChange={(e) => {
                      const arr = [...plansDraft];
                      arr[idx] = { ...pl, priceMonthly: Number(e.target.value) };
                      setPlansDraft(arr);
                    }}
                    className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">Annual ($/mo)</label>
                  <input
                    type="number"
                    value={pl.priceAnnual}
                    onChange={(e) => {
                      const arr = [...plansDraft];
                      arr[idx] = { ...pl, priceAnnual: Number(e.target.value) };
                      setPlansDraft(arr);
                    }}
                    className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
              <button
                onClick={() => savePlanConfig(pl)}
                className="w-full py-1.5 rounded-lg bg-blue-600 text-white font-semibold cursor-pointer"
              >
                Save {pl.name} Plan
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Usage Monitoring, Error Monitoring & Feedback */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
          <h2 className="text-base font-bold">AI Usage Monitoring</h2>
          {data.aiUsage.length === 0 ? (
            <p className="text-xs text-slate-500">No AI invocations recorded yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {data.aiUsage.map((row) => (
                <div key={row.feature} className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                  <span className="font-mono">{row.feature}</span>
                  <span className="font-bold tabular-nums">{row.count}</span>
                </div>
              ))}
            </div>
          )}

          <h2 className="text-base font-bold pt-4">Error Monitoring</h2>
          {data.errorLogs.length === 0 ? (
            <p className="text-xs text-slate-500">No server errors logged.</p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto text-xs">
              {data.errorLogs.map((er) => (
                <div key={er.id} className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-300">
                  <div className="font-semibold">{er.route}</div>
                  <div>{er.message}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
          <h2 className="text-base font-bold">Feedback Management</h2>
          {data.feedbackList.length === 0 ? (
            <p className="text-xs text-slate-500">No user feedback yet.</p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto text-xs">
              {data.feedbackList.map((fb) => (
                <div key={fb.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{fb.user_email} · {fb.category}</span>
                    <select
                      value={fb.status}
                      onChange={(e) => updateFeedbackStatus(fb.id, e.target.value)}
                      className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="Open">Open</option>
                      <option value="Reviewed">Reviewed</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{fb.message}</p>
                  <div className="text-slate-400">Rating: {fb.rating}/5</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
