import { FileCheck2 } from 'lucide-react';
import { adminGetProofOfFunds } from '@/api/adminApiServices';
import {
  PageHeader, StatGrid, StatCard, Toolbar, SearchBox, Table, Pagination, UserCell,
  useAdminList, formatNaira, formatNumber, formatDate,
} from '@/components/AdminUI';

// Every proof-of-funds statement issued to customers, with the balances
// shown on it. Paste a reference from a statement someone sends you to
// confirm it is genuine and see what it said on the day it was issued.
export default function AdminProofOfFunds() {
  const list = useAdminList(adminGetProofOfFunds, {}, 'statements');
  const s = list.stats || {};

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FileCheck2}
        title="Proof of Funds"
        subtitle="Balance statements issued to customers"
        onRefresh={list.refresh}
        loading={list.loading}
      />

      <StatGrid>
        <StatCard label="Statements issued" value={formatNumber(s.total)} tone="emerald" hint="Recorded since this feature was added" />
        <StatCard label="This month" value={formatNumber(s.thisMonth)} />
      </StatGrid>

      <Toolbar>
        <SearchBox value={list.search} onChange={list.setSearch} onSubmit={list.reload} placeholder="Verify a reference (POF-…) or search by name / email" />
      </Toolbar>

      <Table columns={['Reference', 'Customer', 'Wallet', 'Savings', 'Total balance', 'Issued']} count={list.rows.length} loading={list.loading} empty={list.search ? 'No statement with that reference or name. If a customer shows you this reference, it was not issued by Afriteller.' : 'No statements issued yet.'}>
        {list.rows.map((p) => (
          <tr key={p._id} className="hover:bg-slate-50">
            <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">{p.reference}</td>
            <td className="px-4 py-3 max-w-[240px]"><UserCell userId={p.userId} info={{ name: p.fullName, email: p.email }} /></td>
            <td className="px-4 py-3 whitespace-nowrap">{formatNaira(p.walletBalance)}</td>
            <td className="px-4 py-3 whitespace-nowrap">{formatNaira((p.flexibleSavings || 0) + (p.fixedSavings || 0))}</td>
            <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">{formatNaira(p.totalBalance)}</td>
            <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDate(p.createdAt, true)}</td>
          </tr>
        ))}
      </Table>
      <Pagination pagination={list.pagination} onPage={list.goTo} />
    </div>
  );
}
