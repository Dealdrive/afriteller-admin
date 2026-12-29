import { useState, useEffect } from 'react';
import {
  adminGetKYCList,
  adminGetKYCById,
  adminApproveKYC,
  adminRejectKYC,
  adminRequestKYCResubmission,
  adminStartKYCReview,
} from '@/api/adminApiServices';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  FileText,
  AlertCircle,
  X,
  ExternalLink,
  RefreshCw,
  Eye,
  Loader2,
} from 'lucide-react';
import { toast } from 'react-toastify';

// Matches the actual KYC status values the backend uses (User/KYC schema
// enum: not_started | submitted | under_review | approved | rejected |
// info_requested). There is no "pending" status on the backend — the
// queue's default/"awaiting action" state is "submitted".
const STATUS_OPTIONS = [
  { value: 'submitted', label: 'Submitted (Awaiting Review)' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'info_requested', label: 'Info Requested' },
];

const STATUS_BADGE = {
  submitted: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
  under_review: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
  approved: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
  rejected: 'bg-red-500/10 text-red-600 border-red-500/20',
  info_requested: 'bg-purple-500/10 text-purple-600 border-purple-500/20',
};

export default function AdminKYC() {
  const [kycList, setKycList] = useState([]);
  const [statusFilter, setStatusFilter] = useState('submitted');
  const [loading, setLoading] = useState(true);

  // Document viewer — the queue endpoint doesn't return images, only
  // getKYCDetail does, so we lazy-fetch the full record per user.
  const [detailUserId, setDetailUserId] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchKYC = async () => {
    setLoading(true);
    try {
      const res = await adminGetKYCList({ status: statusFilter });
      setKycList(res?.data || []);
    } catch {
      toast.error('Failed to load KYC verification requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKYC();
  }, [statusFilter]);

  const openDocuments = async (userId) => {
    setDetailUserId(userId);
    setDetailData(null);
    setDetailLoading(true);
    try {
      const res = await adminGetKYCById(userId);
      if (res?.status) setDetailData(res.data);
    } catch {
      toast.error('Failed to load KYC documents');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleStartReview = async (userId) => {
    try {
      await adminStartKYCReview(userId);
      toast.info('Marked as under review');
      fetchKYC();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update review status');
    }
  };

  // approveKYC takes an optional { note }, not a tier — there's no tier
  // concept anywhere in the KYC/User schema on the backend.
  const handleApprove = async (userId) => {
    if (!window.confirm('Approve this KYC submission?')) return;
    try {
      await adminApproveKYC(userId, {});
      toast.success('KYC approved');
      fetchKYC();
    } catch (err) {
      toast.error(err.response?.data?.message || 'KYC approval failed');
    }
  };

  const handleReject = async (userId) => {
    const reason = window.prompt('Reason for KYC rejection:');
    if (!reason?.trim()) return;
    try {
      await adminRejectKYC(userId, reason.trim());
      toast.success('KYC submission rejected');
      fetchKYC();
    } catch (err) {
      toast.error(err.response?.data?.message || 'KYC rejection failed');
    }
  };

  // requestMoreInfo reads req.body.message — there's no support for
  // specifying which fields need re-upload, so that param is dropped.
  const handleResubmit = async (userId) => {
    const message = window.prompt('Instructions for re-upload:');
    if (!message?.trim()) return;
    try {
      await adminRequestKYCResubmission(userId, message.trim());
      toast.info('Re-upload request sent to customer');
      fetchKYC();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send resubmission request');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <ShieldCheck className="text-emerald-600" size={28} />
            KYC & Identity Compliance Review
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Inspect Government ID documents and approve or reject verification submissions
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 font-semibold"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          <button
            onClick={fetchKYC}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl border border-slate-300 transition cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Grid */}
      {kycList.length === 0 ? (
        <div className="text-center py-16 bg-white border border-slate-200 rounded-2xl">
          <ShieldCheck className="mx-auto text-slate-300 mb-3" size={40} />
          <p className="text-sm text-slate-500">No {statusFilter.replace('_', ' ')} KYC submissions found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {kycList.map((item) => {
            const uid = item.userId;
            const name =
              [item.personalInfo?.firstName, item.personalInfo?.lastName].filter(Boolean).join(' ') ||
              item.user?.userName ||
              `User ${uid}`;
            const email = item.user?.email || 'N/A';
            const idType = item.idDocument?.type || 'Not specified';
            const idNumber = item.idDocument?.number || 'Encrypted / Submitted';

            return (
              <div key={uid} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xl space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{name}</h3>
                    <div className="text-xs text-slate-500 font-mono">{email}</div>
                  </div>
                  <span className={`px-3 py-1 border text-xs font-bold rounded-full capitalize ${STATUS_BADGE[item.status] || 'bg-slate-100 text-slate-500 border-slate-300'}`}>
                    {item.status?.replace('_', ' ')}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl text-xs">
                  <div>
                    <span className="text-slate-500 block mb-0.5">ID Type</span>
                    <span className="text-slate-800 font-bold uppercase">{idType}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block mb-0.5">ID Number</span>
                    <span className="text-slate-800 font-mono font-bold">{idNumber}</span>
                  </div>
                </div>

                {/* Documents are only available via the detail endpoint */}
                <button
                  type="button"
                  onClick={() => openDocuments(uid)}
                  className="w-full h-12 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-center gap-2 text-xs font-semibold text-slate-700 hover:border-emerald-500/50 hover:text-emerald-600 transition cursor-pointer"
                >
                  <FileText size={14} />
                  View Submitted Documents
                  <ExternalLink size={12} />
                </button>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-2 border-t border-slate-200">
                  <button
                    onClick={() => handleApprove(uid)}
                    className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20 cursor-pointer"
                  >
                    <CheckCircle2 size={14} />
                    <span>Approve KYC</span>
                  </button>
                  <button
                    onClick={() => handleStartReview(uid)}
                    className="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
                    title="Mark Under Review"
                  >
                    <Eye size={14} />
                  </button>
                  <button
                    onClick={() => handleResubmit(uid)}
                    className="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-amber-700 text-xs font-bold rounded-xl transition cursor-pointer"
                    title="Request Resubmission"
                  >
                    <AlertCircle size={14} />
                  </button>
                  <button
                    onClick={() => handleReject(uid)}
                    className="px-3 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-600 text-xs font-bold rounded-xl transition cursor-pointer"
                    title="Reject"
                  >
                    <XCircle size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Document Detail Modal */}
      {detailUserId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative max-w-2xl w-full bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Submitted Documents</h3>
              <button
                onClick={() => { setDetailUserId(null); setDetailData(null); }}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              >
                <X size={16} />
              </button>
            </div>

            {detailLoading ? (
              <div className="py-12 flex items-center justify-center text-slate-500 text-sm gap-2">
                <Loader2 size={16} className="animate-spin" /> Loading documents…
              </div>
            ) : !detailData ? (
              <div className="py-12 text-center text-slate-400 text-sm">Failed to load documents.</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Signed links from GET /admin/kyc/:userId — valid for 10 minutes. */}
                {['frontImage', 'backImage', 'selfieImage'].map((field) =>
                  detailData[field] ? (
                    <a
                      key={field}
                      href={detailData[field]}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-xl overflow-hidden border border-slate-200 hover:border-emerald-500/50 transition"
                    >
                      <img src={detailData[field]} alt={field} className="w-full h-40 object-cover" />
                      <div className="px-3 py-2 bg-slate-50 text-[11px] font-semibold text-slate-700 capitalize">
                        {field.replace('Image', ' Image')}
                      </div>
                    </a>
                  ) : null
                )}
                {!detailData.frontImage && !detailData.backImage && !detailData.selfieImage && (
                  <div className="col-span-2 py-8 text-center text-slate-400 text-sm">
                    No document images found on this record.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}