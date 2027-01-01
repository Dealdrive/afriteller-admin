import adminApiClient from './adminApiClient';

// ── Admin Auth ────────────────────────────────────────────────
export const adminLogin = async (credentials) => {
  const res = await adminApiClient.post('/auth/admin/login', credentials);
  if (res.data?.token) {
    localStorage.setItem('admin_token', res.data.token);
    localStorage.setItem('admin_user', JSON.stringify(res.data.user || res.data));
  }
  return res.data;
};

export const adminGetMe = async () => {
  const res = await adminApiClient.get('/auth/me');
  return res.data;
};

export const adminLogout = () => {
  localStorage.removeItem('admin_token');
  localStorage.removeItem('admin_user');
  window.location.href = '/login';
};

// ── Admin Overview & Analytics ────────────────────────────────
export const adminGetOverview = async () => {
  const res = await adminApiClient.get('/admin/overview');
  return res.data;
};

export const adminGetNavCounts = async () => {
  const res = await adminApiClient.get('/admin/nav-counts');
  return res.data;
};

// ── User Management ───────────────────────────────────────────
export const adminGetUsers = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  const res = await adminApiClient.get(`/admin/users?${query}`);
  return res.data;
};

export const adminGetUserById = async (userId) => {
  const res = await adminApiClient.get(`/admin/users/${userId}`);
  return res.data;
};

export const adminSuspendUser = async (userId, reason) => {
  const res = await adminApiClient.patch(`/admin/users/${userId}/suspend`, { reason });
  return res.data;
};

export const adminUnsuspendUser = async (userId) => {
  const res = await adminApiClient.patch(`/admin/users/${userId}/unsuspend`);
  return res.data;
};

export const adminAdjustUserBalance = async (userId, data) => {
  const res = await adminApiClient.patch(`/admin/users/${userId}/adjust-balance`, data);
  return res.data;
};

export const adminDeleteUser = async (userId, confirm) => {
  const res = await adminApiClient.delete(`/admin/users/${userId}/delete`, {
    data: { confirm },
  });
  return res.data;
};

// ── Admin Staff & RBAC Accounts ──────────────────────────────
export const adminGetAccounts = async () => {
  const res = await adminApiClient.get('/admin/accounts');
  return res.data;
};

export const adminCreateAccount = async (data) => {
  const res = await adminApiClient.post('/admin/accounts', data);
  return res.data;
};

export const adminDeleteAccount = async (userId) => {
  const res = await adminApiClient.delete(`/admin/accounts/${userId}`);
  return res.data;
};

// ── Unified Transactions ─────────────────────────────────────
export const adminGetTransactions = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  const res = await adminApiClient.get(`/admin/transactions?${query}`);
  return res.data;
};

export const adminUpdateTransactionStatus = async (txId, status, note = '') => {
  const res = await adminApiClient.patch(`/admin/transactions/${txId}/status`, { status, note });
  return res.data;
};

// ── KYC & Compliance ──────────────────────────────────────────
export const adminGetKYCList = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  const res = await adminApiClient.get(`/admin/kyc?${query}`);
  return res.data;
};

export const adminGetKYCById = async (userId) => {
  const res = await adminApiClient.get(`/admin/kyc/${userId}`);
  return res.data;
};

export const adminStartKYCReview = async (userId) => {
  const res = await adminApiClient.patch(`/admin/kyc/${userId}/start-review`);
  return res.data;
};

export const adminApproveKYC = async (userId, data = {}) => {
  const res = await adminApiClient.patch(`/admin/kyc/${userId}/approve`, data);
  return res.data;
};

export const adminRejectKYC = async (userId, reason) => {
  const res = await adminApiClient.patch(`/admin/kyc/${userId}/reject`, { reason });
  return res.data;
};

export const adminRequestKYCResubmission = async (userId, message, requiredFields = []) => {
  const res = await adminApiClient.patch(`/admin/kyc/${userId}/request-info`, { message, requiredFields });
  return res.data;
};

// ── Fraud & Risk Management ──────────────────────────────────
export const adminGetFraudHolds = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  const res = await adminApiClient.get(`/admin/fraud/holds?${query}`);
  return res.data;
};

export const adminGetFraudStats = async () => {
  const res = await adminApiClient.get('/admin/fraud/stats');
  return res.data;
};

export const adminReleaseFraudHold = async (id, note = '') => {
  const res = await adminApiClient.patch(`/admin/fraud/holds/${id}/release`, { note });
  return res.data;
};

export const adminRejectFraudHold = async (id, reason = '') => {
  const res = await adminApiClient.patch(`/admin/fraud/holds/${id}/reject`, { reason });
  return res.data;
};

