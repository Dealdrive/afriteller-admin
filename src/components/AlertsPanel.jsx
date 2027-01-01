import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ChevronDown, ChevronUp, X, ArrowUpRight, CheckCheck } from 'lucide-react';
import { toast } from 'react-toastify';
import { adminDismissAlerts } from '@/api/adminApiServices';

// Compact "Needs attention" list for the dashboard. Alerts that describe
// the same thing are shown as one row with a count:
//   • KYC submissions, fraud holds and support updates → one row each
//   • everything else → one row per groupKey (e.g. per user + kind)

const VISIBLE_ROWS = 4;
const SEVERITY_RANK = { critical: 3, warning: 2, info: 1 };
const SEVERITY_DOT = { critical: 'bg-red-500', warning: 'bg-amber-500', info: 'bg-sky-500' };

const shortId = (id) => (id ? String(id).slice(0, 8) : '');

function timeAgo(date) {
  const secs = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 1000));
  if (secs < 60) return 'just now';
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// Alerts saved before grouping existed carry older titles and links.
function isLegacyIpAlert(a) {
  return a.type === 'suspicious_activity' && /differs from last login IP/.test(a.message || '');
}

function groupOf(a) {
  const userId = a.meta?.userId;
  if (a.type === 'kyc_submitted') {
    return { key: 'kyc', title: 'KYC submissions to review', link: '/kyc' };
  }
  if (a.type === 'fraud_hold') {
    return { key: 'fraud', title: 'Fraud holds awaiting review', link: '/fraud' };
  }
  if (a.type === 'loan_application') {
    return { key: 'loans', title: 'Loan applications to review', link: '/loans' };
  }
  if (a.type === 'support_ticket' || a.type === 'support_message') {
    return { key: 'support', title: 'Support tickets with new messages', link: '/support' };
  }
  if (a.type === 'suspicious_activity') {
    const kind = a.meta?.kind || (isLegacyIpAlert(a) ? 'ip_change' : 'other');
    return {
      key: `suspicious:${kind}:${userId}`,
      title: kind === 'ip_change' ? 'Transacting from a new IP' : a.title,
      subject: userId ? `User ${shortId(userId)}` : null,
      link: userId ? `/users?userId=${encodeURIComponent(userId)}` : null,
      severity: kind === 'ip_change' ? 'info' : undefined,
    };
  }
  if (a.type === 'system_error') {
    // Same key the server uses, so older rows group with newer ones.
    return { key: a.groupKey || `error:${a.meta?.source || a.title}:${(a.message || '').slice(0, 80)}`, title: a.title, link: null };
  }
  const link = a.link && !a.link.startsWith('/admin') ? a.link : ['large_withdrawal', 'large_sell', 'withdrawal_failed'].includes(a.type) ? '/transactions' : null;
  return { key: a.groupKey || a._id, title: a.title, link };
}

function summarise(a) {
  if (isLegacyIpAlert(a)) {
    const m = a.message.match(/Transaction IP \(([^)]+)\) differs from last login IP \(([^)]+)\) on action: (\w+)/);
    if (m) return `Latest: ${m[3].replace(/_/g, ' ')} from ${m[1]}; last sign-in was from ${m[2]}.`;
  }
  return a.message;
}

function buildRows(alerts) {
  const rows = new Map();
  for (const a of alerts) {
    const g = groupOf(a);
    const seen = new Date(a.lastSeenAt || a.createdAt).getTime();
    const severity = g.severity || a.severity || 'info';
    const row = rows.get(g.key) || {
      key: g.key, title: g.title, subject: g.subject, link: g.link,
      severity, ids: [], count: 0, lastSeen: 0, latest: null,
    };
    row.ids.push(a._id);
    row.count += a.count || 1;
    if (SEVERITY_RANK[severity] > SEVERITY_RANK[row.severity]) row.severity = severity;
    if (seen > row.lastSeen) { row.lastSeen = seen; row.latest = a; }
    rows.set(g.key, row);
  }
  return [...rows.values()].sort(
    (x, y) => SEVERITY_RANK[y.severity] - SEVERITY_RANK[x.severity] || y.lastSeen - x.lastSeen
  );
}

export default function AlertsPanel({ alerts, onChange }) {
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const rows = useMemo(() => buildRows(alerts), [alerts]);

  if (!rows.length) return null;

  const visible = expanded ? rows : rows.slice(0, VISIBLE_ROWS);
  const hidden = rows.length - visible.length;

  const dismiss = async (body, ids) => {
    setBusy(true);
    try {
      await adminDismissAlerts(body);
      onChange(ids ? alerts.filter((a) => !ids.includes(a._id)) : []);
    } catch {
      toast.error('Could not dismiss — try again');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-2xl shadow-sm">
      <header className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <AlertTriangle size={16} className="text-amber-600" />
          <h2 className="text-sm font-bold text-slate-900">Needs attention</h2>
          <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-slate-100 text-slate-600">{rows.length}</span>
        </div>
        <button
          onClick={() => dismiss({ all: true })}
          disabled={busy}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 disabled:opacity-40"
        >
          <CheckCheck size={14} /> Dismiss all
        </button>
      </header>

      <ul className="divide-y divide-slate-100">
        {visible.map((row) => (
          <li key={row.key} className="flex items-center gap-3 px-5 py-3">
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${SEVERITY_DOT[row.severity]}`} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-semibold text-slate-900 truncate">{row.title}</span>
                {row.subject && <span className="text-xs font-mono text-slate-500 flex-shrink-0">{row.subject}</span>}
                {row.count > 1 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-slate-100 text-slate-600 flex-shrink-0">×{row.count}</span>
                )}
              </div>
              <p className="text-xs text-slate-500 truncate" title={summarise(row.latest)}>{summarise(row.latest)}</p>
            </div>
            <span className="text-[11px] text-slate-400 whitespace-nowrap hidden sm:block">{timeAgo(row.lastSeen)}</span>
            {row.link && (
              <Link to={row.link} className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap">
                View <ArrowUpRight size={12} />
              </Link>
            )}
            <button
              onClick={() => dismiss({ ids: row.ids }, row.ids)}
              disabled={busy}
              title="Dismiss"
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              <X size={14} />
            </button>
          </li>
        ))}
      </ul>

      {rows.length > VISIBLE_ROWS && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="w-full flex items-center justify-center gap-1 py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-900 border-t border-slate-100"
        >
          {expanded ? <>Show less <ChevronUp size={14} /></> : <>Show {hidden} more <ChevronDown size={14} /></>}
        </button>
      )}
    </section>
  );
}
