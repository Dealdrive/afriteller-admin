import { useState, useEffect } from 'react';
import {
  adminGetDataStats,
  adminGetDataPlans,
  adminSyncDataPlans,
  adminUpdateDataPlan,
  adminResetDataPlanPrice,
  adminCreateCustomDataPlan,
  adminBulkUpdateDataPlans,
  adminDeleteDataPlan,
} from '@/api/adminApiServices';
import {
  Wifi,
  RefreshCw,
  Plus,
  SlidersHorizontal,
  Edit2,
  Trash2,
  RotateCcw,
  Sparkles,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
  TrendingUp,
  Tag,
  Clock,
  Layers,
  ChevronDown,
  Percent,
} from 'lucide-react';
import { toast } from 'react-toastify';

const NETWORK_COLORS = {
  MTN: { bg: 'bg-amber-500/10', text: 'text-amber-600', border: 'border-amber-500/20', badge: 'bg-amber-500' },
  AIRTEL: { bg: 'bg-red-500/10', text: 'text-red-600', border: 'border-red-500/20', badge: 'bg-red-500' },
  GLO: { bg: 'bg-emerald-500/10', text: 'text-emerald-600', border: 'border-emerald-500/20', badge: 'bg-emerald-500' },
  '9MOBILE': { bg: 'bg-lime-500/10', text: 'text-lime-600', border: 'border-lime-500/20', badge: 'bg-lime-600' },
};

function formatMoney(amount) {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0).replace('NGN', '₦');
}

