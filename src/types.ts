export interface Transaction {
  id?: string;
  date: string;
  time?: string;
  narration: string;
  description: string;
  reference?: string;
  senderOrRecipient?: string;
  credit: number;
  debit: number;
  status: 'Successful' | 'Failed' | 'Reversed' | 'Refunded' | 'Pending';
  runningBalance: number;
  channel?: string;
  bankCharges?: number;
  category: string;
  confidence: 'High' | 'Medium' | 'Low' | 'Manual Review Required';
  isManual?: boolean;
}

export interface BankStatementAudit {
  id: string;
  title: string;
  createdAt: string;
  fileName: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  currency: string;
  openingBalance: number;
  closingBalance: number;
  statementPeriod: string;
  transactions: Transaction[];
  customRules?: { keyword: string; category: string }[];
}

export interface AuditSummary {
  totalCredits: number;
  totalDebits: number;
  netMovement: number;
  expectedClosingBalance: number;
  actualClosingBalance: number;
  reconciliationDifference: number;
  reconciliationStatus: 'Reconciled' | 'Reconciled with Warnings' | 'Discrepancy Detected' | 'Manual Review Required';
  totalFailed: number;
  totalReversals: number;
  totalRefunds: number;
  vatTotal: number;
  emtlTotal: number;
  nipFeesTotal: number;
  smsChargesTotal: number;
  otherChargesTotal: number;
  totalBankCharges: number;
}
