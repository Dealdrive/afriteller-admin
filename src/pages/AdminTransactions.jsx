import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  adminGetTransactions,
  adminUpdateTransactionStatus,
} from '@/api/adminApiServices';
import {
  Search,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ArrowDownLeft,
  ArrowUpRight,
  Zap,
  Eye,
  X,
  CreditCard,
  Layers,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAdminAuth } from '@/context/useAdminAuth';

// Mirrors the server rules in adminTransactionController.updateTransactionStatus.
const OPEN_STATUSES = ['pending', 'processing', 'paid'];
const FAILABLE = ['deposit', 'withdraw_naira', 'bill_payment'];


export default function AdminTransactions() {
  const { hasPermission } = useAdminAuth();
  const canResolve = hasPermission('transactions.resolve');
  // Deep links from the product pages: /transactions?search=<reference>&type=<type>
  const [searchParams] = useSearchParams();
  const [transactions, setTransactions] = useState([]);
  const [stats, setStats] = useState({ totalVolume: 0, totalCount: 0, pendingCount: 0, failedCount: 0 });
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1, limit: 20 });
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState(() => searchParams.get('type') || '');
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [page, setPage] = useState(1);
  const [selectedTx, setSelectedTx] = useState(null);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const res = await adminGetTransactions({
        type: filterType,
        status: filterStatus,
        search,
        page,
        limit: 20,
      });
      if (res?.status) {
        setTransactions(res.data || []);
        if (res.stats) setStats(res.stats);
        if (res.pagination) setPagination(res.pagination);
      }
    } catch {
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [filterType, filterStatus, page]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchTransactions();
  };

  const handleUpdateStatus = async (txId, newStatus) => {
    const note = window.prompt(`Admin note for marking as "${newStatus}":`) || '';
    try {
      const res = await adminUpdateTransactionStatus(txId, newStatus, note);
      if (res?.status) {
        toast.success(`Transaction marked as ${newStatus}`);
        fetchTransactions();
        if (selectedTx && selectedTx._id === txId) {
          setSelectedTx(null);
        }
      } else {
        toast.error(res?.message || 'Failed to update transaction status');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
      case 'successful':
        return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
      case 'pending':
      case 'processing':
        return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
      case 'failed':
      case 'reversed':
        return 'bg-red-500/10 text-red-600 border-red-500/20';
      default:
        return 'bg-slate-100 text-slate-500 border-slate-300';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Transactions Ledger</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time audit log of all fiat deposits, withdrawals, bill payments, and crypto swaps
          </p>
        </div>

        <button
          onClick={fetchTransactions}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl border border-slate-300 transition cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-xl">
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Filtered Volume</span>
          <div className="text-xl font-bold text-slate-900 mt-1">
            ₦{(stats?.totalVolume || 0).toLocaleString()}
          </div>
        </div>
        <div className="bg-white border border-slate-200 p-4 rounded-xl">
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Total Count</span>
          <div className="text-xl font-bold text-slate-900 mt-1">
            {(stats?.totalCount || 0).toLocaleString()} txns
          </div>
        </div>
        <div className="bg-white border border-slate-200 p-4 rounded-xl">
          <span className="text-[11px] font-semibold text-amber-600 uppercase">Pending In Queue</span>
          <div className="text-xl font-bold text-amber-700 mt-1">
            {stats?.pendingCount || 0}
          </div>
        </div>
        <div className="bg-white border border-slate-200 p-4 rounded-xl">
          <span className="text-[11px] font-semibold text-red-600 uppercase">Failed / Reversed</span>
          <div className="text-xl font-bold text-red-600 mt-1">
            {stats?.failedCount || 0}
          </div>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-lg">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={filterType}
            onChange={(e) => { setFilterType(e.target.value); setPage(1); }}
            className="bg-slate-50 border border-slate-200 text-xs rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-emerald-500 font-semibold"
          >
            <option value="">All Types</option>
            <option value="deposit">Deposit</option>
            <option value="withdraw_naira">Naira Withdrawal</option>
            <option value="withdraw_crypto">Crypto Withdrawal</option>
            <option value="bill_payment">Bill Payment / VTU</option>
            <option value="buy">Buy Crypto</option>
            <option value="sell">Sell Crypto</option>
          </select>

          <select
            value={filterStatus}
            onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
            className="bg-slate-50 border border-slate-200 text-xs rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-emerald-500 font-semibold"
          >
            <option value="">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>

        <form onSubmit={handleSearchSubmit} className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ref, user ID, phone..."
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
                <th className="px-6 py-4">Reference & Type</th>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400 text-sm">
                    No transactions found matching criteria.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => {
                  const ref = tx.reference || tx.paystackReference || tx._id;
                  const u = tx.userInfo;
                  const amt = tx.nairaAmount !== undefined ? `₦${Number(tx.nairaAmount).toLocaleString()}` : tx.cryptoAmount ? `${tx.cryptoAmount} ${tx.asset || ''}` : '₦0';

                  return (
                    <tr key={tx._id} className="hover:bg-slate-50 transition">
                      <td className="px-6 py-4">
                        <div className="font-mono font-bold text-slate-900 text-xs">{ref}</div>
                        <div className="text-[11px] text-slate-500 capitalize flex items-center gap-1 mt-0.5">
                          {tx.type?.includes('deposit') ? (
                            <ArrowDownLeft size={12} className="text-emerald-600" />
                          ) : tx.type?.includes('withdraw') ? (
                            <ArrowUpRight size={12} className="text-amber-600" />
                          ) : (
                            <Zap size={12} className="text-blue-600" />
                          )}
                          {tx.type?.replace('_', ' ')}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-900 text-xs">{u?.userName || u?.email || tx.user}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{tx.user}</div>
                      </td>
                      <td className="px-6 py-4 font-mono font-bold text-slate-900">
                        {amt}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${getStatusBadge(tx.status)}`}>
                          {tx.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500">
                        {new Date(tx.createdAt).toLocaleDateString()} {new Date(tx.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedTx(tx)}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition"
                            title="Inspect Details"
                          >
                            <Eye size={14} />
                          </button>
                          {canResolve && OPEN_STATUSES.includes(tx.status) && (
                            <button
                              onClick={() => handleUpdateStatus(tx._id, 'completed')}
                              className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 border border-emerald-500/20 text-xs font-bold rounded-lg transition"
                            >
                              Approve
                            </button>
                          )}
                          {canResolve && OPEN_STATUSES.includes(tx.status) && FAILABLE.includes(tx.type) && (
                            <button
                              onClick={() => handleUpdateStatus(tx._id, 'failed')}
                              className="px-2.5 py-1 bg-red-500/10 hover:bg-red-500/20 text-red-600 border border-red-500/20 text-xs font-bold rounded-lg transition"
                            >
                              Fail
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {pagination.pages > 1 && (
          <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <div>
              Showing page <strong className="text-slate-900">{pagination.page}</strong> of <strong className="text-slate-900">{pagination.pages}</strong> ({pagination.total} total)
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

      {/* Transaction Details Modal */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative max-w-lg w-full bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <CreditCard size={18} className="text-emerald-600" />
                Transaction Detail
              </h3>
              <button
                onClick={() => setSelectedTx(null)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">Reference:</span>
                <span className="font-mono font-bold text-slate-900">{selectedTx.reference || selectedTx.paystackReference || selectedTx._id}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">Customer:</span>
                <span className="font-bold text-slate-900">{selectedTx.userInfo?.userName || selectedTx.userInfo?.email || selectedTx.user}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">Type:</span>
                <span className="capitalize text-emerald-600 font-bold">{selectedTx.type}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">Naira Amount:</span>
                <span className="font-mono font-bold text-slate-900">₦{Number(selectedTx.nairaAmount || 0).toLocaleString()}</span>
              </div>
              {selectedTx.cryptoAmount && (
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-500">Crypto Amount:</span>
                  <span className="font-mono font-bold text-slate-900">{selectedTx.cryptoAmount} {selectedTx.asset}</span>
                </div>
              )}
              {selectedTx.fee !== undefined && (
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-500">Fee Charged:</span>
                  <span className="font-mono text-slate-700">₦{Number(selectedTx.fee).toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between py-1 border-b border-slate-200">
                <span className="text-slate-500">Status:</span>
                <span className={`px-2 py-0.5 rounded font-bold border ${getStatusBadge(selectedTx.status)}`}>{selectedTx.status}</span>
              </div>
              {selectedTx.metadata?.adminResolution?.note && (
                <div className="py-1">
                  <span className="text-slate-500 block mb-1">Admin Audit Trail:</span>
                  <p className="bg-slate-50 p-2 rounded text-slate-700 font-mono text-[11px]">{selectedTx.metadata.adminResolution.note}</p>
                </div>
              )}
            </div>

            {canResolve && OPEN_STATUSES.includes(selectedTx.status) && (
              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  onClick={() => handleUpdateStatus(selectedTx._id, 'completed')}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl"
                >
                  Mark Completed
                </button>
                {FAILABLE.includes(selectedTx.type) && (
                  <button
                    onClick={() => handleUpdateStatus(selectedTx._id, 'failed')}
                    className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl"
                  >
                    {selectedTx.type === 'deposit' ? 'Mark Failed' : 'Fail & Refund'}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
