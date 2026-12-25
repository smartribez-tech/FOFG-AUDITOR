import React, { useState } from 'react';
import { BankStatementAudit, Transaction } from '../types';
import { formatCurrency } from '../utils/calculations';
import { Search, Filter, Plus, Edit2, CheckCircle2, AlertCircle, X, Calendar, PieChart, Layers, ArrowUpDown } from 'lucide-react';

interface TransactionAnalysisViewProps {
  audit: BankStatementAudit;
  onUpdateAudit: (updatedAudit: BankStatementAudit) => void;
}

export const TransactionAnalysisView: React.FC<TransactionAnalysisViewProps> = ({ audit, onUpdateAudit }) => {
  const [activeSubTab, setActiveSubTab] = useState<'ledger' | 'daily' | 'weekly' | 'monthly' | 'categories'>('ledger');
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'credit' | 'debit'>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Edit Modal State
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [editIndex, setEditIndex] = useState<number | null>(null);

  // Add Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTx, setNewTx] = useState<Partial<Transaction>>({
    date: new Date().toISOString().slice(0, 10),
    narration: '',
    description: '',
    credit: 0,
    debit: 0,
    status: 'Successful',
    category: 'Transfers Sent',
    confidence: 'High'
  });

  const categories = Array.from(new Set(audit.transactions.map(t => t.category).filter(Boolean)));

  const filteredTransactions = audit.transactions.filter(tx => {
    const matchesSearch = (tx.narration || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (tx.description || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (tx.reference || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === 'all' ? true : typeFilter === 'credit' ? tx.credit > 0 : tx.debit > 0;
    const matchesStatus = statusFilter === 'all' ? true : tx.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' ? true : tx.category === categoryFilter;
    return matchesSearch && matchesType && matchesStatus && matchesCategory;
  });

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingTx && editIndex !== null) {
      const updatedTransactions = [...audit.transactions];
      // Find exact index in main audit array
      const mainIndex = audit.transactions.findIndex(t => t === audit.transactions[editIndex]);
      if (mainIndex >= 0) {
        updatedTransactions[mainIndex] = editingTx;
        onUpdateAudit({ ...audit, transactions: updatedTransactions });
      }
      setEditingTx(null);
      setEditIndex(null);
    }
  };

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const created: Transaction = {
      id: 'tx_manual_' + Date.now(),
      date: newTx.date || new Date().toISOString().slice(0, 10),
      narration: newTx.narration || 'Manual Entry',
      description: newTx.description || newTx.narration || 'Manual Entry',
      credit: Number(newTx.credit || 0),
      debit: Number(newTx.debit || 0),
      status: (newTx.status as any) || 'Successful',
      runningBalance: audit.closingBalance,
      category: newTx.category || 'Other Expenses',
      confidence: 'High',
      isManual: true
    };

    const updatedTransactions = [created, ...audit.transactions];
    onUpdateAudit({ ...audit, transactions: updatedTransactions });
    setIsAddModalOpen(false);
    setNewTx({
      date: new Date().toISOString().slice(0, 10),
      narration: '',
      description: '',
      credit: 0,
      debit: 0,
      status: 'Successful',
      category: 'Transfers Sent',
      confidence: 'High'
    });
  };

  // Compute Daily Aggregations
  const dailyMap: Record<string, { credits: number; debits: number; count: number }> = {};
  audit.transactions.forEach(tx => {
    if (tx.status === 'Successful') {
      if (!dailyMap[tx.date]) dailyMap[tx.date] = { credits: 0, debits: 0, count: 0 };
      dailyMap[tx.date].credits += tx.credit;
      dailyMap[tx.date].debits += tx.debit;
      dailyMap[tx.date].count += 1;
    }
  });
  const dailySummary = Object.entries(dailyMap).sort((a, b) => a[0].localeCompare(b[0]));

  // Compute Category Aggregations
  const categoryMap: Record<string, { credits: number; debits: number; count: number }> = {};
  audit.transactions.forEach(tx => {
    if (tx.status === 'Successful') {
      const cat = tx.category || 'Unclassified';
      if (!categoryMap[cat]) categoryMap[cat] = { credits: 0, debits: 0, count: 0 };
      categoryMap[cat].credits += tx.credit;
      categoryMap[cat].debits += tx.debit;
      categoryMap[cat].count += 1;
    }
  });
  const categorySummary = Object.entries(categoryMap).sort((a, b) => (b[1].debits + b[1].credits) - (a[1].debits + a[1].credits));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-4">
        <button
          onClick={() => setActiveSubTab('ledger')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 ${
            activeSubTab === 'ledger' ? 'bg-indigo-600 text-white shadow' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Layers className="w-4 h-4" /> Transaction Ledger ({audit.transactions.length})
        </button>
        <button
          onClick={() => setActiveSubTab('daily')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 ${
            activeSubTab === 'daily' ? 'bg-indigo-600 text-white shadow' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Calendar className="w-4 h-4" /> Daily Analysis
        </button>
        <button
          onClick={() => setActiveSubTab('categories')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 ${
            activeSubTab === 'categories' ? 'bg-indigo-600 text-white shadow' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <PieChart className="w-4 h-4" /> Category Breakdown
        </button>
      </div>

      {activeSubTab === 'ledger' && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-6">
          {/* Search and Filters Bar */}
          <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search narration, reference, description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={typeFilter}
                onChange={(e: any) => setTypeFilter(e.target.value)}
                className="rounded-xl border border-slate-300 py-2.5 px-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all">All Types</option>
                <option value="credit">Credits (Income)</option>
                <option value="debit">Debits (Expenses)</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-300 py-2.5 px-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all">All Statuses</option>
                <option value="Successful">Successful</option>
                <option value="Failed">Failed</option>
                <option value="Reversed">Reversed</option>
                <option value="Refunded">Refunded</option>
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-xl border border-slate-300 py-2.5 px-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all">All Categories</option>
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>

              <button
                onClick={() => setIsAddModalOpen(true)}
                className="py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold flex items-center gap-1.5 shadow transition-colors"
              >
                <Plus className="w-4 h-4" /> Add Transaction
              </button>
            </div>
          </div>

          {/* Transactions Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white text-xs uppercase tracking-wider">
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5">Narration & Description</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5 text-right">Credit</th>
                  <th className="p-3.5 text-right">Debit</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-right">Balance</th>
                  <th className="p-3.5 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-slate-400">
                      No matching transactions found.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx, idx) => (
                    <tr key={tx.id || idx} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3.5 whitespace-nowrap text-slate-600 text-xs">{tx.date}</td>
                      <td className="p-3.5 max-w-xs">
                        <div className="font-semibold text-slate-900 text-xs">{tx.description || tx.narration}</div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">{tx.narration}</div>
                      </td>
                      <td className="p-3.5 whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                          {tx.category}
                        </span>
                      </td>
                      <td className="p-3.5 whitespace-nowrap text-right font-semibold text-emerald-600">
                        {tx.credit > 0 ? formatCurrency(tx.credit, audit.currency) : '-'}
                      </td>
                      <td className="p-3.5 whitespace-nowrap text-right font-semibold text-rose-600">
                        {tx.debit > 0 ? formatCurrency(tx.debit, audit.currency) : '-'}
                      </td>
                      <td className="p-3.5 whitespace-nowrap text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          tx.status === 'Successful' ? 'bg-emerald-100 text-emerald-800' :
                          tx.status === 'Failed' ? 'bg-red-100 text-red-800' :
                          'bg-amber-100 text-amber-800'
                        }`}>
                          {tx.status}
                        </span>
                      </td>
                      <td className="p-3.5 whitespace-nowrap text-right font-mono text-xs text-slate-600">
                        {tx.runningBalance > 0 ? formatCurrency(tx.runningBalance, audit.currency) : '-'}
                      </td>
                      <td className="p-3.5 whitespace-nowrap text-center">
                        <button
                          onClick={() => {
                            setEditingTx({ ...tx });
                            setEditIndex(audit.transactions.findIndex(t => t === tx));
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                          title="Edit transaction category/status"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeSubTab === 'daily' && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-6">
          <h3 className="text-lg font-bold text-slate-900">Daily Financial Summary</h3>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white text-xs uppercase tracking-wider">
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5 text-center">Transactions Count</th>
                  <th className="p-3.5 text-right">Total Credits (Inflow)</th>
                  <th className="p-3.5 text-right">Total Debits (Outflow)</th>
                  <th className="p-3.5 text-right">Net Daily Movement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {dailySummary.map(([date, data]) => {
                  const net = data.credits - data.debits;
                  return (
                    <tr key={date} className="hover:bg-slate-50">
                      <td className="p-3.5 font-semibold text-slate-900">{date}</td>
                      <td className="p-3.5 text-center">{data.count}</td>
                      <td className="p-3.5 text-right font-semibold text-emerald-600">{formatCurrency(data.credits, audit.currency)}</td>
                      <td className="p-3.5 text-right font-semibold text-rose-600">{formatCurrency(data.debits, audit.currency)}</td>
                      <td className={`p-3.5 text-right font-bold ${net >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {formatCurrency(net, audit.currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeSubTab === 'categories' && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-6">
          <h3 className="text-lg font-bold text-slate-900">Category Breakdown</h3>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white text-xs uppercase tracking-wider">
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5 text-center">Count</th>
                  <th className="p-3.5 text-right">Total Inflow (Credits)</th>
                  <th className="p-3.5 text-right">Total Outflow (Debits)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {categorySummary.map(([cat, data]) => (
                  <tr key={cat} className="hover:bg-slate-50">
                    <td className="p-3.5 font-semibold text-slate-900">{cat}</td>
                    <td className="p-3.5 text-center">{data.count}</td>
                    <td className="p-3.5 text-right font-semibold text-emerald-600">{formatCurrency(data.credits, audit.currency)}</td>
                    <td className="p-3.5 text-right font-semibold text-rose-600">{formatCurrency(data.debits, audit.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Transaction Modal */}
      {editingTx && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-6 shadow-2xl border border-slate-200">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-900">Edit Transaction Details</h3>
              <button onClick={() => setEditingTx(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Narration</label>
                <input
                  type="text"
                  disabled
                  value={editingTx.narration}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3 text-sm text-slate-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Clean Description / Purpose</label>
                <input
                  type="text"
                  value={editingTx.description}
                  onChange={(e) => setEditingTx({ ...editingTx, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 py-2.5 px-3 text-sm focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Category</label>
                  <select
                    value={editingTx.category}
                    onChange={(e) => setEditingTx({ ...editingTx, category: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 py-2.5 px-3 text-sm bg-white focus:ring-2 focus:ring-indigo-500"
                  >
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    <option value="Other Expenses">Other Expenses</option>
                    <option value="Other Income">Other Income</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Status</label>
                  <select
                    value={editingTx.status}
                    onChange={(e: any) => setEditingTx({ ...editingTx, status: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 py-2.5 px-3 text-sm bg-white focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Successful">Successful</option>
                    <option value="Failed">Failed</option>
                    <option value="Reversed">Reversed</option>
                    <option value="Refunded">Refunded</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingTx(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Transaction Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-6 shadow-2xl border border-slate-200">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-900">Add Manual Transaction</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddTransaction} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Date</label>
                  <input
                    type="date"
                    value={newTx.date}
                    onChange={(e) => setNewTx({ ...newTx, date: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 py-2.5 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Status</label>
                  <select
                    value={newTx.status}
                    onChange={(e: any) => setNewTx({ ...newTx, status: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 py-2.5 px-3 text-sm bg-white"
                  >
                    <option value="Successful">Successful</option>
                    <option value="Failed">Failed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Narration</label>
                <input
                  type="text"
                  placeholder="e.g., Transfer from John Doe"
                  value={newTx.narration}
                  onChange={(e) => setNewTx({ ...newTx, narration: e.target.value, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 py-2.5 px-3 text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Credit (Inflow)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newTx.credit}
                    onChange={(e) => setNewTx({ ...newTx, credit: Number(e.target.value), debit: 0 })}
                    className="w-full rounded-xl border border-slate-300 py-2.5 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Debit (Outflow)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newTx.debit}
                    onChange={(e) => setNewTx({ ...newTx, debit: Number(e.target.value), credit: 0 })}
                    className="w-full rounded-xl border border-slate-300 py-2.5 px-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Category</label>
                <select
                  value={newTx.category}
                  onChange={(e) => setNewTx({ ...newTx, category: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 py-2.5 px-3 text-sm bg-white"
                >
                  <option value="Transfers Sent">Transfers Sent</option>
                  <option value="Transfers Received">Transfers Received</option>
                  <option value="Business Sales">Business Sales</option>
                  <option value="POS Transactions">POS Transactions</option>
                  <option value="Food and Groceries">Food and Groceries</option>
                  <option value="Fuel and Transportation">Fuel and Transportation</option>
                  <option value="Other Expenses">Other Expenses</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow"
                >
                  Add Transaction
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
