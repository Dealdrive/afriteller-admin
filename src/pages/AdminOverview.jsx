import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  adminGetOverview,
  adminGetProviderBalances,
  adminGetAlerts,
} from '@/api/adminApiServices';
import AlertsPanel from '@/components/AlertsPanel';
import {
  Users,
  ArrowLeftRight,
  Wallet,
  PiggyBank,
  HandCoins,
  Receipt,
  Bitcoin,
  CreditCard,
  FileCheck2,
  Gift,
  Link2,
  Send,
  CheckCircle2,
  ArrowUpRight,
  RefreshCw,
  Landmark,
} from 'lucide-react';
import { useAdminAuth } from '@/context/useAdminAuth';
import { formatNaira, formatNumber } from '@/components/AdminUI';
import { toast } from 'react-toastify';

// One tile per product. `perm` decides whether the tile links to its page.
function TotalTile({ icon: Icon, label, value, hint, to, perm, tone, muted, badge }) {
  const { hasPermission } = useAdminAuth();
  const body = (
    <>
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{label}</span>
        <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${tone}`}><Icon size={16} /></span>
      </div>
      <div className={`text-xl font-black mt-2 truncate ${muted ? 'text-slate-400' : 'text-slate-900'}`}>{value}</div>
      <div className="flex items-center gap-2 mt-1 min-h-[18px]">
        {badge && <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase whitespace-nowrap rounded bg-amber-50 text-amber-700 border border-amber-200">{badge}</span>}
        <span className="text-xs text-slate-500 truncate">{hint}</span>
      </div>
    </>
  );
  const cls = 'block bg-white border border-slate-200 rounded-2xl p-4 shadow-sm';
  return to && hasPermission(perm)
    ? <Link to={to} className={`${cls} hover:border-emerald-300 hover:shadow transition`}>{body}</Link>
    : <div className={cls}>{body}</div>;
}

function MonthStat({ label, value }) {
  return (
    <div className="px-4 py-3">
      <div className="text-[11px] text-slate-500">{label}</div>
      <div className="text-sm font-bold text-slate-900 mt-0.5">{value}</div>
    </div>
  );
}

export default function AdminOverview() {
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [providers, setProviders] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [ovRes, provRes, altRes] = await Promise.allSettled([
        adminGetOverview(),
        adminGetProviderBalances(),
        adminGetAlerts({ limit: 200 }),
      ]);

      if (ovRes.status === 'fulfilled' && ovRes.value?.data) {
        setOverview(ovRes.value.data);
      }
      if (provRes.status === 'fulfilled') {
        const pList = Array.isArray(provRes.value?.data) ? provRes.value.data : [];
        setProviders(pList);
      }
      if (altRes.status === 'fulfilled') {
        const aList = Array.isArray(altRes.value?.data) ? altRes.value.data : [];
        setAlerts(aList);
      }
    } catch {
      toast.error('Failed to load overview data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const users = overview?.users || {};
  const revenue = overview?.revenue || {};
  const bills = overview?.bills || {};
  const transfers = overview?.transfers || {};
  const t = overview?.totals || {};
  const compact = (n) => formatNaira(n, { compact: true });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">Platform totals, this month&apos;s activity and what needs attention</p>
        </div>
        <button
          onClick={fetchData}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 transition"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      <AlertsPanel alerts={alerts} onChange={setAlerts} />

      {/* Platform totals (all time) */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900">Platform totals <span className="font-normal text-slate-500">· all time</span></h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <TotalTile icon={Users} tone="bg-emerald-50 text-emerald-600" label="Users" to="/users" perm="users.view"
            value={formatNumber(t.users?.total)} hint={`${formatNumber(t.users?.newToday)} new today · ${formatNumber(t.users?.newThisMonth)} this month`} />
          <TotalTile icon={ArrowLeftRight} tone="bg-blue-50 text-blue-600" label="Transaction volume" to="/transactions" perm="transactions.view"
            value={compact(t.volume?.total)} hint={`${formatNumber(t.volume?.count)} completed transactions`} />
          <TotalTile icon={Wallet} tone="bg-teal-50 text-teal-600" label="Wallet balances" to="/wallets" perm="transactions.view"
            value={compact(t.wallets?.fiatHeld)} hint={`${formatNumber(t.wallets?.funded)} funded wallets`} />
          <TotalTile icon={PiggyBank} tone="bg-emerald-50 text-emerald-600" label="Savings" to="/savings" perm="transactions.view"
            value={compact(t.savings?.held)} hint={`${formatNumber(t.savings?.activeGoals)} active goals · ${formatNumber(t.savings?.savers)} savers`} />
          <TotalTile icon={HandCoins} tone="bg-amber-50 text-amber-600" label="Loans" to="/loans" perm="loans"
            value={compact(t.loans?.disbursed)} hint={`${compact(t.loans?.outstanding)} outstanding · ${formatNumber(t.loans?.pending)} awaiting approval`} />
          <TotalTile icon={Receipt} tone="bg-violet-50 text-violet-600" label="Bills payment" to="/bills" perm="transactions.view"
            value={compact(t.bills?.total)} hint={`${formatNumber(t.bills?.count)} payments`} />
          <TotalTile icon={Bitcoin} tone="bg-orange-50 text-orange-600" label="Crypto held" to="/crypto" perm="transactions.view"
            value={compact(t.crypto?.holdingsNgn)} hint={`${compact(t.crypto?.volume)} traded · ${formatNumber(t.crypto?.holders)} holders`} />
          <TotalTile icon={CreditCard} tone="bg-slate-100 text-slate-400" label="Virtual cards" to="/virtual-cards" perm="transactions.view"
            value="—" muted badge="Not live" hint="Card issuing not launched" />
          <TotalTile icon={FileCheck2} tone="bg-sky-50 text-sky-600" label="Proof of funds" to="/proof-of-funds" perm="transactions.view"
            value={formatNumber(t.proofOfFunds?.total)} hint={`${formatNumber(t.proofOfFunds?.thisMonth)} statements this month`} />
          <TotalTile icon={Gift} tone="bg-pink-50 text-pink-600" label="Referral bonuses" to="/referrals" perm="transactions.view"
            value={compact(t.referrals?.total)} hint={`${formatNumber(t.referrals?.count)} bonuses · ${formatNumber(t.referrals?.referrers)} referrers`} />
          <TotalTile icon={Link2} tone="bg-indigo-50 text-indigo-600" label="Payment links" to="/transactions?type=payment_link_received" perm="transactions.view"
            value={compact(t.paymentLinks?.total)} hint={`${formatNumber(t.paymentLinks?.count)} payments · ${formatNumber(t.paymentLinks?.active)} active links`} />
          <TotalTile icon={Send} tone="bg-amber-50 text-amber-600" label="P2P transfers" to="/transactions?type=internal_transfer_out" perm="transactions.view"
            value={compact(t.transfers?.total)} hint={`${formatNumber(t.transfers?.count)} transfers between users`} />
        </div>
      </section>

      {/* This month */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900">This month</h2>
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 divide-x divide-y xl:divide-y-0 divide-slate-100">
          <MonthStat label="Volume" value={compact(revenue.monthlyVolume)} />
          <MonthStat label="Fees earned" value={compact(revenue.monthlyFees)} />
          <MonthStat label="Transactions" value={formatNumber(revenue.txCount)} />
          <MonthStat label="New users" value={formatNumber(users.newThisMonth)} />
          <MonthStat label="Bills" value={`${compact(bills.monthlyVolume)} · ${formatNumber(bills.monthlyCount)}`} />
          <MonthStat label="P2P transfers" value={`${compact(transfers.monthVolume)} · ${formatNumber(transfers.monthCount)}`} />
          <MonthStat label="KYC pending" value={formatNumber(users.pendingKYC)} />
          <MonthStat label="Suspended accounts" value={formatNumber(users.suspended)} />
        </div>
      </section>

      {/* Provider Settlement Pools & Liquidity */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Landmark className="text-emerald-600" size={20} />
              Payment Gateway & Provider Liquidity
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Real-time settlement balances reported by active upstream providers
            </p>
          </div>
          <button
            onClick={() => navigate('/gateways')}
            className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-1"
          >
            <span>Manage Gateways</span>
            <ArrowUpRight size={14} />
          </button>
        </div>

        {providers.length === 0 ? (
          <div className="text-center py-6 text-slate-400 text-sm">
            No active provider balances reported. Connect your provider API keys.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {providers.map((p, idx) => (
              <div key={idx} className="bg-slate-50 border border-slate-200 p-4 rounded-xl">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-700 capitalize">{p.name || p.provider}</span>
                  <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    !p.ok
                      ? 'bg-slate-100 text-slate-500 border border-slate-300'
                      : p.low
                      ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                      : 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                  }`}>
                    <CheckCircle2 size={10} /> {!p.ok ? 'Unavailable' : p.low ? 'Low' : 'Active'}
                  </span>
                </div>
                <div className="text-xl font-black text-slate-900 font-mono">
                  {!p.ok
                    ? '—'
                    : p.currency === 'USDT' || p.currency === 'USD'
                    ? `$${Number(p.balance).toLocaleString()}`
                    : `₦${Number(p.balance).toLocaleString()}`}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2">
                  <span>Currency: <strong className="text-slate-700 font-mono">{p.currency || 'NGN'}</strong></span>
                  {p.lastSync && (
                    <span className="text-slate-400 text-[10px]">
                      Sync: {new Date(p.lastSync).toLocaleTimeString()}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
