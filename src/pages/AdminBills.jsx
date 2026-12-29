import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Receipt } from 'lucide-react';
import { adminGetTransactions } from '@/api/adminApiServices';
import { useAdminAuth } from '@/context/useAdminAuth';
import {
  PageHeader, StatGrid, StatCard, Toolbar, SearchBox, Select, Table, Pagination, UserCell, StatusBadge,
  useAdminList, formatNaira, formatNumber, formatDate,
} from '@/components/AdminUI';

// Airtime, data, electricity and cable TV payments. Stuck payments are
// re-checked with the provider automatically; anything still open can be
// completed or failed-and-refunded from the Transactions Ledger.
const SERVICES = [['', 'All services'], ['AIRTIME', 'Airtime'], ['DATA', 'Data'], ['ELECTRICITY', 'Electricity'], ['TV', 'Cable TV']];
const OPEN = ['pending', 'processing', 'paid'];

export default function AdminBills() {
  const { hasPermission } = useAdminAuth();
  const [asset, setAsset] = useState('');
  const [status, setStatus] = useState('');
  const list = useAdminList(adminGetTransactions, { category: 'bills', asset, status }, 'bill payments');
  const s = list.stats || {};

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Receipt}
        title="Bills Payment"
        subtitle="Airtime, data, electricity and cable TV purchases"
        onRefresh={list.refresh}
        loading={list.loading}
      />

      <StatGrid>
        <StatCard label="Volume (current filter)" value={formatNaira(s.totalVolume)} tone="emerald" />
        <StatCard label="Payments" value={formatNumber(s.totalCount)} />
        <StatCard label="Pending" value={formatNumber(s.pendingCount)} tone={s.pendingCount ? 'amber' : 'slate'} hint="Re-checked with the provider automatically" />
        <StatCard label="Failed" value={formatNumber(s.failedCount)} tone={s.failedCount ? 'red' : 'slate'} />
      </StatGrid>

      <Toolbar>
        <SearchBox value={list.search} onChange={list.setSearch} onSubmit={list.reload} placeholder="Search reference, customer email or phone number" />
        <Select label="Service" value={asset} onChange={setAsset} options={SERVICES} />
        <Select label="Status" value={status} onChange={setStatus} options={[['', 'All statuses'], ['completed', 'Completed'], ['processing', 'Processing'], ['pending', 'Pending'], ['failed', 'Failed'], ['refunded', 'Refunded']]} />
      </Toolbar>

      <Table columns={['Customer', 'Service', 'Amount', 'Reference', 'Date', 'Status', '']} count={list.rows.length} loading={list.loading} empty="No bill payments match.">
        {list.rows.map((t) => (
          <tr key={t._id} className="hover:bg-slate-50">
            <td className="px-4 py-3 max-w-[220px]"><UserCell userId={t.user} info={{ name: t.userInfo?.userName, email: t.userInfo?.email }} /></td>
            <td className="px-4 py-3">
              <div className="font-semibold text-slate-900">{t.assetName || t.asset}</div>
              <div className="text-xs text-slate-500 truncate max-w-[220px]">{t.description}</div>
            </td>
            <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">{formatNaira(t.nairaAmount)}</td>
            <td className="px-4 py-3 text-xs font-mono text-slate-500">{t.reference}</td>
            <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDate(t.createdAt, true)}</td>
            <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
            <td className="px-4 py-3 text-right whitespace-nowrap">
              {OPEN.includes(t.status) && hasPermission('transactions.resolve') && (
                <Link to={`/transactions?search=${encodeURIComponent(t.reference)}`} className="text-xs font-semibold text-emerald-700 hover:text-emerald-800">
                  Resolve →
                </Link>
              )}
            </td>
          </tr>
        ))}
      </Table>
      <Pagination pagination={list.pagination} onPage={list.goTo} />
    </div>
  );
}
