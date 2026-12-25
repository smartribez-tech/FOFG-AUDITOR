import React, { useState } from 'react';
import { Upload, FileUp, Building2, Coins, Loader2, Trash2, CheckCircle2, AlertTriangle, ArrowRight, FolderOpen, Sparkles } from 'lucide-react';
import { BankStatementAudit } from '../types';
import { formatCurrency } from '../utils/calculations';

interface UploadViewProps {
  onAuditLoaded: (audit: BankStatementAudit) => void;
  savedAudits: BankStatementAudit[];
  onOpenAudit: (audit: BankStatementAudit) => void;
  onDeleteAudit: (id: string) => void;
}

const NIGERIAN_BANKS = [
  'Auto Detect / Any Bank',
  'GTBank',
  'Access Bank',
  'Zenith Bank',
  'First Bank',
  'United Bank for Africa (UBA)',
  'Fidelity Bank',
  'Union Bank',
  'FCMB',
  'Stanbic IBTC',
  'Sterling Bank',
  'Wema Bank',
  'Polaris Bank',
  'Ecobank',
  'Opay',
  'PalmPay',
  'Moniepoint',
  'Kuda',
  'Other Bank'
];

export const UploadView: React.FC<UploadViewProps> = ({
  onAuditLoaded,
  savedAudits,
  onOpenAudit,
  onDeleteAudit
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [bankName, setBankName] = useState('Auto Detect / Any Bank');
  const [currency, setCurrency] = useState('NGN');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStage, setProcessingStage] = useState('Initializing statement analysis...');
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
      setError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select or drag a bank statement file to upload.');
      return;
    }

    setIsProcessing(true);
    setError(null);
    setProcessingStage('Uploading document & extracting pages...');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('bankName', bankName === 'Auto Detect / Any Bank' ? '' : bankName);
      formData.append('currency', currency);

      setTimeout(() => setProcessingStage('Analyzing transaction narrations & balances...'), 1500);
      setTimeout(() => setProcessingStage('Reconciling debits, credits, bank charges & VAT...'), 3000);

      const res = await fetch('/api/audit/parse', {
        method: 'POST',
        body: formData,
      });

      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await res.text();
        throw new Error(text.includes('<!DOCTYPE') ? 'Server error or file size exceeds limit. Please try a smaller file or check server logs.' : text || 'Server returned invalid response.');
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to process bank statement.');
      }

      const rawAudit = data.data;
      const newAudit: BankStatementAudit = {
        id: 'audit_' + Date.now(),
        title: `${rawAudit.bankName || bankName} - ${rawAudit.statementPeriod || file.name}`,
        createdAt: new Date().toISOString(),
        fileName: file.name,
        bankName: rawAudit.bankName || (bankName === 'Auto Detect / Any Bank' ? 'Commercial Bank' : bankName),
        accountHolder: rawAudit.accountHolder || 'Account Holder',
        accountNumber: rawAudit.accountNumber || '****XXXX',
        currency: rawAudit.currency || currency,
        openingBalance: Number(rawAudit.openingBalance || 0),
        closingBalance: Number(rawAudit.closingBalance || 0),
        statementPeriod: rawAudit.statementPeriod || 'Current Period',
        transactions: (rawAudit.transactions || []).map((tx: any, i: number) => ({
          id: `tx_${i}_${Date.now()}`,
          date: tx.date || new Date().toISOString().slice(0, 10),
          time: tx.time || '',
          narration: tx.narration || '',
          description: tx.description || tx.narration || '',
          reference: tx.reference || '',
          senderOrRecipient: tx.senderOrRecipient || '',
          credit: Number(tx.credit || 0),
          debit: Number(tx.debit || 0),
          status: tx.status || 'Successful',
          runningBalance: Number(tx.runningBalance || 0),
          channel: tx.channel || 'Transfer',
          bankCharges: Number(tx.bankCharges || 0),
          category: tx.category || 'Unclassified',
          confidence: tx.confidence || 'Medium'
        }))
      };

      onAuditLoaded(newAudit);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred while parsing the bank statement.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Neat Professional Hero Section */}
      <div className="relative overflow-hidden rounded-3xl bg-slate-950 p-8 sm:p-12 text-white shadow-2xl border border-indigo-950/50">
        <div className="absolute inset-0 z-0">
          <img
            src="/src/assets/images/finance_hero_background_1798164533939.jpg"
            alt="Financial Background"
            className="w-full h-full object-cover opacity-35 mix-blend-luminosity scale-105 transform hover:scale-100 transition-transform duration-1000"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-indigo-950/70"></div>
        </div>
        <div className="relative z-10 max-w-2xl space-y-4">
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight">
            PRINCE STATEMENT OF ACCOUNT AUDITOR
          </h2>
          <p className="text-slate-300 text-sm sm:text-base font-normal leading-relaxed">
            Upload your bank statements to automatically extract transactions, categorize income and expenses, identify bank charges and VAT, and perform precise balance reconciliation.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upload Form Card */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200/80">
          <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
            <FileUp className="w-5 h-5 text-indigo-600" /> Upload Statement Document
          </h3>

          {error && (
            <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-3 text-red-700">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="text-sm">{error}</div>
            </div>
          )}

          {isProcessing ? (
            <div className="py-20 text-center space-y-6">
              <div className="relative w-16 h-16 mx-auto">
                <div className="absolute inset-0 rounded-full border-4 border-indigo-100"></div>
                <div className="absolute inset-0 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin"></div>
              </div>
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 text-lg">Analyzing Statement...</h4>
                <p className="text-sm text-slate-500 max-w-md mx-auto">{processingStage}</p>
              </div>
              <div className="w-48 h-2 bg-slate-100 rounded-full mx-auto overflow-hidden">
                <div className="h-full bg-indigo-600 rounded-full animate-pulse w-3/4"></div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Dropzone */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                className="border-2 border-dashed border-slate-200 hover:border-indigo-500 rounded-2xl p-8 text-center bg-slate-50/60 hover:bg-indigo-50/20 transition-all cursor-pointer relative group"
              >
                <input
                  type="file"
                  onChange={handleFileChange}
                  accept=".pdf,.xlsx,.xls,.csv,.jpg,.jpeg,.png,.webp"
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
                <div className="space-y-3 pointer-events-none">
                  <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto group-hover:scale-110 transition-transform shadow-sm">
                    <Upload className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {file ? file.name : 'Click to upload or drag & drop your statement'}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Supports PDF, Excel (.xlsx/.csv), JPG, PNG, WebP up to 50MB
                    </p>
                  </div>
                  {file && (
                    <span className="inline-block px-3 py-1 bg-indigo-50 text-indigo-700 text-xs rounded-full font-medium border border-indigo-200">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB selected
                    </span>
                  )}
                </div>
              </div>

              {/* Bank & Currency Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2 flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-indigo-600" /> Bank Institution
                  </label>
                  <select
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 py-3 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white shadow-sm"
                  >
                    {NIGERIAN_BANKS.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2 flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-indigo-600" /> Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 py-3 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white shadow-sm"
                  >
                    <option value="NGN">Nigerian Naira (₦ NGN)</option>
                    <option value="USD">US Dollar ($ USD)</option>
                    <option value="GBP">British Pound (£ GBP)</option>
                    <option value="EUR">Euro (€ EUR)</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={!file}
                className="w-full py-4 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-semibold text-sm shadow-lg shadow-indigo-600/25 transition-all flex items-center justify-center gap-2"
              >
                <span>Run Statement Audit & Reconciliation</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>

        {/* Saved Audits Sidebar */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200/80 flex flex-col">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center justify-between">
            <span>Saved Audits</span>
            <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-semibold">
              {savedAudits.length}
            </span>
          </h3>

          {savedAudits.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-16 text-slate-400">
              <FolderOpen className="w-12 h-12 mb-3 stroke-1 text-slate-300" />
              <p className="text-sm font-medium text-slate-600">No saved audits yet</p>
              <p className="text-xs text-slate-400 mt-1">Completed audits will be safely saved here.</p>
            </div>
          ) : (
            <div className="space-y-3 overflow-y-auto max-h-[460px] pr-1">
              {savedAudits.map((audit) => (
                <div
                  key={audit.id}
                  className="p-4 rounded-2xl border border-slate-200/80 hover:border-indigo-300 bg-slate-50/50 hover:bg-indigo-50/20 transition-all group shadow-sm"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-semibold text-sm text-slate-900 line-clamp-1">{audit.bankName}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">{audit.statementPeriod || audit.fileName}</p>
                      <p className="text-xs font-semibold text-indigo-600 mt-1">
                        {formatCurrency(audit.closingBalance, audit.currency)} • {audit.transactions.length} txns
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteAudit(audit.id);
                      }}
                      className="text-slate-400 hover:text-red-600 p-1.5 rounded-xl hover:bg-red-50 transition-colors"
                      title="Delete Audit"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-200/60 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">
                      {new Date(audit.createdAt).toLocaleDateString()}
                    </span>
                    <button
                      onClick={() => onOpenAudit(audit)}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform"
                    >
                      <span>Open Audit</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
