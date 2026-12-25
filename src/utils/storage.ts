import { BankStatementAudit } from '../types';

const STORAGE_KEY = 'smartribe_audits_v1';
const RULES_STORAGE_KEY = 'smartribe_rules_v1';

export function getSavedAudits(): BankStatementAudit[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    console.error('Error loading saved audits', e);
    return [];
  }
}

export function saveAudit(audit: BankStatementAudit): void {
  try {
    const audits = getSavedAudits();
    const index = audits.findIndex(a => a.id === audit.id);
    if (index >= 0) {
      audits[index] = audit;
    } else {
      audits.unshift(audit);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(audits));
  } catch (e) {
    console.error('Error saving audit', e);
  }
}

export function deleteSavedAudit(id: string): BankStatementAudit[] {
  try {
    const audits = getSavedAudits().filter(a => a.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(audits));
    return audits;
  } catch (e) {
    console.error('Error deleting audit', e);
    return getSavedAudits();
  }
}

export function getCustomRules(): { keyword: string; category: string }[] {
  try {
    const raw = localStorage.getItem(RULES_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

export function saveCustomRule(keyword: string, category: string): void {
  try {
    const rules = getCustomRules();
    rules.push({ keyword: keyword.toLowerCase(), category });
    localStorage.setItem(RULES_STORAGE_KEY, JSON.stringify(rules));
  } catch (e) {
    console.error('Error saving rule', e);
  }
}
