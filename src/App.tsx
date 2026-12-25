/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { UploadView } from './components/UploadView';
import { AuditResultsView } from './components/AuditResultsView';
import { TransactionAnalysisView } from './components/TransactionAnalysisView';
import { ExportReportView } from './components/ExportReportView';
import { BankStatementAudit } from './types';
import { getSavedAudits, saveAudit, deleteSavedAudit } from './utils/storage';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('upload');
  const [savedAudits, setSavedAudits] = useState<BankStatementAudit[]>([]);
  const [activeAudit, setActiveAudit] = useState<BankStatementAudit | null>(null);

  useEffect(() => {
    const audits = getSavedAudits();
    setSavedAudits(audits);
    if (audits.length > 0 && !activeAudit) {
      // Optional: automatically select latest saved audit if none active
    }
  }, []);

  const handleAuditLoaded = (newAudit: BankStatementAudit) => {
    saveAudit(newAudit);
    const updated = getSavedAudits();
    setSavedAudits(updated);
    setActiveAudit(newAudit);
    setActiveTab('results');
  };

  const handleUpdateAudit = (updatedAudit: BankStatementAudit) => {
    saveAudit(updatedAudit);
    const updated = getSavedAudits();
    setSavedAudits(updated);
    setActiveAudit(updatedAudit);
  };

  const handleOpenAudit = (audit: BankStatementAudit) => {
    setActiveAudit(audit);
    setActiveTab('results');
  };

  const handleDeleteAudit = (id: string) => {
    const remaining = deleteSavedAudit(id);
    setSavedAudits(remaining);
    if (activeAudit && activeAudit.id === id) {
      setActiveAudit(null);
      setActiveTab('upload');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 font-sans flex flex-col">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        hasActiveAudit={!!activeAudit}
      />

      <main className="flex-1">
        {activeTab === 'upload' && (
          <UploadView
            onAuditLoaded={handleAuditLoaded}
            savedAudits={savedAudits}
            onOpenAudit={handleOpenAudit}
            onDeleteAudit={handleDeleteAudit}
          />
        )}

        {activeTab === 'results' && activeAudit && (
          <AuditResultsView audit={activeAudit} />
        )}

        {activeTab === 'analysis' && activeAudit && (
          <TransactionAnalysisView
            audit={activeAudit}
            onUpdateAudit={handleUpdateAudit}
          />
        )}

        {activeTab === 'export' && activeAudit && (
          <ExportReportView audit={activeAudit} />
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        PRINCE Statement of Account Auditor Pro • Bank Statement Analysis & Reconciliation
      </footer>
    </div>
  );
}
