import { useState, useEffect } from 'react';
import {
  adminGetVTUProvider,
  adminSetVTUProvider,
  adminTestVTUProvider,
  adminGetAirtimeNigeriaBalance,
  adminGetStrowalletVtuBalance,
} from '@/api/adminApiServices';
import {
  PhoneCall,
  CheckCircle2,
  Play,
  RefreshCw,
  Cpu,
  Tv,
  Zap,
  Wifi,
  Smartphone,
  Layers,
  Wallet,
  Globe,
} from 'lucide-react';
import { toast } from 'react-toastify';

const SERVICE_ICONS = {
  airtime: Smartphone,
  data: Wifi,
  electricity: Zap,
  tv: Tv,
};

export default function AdminVTU() {
  const [servicesData, setServicesData] = useState([]);
  const [allProviders, setAllProviders] = useState([]);
  const [balances, setBalances] = useState({ airtimeNigeria: null, strowallet: null });
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [updatingService, setUpdatingService] = useState(null);

  const fetchVTU = async () => {
    setLoading(true);
    try {
      const [vtuRes, anBalRes, stwBalRes] = await Promise.allSettled([
        adminGetVTUProvider(),
        adminGetAirtimeNigeriaBalance(),
        adminGetStrowalletVtuBalance(),
      ]);

      if (vtuRes.status === 'fulfilled' && vtuRes.value?.data) {
        setServicesData(vtuRes.value.data.services || []);
        setAllProviders(vtuRes.value.data.allProviders || []);
      }

      const balObj = {};
      if (anBalRes.status === 'fulfilled') {
        balObj.airtimeNigeria = anBalRes.value?.balance ?? anBalRes.value?.data?.balance ?? null;
      }
      if (stwBalRes.status === 'fulfilled') {
        balObj.strowallet = stwBalRes.value?.balance ?? stwBalRes.value?.data?.balance ?? null;
      }
      setBalances(balObj);
    } catch {
      toast.error('Failed to load VTU provider status');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVTU();
  }, []);

  const handleSwitchService = async (serviceKey, providerKey) => {
    setUpdatingService(serviceKey);
    try {
      const res = await adminSetVTUProvider(serviceKey, providerKey);
      if (res?.status) {
        toast.success(res.message || `${serviceKey.toUpperCase()} provider switched to ${providerKey}`);
        fetchVTU();
      } else {
        toast.error(res?.message || 'Failed to switch provider');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update provider');
    } finally {
      setUpdatingService(null);
    }
  };

  const handleSwitchAll = async (providerKey) => {
    setUpdatingService('all');
    try {
      const res = await adminSetVTUProvider('all', providerKey);
      if (res?.status) {
        toast.success(res.message || `All supported services switched to ${providerKey}`);
        fetchVTU();
      } else {
        toast.error(res?.message || 'Failed to switch provider');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update provider');
    } finally {
      setUpdatingService(null);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const res = await adminTestVTUProvider();
      if (res?.status) {
        toast.success('Active VTU providers tested successfully! All services responsive.');
      } else {
        toast.warn(res?.message || 'Some VTU provider handshakes returned warnings');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'VTU test handshake failed');
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <PhoneCall className="text-emerald-600" size={28} />
            VTU & Bill Payments Multi-Provider Engine
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Route Airtime, Data, Electricity, and Cable TV through multiple upstream telecom engines
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleTest}
            disabled={testing}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-600 text-xs font-bold rounded-xl border border-emerald-500/30 transition cursor-pointer"
          >
            <Play size={14} className={testing ? 'animate-spin' : ''} />
            <span>{testing ? 'Testing...' : 'Test Active Engines'}</span>
          </button>
          <button
            onClick={fetchVTU}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl border border-slate-300 transition cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Provider Balances Floats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-lg flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-600 flex items-center justify-center font-bold">
              <Wallet size={20} />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-500">AirtimeNigeria Float Balance</div>
              <div className="text-xl font-black text-slate-900 font-mono">
                {balances.airtimeNigeria != null ? `₦${Number(balances.airtimeNigeria).toLocaleString()}` : 'Unavailable'}
              </div>
            </div>
          </div>
          <span className="text-[10px] font-semibold px-2 py-1 bg-emerald-500/10 text-emerald-600 rounded-full border border-emerald-500/20">
            Automated API Float
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-lg flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center font-bold">
              <Wallet size={20} />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-500">StroWallet VTU Float Balance</div>
              <div className="text-xl font-black text-slate-900 font-mono">
                {balances.strowallet != null ? `₦${Number(balances.strowallet).toLocaleString()}` : 'Unavailable'}
              </div>
            </div>
          </div>
          <span className="text-[10px] font-semibold px-2 py-1 bg-emerald-500/10 text-emerald-600 rounded-full border border-emerald-500/20">
            Multi-Utility Float
          </span>
        </div>
      </div>

      {/* Per-Service Telecom Dispatch Matrix */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xl">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-1">
          <Layers className="text-emerald-600" size={20} />
          Per-Service Telecom Routing Dispatch
        </h2>
        <p className="text-xs text-slate-500 mb-6">
          Independently route each bill payment utility to your preferred upstream provider
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {servicesData.map((svc) => {
            const Icon = SERVICE_ICONS[svc.service] || Cpu;
            return (
              <div
                key={svc.service}
                className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-2.5 mb-2">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 text-emerald-600 flex items-center justify-center">
                      <Icon size={18} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{svc.label}</h3>
                      <div className="text-[11px] text-slate-400 capitalize">
                        Active: <span className="text-emerald-600 font-bold">{svc.current}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5">
                  <label className="text-[10px] font-semibold uppercase text-slate-500 tracking-wider">
                    Select Upstream Engine:
                  </label>
                  <select
                    value={svc.current || ''}
                    disabled={updatingService === svc.service}
                    onChange={(e) => handleSwitchService(svc.service, e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 font-semibold"
                  >
                    {svc.options?.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label || opt.key} {opt.isActive ? '(Current)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Available Upstream Engines */}
      <div>
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
          <Globe className="text-blue-600" size={20} />
          Registered Upstream Providers & Supported Capabilities
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {allProviders.map((p) => (
            <div
              key={p.key}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xl flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white shadow-md"
                      style={{ backgroundColor: p.color || '#059669' }}
                    >
                      <Cpu size={20} />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{p.label}</h3>
                      <a
                        href={p.website}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-blue-600 hover:underline"
                      >
                        {p.website}
                      </a>
                    </div>
                  </div>
                </div>

                <div className="mt-3 bg-slate-50 p-3 rounded-xl">
                  <span className="text-[10px] uppercase font-semibold text-slate-500 block mb-1.5">
                    Supported Services:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {p.supports?.map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 bg-slate-100 rounded text-[10px] font-mono text-emerald-600 capitalize font-semibold"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200">
                <button
                  onClick={() => handleSwitchAll(p.key)}
                  disabled={updatingService === 'all'}
                  className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Layers size={14} />
                  <span>Switch All Supported to {p.label}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