export default function AdminDataPlans() {
  const [plans, setPlans] = useState([]);
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  // Filters
  const [selectedNetwork, setSelectedNetwork] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('all'); // all, active, inactive, offers, overridden
  const [sourceFilter, setSourceFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [editModalPlan, setEditModalPlan] = useState(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);

  // Create Form State
  const [createForm, setCreateForm] = useState({
    network: 'MTN',
    variationCode: '',
    name: '',
    description: '',
    sellingPrice: '',
    isOffer: true,
    offerLabel: 'Hot Promo',
    offerEndsAt: '',
    sortOrder: 0,
  });

  // Bulk Form State
  const [bulkForm, setBulkForm] = useState({
    network: 'ALL',
    action: 'markup_pct', // markup_pct, markup_flat, reset_all
    value: '5',
    source: '',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, plansRes] = await Promise.allSettled([
        adminGetDataStats(),
        adminGetDataPlans({
          network: selectedNetwork !== 'ALL' ? selectedNetwork : '',
          showAll: true,
          source: sourceFilter !== 'all' ? sourceFilter : '',
        }),
      ]);

      if (statsRes.status === 'fulfilled' && statsRes.value?.status) {
        setStats(statsRes.value.data || []);
      }

      if (plansRes.status === 'fulfilled') {
        const list = Array.isArray(plansRes.value?.data) ? plansRes.value.data : [];
        setPlans(list);
      } else {
        toast.error('Failed to load data plans list');
      }
    } catch (err) {
      console.error(err);
      toast.error('Error fetching data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedNetwork, sourceFilter]);

  const handleSync = async (net = 'ALL') => {
    setSyncing(true);
    try {
      toast.info(`Syncing ${net} data plans from upstream provider...`);
      const res = await adminSyncDataPlans(net);
      if (res?.status) {
        toast.success(res.message || `${net} plans successfully synchronized!`);
      } else {
        toast.success(`${net} plans synchronized!`);
      }
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Sync failed');
    } finally {
      setSyncing(false);
    }
  };

  const handleToggleActive = async (plan) => {
    try {
      const newActive = !plan.isActive;
      await adminUpdateDataPlan(plan._id, { isActive: newActive });
      setPlans((prev) =>
        prev.map((p) => (p._id === plan._id ? { ...p, isActive: newActive } : p))
      );
      toast.success(`${plan.name || plan.variationCode} is now ${newActive ? 'active' : 'hidden'}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  const handleResetPrice = async (plan) => {
    if (!window.confirm(`Reset retail price for "${plan.name}" to provider wholesale cost of ${formatMoney(plan.providerPrice)}?`)) {
      return;
    }
    try {
      const res = await adminResetDataPlanPrice(plan._id);
      if (res?.status) {
        setPlans((prev) =>
          prev.map((p) =>
            p._id === plan._id
              ? { ...p, sellingPrice: plan.providerPrice, isOverridden: false }
              : p
          )
        );
        toast.success(`Price reset to ${formatMoney(plan.providerPrice)}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed');
    }
  };

  const handleDeletePlan = async (plan) => {
    if (!window.confirm(`Are you sure you want to delete/hide "${plan.name}"?`)) {
      return;
    }
    try {
      await adminDeleteDataPlan(plan._id);
      toast.success(plan.source === 'custom' ? 'Custom plan deleted' : 'Plan deactivated');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editModalPlan) return;
    try {
      const payload = {
        name: editModalPlan.name,
        description: editModalPlan.description,
        sellingPrice: Number(editModalPlan.sellingPrice),
        isActive: editModalPlan.isActive,
        isOffer: editModalPlan.isOffer,
        offerLabel: editModalPlan.offerLabel,
        offerEndsAt: editModalPlan.offerEndsAt ? new Date(editModalPlan.offerEndsAt).toISOString() : null,
        sortOrder: Number(editModalPlan.sortOrder || 0),
        adminNote: editModalPlan.adminNote || '',
      };
      await adminUpdateDataPlan(editModalPlan._id, payload);
      toast.success('Data plan updated successfully!');
      setEditModalPlan(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update plan');
    }
  };

  const handleCreateCustom = async (e) => {
    e.preventDefault();
    try {
      if (!createForm.network || !createForm.variationCode || !createForm.name || !createForm.sellingPrice) {
        toast.warning('Please fill in all required fields');
        return;
      }
      await adminCreateCustomDataPlan({
        ...createForm,
        sellingPrice: Number(createForm.sellingPrice),
        sortOrder: Number(createForm.sortOrder || 0),
        offerEndsAt: createForm.offerEndsAt ? new Date(createForm.offerEndsAt).toISOString() : null,
      });
      toast.success('Custom promotional plan created!');
      setCreateModalOpen(false);
      setCreateForm({
        network: 'MTN',
        variationCode: '',
        name: '',
        description: '',
        sellingPrice: '',
        isOffer: true,
        offerLabel: 'Hot Promo',
        offerEndsAt: '',
        sortOrder: 0,
      });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create custom plan');
    }
  };

  const handleApplyBulk = async (e) => {
    e.preventDefault();
    try {
      const networksToRun = bulkForm.network === 'ALL'
        ? ['MTN', 'AIRTEL', 'GLO', '9MOBILE']
        : [bulkForm.network];

      for (const net of networksToRun) {
        await adminBulkUpdateDataPlans({
          network: net,
          action: bulkForm.action,
          value: Number(bulkForm.value || 0),
          source: bulkForm.source || undefined,
        });
      }
      toast.success('Bulk pricing rules applied successfully!');
      setBulkModalOpen(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to apply bulk markup');
    }
  };

  // Overall statistics calculations
  const totalPlansCount = stats.reduce((acc, curr) => acc + (curr.total || 0), 0) || plans.length;
  const activePlansCount = stats.reduce((acc, curr) => acc + (curr.active || 0), 0) || plans.filter((p) => p.isActive).length;
  const offersCount = stats.reduce((acc, curr) => acc + (curr.offers || 0), 0) || plans.filter((p) => p.isOffer).length;
  const overriddenCount = stats.reduce((acc, curr) => acc + (curr.overridden || 0), 0) || plans.filter((p) => p.isOverridden).length;

  // Filtered plans
  const filteredPlans = plans.filter((plan) => {
    if (selectedNetwork !== 'ALL' && plan.network?.toUpperCase() !== selectedNetwork) return false;
    if (statusFilter === 'active' && !plan.isActive) return false;
    if (statusFilter === 'inactive' && plan.isActive) return false;
    if (statusFilter === 'offers' && !plan.isOffer) return false;
    if (statusFilter === 'overridden' && !plan.isOverridden) return false;
    if (sourceFilter !== 'all' && plan.source !== sourceFilter) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = (plan.name || '').toLowerCase().includes(q);
      const matchCode = (plan.variationCode || '').toLowerCase().includes(q);
      const matchNet = (plan.network || '').toLowerCase().includes(q);
      const matchPrice = String(plan.sellingPrice || '').includes(q);
      if (!matchName && !matchCode && !matchNet && !matchPrice) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <Wifi className="text-emerald-600" size={28} />
            Data Bundles & Pricing Margins
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage wholesale supplier bundles, set retail profit margins, launch promotional offers, and sync live telco inventory.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => handleSync(selectedNetwork === 'ALL' ? 'ALL' : selectedNetwork)}
            disabled={syncing}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl border border-slate-300 transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={14} className={syncing ? 'animate-spin text-emerald-600' : ''} />
            <span>{syncing ? 'Syncing...' : `Sync ${selectedNetwork === 'ALL' ? 'All Networks' : selectedNetwork}`}</span>
          </button>

          <button
            type="button"
            onClick={() => setBulkModalOpen(true)}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl border border-slate-300 transition flex items-center gap-2 cursor-pointer"
          >
            <SlidersHorizontal size={14} className="text-blue-600" />
            <span>Bulk Margin Tool</span>
          </button>

          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-500/20 transition flex items-center gap-2 cursor-pointer"
          >
            <Plus size={16} />
            <span>Create Promo Plan</span>
          </button>
        </div>
      </div>

      {/* Aggregate Statistics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4.5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Bundles</span>
            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500">
              <Layers size={16} />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 font-mono">{totalPlansCount}</p>
          <p className="text-[11px] text-slate-400">Across all 4 telco networks</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4.5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Active Retail</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 size={16} />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-600 font-mono">{activePlansCount}</p>
          <p className="text-[11px] text-slate-400">Visible on user checkout</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4.5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Special Promos</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Sparkles size={16} />
            </div>
          </div>
          <p className="text-2xl font-black text-amber-600 font-mono">{offersCount}</p>
          <p className="text-[11px] text-slate-400">Highlighted promotional deals</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4.5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Custom Margins</span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center">
              <TrendingUp size={16} />
            </div>
          </div>
          <p className="text-2xl font-black text-blue-600 font-mono">{overriddenCount}</p>
          <p className="text-[11px] text-slate-400">Overridden retail prices</p>
        </div>
      </div>

      {/* Network Chips & Quick Breakdown */}
      {stats.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {stats.map((s) => {
            const net = s._id || 'OTHER';
            const style = NETWORK_COLORS[net] || { bg: 'bg-slate-100', text: 'text-slate-800', border: 'border-slate-300', badge: 'bg-slate-200' };
            const isSelected = selectedNetwork === net;
            return (
              <button
                key={net}
                type="button"
                onClick={() => setSelectedNetwork(isSelected ? 'ALL' : net)}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? `${style.bg} ${style.border} ring-2 ring-emerald-500 shadow-md`
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className={`text-xs font-black tracking-wider ${style.text}`}>{net}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono">
                    {s.active}/{s.total} Active
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>{s.offers} Offers • {s.overridden} Margins</span>
                  {s.lastSync && (
                    <span className="text-[10px] text-slate-400">
                      Synced {new Date(s.lastSync).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Filters and Search Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Network Selector Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
            {['ALL', 'MTN', 'AIRTEL', 'GLO', '9MOBILE'].map((net) => (
              <button
                key={net}
                type="button"
                onClick={() => setSelectedNetwork(net)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  selectedNetwork === net
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-500 hover:text-slate-900 hover:bg-slate-200'
                }`}
              >
                {net}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search plan name, variation code, price..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 transition"
            />
          </div>
        </div>

        {/* Secondary Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-semibold text-slate-500">Status:</span>
            {[
              { id: 'all', label: 'All Plans' },
              { id: 'active', label: 'Active Only' },
              { id: 'inactive', label: 'Hidden/Disabled' },
              { id: 'offers', label: 'Promos & Offers' },
              { id: 'overridden', label: 'Custom Margins' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
                  statusFilter === st.id
                    ? 'bg-slate-200 text-slate-900 font-bold'
                    : 'bg-slate-100 text-slate-500 hover:text-slate-800'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-500">Source:</span>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              <option value="all">All Sources</option>
              <option value="custom">Custom Plans</option>
              <option value="vtpass">VTPass</option>
              <option value="vtung">VTU.ng</option>
              <option value="paygold">PayGold</option>
              <option value="airtimenigeria">AirtimeNigeria</option>
              <option value="strowallet">Strowallet</option>
            </select>
          </div>
        </div>
      </div>

      {/* Plans Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700">
              Showing {filteredPlans.length} plans
            </span>
            {selectedNetwork !== 'ALL' && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-emerald-600 border border-slate-300">
                {selectedNetwork}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={fetchData}
            className="text-xs text-emerald-600 hover:text-emerald-700 font-bold flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw size={12} />
            <span>Refresh Table</span>
          </button>
        </div>

        {loading ? (
          <div className="p-16 text-center text-xs text-slate-500">
            <RefreshCw size={24} className="animate-spin text-emerald-600 mx-auto mb-3" />
            <span>Loading telecommunication inventory...</span>
          </div>
        ) : filteredPlans.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500 space-y-2">
            <Wifi size={32} className="text-slate-300 mx-auto mb-1" />
            <p className="font-semibold text-slate-700">No data bundles found</p>
            <p className="text-slate-400">
              Try changing the search query or click "Sync {selectedNetwork}" above to pull bundles from upstream providers.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 uppercase font-bold text-[11px] text-slate-500 border-b border-slate-200 tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Network & Plan Details</th>
                  <th className="px-4 py-3.5">Wholesale Cost</th>
                  <th className="px-4 py-3.5">Retail Price</th>
                  <th className="px-4 py-3.5">Margin & Markup</th>
                  <th className="px-4 py-3.5">Source & Tags</th>
                  <th className="px-4 py-3.5 text-center">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredPlans.map((p) => {
                  const netStyle = NETWORK_COLORS[p.network?.toUpperCase()] || { text: 'text-slate-700', bg: 'bg-slate-100' };
                  const cost = Number(p.providerPrice || 0);
                  const price = Number(p.sellingPrice || 0);
                  const margin = price - cost;
                  const marginPct = cost > 0 ? ((margin / cost) * 100).toFixed(1) : 0;
                  const isMarginPositive = margin >= 0;

                  return (
                    <tr key={p._id} className="hover:bg-slate-50 transition">
                      {/* Name & Variation */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-start gap-2.5">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${netStyle.bg} ${netStyle.text}`}>
                            {p.network}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 text-xs leading-snug">{p.name || p.variationCode}</p>
                            <p className="text-[10px] text-slate-400 font-mono mt-0.5 truncate max-w-xs">
                              Code: {p.variationCode}
                            </p>
                            {p.description && (
                              <p className="text-[10px] text-slate-500 mt-0.5 italic truncate max-w-xs">
                                {p.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Wholesale Cost */}
                      <td className="px-4 py-3.5 font-mono font-bold text-slate-500">
                        {formatMoney(cost)}
                      </td>

                      {/* Retail Price */}
                      <td className="px-4 py-3.5 font-mono font-bold text-slate-900">
                        <div className="flex items-center gap-1.5">
                          <span>{formatMoney(price)}</span>
                          {p.isOverridden && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 font-sans font-bold">
                              Custom
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Margin & % */}
                      <td className="px-4 py-3.5 font-mono">
                        <span className={`font-bold ${isMarginPositive ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {isMarginPositive ? '+' : ''}{formatMoney(margin)}
                        </span>
                        <span className="text-[10px] text-slate-400 ml-1">
                          ({marginPct}%)
                        </span>
                      </td>

                      {/* Source & Tags */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-100 text-slate-700">
                            {p.source || 'vtpass'}
                          </span>
                          {p.isOffer && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-600 border border-amber-500/20 flex items-center gap-1">
                              <Sparkles size={10} />
                              <span>{p.offerLabel || 'Promo'}</span>
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Status Toggle */}
                      <td className="px-4 py-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(p)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition ${
                            p.isActive
                              ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 hover:bg-emerald-500/20'
                              : 'bg-slate-100 text-slate-400 border border-slate-300 hover:bg-slate-200'
                          }`}
                        >
                          {p.isActive ? 'Active' : 'Disabled'}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            title="Edit Plan & Margin"
                            onClick={() => setEditModalPlan({ ...p })}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 transition cursor-pointer"
                          >
                            <Edit2 size={13} />
                          </button>

                          {p.isOverridden && (
                            <button
                              type="button"
                              title="Reset Price to Wholesale"
                              onClick={() => handleResetPrice(p)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-amber-600 transition cursor-pointer"
                            >
                              <RotateCcw size={13} />
                            </button>
                          )}

                          <button
                            type="button"
                            title={p.source === 'custom' ? 'Delete Custom Plan' : 'Deactivate Plan'}
                            onClick={() => handleDeletePlan(p)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 transition cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Plan Modal */}
      {editModalPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-overlay-fade" onClick={() => setEditModalPlan(null)}>
          <div className="bg-white border border-slate-200 w-full max-w-lg rounded-2xl p-6 shadow-2xl animate-fade-in-up space-y-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                  <Edit2 size={16} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-heading">Edit Plan & Margin</h3>
                  <p className="text-xs text-slate-500 font-mono">{editModalPlan.network} • {editModalPlan.variationCode}</p>
                </div>
              </div>
              <button onClick={() => setEditModalPlan(null)} className="text-slate-500 hover:text-slate-900 p-1">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-700 font-semibold block mb-1">Plan Display Name</label>
                <input
                  type="text"
                  value={editModalPlan.name || ''}
                  onChange={(e) => setEditModalPlan({ ...editModalPlan, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Description / Validity Note</label>
                <input
                  type="text"
                  value={editModalPlan.description || ''}
                  onChange={(e) => setEditModalPlan({ ...editModalPlan, description: e.target.value })}
                  placeholder="e.g. 30 Days SME Direct"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Price & Margin Calculation Card */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <div className="flex justify-between items-center text-slate-500">
                  <span>Provider Wholesale Cost:</span>
                  <span className="font-mono font-bold text-slate-800">{formatMoney(editModalPlan.providerPrice)}</span>
                </div>

                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Retail Selling Price (₦)</label>
                  <input
                    type="number"
                    value={editModalPlan.sellingPrice || ''}
                    onChange={(e) => setEditModalPlan({ ...editModalPlan, sellingPrice: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-sm font-bold text-emerald-600 focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>

                <div className="flex justify-between items-center text-xs pt-1 border-t border-slate-200">
                  <span className="text-slate-500">Estimated Profit Margin:</span>
                  <span className="font-mono font-bold text-emerald-600">
                    +{formatMoney(Number(editModalPlan.sellingPrice || 0) - Number(editModalPlan.providerPrice || 0))} (
                    {editModalPlan.providerPrice > 0
                      ? (((Number(editModalPlan.sellingPrice || 0) - editModalPlan.providerPrice) / editModalPlan.providerPrice) * 100).toFixed(1)
                      : 0}
                    %)
                  </span>
                </div>
              </div>

              {/* Offer & Promo Settings */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-slate-700 font-semibold flex items-center gap-1.5">
                    <Sparkles size={14} className="text-amber-600" />
                    Feature as Special Promo / Offer
                  </span>
                  <input
                    type="checkbox"
                    checked={editModalPlan.isOffer || false}
                    onChange={(e) => setEditModalPlan({ ...editModalPlan, isOffer: e.target.checked })}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                </label>

                {editModalPlan.isOffer && (
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="text-slate-500 block mb-1 text-[11px]">Promo Label</label>
                      <input
                        type="text"
                        value={editModalPlan.offerLabel || ''}
                        onChange={(e) => setEditModalPlan({ ...editModalPlan, offerLabel: e.target.value })}
                        placeholder="e.g. Weekend Special"
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="text-slate-500 block mb-1 text-[11px]">Offer Expiry (Optional)</label>
                      <input
                        type="datetime-local"
                        value={editModalPlan.offerEndsAt ? new Date(editModalPlan.offerEndsAt).toISOString().slice(0, 16) : ''}
                        onChange={(e) => setEditModalPlan({ ...editModalPlan, offerEndsAt: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-800"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Status and Sort Order */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Status</label>
                  <select
                    value={editModalPlan.isActive ? 'true' : 'false'}
                    onChange={(e) => setEditModalPlan({ ...editModalPlan, isActive: e.target.value === 'true' })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                  >
                    <option value="true">Active (Visible to users)</option>
                    <option value="false">Hidden / Disabled</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Sort Priority</label>
                  <input
                    type="number"
                    value={editModalPlan.sortOrder || 0}
                    onChange={(e) => setEditModalPlan({ ...editModalPlan, sortOrder: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditModalPlan(null)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-md"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Custom / Promotional Plan Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-overlay-fade" onClick={() => setCreateModalOpen(false)}>
          <div className="bg-white border border-slate-200 w-full max-w-lg rounded-2xl p-6 shadow-2xl animate-fade-in-up space-y-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                  <Plus size={16} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-heading">Create Custom / Promo Plan</h3>
                  <p className="text-xs text-slate-500">Add a tailored bundle linked to an existing variation code</p>
                </div>
              </div>
              <button onClick={() => setCreateModalOpen(false)} className="text-slate-500 hover:text-slate-900 p-1">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateCustom} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Network</label>
                  <select
                    value={createForm.network}
                    onChange={(e) => setCreateForm({ ...createForm, network: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                  >
                    <option value="MTN">MTN</option>
                    <option value="AIRTEL">AIRTEL</option>
                    <option value="GLO">GLO</option>
                    <option value="9MOBILE">9MOBILE</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Base Variation Code</label>
                  <input
                    type="text"
                    value={createForm.variationCode}
                    onChange={(e) => setCreateForm({ ...createForm, variationCode: e.target.value })}
                    placeholder="e.g. mtn-500mb-30days"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-mono"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Custom Plan Title</label>
                <input
                  type="text"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  placeholder="e.g. 500MB SME Promo Pack"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Description</label>
                <input
                  type="text"
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  placeholder="e.g. 30 Days direct fast delivery"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                />
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Selling Price (₦)</label>
                <input
                  type="number"
                  value={createForm.sellingPrice}
                  onChange={(e) => setCreateForm({ ...createForm, sellingPrice: e.target.value })}
                  placeholder="e.g. 450"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-mono font-bold text-emerald-600"
                  required
                />
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-slate-700 font-semibold flex items-center gap-1.5">
                    <Sparkles size={14} className="text-amber-600" />
                    Tag as Promotional Offer
                  </span>
                  <input
                    type="checkbox"
                    checked={createForm.isOffer}
                    onChange={(e) => setCreateForm({ ...createForm, isOffer: e.target.checked })}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                </label>

                {createForm.isOffer && (
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="text-slate-500 block mb-1 text-[11px]">Promo Tag</label>
                      <input
                        type="text"
                        value={createForm.offerLabel}
                        onChange={(e) => setCreateForm({ ...createForm, offerLabel: e.target.value })}
                        placeholder="e.g. Flash Deal"
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="text-slate-500 block mb-1 text-[11px]">Ends At (Optional)</label>
                      <input
                        type="datetime-local"
                        value={createForm.offerEndsAt}
                        onChange={(e) => setCreateForm({ ...createForm, offerEndsAt: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-800"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-md"
                >
                  Create Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Margin Tool Modal */}
      {bulkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-overlay-fade" onClick={() => setBulkModalOpen(false)}>
          <div className="bg-white border border-slate-200 w-full max-w-md rounded-2xl p-6 shadow-2xl animate-fade-in-up space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center">
                  <SlidersHorizontal size={16} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-heading">Bulk Margin Rule</h3>
                  <p className="text-xs text-slate-500">Apply markup percentage or flat fees across plans</p>
                </div>
              </div>
              <button onClick={() => setBulkModalOpen(false)} className="text-slate-500 hover:text-slate-900 p-1">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleApplyBulk} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-700 font-semibold block mb-1">Target Network</label>
                <select
                  value={bulkForm.network}
                  onChange={(e) => setBulkForm({ ...bulkForm, network: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                >
                  <option value="ALL">All Networks (MTN, Airtel, GLO, 9Mobile)</option>
                  <option value="MTN">MTN Only</option>
                  <option value="AIRTEL">Airtel Only</option>
                  <option value="GLO">GLO Only</option>
                  <option value="9MOBILE">9Mobile Only</option>
                </select>
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1">Action Type</label>
                <select
                  value={bulkForm.action}
                  onChange={(e) => setBulkForm({ ...bulkForm, action: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                >
                  <option value="markup_pct">Markup Percentage over Wholesale (+X%)</option>
                  <option value="markup_flat">Flat Markup Amount (+₦X)</option>
                  <option value="reset_all">Reset to Wholesale Cost (0% Profit Margin)</option>
                </select>
              </div>

              {bulkForm.action !== 'reset_all' && (
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">
                    {bulkForm.action === 'markup_pct' ? 'Markup Percentage (%)' : 'Flat Markup (₦)'}
                  </label>
                  <input
                    type="number"
                    value={bulkForm.value}
                    onChange={(e) => setBulkForm({ ...bulkForm, value: e.target.value })}
                    placeholder={bulkForm.action === 'markup_pct' ? 'e.g. 5' : 'e.g. 100'}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-mono font-bold"
                    required
                  />
                </div>
              )}

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-700 text-[11px]">
                <p>
                  This will recalculate selling prices for all matching data plans based on their provider wholesale price.
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBulkModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-md"
                >
                  Apply Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
