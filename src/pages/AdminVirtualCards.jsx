import { CreditCard } from 'lucide-react';
import { PageHeader } from '@/components/AdminUI';

// Placeholder until card issuing ships. The backend has StroWallet
// Naira-card client functions (services/payments/gateways/strowallet.js)
// but no card records or customer screens yet, so there is nothing to
// list and no figures to show.
export default function AdminVirtualCards() {
  return (
    <div className="space-y-6">
      <PageHeader icon={CreditCard} title="Virtual Cards" subtitle="Card issuing for customers" />

      <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center shadow-sm">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
          <CreditCard size={28} />
        </div>
        <span className="inline-block mt-4 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider rounded-full bg-amber-50 text-amber-700 border border-amber-200">
          Not live yet
        </span>
        <h2 className="text-lg font-bold text-slate-900 mt-3">Virtual cards haven&apos;t launched</h2>
        <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
          Customers can&apos;t request cards in the app yet. Once card issuing is built, issued cards,
          balances and card transactions will appear here.
        </p>
      </div>
    </div>
  );
}
