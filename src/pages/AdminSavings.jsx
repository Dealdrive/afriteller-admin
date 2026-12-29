import { useState } from 'react';
import { PiggyBank } from 'lucide-react';
import { adminGetSavings } from '@/api/adminApiServices';
import {
  PageHeader, StatGrid, StatCard, Toolbar, SearchBox, Select, Table, Pagination, UserCell, StatusBadge,
  useAdminList, formatNaira, formatNumber, formatDate,
} from '@/components/AdminUI';

// Savings goals (flexible and fixed). Goals are released to the
// customer's wallet automatically at maturity by the savings job.
export default function AdminSavings() {
  const [status, setStatus] = useState('active');
  const [type, setType] = useState('');
  const list = useAdminList(adminGetSavings, { status, type }, 'savings');
  const s = list.stats || {};

  return (
    <div className="space-y-6">
      <PageHeader
        icon={PiggyBank}
        title="Savings"
        subtitle="Flexible and fixed savings goals across all customers"
        onRefresh={list.refresh}
        loading={list.loading}
      />

      <StatGrid>
        <StatCard label="Held in active goals" value={formatNaira(s.held)} tone="emerald" hint={`${formatNumber(s.savers)} savers`} />
        <StatCard label="Active goals" value={formatNumber(s.activeGoals)} />
        <StatCard label="Flexible / Fixed" value={`${formatNaira(s.flexibleHeld, { compact: true })} / ${formatNaira(s.fixedHeld, { compact: true })}`} />
        <StatCard label="Maturing in 7 days" value={formatNumber(s.maturingSoon)} tone={s.maturingSoon ? 'amber' : 'slate'} />
      </StatGrid>

      <Toolbar>
        <SearchBox value={list.search} onChange={list.setSearch} onSubmit={list.reload} placeholder="Search by customer or goal name" />
        <Select label="Status" value={status} onChange={setStatus} options={[['', 'All statuses'], ['active', 'Active'], ['completed', 'Completed'], ['withdrawn', 'Withdrawn'], ['cancelled', 'Cancelled']]} />
        <Select label="Type" value={type} onChange={setType} options={[['', 'All types'], ['flexible', 'Flexible'], ['fixed', 'Fixed']]} />
      </Toolbar>

      <Table columns={['Customer', 'Goal', 'Saved / Target', 'Rate', 'Ends', 'Status']} count={list.rows.length} loading={list.loading} empty="No savings goals match.">
        {list.rows.map((g) => {
          const pct = g.targetAmount ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
          return (
            <tr key={g._id} className="hover:bg-slate-50">
              <td className="px-4 py-3 max-w-[240px]"><UserCell userId={g.userId} info={g.userInfo} /></td>
              <td className="px-4 py-3">
                <div className="font-semibold text-slate-900">{g.title}</div>
                <div className="text-xs text-slate-500 capitalize">{g.type}{g.category && g.category !== 'general' ? ` · ${g.category}` : ''}</div>
              </td>
              <td className="px-4 py-3 min-w-[180px]">
                <div className="text-sm font-bold text-slate-900">{formatNaira(g.currentAmount)} <span className="font-normal text-slate-400">/ {formatNaira(g.targetAmount)}</span></div>
                <div className="h-1.5 bg-slate-100 rounded-full mt-1.5"><div className="h-1.5 bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} /></div>
              </td>
              <td className="px-4 py-3 whitespace-nowrap">{g.interestRateApplied ? `${g.interestRateApplied}% per year` : '—'}</td>
              <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDate(g.endDate)}</td>
              <td className="px-4 py-3"><StatusBadge status={g.status} /></td>
            </tr>
          );
        })}
      </Table>
      <Pagination pagination={list.pagination} onPage={list.goTo} />
    </div>
  );
}
