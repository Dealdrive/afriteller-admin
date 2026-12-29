import { useState, useEffect } from 'react';
import { adminGetAuditLogs, adminGetAuditSummary } from '@/api/adminApiServices';
import { History, Shield, Terminal, RefreshCw, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { toast } from 'react-toastify';

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [methodFilter, setMethodFilter] = useState('');
  const [errorOnly, setErrorOnly] = useState(false);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const [logsRes, sumRes] = await Promise.allSettled([
        adminGetAuditLogs({
          page,
          limit: 30,
          method: methodFilter,
          errorOnly: errorOnly ? 'true' : '',
        }),
        adminGetAuditSummary(),
      ]);

      if (logsRes.status === 'fulfilled' && logsRes.value) {
        setLogs(Array.isArray(logsRes.value.data) ? logsRes.value.data : []);
        if (logsRes.value.pagination) setPagination(logsRes.value.pagination);
      }
      if (sumRes.status === 'fulfilled' && sumRes.value?.data) {
        setSummary(sumRes.value.data);
      }
    } catch {
      toast.error('Failed to load audit trail');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page, methodFilter, errorOnly]);

  const getStatusColor = (code) => {
    if (!code) return 'text-slate-500 bg-slate-100';
    if (code >= 200 && code < 300) return 'text-emerald-600 bg-emerald-500/10 border border-emerald-500/20';
    if (code >= 400 && code < 500) return 'text-amber-600 bg-amber-500/10 border border-amber-500/20';
    return 'text-red-600 bg-red-500/10 border border-red-500/20';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <History className="text-emerald-600" size={28} />
            System & API Audit Logs
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Immutable log of all HTTP requests, administrative actions, response codes, and errors
          </p>
        </div>

        <button
          onClick={fetchLogs}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl border border-slate-300 transition cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh Logs</span>
        </button>
      </div>

      {/* Summary KPI Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 p-4 rounded-xl">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">24h Total Requests</span>
            <div className="text-xl font-bold text-slate-900 mt-1">
              {(summary?.last24h || 0).toLocaleString()}
            </div>
          </div>
          <div className="bg-white border border-slate-200 p-4 rounded-xl">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Avg Response Latency</span>
            <div className="text-xl font-bold text-emerald-600 mt-1 font-mono">
              {Math.round(summary?.avgDurationMs || 0)} ms
            </div>
          </div>
          <div className="bg-white border border-slate-200 p-4 rounded-xl">
            <span className="text-[11px] font-semibold text-red-600 uppercase">24h Error Responses</span>
            <div className="text-xl font-bold text-red-600 mt-1">
              {(summary?.errors24h || 0).toLocaleString()}
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 bg-white border border-slate-200 p-3 rounded-2xl">
        <select
          value={methodFilter}
          onChange={(e) => { setMethodFilter(e.target.value); setPage(1); }}
          className="bg-slate-50 border border-slate-200 text-xs rounded-xl px-3 py-2 text-slate-800 font-semibold focus:outline-none focus:border-emerald-500"
        >
          <option value="">All HTTP Methods</option>
          <option value="GET">GET</option>
          <option value="POST">POST</option>
          <option value="PATCH">PATCH</option>
          <option value="DELETE">DELETE</option>
        </select>

        <button
          onClick={() => { setErrorOnly(!errorOnly); setPage(1); }}
          className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            errorOnly
              ? 'bg-red-500/20 text-red-600 border border-red-500/40'
              : 'bg-slate-50 text-slate-500 border border-slate-200'
          }`}
        >
          <AlertTriangle size={13} />
          <span>Errors Only (4xx / 5xx)</span>
        </button>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="bg-slate-50 text-xs uppercase font-semibold text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4">Timestamp</th>
                <th className="px-6 py-4">Method & Route</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Latency</th>
                <th className="px-6 py-4">User / Actor</th>
                <th className="px-6 py-4 text-right">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-xs">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400 font-sans text-sm">
                    No audit records matching query
                  </td>
                </tr>
              ) : (
                logs.map((l) => (
                  <tr key={l._id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4 text-slate-500 font-mono text-[11px]">
                      {new Date(l.createdAt).toLocaleTimeString()}
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-900">
                      <span className="px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-emerald-600 mr-2 text-[10px]">
                        {l.method}
                      </span>
                      <span className="text-slate-800 text-xs">{l.path}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${getStatusColor(l.statusCode)}`}>
                        {l.statusCode ?? '—'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-700 text-[11px]">
                      {l.durationMs != null ? `${l.durationMs}ms` : '—'}
                    </td>
                    <td className="px-6 py-4 text-slate-500 font-sans text-xs">
                      {l.userId || '—'}
                    </td>
                    <td className="px-6 py-4 text-right text-slate-400 text-[11px]">
                      {l.ip || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 font-sans">
            <div>
              Page <strong className="text-slate-900">{pagination.page}</strong> of <strong className="text-slate-900">{pagination.pages}</strong> ({pagination.total} entries)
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
    </div>
  );
}
