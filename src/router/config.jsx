import AdminProtectedRoute from '@/components/AdminProtectedRoute';
import AdminLayout from '@/components/AdminLayout';
import AdminLogin from '@/pages/AdminLogin';
import AdminOverview from '@/pages/AdminOverview';
import AdminUsers from '@/pages/AdminUsers';
import AdminTransactions from '@/pages/AdminTransactions';
import AdminKYC from '@/pages/AdminKYC';
import AdminGateways from '@/pages/AdminGateways';
import AdminDataPlans from '@/pages/AdminDataPlans';
import AdminVTU from '@/pages/AdminVTU';
import AdminStrowallet from '@/pages/AdminStrowallet';
import AdminCoupons from '@/pages/AdminCoupons';
import AdminMarketing from '@/pages/AdminMarketing';
import AdminConfig from '@/pages/AdminConfig';
import AdminServices from '@/pages/AdminServices';
import AdminAccounts from '@/pages/AdminAccounts';
import AdminFraud from '@/pages/AdminFraud';
import AdminAuditLogs from '@/pages/AdminAuditLogs';
import AdminLoans from '@/pages/AdminLoans';
import AdminAppVersions from '@/pages/AdminAppVersions';
import AdminAppSettings from '@/pages/AdminAppSettings';
import AdminSupport from '@/pages/AdminSupport';
import AdminAssets from '@/pages/AdminAssets';
import AdminWallets from '@/pages/AdminWallets';
import AdminSavings from '@/pages/AdminSavings';
import AdminBills from '@/pages/AdminBills';
import AdminCrypto from '@/pages/AdminCrypto';
import AdminTreasury from '@/pages/AdminTreasury';
import AdminVirtualCards from '@/pages/AdminVirtualCards';
import AdminProofOfFunds from '@/pages/AdminProofOfFunds';
import AdminReferrals from '@/pages/AdminReferrals';
import NotFound from '@/pages/NotFound';

// Page-level permission check (server/config/adminPermissions.js). The API
// enforces the same rules; this only keeps admins off pages they can't use.
const guard = (perm, element) => <AdminProtectedRoute requiredPermission={perm}>{element}</AdminProtectedRoute>;

const routes = [
  {
    path: '/login',
    element: <AdminLogin />,
  },
  {
    path: '/',
    element: (
      <AdminProtectedRoute>
        <AdminLayout />
      </AdminProtectedRoute>
    ),
    children: [
      { path: '', element: guard('dashboard', <AdminOverview />) },
      { path: 'overview', element: guard('dashboard', <AdminOverview />) },
      { path: 'users', element: guard('users.view', <AdminUsers />) },
      { path: 'transactions', element: guard('transactions.view', <AdminTransactions />) },
      { path: 'wallets', element: guard('transactions.view', <AdminWallets />) },
      { path: 'savings', element: guard('transactions.view', <AdminSavings />) },
      { path: 'bills', element: guard('transactions.view', <AdminBills />) },
      { path: 'crypto', element: guard('transactions.view', <AdminCrypto />) },
      { path: 'virtual-cards', element: guard('transactions.view', <AdminVirtualCards />) },
      { path: 'proof-of-funds', element: guard('transactions.view', <AdminProofOfFunds />) },
      { path: 'referrals', element: guard('transactions.view', <AdminReferrals />) },
      { path: 'kyc', element: guard('kyc', <AdminKYC />) },
      { path: 'crypto-assets', element: guard('settings', <AdminAssets />) },
      { path: 'crypto-treasury', element: guard('treasury', <AdminTreasury />) },
      { path: 'gateways', element: guard('payments', <AdminGateways />) },
      { path: 'data-plans', element: guard('payments', <AdminDataPlans />) },
      { path: 'vtu', element: guard('payments', <AdminVTU />) },
      { path: 'strowallet', element: guard('payments', <AdminStrowallet />) },
      { path: 'coupons', element: guard('marketing', <AdminCoupons />) },
      { path: 'marketing', element: guard('marketing', <AdminMarketing />) },
      { path: 'config', element: guard('settings', <AdminConfig />) },
      { path: 'services', element: guard('settings', <AdminServices />) },
      { path: 'accounts', element: guard('accounts', <AdminAccounts />) },
      { path: 'loans', element: guard('loans', <AdminLoans />) },
      { path: 'fraud', element: guard('fraud', <AdminFraud />) },
      { path: 'support', element: guard('support', <AdminSupport />) },
      { path: 'audit-logs', element: guard('audit', <AdminAuditLogs />) },
      { path: 'app-versions', element: guard('settings', <AdminAppVersions />) },
      { path: 'settings', element: guard('settings', <AdminAppSettings />) },
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    path: '*',
    element: <NotFound />,
  },
];

export default routes;
