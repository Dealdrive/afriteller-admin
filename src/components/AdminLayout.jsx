import { useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import { useAdminAuth } from '../context/useAdminAuth';
import { adminGetNavCounts } from '../api/adminApiServices';
import {
  LayoutDashboard,
  Users,
  Wallet,
  PiggyBank,
  HandCoins,
  Receipt,
  Bitcoin,
  CreditCard,
  FileCheck2,
  Gift,
  ArrowLeftRight,
  ShieldCheck,
  PhoneCall,
  Wifi,
  Ticket,
  Send,
  Sliders,
  ToggleLeft,
  UserCheck,
  AlertTriangle,
  History,
  Smartphone,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  WalletCards,
  Landmark,
  LifeBuoy,
  Coins,
  Vault,
  ChevronDown,
} from 'lucide-react';

// Each item needs a permission from server/config/adminPermissions.js;
// `count` names the live badge from GET /admin/nav-counts; `tag` is a
// small static label (e.g. a feature that isn't live yet).
const NAV_SECTIONS = [
  {
    title: 'Overview',
    items: [
      { name: 'Dashboard', path: '/', icon: LayoutDashboard, perm: 'dashboard' },
    ],
  },
  {
    title: 'Customers',
    items: [
      { name: 'Users', path: '/users', icon: Users, perm: 'users.view' },
      { name: 'Wallets', path: '/wallets', icon: Wallet, perm: 'transactions.view' },
      { name: 'KYC & Compliance', path: '/kyc', icon: ShieldCheck, perm: 'kyc', count: 'pendingKyc' },
      { name: 'Support Tickets', path: '/support', icon: LifeBuoy, perm: 'support', count: 'openTickets' },
    ],
  },
  {
    title: 'Products',
    items: [
      { name: 'Savings', path: '/savings', icon: PiggyBank, perm: 'transactions.view' },
      { name: 'Loans', path: '/loans', icon: HandCoins, perm: 'loans', count: 'pendingLoans' },
      { name: 'Bills Payment', path: '/bills', icon: Receipt, perm: 'transactions.view' },
      { name: 'Crypto', path: '/crypto', icon: Bitcoin, perm: 'transactions.view' },
      { name: 'Virtual Cards', path: '/virtual-cards', icon: CreditCard, perm: 'transactions.view', tag: 'Soon' },
      { name: 'Proof of Funds', path: '/proof-of-funds', icon: FileCheck2, perm: 'transactions.view' },
      { name: 'Referral Bonuses', path: '/referrals', icon: Gift, perm: 'transactions.view' },
    ],
  },
  {
    title: 'Money & Risk',
    items: [
      { name: 'Transactions Ledger', path: '/transactions', icon: ArrowLeftRight, perm: 'transactions.view' },
      { name: 'Fraud & Risk Holds', path: '/fraud', icon: AlertTriangle, perm: 'fraud', count: 'fraudHolds' },
    ],
  },
  {
    title: 'Growth',
    items: [
      { name: 'Marketing & Broadcasts', path: '/marketing', icon: Send, perm: 'marketing' },
      { name: 'Coupons & Cashbacks', path: '/coupons', icon: Ticket, perm: 'marketing' },
    ],
  },
  {
    title: 'Integrations',
    items: [
      { name: 'Crypto Assets', path: '/crypto-assets', icon: Coins, perm: 'settings' },
      { name: 'Crypto Treasury', path: '/crypto-treasury', icon: Vault, perm: 'treasury' },
      { name: 'Payment Gateways', path: '/gateways', icon: Landmark, perm: 'payments' },
      { name: 'StroWallet Settlement', path: '/strowallet', icon: WalletCards, perm: 'payments' },
      { name: 'Data Plans', path: '/data-plans', icon: Wifi, perm: 'payments' },
      { name: 'VTU Providers', path: '/vtu', icon: PhoneCall, perm: 'payments' },
    ],
  },
  {
    title: 'Settings & Security',
    items: [
      { name: 'Admin Staff & Roles', path: '/accounts', icon: UserCheck, perm: 'accounts' },
      { name: 'Service Feature Flags', path: '/services', icon: ToggleLeft, perm: 'settings' },
      { name: 'System Parameters', path: '/config', icon: Sliders, perm: 'settings' },
      { name: 'App Settings & Legal', path: '/settings', icon: Settings, perm: 'settings' },
      { name: 'Mobile App Versions', path: '/app-versions', icon: Smartphone, perm: 'settings' },
      { name: 'Audit Logs', path: '/audit-logs', icon: History, perm: 'audit' },
    ],
  },
];

const isActivePath = (itemPath, pathname) =>
  itemPath === '/'
    ? pathname === '/' || pathname === '/overview'
    : pathname === itemPath || pathname.startsWith(`${itemPath}/`);

// Collapsed sidebar sections are remembered per browser.
const COLLAPSE_KEY = 'admin_nav_collapsed';
const readCollapsed = () => {
  try { return JSON.parse(localStorage.getItem(COLLAPSE_KEY)) || {}; } catch { return {}; }
};

const ROLE_LABEL = { super_admin: 'Super Admin', admin: 'Admin', support: 'Support' };
const COUNTS_REFRESH_MS = 60 * 1000;

export default function AdminLayout() {
  const { admin, logout, hasPermission } = useAdminAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [counts, setCounts] = useState({});
  const [collapsed, setCollapsed] = useState(readCollapsed);

  const toggleSection = (title) =>
    setCollapsed((prev) => {
      const next = { ...prev, [title]: !prev[title] };
      try { localStorage.setItem(COLLAPSE_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
      return next;
    });

  useEffect(() => {
    let alive = true;
    const load = () =>
      adminGetNavCounts()
        .then((res) => alive && res?.data && setCounts(res.data))
        .catch(() => {});
    load();
    const timer = setInterval(load, COUNTS_REFRESH_MS);
    return () => { alive = false; clearInterval(timer); };
  }, [location.pathname]);

  const sections = NAV_SECTIONS
    .map((section) => ({ ...section, items: section.items.filter((item) => hasPermission(item.perm)) }))
    .filter((section) => section.items.length > 0);

  const displayName = [admin?.firstName, admin?.lastName].filter(Boolean).join(' ') || admin?.email || 'Administrator';

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 overflow-hidden font-sans">
      {/* ── Sidebar ── */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-slate-200 flex flex-col transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="h-16 px-6 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center font-black text-white text-lg shadow-lg shadow-emerald-500/20">
              A
            </div>
            <div>
              <div className="font-bold text-slate-900 tracking-wide text-base leading-none">
                AFRITELLER
              </div>
              <div className="text-[10px] uppercase font-bold tracking-widest text-emerald-600 mt-1">
                Admin Console
              </div>
            </div>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation List */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {sections.map((section) => {
            const hasActive = section.items.some((item) => isActivePath(item.path, location.pathname));
            const open = hasActive || !collapsed[section.title];
            const sectionBadge = section.items.reduce((n, item) => n + (item.count ? counts[item.count] || 0 : 0), 0);
            return (
              <div key={section.title}>
                <button
                  type="button"
                  onClick={() => toggleSection(section.title)}
                  disabled={hasActive}
                  aria-expanded={open}
                  className="w-full flex items-center justify-between px-3 mb-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase hover:text-slate-800 disabled:hover:text-slate-500"
                >
                  <span>{section.title}</span>
                  <span className="flex items-center gap-1.5">
                    {!open && sectionBadge > 0 && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />}
                    {!hasActive && <ChevronDown size={14} className={`transition-transform ${open ? '' : '-rotate-90'}`} />}
                  </span>
                </button>
                {open && (
                  <div className="space-y-0.5">
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const badge = item.count ? counts[item.count] : 0;
                      const isActive = isActivePath(item.path, location.pathname);

                      return (
                        <NavLink
                          key={item.path}
                          to={item.path}
                          onClick={() => setMobileOpen(false)}
                          className={`flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-colors duration-150 border ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'text-slate-600 border-transparent hover:text-slate-900 hover:bg-slate-100'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <Icon size={18} className={isActive ? 'text-emerald-600' : 'text-slate-400'} />
                            <span>{item.name}</span>
                          </div>
                          {badge > 0 && (
                            <span className="px-2 text-[11px] leading-5 font-bold bg-amber-50 text-amber-700 border border-amber-200 rounded-full">
                              {badge > 99 ? '99+' : badge}
                            </span>
                          )}
                          {item.tag && (
                            <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide bg-slate-100 text-slate-500 rounded-md">
                              {item.tag}
                            </span>
                          )}
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Admin User Footer */}
        <div className="p-4 border-t border-slate-200 bg-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center font-bold text-emerald-600 flex-shrink-0">
                {displayName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 truncate">{displayName}</div>
                <div className="text-xs text-slate-500 truncate">{ROLE_LABEL[admin?.adminRole] || 'Admin'}</div>
              </div>
            </div>
            <button
              onClick={logout}
              title="Sign Out"
              className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-500/10 rounded-lg transition"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Overlay for mobile drawer ── */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ── Main Content Area ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-50">
        {/* Top Header */}
        <header className="h-16 border-b border-slate-200 bg-white backdrop-blur px-6 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 text-slate-500 hover:text-slate-900 rounded-lg"
            >
              <Menu size={20} />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/" title="Alerts on the dashboard" className="relative p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition">
              <Bell size={18} />
              {counts.alerts > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-amber-400 rounded-full"></span>}
            </Link>
            <div className="hidden md:flex flex-col text-right">
              <span className="text-xs font-semibold text-slate-800">{admin?.email}</span>
              <span className="text-[10px] text-emerald-600">{ROLE_LABEL[admin?.adminRole] || 'Admin'}</span>
            </div>
          </div>
        </header>

        {/* View Port */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
