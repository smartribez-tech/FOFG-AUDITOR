import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { BankStatementAudit } from '../types';
import { calculateAuditSummary, formatCurrency } from './calculations';

export function generateA4AuditPDF(audit: BankStatementAudit, preparedBy: string = 'Financial Auditor', confirmedBy: string = 'Management') {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const summary = calculateAuditSummary(audit);
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  let currentY = 16;

  // Header Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text('SMARTRIBE BANK STATEMENT AUDIT REPORT', margin, currentY);

  currentY += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text(`Generated on: ${new Date().toLocaleDateString()} | Currency: ${audit.currency}`, margin, currentY);

  currentY += 8;
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, currentY, pageWidth - margin, currentY);
  currentY += 8;

  // Statement Metadata Box
  doc.setFillColor(248, 250, 252); // slate-50
  doc.roundedRect(margin, currentY, pageWidth - (margin * 2), 26, 2, 2, 'F');
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text('STATEMENT & ACCOUNT INFORMATION', margin + 4, currentY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);

  const colWidth = (pageWidth - (margin * 2)) / 3;
  doc.text(`Bank: ${audit.bankName}`, margin + 4, currentY + 13);
  doc.text(`Account Name: ${audit.accountHolder || 'N/A'}`, margin + 4, currentY + 19);
  
  doc.text(`Account No: ${audit.accountNumber || 'N/A'}`, margin + colWidth, currentY + 13);
  doc.text(`Period: ${audit.statementPeriod || 'N/A'}`, margin + colWidth, currentY + 19);

  doc.text(`File: ${audit.fileName}`, margin + (colWidth * 2), currentY + 13);
  doc.text(`Transactions: ${audit.transactions.length}`, margin + (colWidth * 2), currentY + 19);

  currentY += 32;

  // Financial Reconciliation Summary Section
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Financial Reconciliation Summary', margin, currentY);
  currentY += 4;

  const summaryData = [
    ['Opening Balance', formatCurrency(audit.openingBalance, audit.currency), 'Total Credits (Successful)', formatCurrency(summary.totalCredits, audit.currency)],
    ['Total Debits (Successful)', formatCurrency(summary.totalDebits, audit.currency), 'Net Cash Movement', formatCurrency(summary.netMovement, audit.currency)],
    ['Expected Closing Balance', formatCurrency(summary.expectedClosingBalance, audit.currency), 'Actual Closing Balance', formatCurrency(summary.actualClosingBalance, audit.currency)],
    ['Reconciliation Difference', formatCurrency(summary.reconciliationDifference, audit.currency), 'Reconciliation Status', summary.reconciliationStatus],
  ];

  (doc as any).autoTable({
    startY: currentY,
    head: [],
    body: summaryData,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3, textColor: [30, 41, 59] },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [241, 245, 249], cellWidth: 45 },
      1: { cellWidth: 47 },
      2: { fontStyle: 'bold', fillColor: [241, 245, 249], cellWidth: 45 },
      3: { cellWidth: 47 }
    },
    margin: { left: margin, right: margin }
  });

  currentY = (doc as any).lastAutoTable.finalY + 8;

  // Bank Charges & Statutory Deductions
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Bank Charges & Statutory Deductions Breakdown', margin, currentY);
  currentY += 4;

  const chargesData = [
    ['VAT on Bank Charges', formatCurrency(summary.vatTotal, audit.currency), 'EMTL / Stamp Duty', formatCurrency(summary.emtlTotal, audit.currency)],
    ['NIP Transfer Fees', formatCurrency(summary.nipFeesTotal, audit.currency), 'SMS Alert Charges', formatCurrency(summary.smsChargesTotal, audit.currency)],
    ['Other Bank Service Charges', formatCurrency(summary.otherChargesTotal, audit.currency), 'Total Bank Charges', formatCurrency(summary.totalBankCharges, audit.currency)],
  ];

  (doc as any).autoTable({
    startY: currentY,
    head: [],
    body: chargesData,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3, textColor: [30, 41, 59] },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [241, 245, 249], cellWidth: 45 },
      1: { cellWidth: 47 },
      2: { fontStyle: 'bold', fillColor: [241, 245, 249], cellWidth: 45 },
      3: { cellWidth: 47 }
    },
    margin: { left: margin, right: margin }
  });

  currentY = (doc as any).lastAutoTable.finalY + 8;

  // Check if we need a new page for transaction ledger
  if (currentY > 200) {
    doc.addPage();
    currentY = 20;
  }

  // Transaction Ledger Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('3. Complete Transaction Ledger', margin, currentY);
  currentY += 4;

  const tableRows = audit.transactions.map((tx, idx) => [
    idx + 1,
    tx.date,
    tx.narration.length > 50 ? tx.narration.substring(0, 47) + '...' : tx.narration,
    tx.category,
    tx.credit > 0 ? formatCurrency(tx.credit, audit.currency) : '-',
    tx.debit > 0 ? formatCurrency(tx.debit, audit.currency) : '-',
    tx.status
  ]);

  (doc as any).autoTable({
    startY: currentY,
    head: [['#', 'Date', 'Narration / Description', 'Category', 'Credit', 'Debit', 'Status']],
    body: tableRows,
    theme: 'striped',
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
    styles: { fontSize: 8, cellPadding: 2.5, textColor: [30, 41, 59] },
    columnStyles: {
      0: { cellWidth: 10 },
      1: { cellWidth: 20 },
      2: { cellWidth: 68 },
      3: { cellWidth: 32 },
      4: { cellWidth: 22, halign: 'right' },
      5: { cellWidth: 22, halign: 'right' },
      6: { cellWidth: 16, halign: 'center' }
    },
    margin: { left: margin, right: margin },
    didDrawPage: (data: any) => {
      // Footer page numbering
      const str = `Page ${doc.getNumberOfPages()}`;
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text(str, pageWidth - margin - 10, pageHeight - 10);
    }
  });

  currentY = (doc as any).lastAutoTable.finalY + 12;

  if (currentY > 240) {
    doc.addPage();
    currentY = 20;
  }

  // Signatures Section
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Audit Signatures & Confirmation', margin, currentY);
  currentY += 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Prepared By: ${preparedBy}`, margin, currentY);
  doc.text(`Confirmed By: ${confirmedBy}`, margin + 90, currentY);
  currentY += 6;
  doc.text(`Date: ${new Date().toLocaleDateString()}`, margin, currentY);
  doc.text(`Date: ${new Date().toLocaleDateString()}`, margin + 90, currentY);

  // Save PDF
  const filename = `${audit.bankName.replace(/\s+/g, '_')}_Audit_Report_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
}
