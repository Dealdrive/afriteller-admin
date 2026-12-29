import { useEffect, useState } from 'react';
import {
  Vault, KeyRound, Download, Upload, Plus, Copy, Check, X, ShieldAlert, Fuel, Lock, Archive, Trash2,
  ArrowRightLeft, Eye, Flame, Inbox,
} from 'lucide-react';
import { toast } from 'react-toastify';
import {
  adminGetTreasury,
  adminGenerateTreasuryWallet,
  adminImportTreasuryWallet,
  adminWatchTreasuryReceiver,
  adminTransferTreasuryFunds,
  adminConfirmTreasuryBackup,
  adminExportTreasuryWallet,
  adminRetireTreasuryWallet,
  adminDeleteTreasuryWallet,
  adminEncryptCustomerKeys,
} from '@/api/adminApiServices';
import { PageHeader, formatNumber, formatDate } from '@/components/AdminUI';

// The platform's BNB Smart Chain wallets:
//   Hot wallet      — pays crypto withdrawals and the BNB gas for sweeping
//                     customer deposits. Keep only what payouts need in it.
//   Receiver wallet — every customer deposit is swept here. Can be a
//                     watch-only address whose key stays offline.
// Keys are stored encrypted on the server. Creating, importing, exporting,
// moving funds, retiring or deleting needs a super admin and their password.

const input = 'w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500';
const label = 'block text-xs font-semibold uppercase text-slate-500 mb-1.5';
const errMsg = (err, fallback) => err?.response?.data?.message || fallback;

const ROLE_INFO = {
  hot: {
    title: 'Hot wallet',
    icon: Flame,
    blurb: 'Pays customer crypto withdrawals and the BNB gas for sweeping deposits. Keep enough BNB for gas plus what you expect to pay out.',
  },
  receiver: {
    title: 'Receiver wallet',
    icon: Inbox,
    blurb: 'Every customer deposit is swept here. Move funds to the hot wallet when payouts need topping up.',
  },
};

function CopyButton({ value }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard.writeText(value).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); })}
      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
    >
      {done ? <Check size={13} /> : <Copy size={13} />} {done ? 'Copied' : 'Copy'}
    </button>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-lg space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          <button type="button" onClick={onClose} className="text-slate-500 hover:text-slate-900"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function SecretBlock({ title, value, mono = true }) {
  if (!value) return null;
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-semibold uppercase text-slate-500">{title}</span>
        <CopyButton value={value} />
      </div>
      <p className={`text-sm text-slate-900 break-all select-all ${mono ? 'font-mono' : ''}`}>{value}</p>
    </div>
  );
}

function BackupView({ backup, address }) {
  return (
    <div className="space-y-3">
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 flex gap-2">
        <ShieldAlert size={16} className="shrink-0 mt-0.5" />
        <span>Anyone with this can move every coin in the wallet. Store it offline (password manager or paper), never in chat or email.</span>
      </div>
      <SecretBlock title="Address" value={address} />
      <SecretBlock title="Recovery phrase" value={backup.mnemonic} mono={false} />
      <SecretBlock title={`Private key — ${backup.format}`} value={backup.privateKey} />
    </div>
  );
}

