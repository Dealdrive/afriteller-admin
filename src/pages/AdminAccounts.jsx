import { useState, useEffect } from 'react';
import { adminGetAccounts, adminCreateAccount, adminDeleteAccount } from '@/api/adminApiServices';
import { UserCheck, Plus, Trash2, Shield, X } from 'lucide-react';
import { toast } from 'react-toastify';

const ROLE_LABELS = {
  admin: 'Admin',
  support: 'Support',
  super_admin: 'Super Administrator',
};

export default function AdminAccounts() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    adminRole: 'admin',
    password: '',
  });

  // Role → permissions and permission descriptions, from server/config/adminPermissions.js
  const [roleMap, setRoleMap] = useState({});
  const [permLabels, setPermLabels] = useState({});
  const describe = (perms = []) => perms.map((p) => permLabels[p] || p);

  const fetchAccounts = async () => {
    setLoading(true);
    try {
      const res = await adminGetAccounts();
      if (res?.status) {
        setAccounts(Array.isArray(res.data) ? res.data : []);
        setRoleMap(res.roles || {});
        setPermLabels(res.permissions || {});
      }
    } catch {
      toast.error('Failed to load admin staff accounts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await adminCreateAccount(form);
      toast.success('Admin staff member provisioned!');
      setModalOpen(false);
      setForm({ firstName: '', lastName: '', email: '', phone: '', adminRole: 'admin', password: '' });
      fetchAccounts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create account');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (userId) => {
    // This hits the deactivate endpoint — it's a soft delete (isActive: false),
    // not a permanent removal, so the account can be reactivated later.
    if (!window.confirm('Deactivate access for this admin account? They will no longer be able to sign in.')) return;
    try {
      await adminDeleteAccount(userId);
      toast.success('Account deactivated');
      fetchAccounts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to deactivate account');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <UserCheck className="text-emerald-600" size={28} />
            Admin Staff & RBAC Permissions
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Role-Based Access Control for superadmins, admins, and support staff
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition flex items-center gap-2 shadow-lg shadow-emerald-500/20"
        >
          <Plus size={16} />
          <span>Provision Staff Member</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="bg-slate-50 text-xs uppercase font-semibold text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4">Staff Name & Email</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Permissions</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {accounts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-slate-400 text-sm">
                    {loading ? 'Loading staff accounts…' : 'No admin staff accounts yet.'}
                  </td>
                </tr>
              ) : (
                accounts.map((acc) => (
                  <tr key={acc.userId} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-900 text-sm">
                        {[acc.firstName, acc.lastName].filter(Boolean).join(' ') || 'Unnamed'}
                      </div>
                      <div className="text-xs text-slate-500 font-mono">{acc.email}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 bg-blue-500/10 text-blue-600 border border-blue-500/20 text-xs font-bold rounded-full">
                        {ROLE_LABELS[acc.adminRole] || acc.adminRole}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500 max-w-xs">
                      <span title={describe(acc.adminPermissions).join('\n')} className="cursor-help underline decoration-dotted">
                        {acc.adminPermissions?.length || 0} of {Object.keys(permLabels).length} areas
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {acc.isActive ? (
                        <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-xs font-bold rounded-full">
                          Active
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 bg-red-500/10 text-red-600 border border-red-500/20 text-xs font-bold rounded-full">
                          Deactivated
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {acc.adminRole !== 'super_admin' && (
                        <button
                          onClick={() => handleDelete(acc.userId)}
                          className="p-1.5 text-slate-400 hover:text-red-600 transition"
                          title="Deactivate account"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Provision Admin Account</h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-500 hover:text-slate-900">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                    First Name
                  </label>
                  <input
                    type="text"
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    placeholder="Sarah"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    placeholder="Jenkins"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="sarah@afriteller.com"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                  Phone (optional)
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="08012345678"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                  RBAC Role
                </label>
                <select
                  value={form.adminRole}
                  onChange={(e) => setForm({ ...form, adminRole: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-emerald-500"
                >
                  {/* super_admin accounts are created with scripts/createSuperAdmin.js */}
                  <option value="admin">Admin</option>
                  <option value="support">Support</option>
                </select>
                {roleMap[form.adminRole] && (
                  <ul className="mt-2 space-y-0.5 text-[11px] text-slate-500 list-disc list-inside">
                    {describe(roleMap[form.adminRole]).map((d) => <li key={d}>{d}</li>)}
                  </ul>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
                  Initial Password
                </label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••••••"
                  minLength={8}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl disabled:opacity-50"
                >
                  {creating ? 'Creating…' : 'Create Staff Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}