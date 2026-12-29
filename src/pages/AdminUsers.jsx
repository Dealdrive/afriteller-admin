import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  adminGetUsers,
  adminGetUserById,
  adminSuspendUser,
  adminUnsuspendUser,
  adminAdjustUserBalance,
  adminDeleteUser,
} from '@/api/adminApiServices';
import {
  Search,
  UserX,
  UserCheck,
  Shield,
  CreditCard,
  X,
  Eye,
  RefreshCw,
  Trash2,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAdminAuth } from '@/context/useAdminAuth';

export default function AdminUsers() {
  const { hasPermission } = useAdminAuth();
  const canManage = hasPermission('users.manage');
  const canMoney = hasPermission('users.money');
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({ totalUsers: 0, pendingKyc: 0, suspended: 0 });
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1, limit: 20 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [kycStatusFilter, setKycStatusFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  // Detail Modal
  const [detailUser, setDetailUser] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Balance Adjustment Modal
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [adjustData, setAdjustData] = useState({ type: 'credit', amount: '', reason: '' });
  const [adjustLoading, setAdjustLoading] = useState(false);

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState(null); // the user object pending deletion
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await adminGetUsers({
        search,
        kycStatus: kycStatusFilter,
        status: statusFilter,
        page,
        limit: 20,
      });
      if (res?.status) {
        setUsers(res.data || []);
        if (res.stats) setStats(res.stats);
        if (res.pagination) setPagination(res.pagination);
      }
    } catch {
      toast.error('Failed to load user list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [kycStatusFilter, statusFilter, page]);

  // Deep link from dashboard alerts: /users?userId=...
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    const linked = searchParams.get('userId');
    if (linked) loadUserDetail(linked);
  }, [searchParams]);

  const closeDetail = () => {
    setDetailUser(null);
    if (searchParams.get('userId')) setSearchParams({}, { replace: true });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchUsers();
  };

  const handleToggleSuspend = async (user) => {
    const isSuspended = user.suspended;
    try {
      if (isSuspended) {
        await adminUnsuspendUser(user.userId);
        toast.success(`User ${user.userName || user.email} unsuspended`);
      } else {
        const reason = window.prompt('Reason for suspending user:', 'Compliance / Risk Review');
        if (!reason) return;
        await adminSuspendUser(user.userId, reason);
        toast.success(`User ${user.userName || user.email} suspended`);
      }
      fetchUsers();
      if (detailUser?.user?.userId === user.userId) {
        loadUserDetail(user.userId);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const loadUserDetail = async (userId) => {
    setDetailLoading(true);
    try {
      const res = await adminGetUserById(userId);
      if (res?.status && res.data) {
        setDetailUser(res.data);
      }
    } catch (err) {
      toast.error('Failed to load user profile detail');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleAdjustBalance = async (e) => {
    e.preventDefault();
    if (!selectedUser || !adjustData.amount) return;
    setAdjustLoading(true);
    try {
      await adminAdjustUserBalance(selectedUser.userId, {
        type: adjustData.type,
        amount: Number(adjustData.amount),
        reason: adjustData.reason || 'Admin manual balance adjustment',
      });
      toast.success(`Wallet successfully ${adjustData.type}ed!`);
      setAdjustModalOpen(false);
      setAdjustData({ type: 'credit', amount: '', reason: '' });
      fetchUsers();
      if (detailUser?.user?.userId === selectedUser.userId) {
        loadUserDetail(selectedUser.userId);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Balance adjustment failed');
    } finally {
      setAdjustLoading(false);
    }
  };

  // ── Delete flow ────────────────────────────────────────────
  // Opens the confirmation modal instead of firing the delete
  // request immediately.
  const handleDelete = (user) => {
    setDeleteTarget(user);
    setDeleteConfirmText('');
  };

  const closeDeleteModal = () => {
    if (deleteLoading) return; // don't allow closing mid-request
    setDeleteTarget(null);
    setDeleteConfirmText('');
  };

  const expectedConfirmValue = deleteTarget?.userName || deleteTarget?.email || '';
  const isDeleteConfirmed =
    expectedConfirmValue.length > 0 &&
    deleteConfirmText.trim().toLowerCase() === expectedConfirmValue.trim().toLowerCase();

  const confirmDelete = async () => {
    if (!deleteTarget || !isDeleteConfirmed) return;
    setDeleteLoading(true);
    try {
      // adminDeleteUser(userId, confirm) — confirm is sent as { confirm } in the DELETE body.
      await adminDeleteUser(deleteTarget.userId, true);
      toast.success(`User ${deleteTarget.userName || deleteTarget.email} removed`);
      setDeleteTarget(null);
      setDeleteConfirmText('');
      fetchUsers();
      if (detailUser?.user?.userId === deleteTarget.userId) {
        setDetailUser(null);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete user');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Customer Directory</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Search, inspect KYC tiers, adjust balances, and enforce compliance actions
          </p>
        </div>

        <button
          onClick={fetchUsers}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl border border-slate-300 transition cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-xl">
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Total Retail Users</span>
          <div className="text-xl font-bold text-slate-900 mt-1">
            {(stats.totalUsers || 0).toLocaleString()}
          </div>
        </div>
        <div className="bg-white border border-slate-200 p-4 rounded-xl">
          <span className="text-[11px] font-semibold text-amber-600 uppercase">Pending KYC Submissions</span>
          <div className="text-xl font-bold text-amber-700 mt-1">
            {stats.pendingKyc || 0}
          </div>
        </div>
        <div className="bg-white border border-slate-200 p-4 rounded-xl">
          <span className="text-[11px] font-semibold text-red-600 uppercase">Suspended Accounts</span>
          <div className="text-xl font-bold text-red-600 mt-1">
            {stats.suspended || 0}
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-lg">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={kycStatusFilter}
            onChange={(e) => { setKycStatusFilter(e.target.value); setPage(1); }}
            className="bg-slate-50 border border-slate-200 text-xs rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-emerald-500 font-semibold"
          >
            <option value="">All KYC Statuses</option>
            <option value="not_started">Not Started</option>
            <option value="submitted">Submitted</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="bg-slate-50 border border-slate-200 text-xs rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-emerald-500 font-semibold"
          >
            <option value="">All Account Statuses</option>
            <option value="active">Active Only</option>
            <option value="suspended">Suspended Only</option>
          </select>
        </div>

        <form onSubmit={handleSearchSubmit} className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search email, username, UUID..."
            className="bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 w-64"
          />
        </form>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="bg-slate-50 text-xs uppercase font-semibold text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">KYC Tier</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Joined</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-slate-400 text-sm">
                    No users found matching criteria.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.userId} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900 text-xs">{u.userName || 'Unnamed Customer'}</div>
                      <div className="text-[11px] text-slate-500">{u.email}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{u.userId}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                        u.kycStatus === 'approved'
                          ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                          : u.kycStatus === 'submitted'
                          ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                          : 'bg-slate-100 text-slate-500 border border-slate-300'
                      }`}>
                        <Shield size={12} /> {u.kycStatus || 'not_started'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {u.suspended ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-500/10 text-red-600 border border-red-500/20">
                          Suspended
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => loadUserDetail(u.userId)}
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition"
                          title="Inspect Profile"
                        >
                          <Eye size={14} />
                        </button>
                        {canMoney && (
                        <button
                          onClick={() => {
                            setSelectedUser(u);
                            setAdjustModalOpen(true);
                          }}
                          className="p-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 border border-emerald-500/20 rounded-lg transition"
                          title="Adjust Wallet Balance"
                        >
                          <Wallet size={14} />
                        </button>
                        )}
                        {canManage && (
                        <button
                          onClick={() => handleToggleSuspend(u)}
                          className={`p-1.5 rounded-lg border transition ${
                            u.suspended
                              ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20 hover:bg-emerald-500/20'
                              : 'bg-amber-500/10 text-amber-600 border-amber-500/20 hover:bg-amber-500/20'
                          }`}
                          title={u.suspended ? 'Unsuspend' : 'Suspend Account'}
                        >
                          {u.suspended ? <UserCheck size={14} /> : <UserX size={14} />}
                        </button>
                        )}
                        {canMoney && (
                        <button
                          onClick={() => handleDelete(u)}
                          className="p-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-600 border border-red-500/20 rounded-lg transition"
                          title="Delete User"
                        >
                          <Trash2 size={14} />
                        </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <div>
              Page <strong className="text-slate-900">{pagination.page}</strong> of <strong className="text-slate-900">{pagination.pages}</strong> ({pagination.total} users)
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={page >= pagination.pages}
                onClick={() => setPage(page + 1)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* User Detail Profile Modal */}
      {detailUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative max-w-2xl w-full bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {detailUser.user?.userName || detailUser.user?.email}
                </h3>
                <div className="text-xs text-slate-500 font-mono">{detailUser.user?.userId}</div>
              </div>
              <button
                onClick={closeDetail}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              >
                <X size={16} />
              </button>
            </div>

            {/* Wallet balances */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 uppercase font-semibold">Fiat Balance</span>
                <div className="text-lg font-black text-slate-900 font-mono">
                  ₦{(detailUser.wallet?.fiatBalance || 0).toLocaleString()}
                </div>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 uppercase font-semibold">Crypto (USDT)</span>
                <div className="text-lg font-black text-slate-900 font-mono">
                  ${(detailUser.wallet?.cryptoBalance || 0).toLocaleString()}
                </div>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 uppercase font-semibold">Rewards Points</span>
                <div className="text-lg font-black text-emerald-600 font-mono">
                  {(detailUser.rewardState?.rewardBalance || 0).toLocaleString()} pts
                </div>
              </div>
            </div>

            {/* Recent Transactions */}
            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Recent Transactions</h4>
              <div className="bg-slate-50 rounded-xl border border-slate-200 divide-y divide-slate-100 max-h-48 overflow-y-auto">
                {(detailUser.recentTxns || []).length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400">No recent transactions recorded</div>
                ) : (
                  detailUser.recentTxns.map((t) => (
                    <div key={t._id} className="p-2.5 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-slate-900 capitalize">{t.type?.replace('_', ' ')}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{new Date(t.createdAt).toLocaleString()}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-bold text-slate-900">₦{Number(t.nairaAmount || 0).toLocaleString()}</div>
                        <div className="text-[10px] text-emerald-600 font-semibold">{t.status}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Action footer */}
            {canMoney && (
            <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                onClick={() => {
                  setSelectedUser(detailUser.user);
                  setAdjustModalOpen(true);
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl"
              >
                Adjust Balance
              </button>
            </div>
            )}
          </div>
        </div>
      )}

      {/* Adjust Balance Modal */}
      {adjustModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleAdjustBalance} className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Manual Balance Adjustment</h3>
              <button
                type="button"
                onClick={() => setAdjustModalOpen(false)}
                className="p-1 text-slate-500 hover:text-slate-900"
              >
                <X size={16} />
              </button>
            </div>

            <div className="text-xs text-slate-500">
              User: <strong className="text-slate-900">{selectedUser.userName || selectedUser.email}</strong>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAdjustData({ ...adjustData, type: 'credit' })}
                className={`py-2 text-xs font-bold rounded-xl border transition ${
                  adjustData.type === 'credit'
                    ? 'bg-emerald-500/20 text-emerald-600 border-emerald-500/40'
                    : 'bg-slate-50 text-slate-500 border-slate-200'
                }`}
              >
                Credit (+)
              </button>
              <button
                type="button"
                onClick={() => setAdjustData({ ...adjustData, type: 'debit' })}
                className={`py-2 text-xs font-bold rounded-xl border transition ${
                  adjustData.type === 'debit'
                    ? 'bg-red-500/20 text-red-600 border-red-500/40'
                    : 'bg-slate-50 text-slate-500 border-slate-200'
                }`}
              >
                Debit (-)
              </button>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500 block mb-1">Amount (₦)</label>
              <input
                type="number"
                required
                min="1"
                value={adjustData.amount}
                onChange={(e) => setAdjustData({ ...adjustData, amount: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono text-sm focus:outline-none focus:border-emerald-500"
                placeholder="5000"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500 block mb-1">Reason / Reference</label>
              <input
                type="text"
                required
                value={adjustData.reason}
                onChange={(e) => setAdjustData({ ...adjustData, reason: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-emerald-500"
                placeholder="Dispute settlement / refund"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setAdjustModalOpen(false)}
                className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={adjustLoading}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl"
              >
                {adjustLoading ? 'Submitting...' : 'Confirm Adjustment'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-red-500/30 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-start gap-3 pb-3 border-b border-slate-200">
              <div className="p-2 bg-red-500/10 border border-red-500/20 rounded-xl shrink-0">
                <AlertTriangle size={18} className="text-red-600" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Delete this user permanently?</h3>
                <p className="text-xs text-slate-500 mt-1">
                  This will permanently remove{' '}
                  <strong className="text-slate-900">
                    {deleteTarget.userName || deleteTarget.email}
                  </strong>{' '}
                  and cannot be undone. Wallet balances, KYC data, and transaction history tied
                  to this account will no longer be accessible.
                </p>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500 block mb-1.5">
                Type <span className="text-slate-900 font-mono">{expectedConfirmValue}</span> to confirm
              </label>
              <input
                type="text"
                autoFocus
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && isDeleteConfirmed && !deleteLoading) {
                    confirmDelete();
                  }
                }}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs font-mono focus:outline-none focus:border-red-500"
                placeholder={expectedConfirmValue}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deleteLoading}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={!isDeleteConfirmed || deleteLoading}
                className="px-5 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-2"
              >
                <Trash2 size={14} />
                {deleteLoading ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}