// ── Provider Liquidity & Balances ─────────────────────────────
export const adminGetProviderBalances = async () => {
  const res = await adminApiClient.get('/admin/provider-balances');
  return res.data;
};

// ── Payment Gateways (Multi-Provider Orchestration) ───────────
export const adminGetGateways = async () => {
  const res = await adminApiClient.get('/admin/gateways');
  return res.data;
};

export const adminSwitchGateway = async (service, gateway) => {
  const res = await adminApiClient.post('/admin/gateways/switch', { service, gateway });
  return res.data;
};

export const adminTestGateway = async (gateway) => {
  const res = await adminApiClient.post(`/admin/gateways/test/${gateway}`);
  return res.data;
};

export const adminEnableGateway = async (gateway) => {
  const res = await adminApiClient.post(`/admin/gateways/${gateway}/enable`);
  return res.data;
};

export const adminDisableGateway = async (gateway) => {
  const res = await adminApiClient.post(`/admin/gateways/${gateway}/disable`);
  return res.data;
};

// ── VTU Providers & Telecom Routing (Multi-Provider) ─────────
export const adminGetVTUProvider = async () => {
  const res = await adminApiClient.get('/admin/vtu/provider');
  return res.data;
};

export const adminSetVTUProvider = async (service, provider) => {
  const res = await adminApiClient.post('/admin/vtu/provider', { service, provider });
  return res.data;
};

export const adminTestVTUProvider = async () => {
  const res = await adminApiClient.get('/admin/vtu/provider/test');
  return res.data;
};

export const adminGetAirtimeNigeriaBalance = async () => {
  const res = await adminApiClient.get('/admin/vtu/provider/balance');
  return res.data;
};

export const adminGetStrowalletVtuBalance = async () => {
  const res = await adminApiClient.get('/admin/vtu/provider/stw/balance');
  return res.data;
};

// ── StroWallet Settlement & Agency Banking ────────────────────
export const adminGetStrowalletBalance = async () => {
  const res = await adminApiClient.get('/admin/strowallet/balance');
  return res.data;
};

export const adminGetStrowalletBanks = async () => {
  const res = await adminApiClient.get('/admin/strowallet/banks');
  return res.data;
};

export const adminResolveStrowalletAccount = async (accountNumber, bankCode) => {
  const res = await adminApiClient.post('/admin/strowallet/resolve-account', { accountNumber, bankCode });
  return res.data;
};

export const adminStrowalletWithdraw = async (payload) => {
  const res = await adminApiClient.post('/admin/strowallet/withdraw', payload);
  return res.data;
};

// ── App Settings (Branding, Contact, Legal, FAQ) ──────────────
export const adminGetAppSettingsBranding = async () => {
  const res = await adminApiClient.get('/admin/app-settings/branding');
  return res.data;
};

export const adminUpdateAppSettingsBranding = async (data) => {
  const res = await adminApiClient.patch('/admin/app-settings/branding', data);
  return res.data;
};

export const adminGetAppSettingsContact = async () => {
  const res = await adminApiClient.get('/admin/app-settings/contact');
  return res.data;
};

export const adminUpdateAppSettingsContact = async (data) => {
  const res = await adminApiClient.patch('/admin/app-settings/contact', data);
  return res.data;
};

export const adminGetAppSettingsLegal = async () => {
  const res = await adminApiClient.get('/admin/app-settings/legal');
  return res.data;
};

export const adminUpdateAppSettingsLegal = async (data) => {
  const res = await adminApiClient.patch('/admin/app-settings/legal', data);
  return res.data;
};

export const adminGetFAQs = async () => {
  const res = await adminApiClient.get('/admin/app-settings/faq');
  return res.data;
};

export const adminCreateFAQ = async (data) => {
  const res = await adminApiClient.post('/admin/app-settings/faq', data);
  return res.data;
};

export const adminUpdateFAQ = async (id, data) => {
  const res = await adminApiClient.patch(`/admin/app-settings/faq/${id}`, data);
  return res.data;
};

export const adminDeleteFAQ = async (id) => {
  const res = await adminApiClient.delete(`/admin/app-settings/faq/${id}`);
  return res.data;
};

// ── System Configuration (Parameters, Fees, Limits, Groups) ──
export const adminGetServices = async () => {
  const res = await adminApiClient.get('/admin/services');
  return res.data;
};

export const adminToggleService = async (key, enabled) => {
  const res = await adminApiClient.patch(`/admin/services/${key}`, { enabled });
  return res.data;
};

export const adminGetConfig = async (group = '') => {
  const res = await adminApiClient.get(`/admin/config${group ? `?group=${group}` : ''}`);
  return res.data;
};

export const adminUpdateBulkConfig = async (settings) => {
  const res = await adminApiClient.patch('/admin/config', { settings });
  return res.data;
};

