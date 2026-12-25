import React, { useState } from 'react';
import { BankStatementAudit } from '../types';
import { generateA4AuditPDF } from '../utils/pdfExport';
import { FileText, Download, Printer, CheckCircle2, Shield, UserCheck } from 'lucide-react';
import { calculateAuditSummary, formatCurrency } from '../utils/calculations';

interface ExportReportViewProps {
  audit: BankStatementAudit;
}

export const ExportReportView: React.FC<ExportReportViewProps> = ({ audit }) => {
  const [preparedBy, setPreparedBy] = useState('SmartRibe AI Auditor Pro');
  const [confirmedBy, setConfirmedBy] = useState('Chief Financial Officer / Auditor');
  const summary = calculateAuditSummary(audit);

  const handleDownloadPDF = () => {
    generateA4AuditPDF(audit, preparedBy, confirmedBy);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
              Print-Ready A4 Document
            </span>
          </div>
          <h2 className="text-2xl font-bold text-slate-950">Professional A4 PDF Audit Report</h2>
          <p className="text-sm text-slate-500">
            Export a comprehensive financial audit, reconciliation summary, bank charges breakdown, and complete transaction ledger formatted for professional review.
          </p>
        </div>

        <button
          onClick={handleDownloadPDF}
          className="py-3 px-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold text-sm shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition-colors shrink-0"
        >
          <Download className="w-4 h-4" /> Download A4 PDF Report
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Signature Settings */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-6">
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-indigo-600" /> Report Signatures
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Prepared By</label>
              <input
                type="text"
                value={preparedBy}
                onChange={(e) => setPreparedBy(e.target.value)}
                className="w-full rounded-xl border border-slate-300 py-2.5 px-3 text-sm focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Confirmed / Approved By</label>
              <input
                type="text"
                value={confirmedBy}
                onChange={(e) => setConfirmedBy(e.target.value)}
                className="w-full rounded-xl border border-slate-300 py-2.5 px-3 text-sm focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <button
              onClick={handleDownloadPDF}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold text-sm shadow flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" /> Generate & Download PDF
            </button>
          </div>
        </div>

        {/* Report Preview Summary Card */}
        <div className="md:col-span-2 bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-200 space-y-6">
          <div className="flex justify-between items-center border-b border-slate-200 pb-4">
            <div>
              <h3 className="font-bold text-lg text-slate-900">{audit.bankName} Audit Summary</h3>
              <p className="text-xs text-slate-500">{audit.statementPeriod || audit.fileName}</p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
              {summary.reconciliationStatus}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <p className="text-xs text-slate-500">Opening Balance</p>
              <p className="font-bold text-slate-900 mt-0.5">{formatCurrency(audit.openingBalance, audit.currency)}</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <p className="text-xs text-slate-500">Total Credits</p>
              <p className="font-bold text-emerald-600 mt-0.5">{formatCurrency(summary.totalCredits, audit.currency)}</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <p className="text-xs text-slate-500">Total Debits</p>
              <p className="font-bold text-rose-600 mt-0.5">{formatCurrency(summary.totalDebits, audit.currency)}</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <p className="text-xs text-slate-500">Expected Closing</p>
              <p className="font-bold text-indigo-600 mt-0.5">{formatCurrency(summary.expectedClosingBalance, audit.currency)}</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <p className="text-xs text-slate-500">Actual Closing</p>
              <p className="font-bold text-slate-900 mt-0.5">{formatCurrency(audit.closingBalance, audit.currency)}</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <p className="text-xs text-slate-500">Bank Charges Total</p>
              <p className="font-bold text-rose-700 mt-0.5">{formatCurrency(summary.totalBankCharges, audit.currency)}</p>
            </div>
          </div>

          <div className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-200 text-xs text-slate-600 flex items-start gap-3">
            <Shield className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
            <p>
              The exported A4 PDF report includes all statement metadata, executive reconciliation results, VAT and stamp duty breakdowns, and the full itemized transaction ledger.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
