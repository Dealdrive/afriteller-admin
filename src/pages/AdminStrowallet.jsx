import { useState, useEffect } from 'react';
import {
  adminGetStrowalletBalance,
  adminGetStrowalletBanks,
  adminResolveStrowalletAccount,
  adminStrowalletWithdraw,
} from '@/api/adminApiServices';
import { WalletCards, RefreshCw, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import { toast } from 'react-toastify';

export default function AdminStrowallet() {
  const [balance, setBalance] = useState(null);
  const [banks, setBanks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [withdrawData, setWithdrawData] = useState({
    accountNumber: '',
    bankCode: '',
    amount: '',
    narration: '',
  });
  // { accountName, nameEnquiryReference } from resolve-account; required to withdraw.
  const [resolved, setResolved] = useState(null);
  const resolvedName = resolved?.accountName || '';
  const [resolving, setResolving] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [balRes, bankRes] = await Promise.allSettled([
        adminGetStrowalletBalance(),
        adminGetStrowalletBanks(),
      ]);
      if (balRes.status === 'fulfilled' && balRes.value?.data?.balance !== undefined) {
        setBalance(Number(balRes.value.data.balance));
      }
      if (bankRes.status === 'fulfilled' && Array.isArray(bankRes.value?.data)) {
        setBanks(bankRes.value.data);
      }
    } catch {
      toast.error('Failed to load Strowallet balance');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleResolve = async () => {
    if (withdrawData.accountNumber.length !== 10 || !withdrawData.bankCode) return;
    setResolving(true);
    setResolved(null);
    try {
      const res = await adminResolveStrowalletAccount(
        withdrawData.accountNumber,
        withdrawData.bankCode
      );
      setResolved(res.data);
      toast.success('Account name resolved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not resolve this account');
    } finally {
      setResolving(false);
    }
  };

  const handleWithdraw = async (e) => {
    e.preventDefault();
    if (!withdrawData.amount || !resolved?.nameEnquiryReference) return;
    try {
      await adminStrowalletWithdraw({
        bankCode: withdrawData.bankCode,
        accountNumber: withdrawData.accountNumber,
        nameEnquiryReference: resolved.nameEnquiryReference,
        amount: Number(withdrawData.amount),
        narration: withdrawData.narration,
      });
      toast.success('Strowallet payout dispatched');
      setWithdrawData({ accountNumber: '', bankCode: '', amount: '', narration: '' });
      setResolved(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Withdrawal failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
          <WalletCards className="text-emerald-600" size={28} />
          Strowallet Liquidity & Sweeper Vault
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Monitor auto-generated user virtual accounts and initiate liquidity sweep transfers
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Balance Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Strowallet Master Vault
              </span>
              <button
                onClick={fetchData}
                className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg"
              >
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>
            <div className="text-3xl font-black text-slate-900 mb-2">
              {balance === null ? '—' : `₦${balance.toLocaleString()}`}
            </div>
            <div className="inline-flex items-center gap-1 text-xs text-emerald-600 font-semibold bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
              <CheckCircle2 size={12} /> Available for Disbursal
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
            <div>Auto-sweep trigger: ₦10,000,000</div>
            <div>Reserve threshold: ₦1,000,000</div>
          </div>
        </div>

        {/* Sweep / Withdraw Form */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-xl">
          <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Send size={18} className="text-emerald-600" />
            Initiate Direct Bank Settlement Sweep
          </h3>

          <form onSubmit={handleWithdraw} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Destination Bank
                </label>
                <select
                  value={withdrawData.bankCode}
                  onChange={(e) => { setWithdrawData({ ...withdrawData, bankCode: e.target.value }); setResolved(null); }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                  required
                >
                  <option value="">Select bank</option>
                  {banks.map((b) => (
                    <option key={b.bankCode} value={b.bankCode}>{b.bankName}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  10-Digit Account Number
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={10}
                    value={withdrawData.accountNumber}
                    onChange={(e) => { setWithdrawData({ ...withdrawData, accountNumber: e.target.value.replace(/\D/g, '') }); setResolved(null); }}
                    placeholder="0123456789"
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:border-emerald-500 font-mono"
                    required
                  />
                  <button
                    type="button"
                    onClick={handleResolve}
                    disabled={resolving}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 rounded-xl"
                  >
                    {resolving ? '...' : 'Verify'}
                  </button>
                </div>
              </div>
            </div>

            {resolvedName && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-700 font-semibold">
                Account Name: {resolvedName}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Sweep Amount (₦)
                </label>
                <input
                  type="number"
                  value={withdrawData.amount}
                  onChange={(e) => setWithdrawData({ ...withdrawData, amount: e.target.value })}
                  placeholder="e.g. 2000000"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Settlement Narrative
                </label>
                <input
                  type="text"
                  value={withdrawData.narration}
                  onChange={(e) => setWithdrawData({ ...withdrawData, narration: e.target.value })}
                  placeholder="e.g. Liquidity rebalancing to Zenith corporate account"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={!resolved?.nameEnquiryReference}
                className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition shadow-lg shadow-emerald-500/20 flex items-center gap-2"
              >
                <Send size={14} />
                <span>Execute Vault Sweep</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
