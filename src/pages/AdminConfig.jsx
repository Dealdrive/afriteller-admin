import { useState, useEffect } from 'react';
import {
  adminGetConfig,
  adminUpdateBulkConfig,
  adminResetConfigGroup,
} from '@/api/adminApiServices';
import {
  Sliders,
  Save,
  ShieldAlert,
  RotateCcw,
  RefreshCw,
  Percent,
  TrendingUp,
  Shield,
  Layers,
  Zap,
} from 'lucide-react';
import { toast } from 'react-toastify';

// Groups match the `group` field seeded in server/services/configSeeder.js.
// Branding, contact and legal are edited on the App Settings page.
const GROUP_LABELS = {
  platform: { label: 'Platform & Maintenance', icon: Sliders },
  features: { label: 'Feature Switches', icon: Zap },
  trading: { label: 'Crypto Trading & Fees', icon: TrendingUp },
  payments: { label: 'Payment Gateways', icon: Layers },
  deposits: { label: 'Deposits', icon: Percent },
  transfers: { label: 'Transfers & Withdrawals', icon: Percent },
  savings: { label: 'Savings', icon: Percent },
  loans: { label: 'Loans', icon: Percent },
  payment_link: { label: 'Payment Links', icon: Layers },
  rewards: { label: 'Rewards & Referrals', icon: Percent },
  cashback: { label: 'Cashback', icon: Percent },
  vtu: { label: 'Bills & VTU', icon: Zap },
  kyc: { label: 'KYC', icon: Shield },
  fraud: { label: 'Fraud Controls', icon: ShieldAlert },
  security: { label: 'Security & Auth', icon: ShieldAlert },
};
const HIDDEN_GROUPS = new Set(['branding', 'contact', 'legal']);

export default function AdminConfig() {
  const [groupedSettings, setGroupedSettings] = useState({});
  const [activeGroup, setActiveGroup] = useState('platform');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [localValues, setLocalValues] = useState({});

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const res = await adminGetConfig();
      if (res?.status && res.data) {
        const visible = Object.fromEntries(Object.entries(res.data).filter(([g]) => !HIDDEN_GROUPS.has(g)));
        setGroupedSettings(visible);
        setActiveGroup((g) => (visible[g] ? g : Object.keys(visible)[0] || g));
        const map = {};
        Object.values(visible).forEach((arr) => {
          if (Array.isArray(arr)) {
            arr.forEach((item) => {
              map[item.key] = item.value;
            });
          }
        });
        setLocalValues(map);
      }
    } catch {
      toast.error('Failed to load system config');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleChange = (key, val) => {
    setLocalValues((prev) => ({ ...prev, [key]: val }));
  };

  const handleSaveGroup = async (group) => {
    setSaving(true);
    try {
      const currentItems = groupedSettings[group] || [];
      const payload = currentItems.map((item) => ({
        key: item.key,
        value: localValues[item.key] !== undefined ? localValues[item.key] : item.value,
      }));

      await adminUpdateBulkConfig(payload);
      toast.success(`${GROUP_LABELS[group]?.label || group} configuration updated!`);
      fetchConfig();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update system parameters');
    } finally {
      setSaving(false);
    }
  };

  const handleResetGroup = async (group) => {
    if (!window.confirm(`Reset "${group}" settings to system seed defaults?`)) return;
    try {
      await adminResetConfigGroup(group);
      toast.info(`${group} parameters reset to seed defaults`);
      fetchConfig();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset group');
    }
  };

  const currentGroupItems = groupedSettings[activeGroup] || [];
  const availableGroups = Object.keys(groupedSettings);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <Sliders className="text-emerald-600" size={28} />
            System Parameters, Fee Schedules & Limits
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Global financial limits, maintenance switches, trading spreads, and security thresholds
          </p>
        </div>
        <button
          onClick={fetchConfig}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl border border-slate-300 transition cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh Config</span>
        </button>
      </div>

      {/* Group Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {availableGroups.map((grp) => {
          const meta = GROUP_LABELS[grp] || { label: grp.toUpperCase(), icon: Sliders };
          const Icon = meta.icon;
          const isActive = activeGroup === grp;
          return (
            <button
              key={grp}
              onClick={() => setActiveGroup(grp)}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition flex items-center gap-2 cursor-pointer ${
                isActive
                  ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Icon size={14} />
              <span>{meta.label}</span>
            </button>
          );
        })}
      </div>

      {/* Group Items Editor */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 capitalize">
              {GROUP_LABELS[activeGroup]?.label || `${activeGroup} Settings`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Live updates propagate across all background workers and microservices immediately
            </p>
          </div>
          <button
            onClick={() => handleResetGroup(activeGroup)}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition cursor-pointer"
          >
            <RotateCcw size={13} />
            <span>Reset to Defaults</span>
          </button>
        </div>

        {currentGroupItems.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-sm">
            No configurable keys registered under group &quot;{activeGroup}&quot;.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {currentGroupItems.map((item) => {
              const val = localValues[item.key] !== undefined ? localValues[item.key] : item.value;
              const isBoolean = typeof item.value === 'boolean' || item.type === 'boolean';

              return (
                <div key={item.key} className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 font-mono">
                      {item.key}
                    </label>
                    <span className="text-[10px] text-slate-400 uppercase font-semibold">
                      {item.type || typeof item.value}
                    </span>
                  </div>

                  {item.description && (
                    <p className="text-[11px] text-slate-500">{item.description}</p>
                  )}

                  {isBoolean ? (
                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => handleChange(item.key, !val)}
                        className={`px-4 py-1.5 text-xs font-bold rounded-lg border transition ${
                          val
                            ? 'bg-emerald-500/20 text-emerald-600 border-emerald-500/40'
                            : 'bg-slate-100 text-slate-500 border-slate-300'
                        }`}
                      >
                        {val ? 'Enabled (TRUE)' : 'Disabled (FALSE)'}
                      </button>
                    </div>
                  ) : typeof item.value === 'number' || item.type === 'number' ? (
                    <input
                      type="number"
                      value={val ?? 0}
                      onChange={(e) => handleChange(item.key, Number(e.target.value))}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono text-sm focus:outline-none focus:border-emerald-500"
                    />
                  ) : Array.isArray(item.value) ? (
                    <input
                      type="text"
                      value={Array.isArray(val) ? val.join(', ') : val}
                      onChange={(e) => handleChange(item.key, e.target.value.split(',').map((s) => s.trim()))}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono text-xs focus:outline-none focus:border-emerald-500"
                    />
                  ) : (
                    <input
                      type="text"
                      value={val || ''}
                      onChange={(e) => handleChange(item.key, e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-emerald-500"
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="pt-4 border-t border-slate-200 flex justify-end">
          <button
            onClick={() => handleSaveGroup(activeGroup)}
            disabled={saving}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition cursor-pointer"
          >
            <Save size={16} />
            <span>{saving ? 'Applying...' : `Save ${GROUP_LABELS[activeGroup]?.label || activeGroup} Changes`}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
