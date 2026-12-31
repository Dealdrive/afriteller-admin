import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Bell, CheckCircle2, Loader2 } from 'lucide-react';
import { adminGetAlerts } from '@/api/adminApiServices';
import AlertsPanel from '@/components/AlertsPanel';

/**
 * Header bell: opens the "Needs attention" list from any page.
 * `count` is the live alert count from the nav counts; `onChange` lets
 * the layout refresh that count after alerts are dismissed.
 */
export default function AlertsBell({ count = 0, onChange }) {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const ref = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminGetAlerts({ limit: 200 });
      setAlerts(Array.isArray(res?.data) ? res.data : []);
    } catch {
      setError('Could not load alerts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (open) load(); }, [open, load]);

  // Close on navigation (e.g. after "View"), outside click and Escape.
  useEffect(() => { setOpen(false); }, [location.pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const handleChange = (next) => {
    setAlerts(next);
    onChange?.();
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={count > 0 ? `Alerts, ${count} need attention` : 'Alerts'}
        className={`relative p-2 rounded-xl transition ${open ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}
      >
        <Bell size={18} />
        {count > 0 && (
          <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-[10px] leading-4 font-bold text-white text-center">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[min(92vw,440px)] max-h-[70vh] overflow-y-auto z-50 rounded-2xl shadow-xl shadow-slate-900/10">
          {loading && alerts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 size={16} className="animate-spin" /> Loading alerts…
            </div>
          ) : error ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-sm text-slate-500">
              {error}.{' '}
              <button onClick={load} className="font-semibold text-emerald-700 hover:text-emerald-800">Try again</button>
            </div>
          ) : alerts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center">
              <CheckCircle2 size={22} className="mx-auto text-emerald-600 mb-2" />
              <p className="text-sm font-semibold text-slate-900">You're all caught up</p>
              <p className="text-xs text-slate-500 mt-0.5">No alerts need attention.</p>
            </div>
          ) : (
            <AlertsPanel alerts={alerts} onChange={handleChange} />
          )}
        </div>
      )}
    </div>
  );
}