export const adminResetConfigGroup = async (group) => {
  const res = await adminApiClient.post(`/admin/config/reset/${group}`);
  return res.data;
};

// ── Data Plans ────────────────────────────────────────────────
export const adminGetDataStats = async () => {
  const res = await adminApiClient.get('/admin/data/stats');
  return res.data;
};

export const adminGetDataPlans = async (params = {}) => {
  let query = '';
  if (typeof params === 'string') {
    query = params ? `?network=${params}` : '';
  } else if (params && typeof params === 'object') {
    const searchParams = new URLSearchParams();
    if (params.network && params.network !== 'ALL') searchParams.append('network', params.network);
    if (params.source) searchParams.append('source', params.source);
    if (params.showAll !== undefined) searchParams.append('showAll', String(params.showAll));
    const qs = searchParams.toString();
    query = qs ? `?${qs}` : '';
  }
  const res = await adminApiClient.get(`/admin/data/plans${query}`);
  return res.data;
};

export const adminSyncDataPlans = async (network = 'ALL') => {
  const net = typeof network === 'object' ? network.network || 'ALL' : network;
  const res = await adminApiClient.post(`/admin/data/sync?network=${encodeURIComponent(net)}`);
  return res.data;
};

export const adminCreateCustomDataPlan = async (data) => {
  const res = await adminApiClient.post('/admin/data/plans', data);
  return res.data;
};

export const adminUpdateDataPlan = async (id, data) => {
  const res = await adminApiClient.patch(`/admin/data/plans/${id}`, data);
  return res.data;
};

export const adminResetDataPlanPrice = async (id) => {
  const res = await adminApiClient.patch(`/admin/data/plans/${id}/reset-price`);
  return res.data;
};

export const adminBulkUpdateDataPlans = async (data) => {
  const res = await adminApiClient.patch('/admin/data/bulk', data);
  return res.data;
};

export const adminDeleteDataPlan = async (id) => {
  const res = await adminApiClient.delete(`/admin/data/plans/${id}`);
  return res.data;
};

// ── Coupons & Promotions ──────────────────────────────────────
export const adminGetCoupons = async () => {
  const res = await adminApiClient.get('/admin/coupons');
  return res.data;
};

export const adminCreateCoupon = async (data) => {
  const res = await adminApiClient.post('/admin/coupons', data);
  return res.data;
};

export const adminToggleCoupon = async (id, isActive) => {
  const res = await adminApiClient.patch(`/admin/coupons/${id}`, { isActive });
  return res.data;
};

export const adminDeleteCoupon = async (id) => {
  const res = await adminApiClient.delete(`/admin/coupons/${id}`);
  return res.data;
};

// ── Marketing Campaigns ───────────────────────────────────────
export const adminGetMarketingCampaigns = async () => {
  const res = await adminApiClient.get('/admin/marketing/campaigns');
  return res.data;
};

export const adminGetMarketingStats = async () => {
  const res = await adminApiClient.get('/admin/marketing/stats');
  return res.data;
};

export const adminCreateMarketingCampaign = async (data) => {
  const res = await adminApiClient.post('/admin/marketing/campaigns', data);
  return res.data;
};

export const adminSendMarketingCampaign = async (id) => {
  const res = await adminApiClient.post(`/admin/marketing/campaigns/${id}/send`);
  return res.data;
};

// ── Crypto Assets (coins per network) ─────────────────────────
export const adminGetAssets = async () => {
  const res = await adminApiClient.get('/admin/assets');
  return res.data;
};

export const adminAddAsset = async (data) => {
  const res = await adminApiClient.post('/admin/currencies', data);
  return res.data;
};

export const adminUpdateAsset = async (id, data) => {
  const res = await adminApiClient.patch(`/admin/currencies/${id}`, data);
  return res.data;
};

export const adminDeleteAsset = async (id) => {
  const res = await adminApiClient.delete(`/admin/currencies/${id}?hard=true`);
  return res.data;
};

export const adminSyncAssetPrices = async () => {
  const res = await adminApiClient.post('/admin/currencies/sync-prices');
  return res.data;
};

// ── Crypto Treasury (platform wallets) ────────────────────────
// Key-changing calls need a super admin's password in the body.
export const adminGetTreasury = async () => {
  const res = await adminApiClient.get('/admin/crypto/treasury');
  return res.data;
};

// role: 'hot' (payouts + gas) | 'receiver' (deposits are swept there)
export const adminGenerateTreasuryWallet = async (network, role, password) => {
  const res = await adminApiClient.post(`/admin/crypto/treasury/${network}/${role}/generate`, { password });
  return res.data;
};

