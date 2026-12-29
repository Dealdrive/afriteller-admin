import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  adminGetSupportTickets,
  adminGetSupportTicket,
  adminReplySupportTicket,
  adminSetSupportTicketStatus,
} from '@/api/adminApiServices';
import { LifeBuoy, RefreshCw, Search, X, Send, CheckCircle2, RotateCcw } from 'lucide-react';
import { toast } from 'react-toastify';

const STATUS_TABS = [
  { value: 'open', label: 'Open' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'all', label: 'All' },
];

const PRIORITY_BADGE = {
  high: 'bg-red-500/10 text-red-600 border-red-500/20',
  medium: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
  low: 'bg-slate-100 text-slate-500 border-slate-300',
};

const fmt = (d) => (d ? new Date(d).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }) : '');
const who = (t) => t.user?.name || t.user?.userName || t.user?.email || t.userId;

export default function AdminSupport() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState({ open: 0, awaitingReply: 0 });
  const [status, setStatus] = useState('open');
  const [priority, setPriority] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState(null);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminGetSupportTickets({ status, priority, search, page, limit: 20 });
      setTickets(Array.isArray(res?.data) ? res.data : []);
      if (res?.stats) setStats(res.stats);
      setPages(res?.pagination?.pages || 1);
    } catch {
      toast.error('Failed to load support tickets');
    } finally {
      setLoading(false);
    }
  }, [status, priority, search, page]);

  useEffect(() => {
    fetchTickets();
  }, [status, priority, page]); // search runs on submit

  const openTicket = async (ticketId) => {
    try {
      const res = await adminGetSupportTicket(ticketId);
      setSelected(res.data);
      setReply('');
      setSearchParams({ ticket: ticketId });
    } catch {
      toast.error('Failed to load ticket');
    }
  };

  // Deep link from alerts: /support?ticket=TKT-XXXX
  useEffect(() => {
    const t = searchParams.get('ticket');
    if (t && !selected) openTicket(t);
  }, []);

  const closeTicket = () => {
    setSelected(null);
    setSearchParams({});
  };

  const sendReply = async (resolve) => {
    if (!reply.trim()) return;
    setSending(true);
    try {
      const res = await adminReplySupportTicket(selected.ticketId, reply.trim(), resolve);
      setSelected(res.data);
      setReply('');
      toast.success(res.message || 'Reply sent');
      fetchTickets();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send reply');
    } finally {
      setSending(false);
    }
  };

  const setTicketStatus = async (next) => {
    try {
      await adminSetSupportTicketStatus(selected.ticketId, next);
      setSelected((s) => ({ ...s, status: next }));
      toast.success(`Ticket ${next}`);
      fetchTickets();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update ticket');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <LifeBuoy className="text-emerald-600" size={28} />
            Support Tickets
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Customer requests from the app's Help &amp; Support page</p>
        </div>
        <button
          onClick={fetchTickets}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl border border-slate-300 transition cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-xl">
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Open tickets</span>
          <div className="text-xl font-bold text-slate-900 mt-1">{stats.open}</div>
        </div>
        <div className="bg-white border border-slate-200 p-4 rounded-xl">
          <span className="text-[11px] font-semibold text-amber-600 uppercase">Waiting for our reply</span>
          <div className="text-xl font-bold text-amber-600 mt-1">{stats.awaitingReply}</div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="flex gap-2">
          {STATUS_TABS.map((t) => (
            <button
              key={t.value}
              onClick={() => { setStatus(t.value); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                status === t.value ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <select
            value={priority}
            onChange={(e) => { setPriority(e.target.value); setPage(1); }}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800"
          >
            <option value="">All priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <form
            onSubmit={(e) => { e.preventDefault(); setPage(1); fetchTickets(); }}
            className="flex items-center bg-white border border-slate-200 rounded-xl px-3"
          >
            <Search size={14} className="text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ticket ID, subject, email"
              className="bg-transparent px-2 py-2 text-xs text-slate-800 outline-none w-48"
            />
          </form>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
        {!loading && tickets.length === 0 && (
          <div className="py-14 text-center text-sm text-slate-400">No tickets here</div>
        )}
        {tickets.map((t) => (
          <button
            key={t.ticketId}
            onClick={() => openTicket(t.ticketId)}
            className="w-full text-left p-4 hover:bg-slate-50 transition flex items-start justify-between gap-4 cursor-pointer"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 text-sm truncate">{t.subject}</span>
                {t.status === 'open' && t.lastReplyBy !== 'admin' && (
                  <span className="shrink-0 w-2 h-2 rounded-full bg-amber-400" title="Waiting for our reply" />
                )}
              </div>
              <div className="text-xs text-slate-500 mt-0.5 truncate">
                {who(t)} · {t.category} · {t.replies.length} {t.replies.length === 1 ? 'reply' : 'replies'}
              </div>
              <div className="text-[11px] text-slate-400 font-mono mt-0.5">{t.ticketId} · updated {fmt(t.updatedAt)}</div>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              <span className={`px-2 py-0.5 border rounded-full text-[10px] font-bold uppercase ${PRIORITY_BADGE[t.priority]}`}>{t.priority}</span>
              <span className={`text-[10px] font-bold uppercase ${t.status === 'resolved' ? 'text-emerald-600' : 'text-slate-500'}`}>{t.status}</span>
            </div>
          </button>
        ))}
      </div>

      {pages > 1 && (
        <div className="flex justify-end gap-2">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="px-3 py-1.5 bg-slate-100 text-slate-700 text-xs rounded-lg disabled:opacity-40">Previous</button>
          <span className="text-xs text-slate-500 self-center">Page {page} of {pages}</span>
          <button disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1.5 bg-slate-100 text-slate-700 text-xs rounded-lg disabled:opacity-40">Next</button>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40" onClick={closeTicket}>
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b border-slate-200 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-900">{selected.subject}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {who(selected)}{selected.user?.email ? ` · ${selected.user.email}` : ''} · {selected.category} · {selected.priority} priority
                </p>
                <p className="text-[11px] text-slate-400 font-mono">{selected.ticketId} · opened {fmt(selected.createdAt)}</p>
              </div>
              <button onClick={closeTicket} className="text-slate-500 hover:text-slate-900 cursor-pointer"><X size={18} /></button>
            </div>

            <div className="p-5 space-y-3 overflow-y-auto flex-1">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-bold text-slate-500 mb-1">{who(selected)} · {fmt(selected.createdAt)}</p>
                <p className="text-sm text-slate-800 whitespace-pre-wrap">{selected.message}</p>
              </div>
              {selected.replies.map((r) => (
                <div
                  key={r.id}
                  className={`p-3 rounded-xl border ${r.from === 'admin' ? 'bg-emerald-500/5 border-emerald-500/20 ml-8' : 'bg-slate-50 border-slate-200 mr-8'}`}
                >
                  <p className="text-[11px] font-bold text-slate-500 mb-1">
                    {r.from === 'admin' ? r.name || 'Support' : who(selected)} · {fmt(r.createdAt)}
                  </p>
                  <p className="text-sm text-slate-800 whitespace-pre-wrap">{r.message}</p>
                </div>
              ))}
            </div>

            <div className="p-5 border-t border-slate-200 space-y-3">
              <textarea
                rows={3}
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Write a reply to the customer…"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 resize-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                {selected.status === 'open' ? (
                  <button onClick={() => setTicketStatus('resolved')} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer">
                    <CheckCircle2 size={14} /> Mark resolved
                  </button>
                ) : (
                  <button onClick={() => setTicketStatus('open')} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer">
                    <RotateCcw size={14} /> Reopen
                  </button>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={() => sendReply(true)}
                    disabled={sending || !reply.trim()}
                    className="px-3 py-2 text-xs font-bold text-emerald-700 bg-emerald-500/10 border border-emerald-500/30 rounded-xl disabled:opacity-40 cursor-pointer"
                  >
                    Reply &amp; resolve
                  </button>
                  <button
                    onClick={() => sendReply(false)}
                    disabled={sending || !reply.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl disabled:opacity-40 cursor-pointer"
                  >
                    <Send size={14} /> {sending ? 'Sending…' : 'Send reply'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
