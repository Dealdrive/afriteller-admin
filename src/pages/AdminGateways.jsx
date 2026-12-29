import { useState, useEffect } from 'react';
import {
  adminGetGateways,
  adminSwitchGateway,
  adminTestGateway,
  adminEnableGateway,
  adminDisableGateway,
} from '@/api/adminApiServices';
import {
  Landmark,
  CheckCircle2,
  XCircle,
  Play,
  ArrowRightLeft,
  Settings2,
  RefreshCw,
  Zap,
  Shield,
  Layers,
  Coins,
} from 'lucide-react';
import { toast } from 'react-toastify';

const SERVICE_LABELS = {
  deposit: 'Naira Bank Deposits (Pay-in)',
  withdrawal: 'Naira Bank Withdrawals (Payout)',
  virtual_account: 'Dedicated Virtual Accounts (DVA)',
  payment_link: 'Payment Links & Checkout',
};

const GATEWAY_DETAILS = {
  paystack: {
    label: 'Paystack',
    logo: 'P',
    color: 'from-blue-600 to-indigo-700',
    description: 'Direct NGN bank transfer, card collection & instant transfers',
  },
  flutterwave: {
    label: 'Flutterwave',
    logo: 'F',
    color: 'from-amber-600 to-orange-700',
    description: 'Multi-currency Pan-African checkout & international FX payouts',
  },
  korapay: {
    label: 'Korapay',
    logo: 'K',
    color: 'from-emerald-600 to-teal-700',
    description: 'Ultra-fast high-volume NGN pay-ins, virtual accounts & instant NIP disbursements',
  },
  strowallet: {
    label: 'StroWallet',
    logo: 'S',
    color: 'from-purple-600 to-pink-700',
    description: 'Virtual banking infrastructure, ledger management & agency banking settlement',
  },
  payvessel: {
    label: 'Payvessel',
    logo: 'PV',
    color: 'from-blue-700 to-cyan-600',
    description: 'Reserved virtual accounts (9PSB / PalmPay), bank-transfer checkout, NIP payouts & bill payments',
  },
};

