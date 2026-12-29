import { useState, useEffect } from 'react';
import {
  adminGetMarketingCampaigns,
  adminGetMarketingStats,
  adminCreateMarketingCampaign,
  adminSendMarketingCampaign,
} from '@/api/adminApiServices';
import { Send, Plus, Users, CheckCircle2, MessageSquare, X } from 'lucide-react';
import { toast } from 'react-toastify';

export default function AdminMarketing() {
  const [campaigns, setCampaigns] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [createModal, setCreateModal] = useState(false);
  const [form, setForm] = useState({
    title: '',
    channel: 'push',
    audience: 'all',
    body: '',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [campRes, statRes] = await Promise.allSettled([
        adminGetMarketingCampaigns(),
        adminGetMarketingStats(),
      ]);
      if (campRes.status === 'fulfilled') {
        const list = campRes.value?.data;
        setCampaigns(Array.isArray(list) ? list : []);
      }
      if (statRes.status === 'fulfilled') {
        const st = statRes.value?.data || null;
        if (st) setStats(st);
      }
    } catch {
      toast.error('Failed to load marketing campaigns');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateAndSend = async (e) => {
    e.preventDefault();
    try {
      const res = await adminCreateMarketingCampaign(form);
      await adminSendMarketingCampaign(res.data._id);
      toast.success('Campaign queued for sending');
      setCreateModal(false);
      setForm({ title: '', channel: 'push', audience: 'all', body: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to dispatch broadcast');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <Send className="text-emerald-600" size={28} />
            Marketing & Push Broadcasts
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Dispatch bulk notifications, feature announcements, and segmented user campaigns
          </p>
        </div>

        <button
          onClick={() => setCreateModal(true)}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition flex items-center gap-2 shadow-lg shadow-emerald-500/20"
        >
          <Plus size={16} />
          <span>New Broadcast</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 p-5 rounded-2xl">
          <span className="text-xs font-semibold text-slate-500 uppercase">Total Messages Sent</span>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {(stats?.totalSent || 0).toLocaleString()}
          </div>
        </div>
        <div className="bg-white border border-slate-200 p-5 rounded-2xl">
          <span className="text-xs font-semibold text-slate-500 uppercase">Delivery Rate</span>
          <div className="text-2xl font-black text-emerald-600 mt-1">
            {stats?.deliveryRate || 0}%
          </div>
        </div>
        <div className="bg-white border border-slate-200 p-5 rounded-2xl">
          <span className="text-xs font-semibold text-slate-500 uppercase">Campaigns</span>
          <div className="text-2xl font-black text-blue-600 mt-1">
            {(stats?.totalCampaigns || 0).toLocaleString()}
          </div>
        </div>
      </div>

      {/* Campaign List */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xl">
        <h3 className="text-base font-bold text-slate-900 mb-4">Recent Broadcast Campaigns</h3>
        <div className="space-y-3">
          {campaigns.map((c) => (
            <div
              key={c._id}
              className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex items-center justify-between gap-4"
            >
              <div>
                <div className="font-bold text-slate-900 text-sm">{c.title}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Channel: <span className="text-slate-700 font-semibold uppercase">{c.channel}</span> • Audience: <span className="text-emerald-600">{c.audience}</span>
                </div>
              </div>
              <div className="text-right">
                <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-xs font-bold rounded-full inline-flex items-center gap-1">
                  <CheckCircle2 size={12} /> {c.status}
                </span>
                <div className="text-[11px] text-slate-500 mt-1">{c.sentCount} Delivered</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create Modal */}
      {createModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Create & Dispatch Broadcast</h3>
              <button onClick={() => setCreateModal(false)} className="text-slate-500 hover:text-slate-900">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateAndSend} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                  Campaign Title
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Instant 0% Fees on All Crypto Swaps!"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                    Channel
                  </label>
                  <select
                    value={form.channel}
                    onChange={(e) => setForm({ ...form, channel: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-emerald-500"
                  >
                    <option value="push">Push + In-App Notification</option>
                    <option value="email">Email Broadcast</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                    Target Audience
                  </label>
                  <select
                    value={form.audience}
                    onChange={(e) => setForm({ ...form, audience: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-emerald-500"
                  >
                    <option value="all">All Registered Users</option>
                    <option value="tier2_and_above">KYC-Verified Users</option>
                    <option value="inactive_30d">Inactive Users (30d+)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                  Message Body
                </label>
                <textarea
                  rows={4}
                  value={form.body}
                  onChange={(e) => setForm({ ...form, body: e.target.value })}
                  placeholder="Write your push notification message body..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setCreateModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-lg shadow-emerald-500/20"
                >
                  <Send size={14} />
                  <span>Send Broadcast</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
