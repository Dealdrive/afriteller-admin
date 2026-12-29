import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bitcoin, Coins } from 'lucide-react';
import { toast } from 'react-toastify';
import { adminGetCryptoSummary, adminGetTransactions } from '@/api/adminApiServices';
import { useAdminAuth } from '@/context/useAdminAuth';
import {
  PageHeader, StatGrid, StatCard, Toolbar, SearchBox, Select, Table, Pagination, UserCell, StatusBadge,
  useAdminList, formatNaira, formatNumber, formatDate,
} from '@/components/AdminUI';

// Crypto held by customers (valued at the latest stored prices) and every
// crypto transaction: buys, sells, swaps, deposits and withdrawals.
const TYPES = [['', 'All activity'], ['buy', 'Buy'], ['sell', 'Sell'], ['swap', 'Swap'], ['deposit', 'Deposit'], ['withdraw_crypto', 'Withdrawal']];
const TYPE_LABEL = Object.fromEntries(TYPES.slice(1));
const OPEN = ['pending', 'processing', 'paid'];

export default function AdminCrypto() {
  const { hasPermission } = useAdminAuth();
  const [summary, setSummary] = useState(null);
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const list = useAdminList(adminGetTransactions, { category: 'crypto', type, status }, 'crypto transactions');

  const loadSummary = () =>
    adminGetCryptoSummary()
      .then((res) => setSummary(res?.data || null))
      .catch(() => toast.error('Failed to load crypto holdings'));

  useEffect(() => { loadSummary(); }, []);

  const h = summary?.holdings || { coins: [] };
  const v = summary?.volume || {};

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Bitcoin}
        title="Crypto"
        subtitle="Customer holdings and crypto activity"
        onRefresh={() => { loadSummary(); list.refresh(); }}
        loading={list.loading}
      >
        {hasPermission('settings') && (
          <Link to="/crypto-assets" className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-xl border border-emerald-200">
            <Coins size={14} /> Manage coins
          </Link>
        )}
      </PageHeader>

      <StatGrid>
        <StatCard label="Held by customers" value={formatNaira(h.valueNgn)} tone="emerald" hint={`≈ $${formatNumber(h.valueUsd, 2)} · ${formatNumber(h.holders)} holders`} />
        <StatCard label="All-time volume" value={formatNaira(v.allTime?.total)} hint={`${formatNumber(v.allTime?.count)} completed`} />
        <StatCard label="This month" value={formatNaira(v.thisMonth?.total)} hint={`${formatNumber(v.thisMonth?.count)} completed`} />
        <StatCard label="In progress" value={formatNumber(summary?.pending?.count)} tone={summary?.pending?.count ? 'amber' : 'slate'} hint={formatNaira(summary?.pending?.total)} />
      </StatGrid>

      <Table columns={['Coin', 'Held by customers', 'Value (NGN)', 'Value (USD)', 'Holders']} count={h.coins.length} loading={!summary} empty="No customer holds crypto yet.">
        {h.coins.map((c) => (
          <tr key={c.currency}>
            <td className="px-4 py-3"><span className="font-bold text-slate-900">{c.currency}</span> <span className="text-xs text-slate-500">{c.name}</span></td>
            <td className="px-4 py-3 font-mono">{formatNumber(c.amount, 6)}</td>
            <td className="px-4 py-3 font-bold text-slate-900">{c.valueNgn ? formatNaira(c.valueNgn) : <span className="text-slate-400 font-normal">No price</span>}</td>
            <td className="px-4 py-3">{c.valueUsd ? `$${formatNumber(c.valueUsd, 2)}` : '—'}</td>
            <td className="px-4 py-3">{formatNumber(c.holders)}</td>
          </tr>
        ))}
      </Table>

      <h2 className="text-base font-bold text-slate-900 pt-2">Activity</h2>
      <Toolbar>
        <SearchBox value={list.search} onChange={list.setSearch} onSubmit={list.reload} placeholder="Search reference or customer email" />
        <Select label="Type" value={type} onChange={setType} options={TYPES} />
        <Select label="Status" value={status} onChange={setStatus} options={[['', 'All statuses'], ['completed', 'Completed'], ['processing', 'Processing'], ['pending', 'Pending'], ['failed', 'Failed']]} />
      </Toolbar>

      <Table columns={['Customer', 'Activity', 'Amount', 'Value', 'Date', 'Status', '']} count={list.rows.length} loading={list.loading} empty="No crypto activity matches.">
        {list.rows.map((t) => (
          <tr key={t._id} className="hover:bg-slate-50">
            <td className="px-4 py-3 max-w-[220px]"><UserCell userId={t.user} info={{ name: t.userInfo?.userName, email: t.userInfo?.email }} /></td>
            <td className="px-4 py-3">
              <div className="font-semibold text-slate-900">{TYPE_LABEL[t.type] || t.type} {t.asset}</div>
              <div className="text-xs text-slate-500 uppercase">{t.network || ''}</div>
            </td>
            <td className="px-4 py-3 font-mono whitespace-nowrap">{t.cryptoAmount ? `${formatNumber(t.cryptoAmount, 6)} ${t.asset}` : '—'}</td>
            <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">{formatNaira(t.nairaAmount)}</td>
            <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDate(t.createdAt, true)}</td>
            <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
            <td className="px-4 py-3 text-right whitespace-nowrap">
              {OPEN.includes(t.status) && hasPermission('transactions.resolve') && (
                <Link to={`/transactions?search=${encodeURIComponent(t.reference)}`} className="text-xs font-semibold text-emerald-700 hover:text-emerald-800">Review →</Link>
              )}
            </td>
          </tr>
        ))}
      </Table>
      <Pagination pagination={list.pagination} onPage={list.goTo} />
    </div>
  );
}
