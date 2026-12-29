import { useState, useEffect } from 'react';
import {
  adminGetFraudHolds,
  adminGetFraudStats,
  adminReleaseFraudHold,
  adminRejectFraudHold,
} from '@/api/adminApiServices';
import { AlertTriangle, CheckCircle2, ShieldAlert, XCircle, RefreshCw } from 'lucide-react';
import { toast } from 'react-toastify';

export default function AdminFraud() {
  const [holds, setHolds] = useState([]);
  const [stats, setStats] = useState({ totalHeld: 0, pendingReview: 0, flaggedToday: 0 });
  const [loading, setLoading] = useState(true);

  const fetchHolds = async () => {
    setLoading(true);
    try {
      const [holdsRes, statsRes] = await Promise.allSettled([
        adminGetFraudHolds(),
        adminGetFraudStats(),
      ]);

      if (holdsRes.status === 'fulfilled') {
        const list = Array.isArray(holdsRes.value?.data) ? holdsRes.value.data : [];
        setHolds(list);
      }
      if (statsRes.status === 'fulfilled' && statsRes.value?.data) {
        setStats(statsRes.value.data);
      }
    } catch {
      toast.error('Failed to load fraud holds');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHolds();
  }, []);

  const handleRelease = async (id) => {
    const note = window.prompt('Audit note for releasing held funds:') || '';
    try {
      await adminReleaseFraudHold(id, note);
      toast.success('Hold released and transaction marked for settlement');
      fetchHolds();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Release failed');
    }
  };

  const handleReject = async (id) => {
    const reason = window.prompt('Reason for rejecting transaction and freezing funds:');
    if (!reason) return;
    try {
      await adminRejectFraudHold(id, reason);
      toast.warn('Transaction rejected & flagged to AML desk');
      fetchHolds();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Rejection failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <ShieldAlert className="text-red-600" size={28} />
            Fraud & Risk Hold Queue
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Automated heuristic flags: velocity anomalies, rapid IP switching, and high-value AML screening
          </p>
        </div>

        <button
          onClick={fetchHolds}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl border border-slate-300 transition cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-xl">
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Active Risk Holds</span>
          <div className="text-xl font-bold text-slate-900 mt-1">
            {holds.length} cases
          </div>
        </div>
        <div className="bg-white border border-slate-200 p-4 rounded-xl">
          <span className="text-[11px] font-semibold text-red-600 uppercase">Total Held Amount</span>
          <div className="text-xl font-bold text-red-600 mt-1">
            ₦{(stats.totalHeld || 0).toLocaleString()}
          </div>
        </div>
        <div className="bg-white border border-slate-200 p-4 rounded-xl">
          <span className="text-[11px] font-semibold text-amber-600 uppercase">Pending Review</span>
          <div className="text-xl font-bold text-amber-700 mt-1">
            {stats.pendingReview || 0}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {holds.length === 0 ? (
          <div className="text-center py-16 bg-white border border-slate-200 rounded-2xl">
            <CheckCircle2 className="mx-auto text-emerald-600 mb-3" size={40} />
            <p className="text-sm text-slate-700 font-semibold">Fraud Queue Clean</p>
            <p className="text-xs text-slate-400 mt-1">No flagged or held transactions awaiting manual review</p>
          </div>
        ) : (
          holds.map((h) => (
            <div
              key={h._id}
              className="bg-white border border-red-500/30 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-1 bg-red-500/20 text-red-600 border border-red-500/40 text-xs font-black rounded-full font-mono">
                    RISK SCORE: {h.riskScore}/100 · {h.riskLevel}
                  </span>
                  <span className="font-bold text-slate-900 text-base">₦{Number(h.amount).toLocaleString()}</span>
                  <span className="text-xs text-slate-500 font-mono">{h.actionLabel}{h.reference ? ` · ${h.reference}` : ''}</span>
                </div>

                <div className="text-xs text-slate-700 font-medium">
                  Customer: <span className="text-slate-900 font-bold">{h.user?.userName || h.user?.email || h.userId}</span>
                </div>

                <div className="text-xs text-red-700 bg-red-50 p-2.5 rounded-xl border border-red-200">
                  🚨 Trigger: {h.flagReason || 'Risk signals matched'}
                </div>
              </div>

              <div className="flex items-center gap-3 flex-shrink-0">
                <button
                  onClick={() => handleRelease(h._id)}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 cursor-pointer"
                >
                  <CheckCircle2 size={14} />
                  <span>Verify & Release</span>
                </button>
                <button
                  onClick={() => handleReject(h._id)}
                  className="px-4 py-2.5 bg-red-500/20 hover:bg-red-500/30 text-red-700 text-xs font-bold rounded-xl border border-red-500/40 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <XCircle size={14} />
                  <span>Reject & Freeze</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
