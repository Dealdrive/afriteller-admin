import { useState, useEffect } from 'react';
import { adminGetServices, adminToggleService } from '@/api/adminApiServices';
import { ToggleLeft, ToggleRight, CheckCircle2, Shield } from 'lucide-react';
import { toast } from 'react-toastify';

export default function AdminServices() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchServices = async () => {
    setLoading(true);
    try {
      const res = await adminGetServices();
      const list = Array.isArray(res?.data) ? res.data : [];
      setServices(list);
    } catch {
      toast.error('Failed to load services');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const handleToggle = async (key) => {
    const current = services.find((s) => s.key === key);
    if (!current) return;
    try {
      await adminToggleService(key, !current.enabled);
      setServices((prev) =>
        prev.map((s) => (s.key === key ? { ...s, enabled: !current.enabled } : s))
      );
      toast.success('Feature switch updated');
    } catch {
      toast.error('Failed to toggle service');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
          <ToggleRight className="text-emerald-600" size={28} />
          Service Feature Flags
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Instantaneous kill switches and gradual rollouts for platform modules
        </p>
      </div>

      <div className="space-y-4">
        {services.map((s) => (
          <div
            key={s.key}
            className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xl flex items-center justify-between gap-4"
          >
            <div>
              <div className="flex items-center gap-3">
                <span className="font-bold text-slate-900 text-base">{s.name}</span>
                <span className="text-xs font-mono text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                  {s.key}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">{s.description}</p>
            </div>

            <button
              onClick={() => handleToggle(s.key)}
              className="p-1 text-slate-500 hover:text-slate-900 flex-shrink-0"
            >
              {s.enabled ? (
                <ToggleRight size={36} className="text-emerald-600" />
              ) : (
                <ToggleLeft size={36} className="text-slate-300" />
              )}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
