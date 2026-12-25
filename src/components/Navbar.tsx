import React from 'react';
import { ShieldCheck, UploadCloud, PieChart, FileText, FolderOpen } from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  hasActiveAudit: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, hasActiveAudit }) => {
  return (
    <header className="bg-slate-900/95 backdrop-blur-md border-b border-slate-800 text-white sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
        <div className="flex items-center space-x-3 cursor-pointer group" onClick={() => setActiveTab('upload')}>
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight text-white flex items-center gap-2">
              Smartribe <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">Auditor Pro</span>
            </h1>
            <p className="text-xs text-slate-400 font-normal">Statement Analysis & Reconciliation</p>
          </div>
        </div>

        <nav className="flex items-center space-x-1 sm:space-x-2">
          <button
            onClick={() => setActiveTab('upload')}
            className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              activeTab === 'upload' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30' : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
            }`}
          >
            <UploadCloud className="w-4 h-4" />
            <span className="hidden sm:inline">Upload & Audits</span>
          </button>

          <button
            onClick={() => setActiveTab('results')}
            disabled={!hasActiveAudit}
            className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              !hasActiveAudit ? 'opacity-40 cursor-not-allowed text-slate-500' :
              activeTab === 'results' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30' : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
            }`}
          >
            <PieChart className="w-4 h-4" />
            <span className="hidden sm:inline">Audit Results</span>
          </button>

          <button
            onClick={() => setActiveTab('analysis')}
            disabled={!hasActiveAudit}
            className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              !hasActiveAudit ? 'opacity-40 cursor-not-allowed text-slate-500' :
              activeTab === 'analysis' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30' : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
            }`}
          >
            <FolderOpen className="w-4 h-4" />
            <span className="hidden sm:inline">Transactions & Ledger</span>
          </button>

          <button
            onClick={() => setActiveTab('export')}
            disabled={!hasActiveAudit}
            className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              !hasActiveAudit ? 'opacity-40 cursor-not-allowed text-slate-500' :
              activeTab === 'export' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30' : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span className="hidden sm:inline">PDF Report</span>
          </button>
        </nav>
      </div>
    </header>
  );
};
