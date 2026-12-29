import { Link } from 'react-router-dom';
import { LayoutDashboard } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6">
      <div className="text-6xl font-black text-slate-200 mb-2">404</div>
      <h2 className="text-xl font-bold text-slate-900 mb-2">Admin Resource Not Found</h2>
      <p className="text-slate-500 text-sm max-w-sm mb-6">
        The administrative panel or operational endpoint you requested does not exist.
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition shadow-lg shadow-emerald-500/20"
      >
        <LayoutDashboard size={16} />
        <span>Return to Dashboard</span>
      </Link>
    </div>
  );
}
