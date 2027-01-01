import { useEffect, useState } from 'react';
import {
  HandCoins, X, Loader2, CalendarClock, ClipboardCheck, PackageCheck, PackageOpen, CheckCircle2, XCircle,
  AlertTriangle, PiggyBank, FileText, MapPin, Phone, ExternalLink,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { adminGetLoans, adminGetLoan, adminLoanAction } from '@/api/adminApiServices';
import {
  PageHeader, StatGrid, StatCard, Toolbar, SearchBox, Select, Table, Pagination, UserCell, StatusBadge,
  useAdminList, formatNaira, formatNumber, formatDate,
} from '@/components/AdminUI';

// Collateral-backed loans. Savings loans go straight to approval (the
// savings are locked at application). Item loans are evaluated in person
// first; approval can't exceed the evaluated value × loan-to-value %.

const STAGE_LABEL = {
  awaiting_evaluation: 'Awaiting evaluation',
  evaluation_scheduled: 'Evaluation scheduled',
  awaiting_handover: 'Awaiting handover',
  awaiting_approval: 'Awaiting approval',
};

const CATEGORY_LABEL = {
  vehicle: 'Vehicle', land_property: 'Land / property', phone: 'Phone',
  laptop_electronics: 'Laptop / electronics', jewelry_watch: 'Jewellery / watch', other: 'Other',
};

const CUSTODY_LABEL = {
  not_required: 'Stays with the customer', awaiting_handover: 'Awaiting handover', held: 'Held by Afriteller',
  released: 'Returned to customer', forfeited: 'Forfeited',
};

const field = 'w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-emerald-500';

function Row({ label, children }) {
  return (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <span className="text-slate-500 shrink-0">{label}</span>
      <span className="font-semibold text-slate-900 text-right min-w-0 break-words">{children || '—'}</span>
    </div>
  );
}

function Section({ title, icon: Icon, children }) {
  return (
    <section className="border border-slate-200 rounded-xl p-4">
      <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
        {Icon && <Icon size={14} />} {title}
      </h4>
      {children}
    </section>
  );
}

// ── Action forms ──────────────────────────────────────────────
function ActionPanel({ loan, onDone }) {
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({});
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  useEffect(() => {
    setForm({ approvedAmount: loan.requestedAmount || loan.amount, custodyHolder: 'afriteller', passed: 'true' });
  }, [loan._id, loan.status]);

  const run = async (action, body = {}, confirm) => {
    if (confirm && !window.confirm(confirm)) return;
    setBusy(true);
    try {
      const res = await adminLoanAction(loan._id, { action, ...body });
      toast.success(res.message || 'Done');
      onDone();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  const asset = loan.asset;
  const custody = asset?.custody;
  const btn = 'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold disabled:opacity-50';
  const blocks = [];

  if (loan.status === 'pending_evaluation') {
    blocks.push(
      <Section key="schedule" title="Schedule evaluation" icon={CalendarClock}>
        <div className="grid sm:grid-cols-2 gap-2">
          <input type="datetime-local" className={field} value={form.scheduledFor || ''} onChange={set('scheduledFor')} />
          <input className={field} placeholder="Note to the customer (optional)" value={form.scheduleNotes || ''} onChange={set('scheduleNotes')} />
        </div>
        <button disabled={busy || !form.scheduledFor} onClick={() => run('schedule_evaluation', { scheduledFor: new Date(form.scheduledFor).toISOString(), notes: form.scheduleNotes })} className={`${btn} mt-2 bg-slate-900 text-white hover:bg-slate-800`}>
          <CalendarClock size={15} /> {asset?.evaluation?.status === 'scheduled' ? 'Reschedule' : 'Schedule'}
        </button>
      </Section>,
      <Section key="evaluate" title="Record evaluation result" icon={ClipboardCheck}>
        <div className="flex gap-4 text-sm mb-2">
          <label className="flex items-center gap-1.5"><input type="radio" name="passed" value="true" checked={form.passed === 'true'} onChange={set('passed')} /> Passed</label>
          <label className="flex items-center gap-1.5"><input type="radio" name="passed" value="false" checked={form.passed === 'false'} onChange={set('passed')} /> Failed (rejects the loan)</label>
        </div>
        {form.passed === 'true' && (
          <div className="grid sm:grid-cols-2 gap-2 mb-2">
            <div>
              <label className="text-xs text-slate-500">Evaluated value (₦)</label>
              <input className={field} inputMode="numeric" value={form.evaluatedValue || ''} onChange={set('evaluatedValue')} placeholder={String(asset?.estimatedValue || '')} />
              {Number(form.evaluatedValue) > 0 && (
                <p className="text-[11px] text-slate-500 mt-1">
                  Up to {formatNaira(Math.floor((Number(form.evaluatedValue) * (loan.terms?.assetLtvPercent || 50)) / 100))} can be approved ({loan.terms?.assetLtvPercent}%).
                </p>
              )}
            </div>
            <div>
              <label className="text-xs text-slate-500">Who keeps the item during the loan?</label>
              <select className={field} value={form.custodyHolder} onChange={set('custodyHolder')}>
                <option value="afriteller">Afriteller holds it</option>
                <option value="borrower">Stays with the customer</option>
              </select>
            </div>
          </div>
        )}
        <textarea rows={2} className={field} placeholder={form.passed === 'false' ? 'Why it failed (shown to the customer)' : 'Evaluation notes (condition, findings…)'} value={form.evalNotes || ''} onChange={set('evalNotes')} />
        <button
          disabled={busy || (form.passed === 'true' ? !(Number(form.evaluatedValue) > 0) : !form.evalNotes)}
          onClick={() => run('record_evaluation', { passed: form.passed === 'true', evaluatedValue: Number(form.evaluatedValue), custodyHolder: form.custodyHolder, notes: form.evalNotes },
            form.passed === 'false' ? 'Record a failed evaluation? This rejects the application.' : null)}
          className={`${btn} mt-2 ${form.passed === 'false' ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'} text-white`}
        >
          <ClipboardCheck size={15} /> Save evaluation
        </button>
      </Section>
    );
  }

  if (loan.status === 'pending_approval' && custody?.holder === 'afriteller' && custody?.status === 'awaiting_handover') {
    blocks.push(
      <Section key="handover" title="Collateral handover" icon={PackageCheck}>
        <p className="text-sm text-slate-600 mb-2">Confirm the item is in Afriteller's custody before approving.</p>
        <input className={field} placeholder="Where it's kept / handover notes" value={form.custodyNotes || ''} onChange={set('custodyNotes')} />
        <button disabled={busy} onClick={() => run('custody', { status: 'held', notes: form.custodyNotes })} className={`${btn} mt-2 bg-slate-900 text-white hover:bg-slate-800`}>
          <PackageCheck size={15} /> Mark item received
        </button>
      </Section>
    );
  }

  if (loan.status === 'pending_approval') {
    const canApprove = !(custody?.holder === 'afriteller' && custody?.status !== 'held');
    blocks.push(
      <Section key="approve" title="Approve & disburse" icon={CheckCircle2}>
        <div className="grid sm:grid-cols-2 gap-2">
          <div>
            <label className="text-xs text-slate-500">Amount to disburse (₦)</label>
            <input className={field} inputMode="numeric" value={form.approvedAmount || ''} onChange={set('approvedAmount')} />
            <p className="text-[11px] text-slate-500 mt-1">
              Requested {formatNaira(loan.requestedAmount || loan.amount)}{loan.maxApprovableAmount ? ` · collateral supports up to ${formatNaira(loan.maxApprovableAmount)}` : ''}
            </p>
          </div>
          <div>
            <label className="text-xs text-slate-500">Internal note</label>
            <input className={field} value={form.approveNotes || ''} onChange={set('approveNotes')} />
          </div>
        </div>
        <button
          disabled={busy || !canApprove || !(Number(form.approvedAmount) > 0)}
          onClick={() => run('approve', { approvedAmount: Number(form.approvedAmount), notes: form.approveNotes }, `Send ${formatNaira(form.approvedAmount)} to the customer's wallet?`)}
          className={`${btn} mt-2 bg-emerald-600 text-white hover:bg-emerald-700`}
        >
          <CheckCircle2 size={15} /> Approve & disburse
        </button>
        {!canApprove && <p className="text-xs text-amber-700 mt-2">Mark the item as received first.</p>}
      </Section>
    );
  }

  if (['pending_evaluation', 'pending_approval'].includes(loan.status)) {
    blocks.push(
      <Section key="reject" title="Reject application" icon={XCircle}>
        <input className={field} placeholder="Reason (shown to the customer)" value={form.reason || ''} onChange={set('reason')} />
        <button disabled={busy || !form.reason} onClick={() => run('reject', { reason: form.reason }, 'Reject this application?')} className={`${btn} mt-2 bg-red-600 text-white hover:bg-red-700`}>
          <XCircle size={15} /> Reject
        </button>
      </Section>
    );
  }

  if (loan.status === 'active') {
    blocks.push(
      <Section key="default" title="Default" icon={AlertTriangle}>
        <p className="text-sm text-slate-600 mb-2">Mark the loan as defaulted when repayments are seriously overdue.</p>
        <input className={field} placeholder="Notes" value={form.defaultNotes || ''} onChange={set('defaultNotes')} />
        <button disabled={busy} onClick={() => run('mark_defaulted', { notes: form.defaultNotes }, 'Mark this loan as defaulted?')} className={`${btn} mt-2 bg-amber-600 text-white hover:bg-amber-700`}>
          <AlertTriangle size={15} /> Mark as defaulted
        </button>
      </Section>
    );
  }

  if (loan.status === 'defaulted' && loan.collateralSource === 'savings') {
    blocks.push(
      <Section key="recover" title="Recover from savings" icon={PiggyBank}>
        <p className="text-sm text-slate-600 mb-2">
          Takes up to {formatNaira(Math.min(loan.remainingBalance, loan.savingsCollateral?.lockedAmount || 0))} from the pledged goal to repay this loan.
        </p>
        <button disabled={busy} onClick={() => run('recover_from_savings', {}, 'Repay this loan from the pledged savings?')} className={`${btn} bg-slate-900 text-white hover:bg-slate-800`}>
          <PiggyBank size={15} /> Recover from savings
        </button>
      </Section>
    );
  }

  if (loan.status === 'defaulted' && custody?.holder && custody.status !== 'forfeited') {
    blocks.push(
      <Section key="forfeit" title="Collateral" icon={PackageOpen}>
        <input className={field} placeholder="Notes (sale, recovery…)" value={form.forfeitNotes || ''} onChange={set('forfeitNotes')} />
        <button disabled={busy} onClick={() => run('custody', { status: 'forfeited', notes: form.forfeitNotes }, 'Mark the collateral as forfeited?')} className={`${btn} mt-2 bg-red-600 text-white hover:bg-red-700`}>
          <PackageOpen size={15} /> Mark forfeited
        </button>
      </Section>
    );
  }

  if (['completed', 'rejected', 'cancelled'].includes(loan.status) && custody?.status === 'held') {
    blocks.push(
      <Section key="return" title="Return collateral" icon={PackageOpen}>
        <p className="text-sm text-slate-600 mb-2">This item is still in Afriteller's custody. Mark it returned once the customer collects it.</p>
        <input className={field} placeholder="Returned to / notes" value={form.returnNotes || ''} onChange={set('returnNotes')} />
        <button disabled={busy} onClick={() => run('custody', { status: 'released', notes: form.returnNotes })} className={`${btn} mt-2 bg-emerald-600 text-white hover:bg-emerald-700`}>
          <PackageOpen size={15} /> Mark returned
        </button>
      </Section>
    );
  }

  if (!blocks.length) return null;
  return <div className="space-y-3">{blocks}</div>;
}

// ── Detail drawer ─────────────────────────────────────────────
function LoanDrawer({ id, onClose, onChanged }) {
  const [loan, setLoan] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminGetLoan(id);
      setLoan(res.data);
    } catch {
      toast.error('Could not load the loan');
      onClose();
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const a = loan?.asset;
  const s = loan?.savingsCollateral;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-2xl h-full bg-white shadow-2xl overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-white border-b border-slate-200 px-5 py-4 flex items-center justify-between z-10">
          <div>
            <h3 className="text-base font-bold text-slate-900">{loan?.loanId || 'Loan'}</h3>
            {loan && <p className="text-xs text-slate-500">{loan.userInfo?.name || loan.userInfo?.email} · applied {formatDate(loan.createdAt, true)}</p>}
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"><X size={18} /></button>
        </div>

        {loading || !loan ? (
          <div className="p-10 flex justify-center text-slate-400"><Loader2 className="animate-spin" /></div>
        ) : (
          <div className="p-5 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={loan.status} />
              {STAGE_LABEL[loan.stage] && <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">{STAGE_LABEL[loan.stage]}</span>}
            </div>

            <Section title="Loan">
              <Row label="Customer">{[loan.userInfo?.name, loan.userInfo?.email, loan.userInfo?.phone].filter(Boolean).join(' · ')}</Row>
              <Row label="Requested">{formatNaira(loan.requestedAmount || loan.amount)}</Row>
              {loan.maxApprovableAmount != null && <Row label="Collateral supports up to">{formatNaira(loan.maxApprovableAmount)}</Row>}
              {['active', 'completed', 'defaulted'].includes(loan.status) && <>
                <Row label="Disbursed">{formatNaira(loan.amount)} on {formatDate(loan.disbursedAt)}</Row>
                <Row label="Repaid / remaining">{formatNaira(loan.amountRepaid)} / {formatNaira(loan.remainingBalance)}</Row>
              </>}
              <Row label="Term">{loan.durationMonths} months at {Math.round(loan.interestRate * 100)}% monthly</Row>
              <Row label="Total repayment">{formatNaira(loan.totalRepayment)} ({formatNaira(loan.monthlyRepayment)}/month)</Row>
              <Row label="Purpose">{loan.purpose}</Row>
              {loan.rejectionReason && <Row label="Rejection reason">{loan.rejectionReason}</Row>}
            </Section>

            {s && (
              <Section title="Savings collateral" icon={PiggyBank}>
                <Row label="Goal">{s.goalTitle} ({s.goalType})</Row>
                <Row label="Balance at application">{formatNaira(s.balanceAtApplication)}</Row>
                <Row label="Locked">{formatNaira(s.lockedAmount)} ({s.ltvPercent}% loan-to-value)</Row>
                <Row label="Balance now">{loan.savingsGoal ? `${formatNaira(loan.savingsGoal.currentAmount)} · ${loan.savingsGoal.loanLock ? 'still locked' : 'unlocked'}` : 'Goal not found'}</Row>
                {s.recoveredAmount > 0 && <Row label="Recovered for repayment">{formatNaira(s.recoveredAmount)}</Row>}
                {s.releasedAt && <Row label="Unlocked">{formatDate(s.releasedAt, true)}</Row>}
              </Section>
            )}

            {a && (
              <>
                <Section title={`${CATEGORY_LABEL[a.category] || 'Item'} collateral`} icon={FileText}>
                  <Row label="Item">{a.title}</Row>
                  <Row label="Brand / model / year">{[a.brand, a.model, a.year].filter(Boolean).join(' · ')}</Row>
                  <Row label="Condition">{String(a.condition || '').replace(/_/g, ' ')}</Row>
                  <Row label="Serial / registration">{a.serialOrReg}</Row>
                  <Row label="Customer's estimate">{formatNaira(a.estimatedValue)}</Row>
                  {a.description && <p className="text-sm text-slate-600 mt-2 whitespace-pre-line">{a.description}</p>}

                  {a.photos?.length > 0 && (
                    <div className="grid grid-cols-5 gap-2 mt-3">
                      {a.photos.map((p) => (
                        <a key={p.name} href={p.url} target="_blank" rel="noreferrer" className="aspect-square rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
                          <img src={p.url} alt={p.originalName || 'Collateral photo'} className="w-full h-full object-cover" />
                        </a>
                      ))}
                    </div>
                  )}
                  {a.documents?.length > 0 && (
                    <ul className="mt-3 space-y-1">
                      {a.documents.map((d) => (
                        <li key={d.name}>
                          <a href={d.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800">
                            <FileText size={14} /> {d.originalName || d.name} <ExternalLink size={12} />
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="text-[11px] text-slate-400 mt-2">File links expire after 10 minutes — reopen the loan for fresh ones.</p>
                </Section>

                <Section title="Evaluation" icon={MapPin}>
                  <Row label="Inspection address">{[a.inspection?.address, a.inspection?.city, a.inspection?.state].filter(Boolean).join(', ')}</Row>
                  <Row label="Contact"><span className="inline-flex items-center gap-1"><Phone size={12} /> {a.inspection?.contactPhone}</span></Row>
                  <Row label="Customer's preferred date">{formatDate(a.inspection?.preferredDate)}</Row>
                  <Row label="Status"><span className="capitalize">{a.evaluation?.status}</span></Row>
                  {a.evaluation?.scheduledFor && <Row label="Scheduled for">{formatDate(a.evaluation.scheduledFor, true)}</Row>}
                  {a.evaluation?.evaluatedValue != null && <Row label="Evaluated value">{formatNaira(a.evaluation.evaluatedValue)}</Row>}
                  {a.evaluation?.evaluatedAt && <Row label="Evaluated">{formatDate(a.evaluation.evaluatedAt, true)}</Row>}
                  {a.evaluation?.notes && <p className="text-sm text-slate-600 mt-1 whitespace-pre-line">{a.evaluation.notes}</p>}
                </Section>

                {a.custody?.holder && (
                  <Section title="Custody" icon={PackageCheck}>
                    <Row label="Status">{CUSTODY_LABEL[a.custody.status] || a.custody.status}</Row>
                    {a.custody.receivedAt && <Row label="Received">{formatDate(a.custody.receivedAt, true)}</Row>}
                    {a.custody.releasedAt && <Row label="Returned">{formatDate(a.custody.releasedAt, true)}</Row>}
                    {a.custody.notes && <Row label="Notes">{a.custody.notes}</Row>}
                  </Section>
                )}
              </>
            )}

            {loan.guarantor && (
              <Section title="Guarantor (older loan)">
                <Row label="Name">{loan.guarantor.fullName}</Row>
                <Row label="Phone">{loan.guarantor.phone}</Row>
                <Row label="Relationship">{loan.guarantor.relationship}</Row>
              </Section>
            )}

            <ActionPanel loan={loan} onDone={() => { load(); onChanged(); }} />

            {loan.history?.length > 0 && (
              <Section title="History">
                <ol className="space-y-2">
                  {[...loan.history].reverse().map((h, i) => (
                    <li key={i} className="text-sm">
                      <span className="font-semibold text-slate-900 capitalize">{h.action.replace(/_/g, ' ')}</span>
                      <span className="text-slate-400"> · {formatDate(h.at, true)}{h.by ? ' · admin' : ''}</span>
                      {h.note && <p className="text-xs text-slate-500">{h.note}</p>}
                    </li>
                  ))}
                </ol>
              </Section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────
export default function AdminLoans() {
  const [status, setStatus] = useState('review');
  const [collateral, setCollateral] = useState('');
  const [openId, setOpenId] = useState(null);
  const list = useAdminList(adminGetLoans, { status, collateral }, 'loans');
  const st = list.stats || {};

  return (
    <div className="space-y-6">
      <PageHeader
        icon={HandCoins}
        title="Loans"
        subtitle="Collateral-backed loans — evaluate collateral, approve, and track repayment"
        onRefresh={list.refresh}
        loading={list.loading}
      />

      <StatGrid>
        <StatCard label="Awaiting evaluation" value={formatNumber(st.awaitingEvaluation)} tone={st.awaitingEvaluation ? 'amber' : 'slate'} />
        <StatCard label="Awaiting approval" value={formatNumber(st.awaitingApproval)} tone={st.awaitingApproval ? 'amber' : 'slate'} />
        <StatCard label="Outstanding" value={formatNaira(st.totalOutstanding, { compact: true })} tone="emerald" hint={`${formatNumber(st.active)} active`} />
        <StatCard label="Disbursed / repaid" value={`${formatNaira(st.totalDisbursed, { compact: true })} / ${formatNaira(st.totalRepaid, { compact: true })}`} hint={st.defaulted ? `${formatNumber(st.defaulted)} defaulted` : undefined} />
      </StatGrid>

      <Toolbar>
        <SearchBox value={list.search} onChange={list.setSearch} onSubmit={list.reload} placeholder="Search customer, loan ID or item" />
        <Select
          label="Status"
          value={status}
          onChange={setStatus}
          options={[
            ['review', 'Needs action'], ['', 'All statuses'], ['pending_evaluation', 'Awaiting evaluation'], ['pending_approval', 'Awaiting approval'],
            ['active', 'Active'], ['defaulted', 'Defaulted'], ['completed', 'Completed'], ['rejected', 'Rejected'], ['cancelled', 'Cancelled'],
          ]}
        />
        <Select label="Collateral" value={collateral} onChange={setCollateral} options={[['', 'All collateral'], ['asset', 'Items'], ['savings', 'Savings']]} />
      </Toolbar>

      <Table columns={['Customer', 'Loan', 'Collateral', 'Amount', 'Status', '']} count={list.rows.length} loading={list.loading} empty="No loans match.">
        {list.rows.map((l) => (
          <tr key={l._id} className="hover:bg-slate-50 cursor-pointer" onClick={() => setOpenId(l._id)}>
            <td className="px-4 py-3 max-w-[220px]" onClick={(e) => e.stopPropagation()}><UserCell userId={l.userId} info={l.userInfo} /></td>
            <td className="px-4 py-3 whitespace-nowrap">
              <div className="font-mono text-xs font-semibold text-slate-900">{l.loanId}</div>
              <div className="text-xs text-slate-500">{formatDate(l.createdAt)}</div>
            </td>
            <td className="px-4 py-3 max-w-[260px]">
              <div className="text-sm text-slate-900 truncate">{l.collateral}</div>
              {l.asset?.evaluation?.evaluatedValue != null
                ? <div className="text-xs text-slate-500">Valued {formatNaira(l.asset.evaluation.evaluatedValue)}</div>
                : l.asset ? <div className="text-xs text-slate-500">Estimate {formatNaira(l.asset.estimatedValue)}</div> : null}
            </td>
            <td className="px-4 py-3 whitespace-nowrap">
              <div className="font-bold text-slate-900">{formatNaira(['active', 'completed', 'defaulted'].includes(l.status) ? l.amount : l.requestedAmount || l.amount)}</div>
              {['active', 'defaulted'].includes(l.status) && <div className="text-xs text-slate-500">{formatNaira(l.remainingBalance)} left</div>}
            </td>
            <td className="px-4 py-3">
              <StatusBadge status={l.status} />
              {STAGE_LABEL[l.stage] && <div className="text-[11px] text-amber-700 mt-1">{STAGE_LABEL[l.stage]}</div>}
            </td>
            <td className="px-4 py-3 text-right">
              <button onClick={(e) => { e.stopPropagation(); setOpenId(l._id); }} className="text-xs font-semibold text-emerald-700 hover:text-emerald-800">Open</button>
            </td>
          </tr>
        ))}
      </Table>
      <Pagination pagination={list.pagination} onPage={list.goTo} />

      {openId && <LoanDrawer id={openId} onClose={() => setOpenId(null)} onChanged={list.refresh} />}
    </div>
  );
}
