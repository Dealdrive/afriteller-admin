import { useState, useEffect } from 'react';
import {
  adminGetCoupons,
  adminCreateCoupon,
  adminToggleCoupon,
  adminDeleteCoupon,
} from '@/api/adminApiServices';
import { Ticket, Plus, Trash2, ToggleLeft, ToggleRight, X } from 'lucide-react';
import { toast } from 'react-toastify';

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createModal, setCreateModal] = useState(false);
  const [formData, setFormData] = useState({
    code: '',
    discountType: 'fixed',
    value: '',
    minSpend: '',
    maxUses: '100',
  });

  const fetchCoupons = async () => {
    setLoading(true);
    try {
      const res = await adminGetCoupons();
      const list = Array.isArray(res?.data) ? res.data : [];
      setCoupons(list);
    } catch {
      toast.error('Failed to load coupon vouchers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await adminCreateCoupon({
        code: formData.code,
        type: formData.discountType === 'percentage' ? 'percent' : 'flat',
        value: Number(formData.value),
        minAmount: Number(formData.minSpend || 0),
        totalLimit: formData.maxUses ? Number(formData.maxUses) : null,
      });
      toast.success('Coupon code published!');
      setCreateModal(false);
      setFormData({ code: '', discountType: 'fixed', value: '', minSpend: '', maxUses: '100' });
      fetchCoupons();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create coupon');
    }
  };

  const handleToggle = async (id) => {
    const current = coupons.find((c) => c._id === id);
    if (!current) return;
    try {
      await adminToggleCoupon(id, !current.isActive);
      setCoupons((prev) =>
        prev.map((c) => (c._id === id ? { ...c, isActive: !current.isActive } : c))
      );
      toast.success('Coupon status updated');
    } catch {
      toast.error('Failed to toggle coupon');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Permanently delete this coupon code?')) return;
    try {
      await adminDeleteCoupon(id);
      toast.success('Coupon deleted');
      fetchCoupons();
    } catch {
      toast.error('Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <Ticket className="text-emerald-600" size={28} />
            Promotional Coupons & Cashbacks
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create discount vouchers, deposit incentives, and user acquisition bonus codes
          </p>
        </div>

        <button
          onClick={() => setCreateModal(true)}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition flex items-center gap-2 shadow-lg shadow-emerald-500/20"
        >
          <Plus size={16} />
          <span>New Promo Code</span>
        </button>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {coupons.map((c) => (
          <div key={c._id} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono font-black text-lg text-emerald-600 tracking-wider bg-emerald-500/10 px-3 py-1 rounded-xl border border-emerald-500/20">
                {c.code}
              </span>
              <button
                onClick={() => handleToggle(c._id)}
                className="p-1 text-slate-500 hover:text-slate-900"
              >
                {c.isActive ? (
                  <ToggleRight size={28} className="text-emerald-600" />
                ) : (
                  <ToggleLeft size={28} className="text-slate-300" />
                )}
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-700 my-4">
              <div className="flex justify-between">
                <span className="text-slate-500">Discount / Bonus:</span>
                <span className="font-bold text-slate-900">
                  {c.type === 'percent' ? `${c.value}%` : `₦${Number(c.value).toLocaleString()}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Min. Spend:</span>
                <span className="font-bold text-slate-900">₦{(c.minAmount || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Redemptions:</span>
                <span className="font-bold text-emerald-600">
                  {c.usedCount} / {c.totalLimit ?? '∞'}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => handleDelete(c._id)}
                className="p-1.5 text-slate-400 hover:text-red-600 transition"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Create Modal */}
      {createModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Create Promo Coupon</h3>
              <button onClick={() => setCreateModal(false)} className="text-slate-500 hover:text-slate-900">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                  Coupon Code
                </label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  placeholder="e.g. SUMMER50"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 font-mono text-sm focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                    Type
                  </label>
                  <select
                    value={formData.discountType}
                    onChange={(e) => setFormData({ ...formData, discountType: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-emerald-500"
                  >
                    <option value="fixed">Fixed Cash (₦)</option>
                    <option value="percentage">Percentage (%)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                    Value
                  </label>
                  <input
                    type="number"
                    value={formData.value}
                    onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                    placeholder="e.g. 1000"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 text-xs focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                    Min Spend (₦)
                  </label>
                  <input
                    type="number"
                    value={formData.minSpend}
                    onChange={(e) => setFormData({ ...formData, minSpend: e.target.value })}
                    placeholder="0"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                    Max Redemptions
                  </label>
                  <input
                    type="number"
                    value={formData.maxUses}
                    onChange={(e) => setFormData({ ...formData, maxUses: e.target.value })}
                    placeholder="100"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setCreateModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl"
                >
                  Create Code
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
