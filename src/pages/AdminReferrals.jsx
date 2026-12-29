import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Gift, SlidersHorizontal } from 'lucide-react';
import { adminGetReferrals } from '@/api/adminApiServices';
import { useAdminAuth } from '@/context/useAdminAuth';
import {
  PageHeader, StatGrid, StatCard, Toolbar, SearchBox, Select, Table, Pagination, UserCell, StatusBadge,
  useAdminList, formatNaira, formatNumber, formatDate,
} from '@/components/AdminUI';

// Referral bonuses credited to referrers' reward balances. Bonus amounts
// and rules are set in System Parameters (reward.referral.*).
const TYPE_LABEL = { referral_signup: 'Friend joined', referral_first_trade: "Friend's first trade" };

export default function AdminReferrals() {
  const { hasPermission } = useAdminAuth();
  const [type, setType] = useState('');
  const list = useAdminList(adminGetReferrals, { type }, 'referral bonuses');
  const s = list.stats || {};
  const top = list.extra.topReferrers || [];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Gift}
        title="Referral Bonuses"
        subtitle="Bonuses paid to customers for inviting friends"
        onRefresh={list.refresh}
        loading={list.loading}
      >
        {hasPermission('settings') && (
          <Link to="/config" className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-xl border border-emerald-200">
            <SlidersHorizontal size={14} /> Bonus settings
          </Link>
        )}
      </PageHeader>

      <StatGrid>
        <StatCard label="Total bonuses paid" value={formatNaira(s.total)} tone="emerald" hint={`${formatNumber(s.count)} bonuses`} />
        <StatCard label="Friends referred" value={formatNumber(s.signups)} />
        <StatCard label="Referrers" value={formatNumber(s.referrers)} />
        <StatCard label="Rewards not yet withdrawn" value={formatNaira(s.unwithdrawnRewards)} hint="All reward types, across customers" />
      </StatGrid>

      {top.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 mb-3">Top referrers</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {top.map((r, i) => (
              <div key={r.userId} className="flex items-center gap-3 min-w-0">
                <span className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold flex items-center justify-center flex-shrink-0">{i + 1}</span>
                <div className="min-w-0">
                  <UserCell userId={r.userId} info={r.userInfo} />
                  <div className="text-xs text-slate-500">{formatNumber(r.referrals)} friends · {formatNaira(r.earned)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Toolbar>
        <SearchBox value={list.search} onChange={list.setSearch} onSubmit={list.reload} placeholder="Search referrer (name, email) or referred friend" />
        <Select label="Bonus type" value={type} onChange={setType} options={[['', 'All bonuses'], ['referral_signup', 'Friend joined'], ['referral_first_trade', "Friend's first trade"]]} />
      </Toolbar>

      <Table columns={['Referrer', 'Referred friend', 'Bonus for', 'Amount', 'Date', 'Status']} count={list.rows.length} loading={list.loading} empty="No referral bonuses yet.">
        {list.rows.map((r) => (
          <tr key={r._id} className="hover:bg-slate-50">
            <td className="px-4 py-3 max-w-[240px]"><UserCell userId={r.userId} info={r.userInfo} /></td>
            <td className="px-4 py-3 text-slate-800">{r.refereeName || '—'}</td>
            <td className="px-4 py-3 text-slate-600">{TYPE_LABEL[r.type] || r.type}</td>
            <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">{formatNaira(r.amount)}</td>
            <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDate(r.createdAt, true)}</td>
            <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
          </tr>
        ))}
      </Table>
      <Pagination pagination={list.pagination} onPage={list.goTo} />
    </div>
  );
}