function WalletCard({ role, slot, coins, network, nativeSymbol, minGas, canManage, encryptionReady, onAction }) {
  const info = ROLE_INFO[role];
  const Icon = info.icon;
  const w = slot.wallet;
  const balances = coins.map((c) => ({ currency: c.currency, value: role === 'hot' ? c.hot : c.receiver, error: c.error }));

  let badge;
  if (w?.watchOnly) badge = <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">Watch-only</span>;
  else if (w) badge = <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">Active</span>;
  else if (slot.usingLegacyEnv) badge = <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">Using .env</span>;
  else badge = <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">Not set up</span>;

  const btn = 'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold disabled:opacity-50';

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0"><Icon size={18} /></div>
          <div>
            <h2 className="text-base font-black text-slate-900">{info.title}</h2>
            <p className="text-xs text-slate-500 mt-0.5 max-w-sm">{info.blurb}</p>
          </div>
        </div>
        {badge}
      </div>

      {slot.address ? (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase text-slate-500">Address</span>
            <CopyButton value={slot.address} />
          </div>
          <p className="font-mono text-xs text-slate-900 break-all mt-1">{slot.address}</p>
          {w && (
            <p className="text-[11px] text-slate-500 mt-2">
              {{ generated: 'Generated', imported: 'Imported', watch_only: 'Added (watch-only)' }[w.source]} {formatDate(w.createdAt)}
              {w.exportCount > 0 && ` · key exported ${w.exportCount}× (last ${formatDate(w.lastExportedAt, true)})`}
            </p>
          )}
          {w?.keyMismatch && (
            <p className="text-[11px] text-red-700 font-semibold mt-1">
              Encrypted with a different WALLET_ENCRYPTION_KEY than this server's (e.g. created on another server). It can't sign or be exported here — delete it and set up a new one.
            </p>
          )}
          {w && !w.watchOnly && !w.backupConfirmedAt && !w.keyMismatch && (
            <p className="text-[11px] text-amber-700 font-semibold mt-1">Backup not confirmed — export the key and store it safely.</p>
          )}
        </div>
      ) : role === 'receiver' ? (
        <p className="text-sm text-slate-500">No receiver yet — deposits are swept to the hot wallet until you set one.</p>
      ) : (
        <p className="text-sm text-slate-500">No hot wallet yet — crypto withdrawals are paused and token deposits can't be swept (no gas).</p>
      )}

      {slot.usingLegacyEnv && !w && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
          {role === 'hot'
            ? <>Still signing with the private key in <code>.env</code>. Import that key here to move it into the encrypted store, then remove it from <code>.env</code>.</>
            : <>Using the receiver address from <code>.env</code>. Add it here as watch-only (or import its key), then remove it from <code>.env</code>.</>}
        </p>
      )}

      {role === 'hot' && slot.lowGas && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3 flex gap-2">
          <Fuel size={14} className="shrink-0 mt-0.5" />
          Low on {nativeSymbol} for gas (keep at least {minGas} {nativeSymbol}). Token deposits can't be swept and payouts may fail.
        </p>
      )}

      {slot.address && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {balances.map((b) => (
            <div key={b.currency} className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
              <div className="text-[11px] font-semibold text-slate-500">{b.currency}</div>
              <div className="text-sm font-bold text-slate-900">
                {b.value == null ? (b.error ? <span className="text-red-600 text-xs" title={b.error}>unavailable</span> : '—') : formatNumber(b.value, 6)}
              </div>
            </div>
          ))}
        </div>
      )}

      {canManage && (
        <div className="flex flex-wrap gap-2">
          {!w ? (
            <>
              <button disabled={!encryptionReady} onClick={() => onAction({ type: 'generate', network, role })} className={`${btn} bg-emerald-600 hover:bg-emerald-700 text-white`}>
                <Plus size={14} /> Generate
              </button>
              <button disabled={!encryptionReady} onClick={() => onAction({ type: 'import', network, role })} className={`${btn} bg-white hover:bg-slate-50 text-slate-800 border border-slate-200`}>
                <Upload size={14} /> Import key
              </button>
              {role === 'receiver' && (
                <button onClick={() => onAction({ type: 'watch', network, role })} className={`${btn} bg-white hover:bg-slate-50 text-slate-800 border border-slate-200`}>
                  <Eye size={14} /> Use address only
                </button>
              )}
            </>
          ) : (
            <>
              {!w.watchOnly && !w.keyMismatch && (
                <>
                  <button onClick={() => onAction({ type: 'transfer', wallet: w })} className={`${btn} bg-emerald-600 hover:bg-emerald-700 text-white`}>
                    <ArrowRightLeft size={14} /> Send to {role === 'hot' ? 'receiver' : 'hot wallet'}
                  </button>
                  <button onClick={() => onAction({ type: 'export', wallet: w })} className={`${btn} bg-white hover:bg-slate-50 text-slate-800 border border-slate-200`}>
                    <Download size={14} /> Export key
                  </button>
                </>
              )}
              <button onClick={() => onAction({ type: 'retire', wallet: w })} className={`${btn} bg-white hover:bg-red-50 text-red-700 border border-red-200`}>
                <Archive size={14} /> Retire
              </button>
              <button onClick={() => onAction({ type: 'delete', wallet: w })} className={`${btn} bg-red-600 hover:bg-red-700 text-white`}>
                <Trash2 size={14} /> Delete
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function AdminTreasury() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  // { type: 'generate'|'import'|'watch'|'transfer'|'export'|'retire'|'delete'|'encrypt', network?, role?, wallet? }
  const [action, setAction] = useState(null);
  const [password, setPassword] = useState('');
  const [form, setForm] = useState({ privateKey: '', mnemonic: '', address: '', confirmAddress: '', currency: 'BNB', amount: '' });
  const [revealed, setRevealed] = useState(null); // { backup, address, walletId?, fromGenerate }

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminGetTreasury();
      setData(res?.data || null);
    } catch (err) {
      toast.error(errMsg(err, 'Failed to load the treasury'));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const open = (next) => {
    setPassword('');
    setForm({ privateKey: '', mnemonic: '', address: '', confirmAddress: '', currency: 'BNB', amount: '' });
    setAction(next);
  };
  const close = () => { if (!busy) setAction(null); };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const closeRevealed = async () => {
    if (revealed?.fromGenerate && revealed.walletId) {
      await adminConfirmTreasuryBackup(revealed.walletId).catch(() => {});
    }
    setRevealed(null); // secrets leave memory with the modal
    load();
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { type } = action;
      let res;
      if (type === 'generate') {
        res = await adminGenerateTreasuryWallet(action.network, action.role, password);
        setAction(null);
        setRevealed({ backup: res.data.backup, address: res.data.wallet.address, walletId: res.data.wallet.id, fromGenerate: true });
        return;
      }
      if (type === 'export') {
        res = await adminExportTreasuryWallet(action.wallet.id, password);
        setAction(null);
        const d = res.data;
        setRevealed({ backup: { privateKey: d.privateKey, format: d.format, mnemonic: d.mnemonic }, address: d.address });
        return;
      }
      if (type === 'import') res = await adminImportTreasuryWallet(action.network, action.role, { privateKey: form.privateKey, mnemonic: form.mnemonic, password });
      if (type === 'watch') res = await adminWatchTreasuryReceiver(action.network, { address: form.address, password });
      if (type === 'transfer') res = await adminTransferTreasuryFunds(action.wallet.id, { currency: form.currency, amount: form.amount, password });
      if (type === 'retire') res = await adminRetireTreasuryWallet(action.wallet.id, { password, confirmAddress: form.confirmAddress });
      if (type === 'delete') res = await adminDeleteTreasuryWallet(action.wallet.id, { password, confirmAddress: form.confirmAddress });
      if (type === 'encrypt') res = await adminEncryptCustomerKeys(password);
      toast.success(res?.message || 'Done');
      setAction(null);
      load();
    } catch (err) {
      toast.error(errMsg(err, 'Action failed'));
    } finally {
      setBusy(false);
      setPassword('');
    }
  };

  const canManage = Boolean(data?.canManage);
  const roleTitle = (r) => ROLE_INFO[r]?.title.toLowerCase();
  const titles = action && {
    generate: `Generate ${roleTitle(action.role)}`,
    import:   `Import ${roleTitle(action.role)}`,
    watch:    'Receiver address (watch-only)',
    transfer: `Send from the ${roleTitle(action.wallet?.role)} to the ${action.wallet?.role === 'hot' ? 'receiver wallet' : 'hot wallet'}`,
    export:   'Export wallet key',
    retire:   'Retire wallet',
    delete:   'Delete wallet',
    encrypt:  'Encrypt customer deposit keys',
  };
  const submitLabel = { generate: 'Generate', import: 'Import', watch: 'Save address', transfer: 'Send', export: 'Show key', retire: 'Retire wallet', delete: 'Delete wallet', encrypt: 'Encrypt' };
  const danger = action && ['retire', 'delete'].includes(action.type);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Vault}
        title="Crypto Treasury"
        subtitle="BNB Smart Chain hot wallet (payouts + gas) and receiver wallet (deposits)"
        onRefresh={load}
        loading={loading}
      />

      {data && !data.encryptionReady && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-sm text-red-800 flex gap-3">
          <Lock size={18} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Encryption key missing</p>
            <p className="mt-1">
              Run <code className="bg-red-100 px-1 rounded">node scripts/generateWalletEncryptionKey.js</code> on the server, add the printed
              <code className="bg-red-100 px-1 rounded mx-1">WALLET_ENCRYPTION_KEY</code> to <code className="bg-red-100 px-1 rounded">.env</code>, back it up somewhere safe and restart. Wallets with stored keys can't be created until then.
            </p>
          </div>
        </div>
      )}

      {data?.plainCustomerKeys > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-900 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <div className="flex gap-3">
            <ShieldAlert size={18} className="shrink-0 mt-0.5" />
            <span><strong>{formatNumber(data.plainCustomerKeys)}</strong> customer deposit wallet{data.plainCustomerKeys === 1 ? ' is' : 's are'} still stored without encryption.</span>
          </div>
          {canManage && data.encryptionReady && (
            <button onClick={() => open({ type: 'encrypt' })} className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold whitespace-nowrap">
              Encrypt now
            </button>
          )}
        </div>
      )}

      {!canManage && data && (
        <p className="text-xs text-slate-500">You can view the treasury. Setting up wallets, moving funds and exporting keys needs a super admin.</p>
      )}

      {(data?.networks || []).map((n) => (
        <div key={n.network} className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <WalletCard role="hot" slot={n.hot} coins={n.coins} network={n.network} nativeSymbol={n.nativeSymbol} minGas={n.minGas}
              canManage={canManage} encryptionReady={data.encryptionReady} onAction={open} />
            <WalletCard role="receiver" slot={n.receiver} coins={n.coins} network={n.network} nativeSymbol={n.nativeSymbol} minGas={n.minGas}
              canManage={canManage} encryptionReady={data.encryptionReady} onAction={open} />
          </div>

          {/* Coverage: platform holdings vs what customers are owed */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Coverage</h3>
              <p className="text-xs text-slate-500">What customers can withdraw against what the platform wallets hold. Payouts come from the hot wallet only.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="text-left font-semibold px-4 py-2">Coin</th>
                    <th className="text-right font-semibold px-4 py-2">Hot wallet</th>
                    <th className="text-right font-semibold px-4 py-2">Receiver</th>
                    <th className="text-right font-semibold px-4 py-2">Owed to customers</th>
                    <th className="text-right font-semibold px-4 py-2">Short overall</th>
                  </tr>
                </thead>
                <tbody>
                  {n.coins.map((c) => (
                    <tr key={c.currency} className="border-t border-slate-100">
                      <td className="px-4 py-2 font-semibold text-slate-900">{c.currency}</td>
                      <td className="px-4 py-2 text-right">{c.hot == null ? '—' : formatNumber(c.hot, 6)}</td>
                      <td className="px-4 py-2 text-right">{c.receiver == null ? '—' : formatNumber(c.receiver, 6)}</td>
                      <td className="px-4 py-2 text-right">{formatNumber(c.customersHold, 6)}</td>
                      <td className={`px-4 py-2 text-right ${c.shortfall > 0 ? 'text-red-700 font-bold' : 'text-slate-500'}`}>
                        {c.shortfall == null ? '—' : c.shortfall > 0 ? formatNumber(c.shortfall, 6) : 'Covered'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {n.retired.length > 0 && (
            <details className="bg-white border border-slate-200 rounded-2xl p-4 text-xs">
              <summary className="cursor-pointer text-slate-600 font-semibold">Retired wallets ({n.retired.length})</summary>
              <ul className="mt-3 space-y-2">
                {n.retired.map((w) => (
                  <li key={w.id} className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                    <p className="font-mono break-all text-slate-800">{w.address}</p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-slate-500">{ROLE_INFO[w.role]?.title} · retired {formatDate(w.retiredAt)}</span>
                      {canManage && (
                        <span className="flex items-center gap-3">
                          {!w.watchOnly && !w.keyMismatch && (
                            <button onClick={() => open({ type: 'export', wallet: w })} className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                              <KeyRound size={12} /> Export
                            </button>
                          )}
                          <button onClick={() => open({ type: 'delete', wallet: w })} className="inline-flex items-center gap-1 font-semibold text-red-700">
                            <Trash2 size={12} /> Delete
                          </button>
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      ))}

      {action && (
        <Modal title={titles[action.type]} onClose={close}>
          <form onSubmit={submit} className="space-y-4">
            {action.type === 'generate' && (
              <p className="text-sm text-slate-600">
                A new BSC wallet is created and its key is stored encrypted. You'll see the recovery phrase once right after — save it before closing.
              </p>
            )}
            {action.type === 'import' && (
              <>
                <p className="text-sm text-slate-600">Paste the recovery phrase or private key of the BSC wallet to use. It is encrypted before it is saved.</p>
                <div>
                  <label className={label}>Recovery phrase</label>
                  <textarea rows={3} value={form.mnemonic} onChange={set('mnemonic')} className={input} autoComplete="off" spellCheck={false} placeholder="12 or 24 words" />
                </div>
                <div>
                  <label className={label}>Or private key</label>
                  <input type="password" value={form.privateKey} onChange={set('privateKey')} className={`${input} font-mono`} autoComplete="off" />
                </div>
              </>
            )}
            {action.type === 'watch' && (
              <>
                <p className="text-sm text-slate-600">
                  Deposits are swept to this address, but its key is never stored here (cold storage). To move funds out of it you'll use the wallet app that holds the key.
                </p>
                <div>
                  <label className={label}>BSC address</label>
                  <input required value={form.address} onChange={set('address')} className={`${input} font-mono`} placeholder="0x…" autoComplete="off" />
                </div>
              </>
            )}
            {action.type === 'transfer' && (
              <>
                <p className="text-sm text-slate-600">
                  Sends from <span className="font-mono break-all">{action.wallet.address}</span> to the other platform wallet. Gas is paid in BNB.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={label}>Coin</label>
                    <select value={form.currency} onChange={set('currency')} className={input}>
                      {(data?.networks?.find((x) => x.network === action.wallet.network)?.coins || []).map((c) => (
                        <option key={c.currency} value={c.currency}>{c.currency}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={label}>Amount</label>
                    <input required type="number" min="0" step="any" value={form.amount} onChange={set('amount')} className={input} />
                  </div>
                </div>
              </>
            )}
            {action.type === 'export' && (
              <p className="text-sm text-slate-600">
                The key for <span className="font-mono break-all">{action.wallet.address}</span> will be shown on screen. This is recorded in the audit log.
              </p>
            )}
            {['retire', 'delete'].includes(action.type) && (
              <>
                <p className="text-sm text-slate-600">
                  {action.type === 'retire'
                    ? 'The wallet stops being used. Its key stays stored so you can export it and move any remaining funds.'
                    : <>Permanently removes this wallet and its stored key. Only allowed when it holds <strong>no BNB or tokens</strong> on-chain — otherwise move the funds out first.</>}
                  {' '}Type the address to confirm.
                </p>
                <input value={form.confirmAddress} onChange={set('confirmAddress')} className={`${input} font-mono`} placeholder={action.wallet.address} autoComplete="off" />
              </>
            )}
            {action.type === 'encrypt' && (
              <p className="text-sm text-slate-600">
                Every customer deposit key still stored in plain text is encrypted with the server's encryption key. Deposits keep working as before.
              </p>
            )}

            <div>
              <label className={label}>Your password</label>
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className={input} autoComplete="current-password" />
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={close} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700">Cancel</button>
              <button type="submit" disabled={busy} className={`px-4 py-2 rounded-xl text-white text-sm font-bold disabled:opacity-50 ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}>
                {busy ? 'Working…' : submitLabel[action.type]}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {revealed && (
        <Modal title={revealed.fromGenerate ? 'Back up your new wallet' : 'Wallet key'} onClose={() => {}}>
          <BackupView backup={revealed.backup} address={revealed.address} />
          <div className="flex justify-end">
            <button onClick={closeRevealed} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold">
              {revealed.fromGenerate ? "I've saved it" : 'Done'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
