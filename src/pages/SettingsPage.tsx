import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Settings, 
  User, 
  ShieldCheck, 
  CreditCard, 
  Check
} from 'lucide-react';
import { useAuth } from '../App';
import { updateProfile, getPlanStatus } from '../lib/api';
import type { PlanStatus } from '../lib/types';
import { useToast } from '../context/ToastContext';
import { storage } from '../lib/storage';
import '../styles/settings.css';

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, refresh } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'profile' | 'compliance' | 'billing'>('profile');

  // Profile Form State - sourced from real user
  const [displayName, setDisplayName] = useState(user?.display_name || '');
  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [email] = useState(user?.email || '');
  const [isSaving, setIsSaving] = useState(false);

  // Plan status
  const [planStatus, setPlanStatus] = useState<PlanStatus | null>(null);
  const [planError, setPlanError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setDisplayName(user.display_name || '');
      setFirstName(user.first_name || '');
      setLastName(user.last_name || '');
    }
  }, [user]);

  useEffect(() => {
    getPlanStatus().then(setPlanStatus).catch((err: unknown) => setPlanError(err instanceof Error ? err.message : 'Could not load plan status.'));
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    try {
      await updateProfile({
        display_name: displayName,
        first_name: firstName,
        last_name: lastName,
      });
      await refresh();
      showToast('Profile information updated successfully.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update profile';
      showToast(msg, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const avatarUrl = user?.avatar_url || storage.get('pinguru_user_avatar') || null;
  const initials = (displayName.slice(0, 2) || 'PG').toUpperCase();

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
          <div className="p-2 rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Settings className="w-5 h-5 text-indigo-400" />
          </div>
          <span>Settings & Workspace</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 mt-1">
          Manage your account profile, compliance anti-spam protections, and subscription plan.
        </p>
      </div>

      {/* Settings Navigation Tabs */}
      <div role="tablist" aria-label="Settings sections" className="bg-white/90 dark:bg-[#121218]/80 border border-slate-200 dark:border-white/10 p-1.5 rounded-2xl flex items-center gap-1.5 overflow-x-auto text-xs no-scrollbar backdrop-blur-md shadow-xs dark:shadow-xl">
        {[
          { id: 'profile', label: 'Workspace & Profile', icon: User },
          { id: 'compliance', label: 'Compliance & Safety', icon: ShieldCheck },
          { id: 'billing', label: 'Plan & Billing', icon: CreditCard },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`min-h-[40px] px-4 py-2 rounded-xl font-semibold transition-all flex items-center gap-2 whitespace-nowrap active:scale-95 shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-600/30 to-violet-600/20 text-indigo-700 dark:text-white border border-indigo-500/40 shadow-xs'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600 dark:text-cyan-400' : 'text-slate-400 dark:text-zinc-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Profile & Workspace */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="bg-white/90 dark:bg-[#121218]/80 border border-slate-200 dark:border-white/10 rounded-2xl p-6 lg:p-8 space-y-6 shadow-xs dark:shadow-xl backdrop-blur-md max-w-2xl">
          <div className="border-b border-slate-200 dark:border-white/5 pb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">Account Information</h2>
            <p className="text-xs text-slate-600 dark:text-zinc-400 mt-0.5">Update your public profile and workspace identity.</p>
          </div>

          {/* Profile Photo Preview Widget */}
          <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-[#09090B]/60 border border-slate-200 dark:border-white/10 rounded-2xl">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-full border border-indigo-500/40 overflow-hidden flex items-center justify-center bg-slate-100 dark:bg-[#121218] shrink-0">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover rounded-full" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-tr from-indigo-600 via-violet-600 to-cyan-500 flex items-center justify-center text-white text-base font-bold uppercase tracking-tight">
                    {initials}
                  </div>
                )}
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white tracking-tight">Profile Photo</h4>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400">Avatar saved on this device only for now.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/settings/profile')}
              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-indigo-600 dark:text-cyan-400 text-xs font-semibold transition-colors cursor-pointer"
            >
              Change Photo
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="settings-display-name" className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                id="settings-display-name" autoComplete="name" value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Alex Rivera"
                className="w-full bg-slate-50 dark:bg-[#09090B] border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-400 focus:bg-white dark:focus:bg-[#09090B] focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 min-h-[42px] transition-all"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                  First Name
                </label>
                <input
                  type="text"
                  id="settings-first-name" autoComplete="given-name" value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#09090B] border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-400 focus:bg-white dark:focus:bg-[#09090B] focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 min-h-[42px] transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                  Last Name
                </label>
                <input
                  type="text"
                  id="settings-last-name" autoComplete="family-name" value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#09090B] border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-400 focus:bg-white dark:focus:bg-[#09090B] focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 min-h-[42px] transition-all"
                />
              </div>
            </div>

            <div>
              <label htmlFor="settings-email" className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                disabled
                id="settings-email" autoComplete="email" value={email}
                className="w-full bg-slate-100 dark:bg-[#09090B]/50 border border-slate-200 dark:border-white/5 rounded-xl px-3.5 py-2.5 text-xs text-slate-500 dark:text-zinc-400 focus:outline-none min-h-[42px] cursor-not-allowed font-mono"
              />
              <span className="text-[10px] text-slate-500 dark:text-zinc-400 mt-1 block">
                Contact support to modify your account primary email.
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-white/5 flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full sm:w-auto min-h-[42px] px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-semibold text-xs rounded-xl shadow-[0_4px_16px_rgba(99,102,241,0.35)] hover:shadow-[0_6px_20px_rgba(99,102,241,0.5)] transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>{isSaving ? 'Saving...' : 'Save Profile Details'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Compliance & Safety — no backend endpoint exists yet, so
          this is an honest explainer, not fake controls that "save". */}
      {activeTab === 'compliance' && (
        <div role="tabpanel" className="bg-white/90 dark:bg-[#121218]/80 border border-slate-200 dark:border-white/10 rounded-2xl p-6 lg:p-8 space-y-5 shadow-xs dark:shadow-xl backdrop-blur-md max-w-2xl">
          <div className="border-b border-slate-200 dark:border-white/5 pb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">Instagram Community &amp; Anti-Spam Compliance</h2>
            <p className="text-sm text-slate-600 dark:text-zinc-400 mt-0.5">
              How PinGuru keeps your account within Meta&apos;s messaging rules.
            </p>
          </div>
          <div className="p-4 bg-amber-500/10 border border-amber-500/40 rounded-2xl text-sm text-amber-800 dark:text-amber-200" role="status">
            Custom blocklists and safety-buffer controls are not available yet — nothing you set here would be saved, so we don&apos;t pretend otherwise. They&apos;re on the roadmap.
          </div>
          <ul className="space-y-3 text-sm text-slate-700 dark:text-zinc-300 list-disc pl-5">
            <li>Automations only reply to user-initiated triggers (DMs, comments, story replies) inside Meta&apos;s 24-hour messaging window.</li>
            <li>Outbound volume is rate-limited server-side to stay within Instagram hourly limits.</li>
            <li>You can pause any rule instantly from the Rules page if a campaign needs to stop.</li>
          </ul>
          <button
            type="button"
            onClick={() => navigate('/rules')}
            className="min-h-[44px] px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold rounded-xl cursor-pointer"
          >
            Review my automation rules
          </button>
        </div>
      )}

      {/* Tab 3: Plan & Billing */}
      {activeTab === 'billing' && (
        <div className="bg-white/90 dark:bg-[#121218]/80 border border-slate-200 dark:border-white/10 rounded-2xl p-6 lg:p-8 space-y-6 shadow-xs dark:shadow-xl backdrop-blur-md max-w-2xl">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/5 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">Subscription & Plan Tier</h2>
              <p className="text-xs text-slate-600 dark:text-zinc-400 mt-0.5">View your active quotas and billing invoice status.</p>
            </div>
            <button
              onClick={() => navigate('/billing')}
              className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-semibold rounded-xl shadow-md transition-all cursor-pointer"
            >
              Manage in Billing
            </button>
          </div>

          {planError && (
            <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-sm text-rose-700 dark:text-rose-300" role="alert">
              Couldn&apos;t load live plan status ({planError}). Showing account details only.
            </div>
          )}
          <div className="p-4 bg-slate-50 dark:bg-[#09090B]/60 rounded-2xl border border-slate-200 dark:border-white/10 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-zinc-400">Active Tier:</span>
              <span className="font-bold text-cyan-700 dark:text-cyan-400 uppercase font-mono">
                {planStatus?.current_plan || user?.plan ? `${planStatus?.current_plan || user?.plan} Plan` : 'Unavailable'}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-zinc-400">DM Quota Limit:</span>
              <span className="font-sans text-slate-900 dark:text-white font-bold">
                {!planStatus && !user?.plan
                  ? '—'
                  : String(planStatus?.current_plan || user?.plan || '').toLowerCase() === 'pro'
                    ? 'Unlimited'
                    : String(planStatus?.current_plan || user?.plan || '').toLowerCase() === 'starter'
                      ? '15,000 / mo'
                      : '500 / mo'}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-zinc-400">Billing Cycle:</span>
              <span className="text-slate-900 dark:text-zinc-200 capitalize font-medium">
                {planStatus ? (planStatus.current_billing_cycle || 'Monthly') : '—'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsPage;
