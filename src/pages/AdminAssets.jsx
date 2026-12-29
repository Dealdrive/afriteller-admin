import { useState, useEffect } from 'react';
import {
  adminGetAssets,
  adminAddAsset,
  adminUpdateAsset,
  adminDeleteAsset,
  adminSyncAssetPrices,
} from '@/api/adminApiServices';
import { Coins, RefreshCw, Plus, X, Pencil, Trash2, ToggleLeft, ToggleRight } from 'lucide-react';
import { toast } from 'react-toastify';

// Network codes stored by the server (utils/cryptoNetworks.js) — BNB Smart Chain only.
const NETWORKS = [
  { code: 'bsc', label: 'BEP20 (BNB Smart Chain)', native: 'BNB' },
];

const EMPTY_FORM = { symbol: '', network: 'bsc', contractAddress: '', decimals: '18', coingeckoId: '' };

const ngn = (n) => `₦${Number(n || 0).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
const usd = (n) => `$${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 6 })}`;
const ago = (d) => {
  if (!d) return 'never';
  const mins = Math.round((Date.now() - new Date(d).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  return hrs < 48 ? `${hrs} h ago` : new Date(d).toLocaleDateString();
};

export default function AdminAssets() {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null);

  const fetchAssets = async () => {
    setLoading(true);
    try {
      const res = await adminGetAssets();
      setAssets(Array.isArray(res?.data) ? res.data : []);
    } catch {
      toast.error('Failed to load crypto assets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  const isNativeForm = NETWORKS.find((n) => n.code === form.network)?.native === form.symbol.trim().toUpperCase();

  const handleAdd = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await adminAddAsset({
        symbol: form.symbol.trim(),
        network: form.network,
        contractAddress: isNativeForm ? '' : form.contractAddress.trim(),
        decimals: Number(form.decimals),
        coingeckoId: form.coingeckoId.trim() || undefined,
      });
      toast.success(res.message || 'Asset added');
      setAddOpen(false);
      setForm(EMPTY_FORM);
      fetchAssets();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add asset');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        fullName: editing.name,
        coingeckoId: editing.coingeckoId,
        decimals: Number(editing.decimals),
        ...(editing.isNative ? {} : { contractAddress: editing.contractAddress }),
      };
      await adminUpdateAsset(editing.id, payload);
      toast.success('Asset updated');
      setEditing(null);
      fetchAssets();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update asset');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (a) => {
    try {
      await adminUpdateAsset(a.id, { isActive: !a.isActive });
      setAssets((prev) => prev.map((x) => (x.id === a.id ? { ...x, isActive: !a.isActive } : x)));
      toast.success(`${a.symbol} on ${a.networkLabel} ${a.isActive ? 'paused' : 'activated'}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update asset');
    }
  };

  const handleDelete = async (a) => {
    if (!window.confirm(`Permanently remove ${a.symbol} on ${a.networkLabel}? This is refused while any user holds it.`)) return;
    try {
      const res = await adminDeleteAsset(a.id);
      toast.success(res.message || 'Asset removed');
      fetchAssets();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove asset');
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await adminSyncAssetPrices();
      toast.success(res.message || 'Prices synced');
      fetchAssets();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Price sync failed');
    } finally {
      setSyncing(false);
    }
  };

  const input = 'w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500';
  const label = 'block text-xs font-semibold uppercase text-slate-500 mb-1.5';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <Coins className="text-emerald-600" size={28} />
            Crypto Assets
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Coins users can buy, sell, swap and hold on BNB Smart Chain (BEP20). Prices refresh automatically.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleSync}
            disabled={syncing}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl border border-slate-300 cursor-pointer"
          >
            <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
            Sync prices now
          </button>
          <button
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl cursor-pointer"
          >
            <Plus size={14} /> Add asset
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase font-semibold text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-5 py-3">Asset</th>
              <th className="px-5 py-3">Network</th>
              <th className="px-5 py-3">Contract</th>
              <th className="px-5 py-3 text-right">Price</th>
              <th className="px-5 py-3 text-right">24h</th>
              <th className="px-5 py-3">Priced</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {!loading && assets.length === 0 && (
              <tr><td colSpan={7} className="py-12 text-center text-slate-400">No assets yet — add the coins users can trade.</td></tr>
            )}
            {assets.map((a) => (
              <tr key={a.id} className={a.isActive ? '' : 'opacity-50'}>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    {a.image ? <img src={a.image} alt="" className="w-6 h-6 rounded-full" /> : <div className="w-6 h-6 rounded-full bg-slate-100" />}
                    <div>
                      <div className="font-bold text-slate-900">{a.symbol}</div>
                      <div className="text-[11px] text-slate-400">{a.name}</div>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3 text-slate-700">{a.networkLabel}</td>
                <td className="px-5 py-3 text-[11px] font-mono text-slate-500 max-w-[180px] truncate" title={a.contractAddress}>
                  {a.isNative ? 'Native coin' : a.contractAddress}
                </td>
                <td className="px-5 py-3 text-right">
                  <div className="text-slate-900 font-mono">{ngn(a.priceNgn)}</div>
                  <div className="text-[11px] text-slate-400 font-mono">{usd(a.priceUsd)}</div>
                </td>
                <td className={`px-5 py-3 text-right font-mono text-xs ${a.change24h >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {Number(a.change24h || 0).toFixed(2)}%
                </td>
                <td className={`px-5 py-3 text-xs ${a.priceNgn > 0 ? 'text-slate-500' : 'text-amber-600'}`}>
                  {a.priceNgn > 0 ? ago(a.lastPriceUpdate) : 'No price — hidden from users'}
                </td>
                <td className="px-5 py-3">
                  <div className="flex justify-end gap-1.5">
                    <button onClick={() => toggleActive(a)} title={a.isActive ? 'Pause trading' : 'Activate'} className="p-1.5 text-slate-700 hover:text-slate-900 cursor-pointer">
                      {a.isActive ? <ToggleRight size={18} className="text-emerald-600" /> : <ToggleLeft size={18} />}
                    </button>
                    <button onClick={() => setEditing({ ...a, decimals: String(a.decimals) })} title="Edit" className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer">
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => handleDelete(a)} title="Remove" className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {addOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4" onClick={() => setAddOpen(false)}>
          <form onSubmit={handleAdd} onClick={(e) => e.stopPropagation()} className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Add crypto asset</h3>
              <button type="button" onClick={() => setAddOpen(false)} className="text-slate-500 hover:text-slate-900"><X size={18} /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={label}>Symbol</label>
                <input required value={form.symbol} onChange={(e) => setForm({ ...form, symbol: e.target.value.toUpperCase() })} placeholder="USDT" className={input} />
              </div>
              <div>
                <label className={label}>Network</label>
                <select value={form.network} onChange={(e) => setForm({ ...form, network: e.target.value })} className={input}>
                  {NETWORKS.map((n) => <option key={n.code} value={n.code}>{n.label}</option>)}
                </select>
              </div>
            </div>
            {!isNativeForm && (
              <div>
                <label className={label}>Token contract address</label>
                <input required value={form.contractAddress} onChange={(e) => setForm({ ...form, contractAddress: e.target.value })} placeholder="0x… / mint / jetton master" className={`${input} font-mono text-xs`} />
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={label}>Decimals</label>
                <input required type="number" min="0" max="36" value={form.decimals} onChange={(e) => setForm({ ...form, decimals: e.target.value })} className={input} />
              </div>
              <div>
                <label className={label}>CoinGecko ID (optional)</label>
                <input value={form.coingeckoId} onChange={(e) => setForm({ ...form, coingeckoId: e.target.value })} placeholder="auto" className={input} />
              </div>
            </div>
            <p className="text-[11px] text-slate-400">
              Check decimals against the token contract (USDT on BEP20 uses 18). Every user wallet is topped up with the new token in the background.
            </p>
            <button disabled={saving} className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold rounded-xl disabled:opacity-50">
              {saving ? 'Adding…' : 'Add asset'}
            </button>
          </form>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4" onClick={() => setEditing(null)}>
          <form onSubmit={handleSaveEdit} onClick={(e) => e.stopPropagation()} className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">{editing.symbol} on {editing.networkLabel}</h3>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-500 hover:text-slate-900"><X size={18} /></button>
            </div>
            <div>
              <label className={label}>Display name</label>
              <input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className={input} />
            </div>
            {!editing.isNative && (
              <div>
                <label className={label}>Token contract address</label>
                <input value={editing.contractAddress} onChange={(e) => setEditing({ ...editing, contractAddress: e.target.value })} className={`${input} font-mono text-xs`} />
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={label}>Decimals</label>
                <input type="number" min="0" max="36" value={editing.decimals} onChange={(e) => setEditing({ ...editing, decimals: e.target.value })} className={input} />
              </div>
              <div>
                <label className={label}>CoinGecko ID</label>
                <input value={editing.coingeckoId} onChange={(e) => setEditing({ ...editing, coingeckoId: e.target.value })} className={input} />
              </div>
            </div>
            <button disabled={saving} className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold rounded-xl disabled:opacity-50">
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
