import { useState } from 'react';
import { Wallet } from 'lucide-react';
import { adminGetWallets } from '@/api/adminApiServices';
import {
  PageHeader, StatGrid, StatCard, Toolbar, SearchBox, Select, Table, Pagination, UserCell,
  useAdminList, formatNaira, formatNumber, formatDate,
} from '@/components/AdminUI';

// Every customer wallet with its naira balance and crypto holdings.
// Balance changes are made from the customer's profile (Users page).
export default function AdminWallets() {
  const [sort, setSort] = useState('balance');
  const list = useAdminList(adminGetWallets, { sort }, 'wallets');
  const s = list.stats || {};

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Wallet}
        title="Wallets"
        subtitle="Customer naira balances and crypto held on the platform"
        onRefresh={list.refresh}
        loading={list.loading}
      />

      <StatGrid>
        <StatCard label="Naira held in wallets" value={formatNaira(s.fiatHeld)} tone="emerald" />
        <StatCard label="Wallets" value={formatNumber(s.wallets)} hint={`${formatNumber(s.funded)} with a balance`} />
        <StatCard label="Referral balances" value={formatNaira(s.referralHeld)} hint="Legacy wallet referral balance" />
        <StatCard label="Average funded balance" value={formatNaira(s.funded ? s.fiatHeld / s.funded : 0)} />
      </StatGrid>

      <Toolbar>
        <SearchBox value={list.search} onChange={list.setSearch} onSubmit={list.reload} placeholder="Search by name, email or user ID" />
        <Select label="Sort" value={sort} onChange={setSort} options={[['balance', 'Highest balance'], ['newest', 'Newest']]} />
      </Toolbar>

      <Table columns={['Customer', 'Naira balance', 'Crypto held', 'Referral balance', 'Opened']} count={list.rows.length} loading={list.loading} empty="No wallets match.">
        {list.rows.map((w) => (
          <tr key={w.userId} className="hover:bg-slate-50">
            <td className="px-4 py-3 max-w-[260px]"><UserCell userId={w.userId} info={w.userInfo} /></td>
            <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">{formatNaira(w.fiatBalance)}</td>
            <td className="px-4 py-3">
              {w.cryptoAssets.length === 0 ? <span className="text-slate-400">—</span> : (
                <div className="flex flex-wrap gap-1">
                  {w.cryptoAssets.map((a) => (
                    <span key={`${a.currency}-${a.network}`} className="px-2 py-0.5 text-[11px] font-semibold rounded-md bg-slate-100 text-slate-700">
                      {formatNumber(a.balance, 6)} {a.currency} <span className="text-slate-400 uppercase">{a.network}</span>
                    </span>
                  ))}
                </div>
              )}
            </td>
            <td className="px-4 py-3 whitespace-nowrap">{formatNaira(w.referralBalance)}</td>
            <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDate(w.createdAt)}</td>
          </tr>
        ))}
      </Table>
      <Pagination pagination={list.pagination} onPage={list.goTo} />
    </div>
  );
}