export default function AdminGateways() {
  const [gateways, setGateways] = useState([]);
  const [activeByService, setActiveByService] = useState({});
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [testingGw, setTestingGw] = useState(null);
  const [switchingService, setSwitchingService] = useState(null);

  const fetchGateways = async () => {
    setLoading(true);
    try {
      const res = await adminGetGateways();
      if (res?.status) {
        setGateways(Array.isArray(res.gateways) ? res.gateways : []);
        setActiveByService(res.activeByService || {});
        setServices(Array.isArray(res.services) ? res.services : []);
      }
    } catch {
      toast.error('Failed to load gateways');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGateways();
  }, []);

  const handleToggle = async (gw) => {
    const key = gw.key;
    try {
      if (gw.enabled) {
        await adminDisableGateway(key);
        toast.info(`${key} disabled`);
      } else {
        await adminEnableGateway(key);
        toast.success(`${key} enabled`);
      }
      fetchGateways();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to toggle gateway');
    }
  };

  const handleTest = async (gwKey) => {
    setTestingGw(gwKey);
    try {
      const res = await adminTestGateway(gwKey.toLowerCase());
      if (res?.status) {
        toast.success(`${gwKey} test passed! Balance: ${res.balance !== undefined ? `${res.currency || 'NGN'} ${res.balance.toLocaleString()}` : 'Connected'}`);
      } else {
        toast.error(res?.message || `Test failed for ${gwKey}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || `Handshake to ${gwKey} failed`);
    } finally {
      setTestingGw(null);
    }
  };

  const handleSwitch = async (service, gatewayKey) => {
    setSwitchingService(service);
    try {
      const res = await adminSwitchGateway(service, gatewayKey.toLowerCase());
      if (res?.status) {
        toast.success(`${SERVICE_LABELS[service] || service} now routing through ${gatewayKey}`);
        setActiveByService((prev) => ({ ...prev, [service]: gatewayKey.toLowerCase() }));
      } else {
        toast.error(res?.message || 'Failed to switch gateway');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gateway switch failed');
    } finally {
      setSwitchingService(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <Landmark className="text-emerald-600" size={28} />
            Payment Gateway Multi-Provider Orchestrator
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Configure dynamic upstream payment providers, per-service routing, and instant fallback switches
          </p>
        </div>
        <button
          onClick={fetchGateways}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl border border-slate-300 transition"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Per-Service Routing Matrix */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xl">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-1">
          <Layers className="text-emerald-600" size={20} />
          Per-Service Gateway Routing Matrix
        </h2>
        <p className="text-xs text-slate-500 mb-6">
          Assign which enabled payment provider handles each financial operation
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((svc) => {
            const currentGw = activeByService[svc] || 'paystack';
            return (
              <div key={svc} className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    {SERVICE_LABELS[svc] || svc}
                  </div>
                  <div className="text-xs text-slate-400 mb-3">
                    Active Gateway: <span className="text-emerald-600 font-bold capitalize">{currentGw}</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] text-slate-500">Route via:</label>
                  <select
                    value={currentGw}
                    disabled={switchingService === svc}
                    onChange={(e) => handleSwitch(svc, e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 font-semibold"
                  >
                    {gateways
                      .filter((g) => g.enabled)
                      .map((g) => {
                        const key = g.key;
                        return (
                          <option key={key} value={key}>
                            {GATEWAY_DETAILS[key]?.label || key.toUpperCase()} (Enabled)
                          </option>
                        );
                      })}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Gateway Providers List */}
      <div>
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
          <Zap className="text-amber-600" size={20} />
          Supported Upstream Providers & Credentials Status
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {gateways.map((gw) => {
            const key = gw.key;
            const meta = GATEWAY_DETAILS[key] || {
              label: key?.toUpperCase(),
              logo: key?.charAt(0)?.toUpperCase(),
              color: 'from-slate-100 to-slate-200',
              description: 'Payment gateway provider',
            };
            const isEnabled = gw.enabled;

            return (
              <div
                key={key}
                className={`bg-white border rounded-2xl p-6 shadow-xl transition ${
                  isEnabled ? 'border-slate-200' : 'border-slate-100 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-11 h-11 rounded-xl bg-gradient-to-br ${meta.color} flex items-center justify-center font-black text-white text-lg shadow-md`}
                    >
                      {meta.logo}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{meta.label}</h3>
                      <div className="text-xs text-slate-500">
                        Status:{' '}
                        <span className={isEnabled ? 'text-emerald-600 font-bold' : 'text-slate-400 font-medium'}>
                          {isEnabled ? 'Enabled & Ready' : 'Disabled'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleToggle(gw)}
                    className={`px-3 py-1 text-xs font-bold rounded-full border transition cursor-pointer ${
                      isEnabled
                        ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20 hover:bg-emerald-500/20'
                        : 'bg-slate-100 text-slate-500 border-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {isEnabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>

                <p className="text-xs text-slate-500 mb-4">{meta.description}</p>

                {/* Supported Currencies */}
                <div className="mb-4 bg-slate-50 p-3 rounded-xl flex items-center justify-between text-xs">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Coins size={14} className="text-emerald-600" />
                    Supported Currencies:
                  </span>
                  <div className="flex items-center gap-1">
                    {(gw.currencies || ['NGN']).map((c) => (
                      <span key={c} className="px-2 py-0.5 bg-slate-100 rounded text-[10px] font-mono text-slate-700 font-bold">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-2 border-t border-slate-200">
                  <button
                    onClick={() => handleTest(key)}
                    disabled={testingGw === key}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Play size={14} className={testingGw === key ? 'animate-spin' : ''} />
                    <span>{testingGw === key ? 'Testing API...' : 'Test Connection'}</span>
                  </button>
                  <button
                    onClick={() => handleSwitch('all', key)}
                    disabled={!isEnabled}
                    className={`flex-1 py-2.5 text-xs font-bold rounded-xl border transition flex items-center justify-center gap-1.5 ${
                      isEnabled
                        ? 'bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-700 border-emerald-500/30 cursor-pointer'
                        : 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed'
                    }`}
                  >
                    <ArrowRightLeft size={14} />
                    <span>Set as Global Default</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
