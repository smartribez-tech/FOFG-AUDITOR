import React from 'react';
import { BankStatementAudit } from '../types';
import { calculateAuditSummary, formatCurrency } from '../utils/calculations';
import { ShieldCheck, AlertTriangle, CheckCircle, TrendingUp, TrendingDown, Receipt, Building2, Calendar, FileCheck } from 'lucide-react';

interface AuditResultsViewProps {
  audit: BankStatementAudit;
}

export const AuditResultsView: React.FC<AuditResultsViewProps> = ({ audit }) => {
  const summary = calculateAuditSummary(audit);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Statement Header Card */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
              {audit.bankName}
            </span>
            <span className="text-xs text-slate-500 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> {audit.statementPeriod || 'Statement Period'}
            </span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">{audit.accountHolder || 'Account Holder'}</h2>
          <p className="text-sm text-slate-500 font-mono">Account Number: {audit.accountNumber || '****XXXX'} • File: {audit.fileName}</p>
        </div>

        {/* Reconciliation Status Badge */}
        <div className={`p-4 rounded-xl border flex items-center gap-3 ${
          summary.reconciliationStatus === 'Reconciled' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' :
          summary.reconciliationStatus === 'Reconciled with Warnings' ? 'bg-amber-50 border-amber-200 text-amber-800' :
          'bg-red-50 border-red-200 text-red-800'
        }`}>
          {summary.reconciliationStatus === 'Reconciled' ? (
            <CheckCircle className="w-8 h-8 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-8 h-8 text-amber-600 shrink-0" />
          )}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider opacity-80">Reconciliation Status</p>
            <p className="text-base font-bold">{summary.reconciliationStatus}</p>
            <p className="text-xs mt-0.5 opacity-90">Difference: {formatCurrency(summary.reconciliationDifference, audit.currency)}</p>
          </div>
        </div>
      </div>

      {/* Financial Executive Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Opening Balance</p>
          <p className="text-2xl font-bold text-slate-900">{formatCurrency(audit.openingBalance, audit.currency)}</p>
          <p className="text-xs text-slate-400">Statement start balance</p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 flex items-center gap-1">
            <TrendingUp className="w-4 h-4" /> Total Credits (Income)
          </p>
          <p className="text-2xl font-bold text-emerald-700">{formatCurrency(summary.totalCredits, audit.currency)}</p>
          <p className="text-xs text-slate-400">Successful money inflows</p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-rose-600 flex items-center gap-1">
            <TrendingDown className="w-4 h-4" /> Total Debits (Expenses)
          </p>
          <p className="text-2xl font-bold text-rose-700">{formatCurrency(summary.totalDebits, audit.currency)}</p>
          <p className="text-xs text-slate-400">Successful money outflows</p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 flex items-center gap-1">
            <FileCheck className="w-4 h-4" /> Expected Closing Balance
          </p>
          <p className="text-2xl font-bold text-indigo-700">{formatCurrency(summary.expectedClosingBalance, audit.currency)}</p>
          <p className="text-xs text-slate-400">Actual: {formatCurrency(summary.actualClosingBalance, audit.currency)}</p>
        </div>
      </div>

      {/* Bank Charges & Statutory Deductions Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-200 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Receipt className="w-5 h-5 text-indigo-600" /> Bank Charges & Statutory Deductions
            </h3>
            <span className="text-sm font-bold text-rose-600 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
              Total: {formatCurrency(summary.totalBankCharges, audit.currency)}
            </span>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-sm font-medium text-slate-700">VAT on Bank Charges</span>
              <span className="text-sm font-bold text-slate-900">{formatCurrency(summary.vatTotal, audit.currency)}</span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-sm font-medium text-slate-700">EMTL / Stamp Duty</span>
              <span className="text-sm font-bold text-slate-900">{formatCurrency(summary.emtlTotal, audit.currency)}</span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-sm font-medium text-slate-700">NIP Transfer Fees</span>
              <span className="text-sm font-bold text-slate-900">{formatCurrency(summary.nipFeesTotal, audit.currency)}</span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-sm font-medium text-slate-700">SMS Alert Charges</span>
              <span className="text-sm font-bold text-slate-900">{formatCurrency(summary.smsChargesTotal, audit.currency)}</span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-sm font-medium text-slate-700">Other Service & Maintenance Charges</span>
              <span className="text-sm font-bold text-slate-900">{formatCurrency(summary.otherChargesTotal, audit.currency)}</span>
            </div>
          </div>
        </div>

        {/* Transaction Flags & Anomalies */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-200 space-y-6">
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" /> Transaction Anomalies & Warnings
          </h3>

          <div className="space-y-4">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <p className="font-semibold text-sm text-slate-900">Failed Transactions Detected</p>
                <p className="text-xs text-slate-500">Transactions that failed and did not affect actual spending</p>
              </div>
              <span className="px-3 py-1 rounded-full text-sm font-bold bg-amber-100 text-amber-800">
                {summary.totalFailed}
              </span>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <p className="font-semibold text-sm text-slate-900">Reversed Transactions</p>
                <p className="text-xs text-slate-500">Reversals and corrected duplicate entries</p>
              </div>
              <span className="px-3 py-1 rounded-full text-sm font-bold bg-indigo-100 text-indigo-800">
                {summary.totalReversals}
              </span>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <p className="font-semibold text-sm text-slate-900">Refunds Received</p>
                <p className="text-xs text-slate-500">Refunds offsetting previous expenses</p>
              </div>
              <span className="px-3 py-1 rounded-full text-sm font-bold bg-emerald-100 text-emerald-800">
                {summary.totalRefunds}
              </span>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <p className="font-semibold text-sm text-slate-900">Net Cash Movement</p>
                <p className="text-xs text-slate-500">Total Credits minus Total Debits</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-sm font-bold ${summary.netMovement >= 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                {formatCurrency(summary.netMovement, audit.currency)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
