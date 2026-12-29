import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, RefreshCw, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { toast } from 'react-toastify';

// Shared building blocks for the admin product pages, so every list
// page has the same header, stat cards, search, table and paging.

// Loads a paginated admin list. `filters` changes reload from page 1;
// search is applied on submit (reload()) so typing doesn't spam the API.
export function useAdminList(fetcher, filters, label) {
  const [rows, setRows] = useState([]);
  const [stats, setStats] = useState(null);
  const [extra, setExtra] = useState({});
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify(filters);

  const load = useCallback(async (p = page) => {
    setLoading(true);
    try {
      const res = await fetcher({ ...filters, search: search.trim(), page: p, limit: 20 });
      const { data, stats: st, pagination: pg, status, ...rest } = res || {};
      setRows(Array.isArray(data) ? data : []);
      setStats(st || null);
      setPagination(pg || null);
      setExtra(rest);
    } catch {
      toast.error(`Failed to load ${label}`);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, search, page]);

  useEffect(() => { setPage(1); load(1); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const goTo = (p) => { setPage(p); load(p); };
  const reload = () => { setPage(1); load(1); };

  return { rows, stats, extra, pagination, loading, search, setSearch, goTo, reload, refresh: () => load(page) };
}

export const formatNaira = (n, { compact = false } = {}) => {
  const v = Number(n) || 0;
  if (compact && Math.abs(v) >= 1e6) {
    return `₦${new Intl.NumberFormat('en-NG', { notation: 'compact', maximumFractionDigits: 1 }).format(v)}`;
  }
  return `₦${v.toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
};

export const formatNumber = (n, digits = 0) =>
  (Number(n) || 0).toLocaleString('en-NG', { maximumFractionDigits: digits });

export const formatDate = (d, withTime = false) =>
  d ? new Date(d).toLocaleString('en-NG', {
    day: 'numeric', month: 'short', year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }) : '—';

export function PageHeader({ icon: Icon, title, subtitle, onRefresh, loading, children }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
          {Icon && <Icon className="text-emerald-600" size={24} />}
          {title}
        </h1>
        {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2">
        {children}
        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 transition"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        )}
      </div>
    </div>
  );
}

export function StatGrid({ children }) {
  return <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{children}</div>;
}

export function StatCard({ label, value, hint, tone = 'slate' }) {
  const tones = {
    slate: 'text-slate-900',
    emerald: 'text-emerald-700',
    amber: 'text-amber-700',
    red: 'text-red-700',
    blue: 'text-blue-700',
  };
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
      <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{label}</div>
      <div className={`text-xl font-black mt-1.5 ${tones[tone] || tones.slate}`}>{value}</div>
      {hint && <div className="text-xs text-slate-500 mt-1">{hint}</div>}
    </div>
  );
}

export function Toolbar({ children }) {
  return <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-sm flex flex-col md:flex-row gap-3 md:items-center">{children}</div>;
}

export function SearchBox({ value, onChange, onSubmit, placeholder }) {
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); onSubmit(); }}
      className="relative flex-1 min-w-[220px]"
    >
      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
      />
    </form>
  );
}

export function Select({ value, onChange, options, label }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-emerald-500"
    >
      {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
    </select>
  );
}

export function Table({ columns, count, loading, empty = 'Nothing to show yet.', children }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
            <tr>{columns.map((c) => <th key={c} className="px-4 py-3 font-semibold whitespace-nowrap">{c}</th>)}</tr>
          </thead>
          <tbody className={`divide-y divide-slate-100 ${loading ? 'opacity-60' : ''}`}>{children}</tbody>
        </table>
      </div>
      {loading && count === 0 && <div className="py-10 text-center text-sm text-slate-400">Loading…</div>}
      {!loading && count === 0 && (
        <div className="py-12 text-center">
          <Inbox className="mx-auto text-slate-300" size={32} />
          <p className="text-sm text-slate-500 mt-2">{empty}</p>
        </div>
      )}
    </div>
  );
}

export function Pagination({ pagination, onPage }) {
  if (!pagination || pagination.pages <= 1) return null;
  const { page, pages, total } = pagination;
  return (
    <div className="flex items-center justify-between text-xs text-slate-500">
      <span>{formatNumber(total)} records · page {page} of {pages}</span>
      <div className="flex gap-2">
        <button disabled={page <= 1} onClick={() => onPage(page - 1)} className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 disabled:opacity-40">
          <ChevronLeft size={14} /> Previous
        </button>
        <button disabled={page >= pages} onClick={() => onPage(page + 1)} className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 disabled:opacity-40">
          Next <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

// Customer name/email linking to their profile on the Users page.
export function UserCell({ userId, info }) {
  return (
    <Link to={`/users?userId=${encodeURIComponent(userId)}`} className="block min-w-0 group">
      <div className="text-sm font-semibold text-slate-900 group-hover:text-emerald-700 truncate">{info?.name || info?.email || 'Unknown user'}</div>
      <div className="text-xs text-slate-500 truncate">{info?.name ? info.email : userId}</div>
    </Link>
  );
}

const STATUS_TONES = {
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  credited: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  processing: 'bg-amber-50 text-amber-700 border-amber-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  withdrawn: 'bg-slate-100 text-slate-600 border-slate-200',
  refunded: 'bg-blue-50 text-blue-700 border-blue-200',
};

export function StatusBadge({ status }) {
  return (
    <span className={`inline-block px-2 py-0.5 text-[11px] font-bold rounded-full border capitalize ${STATUS_TONES[status] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>
      {String(status || '—').replace(/_/g, ' ')}
    </span>
  );
}
