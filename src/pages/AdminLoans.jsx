import React, { useState, useEffect } from 'react';
import { 
  adminGetLoans, 
  adminLoanAction 
} from '../api/adminApiServices';
import { toast } from 'react-toastify';

export default function AdminLoans() {
  const [loans, setLoans] = useState([]);
  const [stats, setStats] = useState({ totalDisbursed: 0, totalRepaid: 0, totalOutstanding: 0, count: 0 });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [actionType, setActionType] = useState(''); // 'approve' or 'reject'
  const [actionNotes, setActionNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const fetchLoans = async () => {
    setLoading(true);
    try {
      const res = await adminGetLoans({ status: statusFilter });
      if (res.status) {
        setLoans(res.data || []);
        if (res.stats) setStats(res.stats);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLoans();
  }, [statusFilter]);

  const handleAction = async (e) => {
    e.preventDefault();
    if (!selectedLoan || !actionType) return;

    setActionLoading(true);
    try {
      const res = await adminLoanAction(selectedLoan._id, {
        action: actionType,
        notes: actionNotes,
        rejectionReason: actionType === 'reject' ? actionNotes : undefined,
      });

      if (res.status) {
        setToastMessage(res.message || `Loan ${actionType}d successfully!`);
        setSelectedLoan(null);
        setActionNotes('');
        fetchLoans();
        setTimeout(() => setToastMessage(''), 4000);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Action failed');
    } finally {
      setActionLoading(false);
    }
  };

  const formatCurrency = (amt) => {
    return `₦${Number(amt || 0).toLocaleString('en-NG', { minimumFractionDigits: 0 })}`;
  };

  return (
    <div className="p-6 space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-600 text-white px-5 py-3 rounded-xl shadow-lg animate-bounce flex items-center gap-2">
          <i className="ri-checkbox-circle-fill text-lg"></i>
          {toastMessage}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Loans</h1>
          <p className="text-sm text-slate-500 mt-1">Review loan applications, monitor guarantors, and manage disbursements.</p>
        </div>
        <button
          onClick={fetchLoans}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-sm"
        >
          <i className="ri-refresh-line"></i> Refresh
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Disbursed</span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <i className="ri-hand-coin-line text-lg"></i>
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-800 mt-2">{formatCurrency(stats.totalDisbursed)}</p>
          <span className="text-xs text-slate-500">Across all active & completed loans</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Repaid</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <i className="ri-checkbox-circle-line text-lg"></i>
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-800 mt-2">{formatCurrency(stats.totalRepaid)}</p>
          <span className="text-xs text-emerald-600 font-medium">Recovered capital</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Outstanding Balance</span>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <i className="ri-time-line text-lg"></i>
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-800 mt-2">{formatCurrency(stats.totalOutstanding)}</p>
          <span className="text-xs text-amber-600 font-medium">Pending repayments</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Applications</span>
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <i className="ri-file-list-3-line text-lg"></i>
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-800 mt-2">{stats.count || loans.length}</p>
          <span className="text-xs text-purple-600 font-medium">Processed records</span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-3 overflow-x-auto">
        {[
          { label: 'All Loans', value: '' },
          { label: 'Active', value: 'active' },
          { label: 'Pending Approval', value: 'pending_approval' },
          { label: 'Completed', value: 'completed' },
          { label: 'Rejected', value: 'rejected' },
        ].map((tab) => (
          <button
            key={tab.value}
            onClick={() => setStatusFilter(tab.value)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
              statusFilter === tab.value
                ? 'bg-emerald-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400">
            <i className="ri-loader-4-line text-3xl animate-spin"></i>
            <p className="mt-2 text-sm">Loading loan records...</p>
          </div>
        ) : loans.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <i className="ri-folder-open-line text-3xl"></i>
            <p className="mt-2 text-sm font-medium text-slate-600">No loan applications found</p>
            <p className="text-xs text-slate-400">Applications submitted by users will appear here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4">Loan ID & User</th>
                  <th className="px-6 py-4">Principal / Term</th>
                  <th className="px-6 py-4">Guarantor Details</th>
                  <th className="px-6 py-4">Repayment Progress</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loans.map((loan) => (
                  <tr key={loan._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-800">{loan.loanId}</p>
                      <p className="text-xs text-slate-400">User: {loan.userId}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{new Date(loan.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-800">{formatCurrency(loan.amount)}</p>
                      <p className="text-xs text-slate-500">{loan.durationMonths} Months · {Math.round((loan.interestRate || 0) * 100)}%/mo</p>
                      <p className="text-xs text-slate-400 mt-0.5">Total: {formatCurrency(loan.totalRepayment)}</p>
                    </td>
                    <td className="px-6 py-4">
                      {loan.guarantor ? (
                        <div>
                          <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                            <i className="ri-user-follow-line text-blue-600"></i>
                            {loan.guarantor.fullName}
                          </p>
                          <p className="text-xs text-slate-500">{loan.guarantor.relationship} · {loan.guarantor.phone}</p>
                          {loan.guarantor.monthlyIncome > 0 && (
                            <p className="text-xs text-emerald-600 mt-0.5">Income: {formatCurrency(loan.guarantor.monthlyIncome)}/mo</p>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Savings Collateral</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="w-36">
                        <div className="flex justify-between text-xs font-medium mb-1">
                          <span className="text-emerald-600">{formatCurrency(loan.amountRepaid)}</span>
                          <span className="text-slate-400">{loan.totalRepayment > 0 ? Math.round((loan.amountRepaid / loan.totalRepayment) * 100) : 0}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full"
                            style={{
                              width: `${Math.min(100, loan.totalRepayment > 0 ? Math.round((loan.amountRepaid / loan.totalRepayment) * 100) : 0)}%`,
                            }}
                          ></div>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">Rem: {formatCurrency(loan.remainingBalance)}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          loan.status === 'active' || loan.status === 'disbursed'
                            ? 'bg-blue-50 text-blue-700'
                            : loan.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : loan.status === 'rejected'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                        {loan.status.replace('_', ' ').toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedLoan(loan);
                          setActionType('approve');
                          setActionNotes('');
                        }}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors"
                      >
                        Review Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Review Modal */}
      {selectedLoan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl overflow-hidden animate-fade-in-up">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Loan Details &amp; Guarantor Verification</h3>
                <p className="text-xs text-slate-400">Ref: {selectedLoan.loanId}</p>
              </div>
              <button
                onClick={() => setSelectedLoan(null)}
                className="text-slate-400 hover:text-slate-600 text-xl font-bold"
              >
                <i className="ri-close-line"></i>
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {/* Financial summary */}
              <div className="grid grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl">
                <div>
                  <p className="text-xs text-slate-400">Principal</p>
                  <p className="text-base font-bold text-slate-800">{formatCurrency(selectedLoan.amount)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Monthly Installment</p>
                  <p className="text-base font-bold text-blue-600">{formatCurrency(selectedLoan.monthlyRepayment)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Total Repayable</p>
                  <p className="text-base font-bold text-slate-800">{formatCurrency(selectedLoan.totalRepayment)}</p>
                </div>
              </div>

              {/* Guarantor Details Card */}
              {selectedLoan.guarantor ? (
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <i className="ri-shield-user-line text-blue-600 text-base"></i>
                    Guarantor Information
                  </h4>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 block">Full Name</span>
                      <span className="font-semibold text-slate-800">{selectedLoan.guarantor.fullName}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Phone Number</span>
                      <span className="font-semibold text-slate-800">{selectedLoan.guarantor.phone}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Relationship</span>
                      <span className="font-semibold text-slate-800">{selectedLoan.guarantor.relationship}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Email Address</span>
                      <span className="font-semibold text-slate-800">{selectedLoan.guarantor.email || 'N/A'}</span>
                    </div>
                    {selectedLoan.guarantor.workplace && (
                      <div className="col-span-2">
                        <span className="text-slate-400 block">Workplace / Employment</span>
                        <span className="font-semibold text-slate-800">{selectedLoan.guarantor.workplace}</span>
                      </div>
                    )}
                    {selectedLoan.guarantor.address && (
                      <div className="col-span-2">
                        <span className="text-slate-400 block">Residential Address</span>
                        <span className="font-semibold text-slate-800">{selectedLoan.guarantor.address}</span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-slate-50 rounded-xl text-xs text-slate-500">
                  Backed by savings collateral account.
                </div>
              )}

              {/* Repayment Schedule */}
              {selectedLoan.repaymentSchedule && selectedLoan.repaymentSchedule.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Repayment Schedule</h4>
                  <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                    {selectedLoan.repaymentSchedule.slice(0, 6).map((sch) => (
                      <div key={sch.month} className="p-3 flex items-center justify-between text-xs bg-white">
                        <div>
                          <span className="font-semibold text-slate-800">Month {sch.month}</span>
                          <span className="text-slate-400 ml-2">Due: {new Date(sch.dueDate).toLocaleDateString('en-NG')}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-slate-700">{formatCurrency(sch.amount)}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            sch.status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {sch.status.toUpperCase()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Admin Action Form — only loans awaiting approval can be decided */}
              {selectedLoan.status === 'pending_approval' && (
              <form onSubmit={handleAction} className="pt-3 border-t border-slate-100 space-y-4">
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="actionType"
                      value="approve"
                      checked={actionType === 'approve'}
                      onChange={() => setActionType('approve')}
                      className="text-emerald-600"
                    />
                    Approve / Keep Active
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="actionType"
                      value="reject"
                      checked={actionType === 'reject'}
                      onChange={() => setActionType('reject')}
                      className="text-rose-600"
                    />
                    Reject Application
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {actionType === 'reject' ? 'Rejection Reason' : 'Admin Note / Approval Memo'}
                  </label>
                  <textarea
                    value={actionNotes}
                    onChange={(e) => setActionNotes(e.target.value)}
                    placeholder={actionType === 'reject' ? 'State reason for rejecting application...' : 'Add any verification notes...'}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-slate-800"
                    rows={2}
                  />
                </div>

                <div className="flex gap-3 justify-end">
                  <button
                    type="button"
                    onClick={() => setSelectedLoan(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className={`px-5 py-2 text-xs font-semibold text-white rounded-xl shadow-sm transition-colors ${
                      actionType === 'reject' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-slate-900 hover:bg-slate-800'
                    }`}
                  >
                    {actionLoading ? 'Saving...' : 'Save Decision'}
                  </button>
                </div>
              </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
