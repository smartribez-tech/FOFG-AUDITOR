import { Transaction, AuditSummary, BankStatementAudit } from '../types';

export function calculateAuditSummary(audit: BankStatementAudit): AuditSummary {
  let totalCredits = 0;
  let totalDebits = 0;
  let totalFailed = 0;
  let totalReversals = 0;
  let totalRefunds = 0;
  let vatTotal = 0;
  let emtlTotal = 0;
  let nipFeesTotal = 0;
  let smsChargesTotal = 0;
  let otherChargesTotal = 0;

  for (const tx of audit.transactions) {
    const isSuccessful = tx.status === 'Successful';
    const isFailed = tx.status === 'Failed';
    const isReversed = tx.status === 'Reversed';
    const isRefunded = tx.status === 'Refunded';

    if (isFailed) totalFailed++;
    if (isReversed) totalReversals++;
    if (isRefunded) totalRefunds++;

    if (isSuccessful) {
      totalCredits += Number(tx.credit || 0);
      totalDebits += Number(tx.debit || 0);
    }

    // Categorize bank charges & taxes
    const cat = (tx.category || '').toLowerCase();
    const narration = (tx.narration || '').toLowerCase();
    const debitAmount = Number(tx.debit || 0);

    if (debitAmount > 0) {
      if (cat.includes('vat') || narration.includes('vat')) {
        vatTotal += debitAmount;
      } else if (cat.includes('emtl') || cat.includes('stamp duty') || narration.includes('stamp duty') || narration.includes('emtl')) {
        emtlTotal += debitAmount;
      } else if (cat.includes('nip') || narration.includes('nip charge') || narration.includes('transfer fee')) {
        nipFeesTotal += debitAmount;
      } else if (cat.includes('sms') || narration.includes('sms alert') || narration.includes('sms charge')) {
        smsChargesTotal += debitAmount;
      } else if (cat.includes('bank charge') || cat.includes('maintenance') || narration.includes('charge') || narration.includes('commission')) {
        otherChargesTotal += debitAmount;
      }
    }
  }

  const netMovement = Number((totalCredits - totalDebits).toFixed(2));
  const expectedClosingBalance = Number((audit.openingBalance + totalCredits - totalDebits).toFixed(2));
  const reconciliationDifference = Number((expectedClosingBalance - audit.closingBalance).toFixed(2));

  let reconciliationStatus: AuditSummary['reconciliationStatus'] = 'Reconciled';
  if (Math.abs(reconciliationDifference) > 1.00) {
    reconciliationStatus = 'Discrepancy Detected';
  } else if (totalFailed > 0 || totalReversals > 0) {
    reconciliationStatus = 'Reconciled with Warnings';
  }

  const totalBankCharges = Number((vatTotal + emtlTotal + nipFeesTotal + smsChargesTotal + otherChargesTotal).toFixed(2));

  return {
    totalCredits: Number(totalCredits.toFixed(2)),
    totalDebits: Number(totalDebits.toFixed(2)),
    netMovement,
    expectedClosingBalance,
    actualClosingBalance: audit.closingBalance,
    reconciliationDifference,
    reconciliationStatus,
    totalFailed,
    totalReversals,
    totalRefunds,
    vatTotal: Number(vatTotal.toFixed(2)),
    emtlTotal: Number(emtlTotal.toFixed(2)),
    nipFeesTotal: Number(nipFeesTotal.toFixed(2)),
    smsChargesTotal: Number(smsChargesTotal.toFixed(2)),
    otherChargesTotal: Number(otherChargesTotal.toFixed(2)),
    totalBankCharges
  };
}

export function formatCurrency(amount: number, currency: string = 'NGN'): string {
  const symbols: Record<string, string> = {
    NGN: '₦',
    USD: '$',
    GBP: '£',
    EUR: '€'
  };
  const sym = symbols[currency] || '₦';
  return `${sym}${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