export const adminImportTreasuryWallet = async (network, role, { privateKey, mnemonic, password }) => {
  const res = await adminApiClient.post(`/admin/crypto/treasury/${network}/${role}/import`, { privateKey, mnemonic, password });
  return res.data;
};

export const adminWatchTreasuryReceiver = async (network, { address, password }) => {
  const res = await adminApiClient.post(`/admin/crypto/treasury/${network}/receiver/watch`, { address, password });
  return res.data;
};

export const adminTransferTreasuryFunds = async (walletId, { currency, amount, password }) => {
  const res = await adminApiClient.post(`/admin/crypto/treasury/wallets/${walletId}/transfer`, { currency, amount, password });
  return res.data;
};

export const adminConfirmTreasuryBackup = async (walletId) => {
  const res = await adminApiClient.post(`/admin/crypto/treasury/wallets/${walletId}/confirm-backup`);
  return res.data;
};

export const adminExportTreasuryWallet = async (walletId, password) => {
  const res = await adminApiClient.post(`/admin/crypto/treasury/wallets/${walletId}/export`, { password });
  return res.data;
};

export const adminRetireTreasuryWallet = async (walletId, { password, confirmAddress }) => {
  const res = await adminApiClient.post(`/admin/crypto/treasury/wallets/${walletId}/retire`, { password, confirmAddress });
  return res.data;
};

export const adminDeleteTreasuryWallet = async (walletId, { password, confirmAddress }) => {
  const res = await adminApiClient.post(`/admin/crypto/treasury/wallets/${walletId}/delete`, { password, confirmAddress });
  return res.data;
};

export const adminEncryptCustomerKeys = async (password) => {
  const res = await adminApiClient.post('/admin/crypto/treasury/encrypt-customer-keys', { password });
  return res.data;
};

// ── Support Tickets ───────────────────────────────────────────
export const adminGetSupportTickets = async (params = {}) => {
  const query = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString();
  const res = await adminApiClient.get(`/admin/support/tickets${query ? `?${query}` : ''}`);
  return res.data;
};

export const adminGetSupportTicket = async (ticketId) => {
  const res = await adminApiClient.get(`/admin/support/tickets/${encodeURIComponent(ticketId)}`);
  return res.data;
};

export const adminReplySupportTicket = async (ticketId, message, resolve = false) => {
  const res = await adminApiClient.post(`/admin/support/tickets/${encodeURIComponent(ticketId)}/reply`, { message, resolve });
  return res.data;
};

export const adminSetSupportTicketStatus = async (ticketId, status) => {
  const res = await adminApiClient.patch(`/admin/support/tickets/${encodeURIComponent(ticketId)}/status`, { status });
  return res.data;
};

// ── Audit Logs ────────────────────────────────────────────────
export const adminGetAuditLogs = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  const res = await adminApiClient.get(`/admin/audit-logs?${query}`);
  return res.data;
};

export const adminGetAuditSummary = async () => {
  const res = await adminApiClient.get('/admin/audit-logs/summary');
  return res.data;
};

// ── Product pages ─────────────────────────────────────────────
const getWithParams = async (path, params = {}) => {
  const res = await adminApiClient.get(path, { params });
  return res.data;
};
export const adminGetWallets        = (params) => getWithParams('/admin/wallets', params);
export const adminGetSavings        = (params) => getWithParams('/admin/savings', params);
export const adminGetCryptoSummary  = () => getWithParams('/admin/crypto/summary');
export const adminGetReferrals      = (params) => getWithParams('/admin/referrals', params);
export const adminGetProofOfFunds   = (params) => getWithParams('/admin/proof-of-funds', params);

// ── Alerts ────────────────────────────────────────────────────
export const adminGetAlerts = async (params = {}) => {
  const res = await adminApiClient.get('/admin/alerts', { params });
  return res.data;
};

// body: { ids: [...] } or { all: true }
export const adminDismissAlerts = async (body) => {
  const res = await adminApiClient.patch('/admin/alerts/dismiss', body);
  return res.data;
};

// ── App Versions ──────────────────────────────────────────────
export const adminGetAppVersions = async () => {
  const res = await adminApiClient.get('/admin/app-version');
  return res.data;
};

export const adminUpdateAppVersion = async (platform, data) => {
  const res = await adminApiClient.put(`/admin/app-version/${platform}`, data);
  return res.data;
};

// ── Loans & Credit ────────────────────────────────────────────
export const adminGetLoans = (params) => getWithParams('/admin/loans', params);

// Full loan record, with short-lived links to collateral photos and documents.
export const adminGetLoan = async (id) => {
  const res = await adminApiClient.get(`/admin/loans/${id}`);
  return res.data;
};

export const adminLoanAction = async (id, data) => {
  const res = await adminApiClient.post(`/admin/loans/${id}/action`, data);
  return res.data;
};
