import { useState, useEffect } from 'react';
import { adminGetAppVersions, adminUpdateAppVersion } from '@/api/adminApiServices';
import { Smartphone, Save, ToggleLeft, ToggleRight } from 'lucide-react';
import { toast } from 'react-toastify';

export default function AdminAppVersions() {
  const [versions, setVersions] = useState({
    android: { currentVersion: '', minRequiredVersion: '', forceUpdate: false, updateUrl: '' },
    ios: { currentVersion: '', minRequiredVersion: '', forceUpdate: false, updateUrl: '' },
  });
  const [loading, setLoading] = useState(true);

  const fetchVersions = async () => {
    setLoading(true);
    try {
      const res = await adminGetAppVersions();
      if (res?.data?.android && res?.data?.ios) setVersions(res.data);
    } catch {
      toast.error('Failed to load version policies');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVersions();
  }, []);

  const handleUpdate = async (platform) => {
    try {
      const { currentVersion, minRequiredVersion, forceUpdate, updateUrl } = versions[platform];
      await adminUpdateAppVersion(platform, { currentVersion, minRequiredVersion, forceUpdate, updateUrl });
      toast.success(`${platform.toUpperCase()} version policy published!`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update app version');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
          <Smartphone className="text-emerald-600" size={28} />
          Mobile App Release & Force-Update Policies
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage iOS and Android production builds, minimum supported versions, and store update triggers
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {['android', 'ios'].map((platform) => {
          const data = versions[platform] || {};
          return (
            <div key={platform} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider">
                  {platform === 'android' ? '🤖 Google Play (Android)' : '🍎 Apple App Store (iOS)'}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setVersions({
                      ...versions,
                      [platform]: { ...data, forceUpdate: !data.forceUpdate },
                    })
                  }
                  className="flex items-center gap-2 text-xs font-bold text-slate-700"
                >
                  <span>Force Update:</span>
                  {data.forceUpdate ? (
                    <ToggleRight size={28} className="text-red-500" />
                  ) : (
                    <ToggleLeft size={28} className="text-slate-300" />
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                    Latest Version
                  </label>
                  <input
                    type="text"
                    value={data.currentVersion || ''}
                    onChange={(e) =>
                      setVersions({
                        ...versions,
                        [platform]: { ...data, currentVersion: e.target.value },
                      })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 font-mono text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                    Min Required Version
                  </label>
                  <input
                    type="text"
                    value={data.minRequiredVersion || ''}
                    onChange={(e) =>
                      setVersions({
                        ...versions,
                        [platform]: { ...data, minRequiredVersion: e.target.value },
                      })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 font-mono text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                  Store Listing URL
                </label>
                <input
                  type="url"
                  value={data.updateUrl || ''}
                  onChange={(e) =>
                    setVersions({
                      ...versions,
                      [platform]: { ...data, updateUrl: e.target.value },
                    })
                  }
                  placeholder="https://..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 text-xs font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleUpdate(platform)}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 transition"
                >
                  <Save size={14} />
                  <span>Publish {platform.toUpperCase()} Policy</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
