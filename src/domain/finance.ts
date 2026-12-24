import type { AppData, Currency, Loan, Movement } from './types';
export const id = () => crypto.randomUUID();
export const today = () => new Date().toISOString().slice(0, 10);
export function balanceFor(data: AppData, walletId: string): number {
  const wallet = data.wallets.find(w => w.id === walletId); if (!wallet) return 0;
  return data.movements.reduce((sum, m) => {
    if (m.kind === 'income') return sum + (m.walletId === walletId ? m.amount : 0);
    if (m.kind === 'expense') return sum - (m.walletId === walletId ? m.amount : 0);
    if (m.kind === 'transfer') return sum + (m.toWalletId === walletId ? m.amount : 0) - (m.walletId === walletId ? m.amount : 0);
    if (m.kind === 'savings') return sum + (m.savingsAction === 'withdraw' && m.walletId === walletId ? m.amount : 0) - (m.savingsAction === 'deposit' && m.walletId === walletId ? m.amount : 0);
    if (m.kind === 'loan') return sum + ((m.loanAction === 'in' ? 1 : -1) * (m.walletId === walletId ? m.amount : 0));
    return sum;
  }, wallet.openingBalance);
}
export function savingsBalance(data: AppData, bucketId: string): number {
  const bucket = data.savings.find(x => x.id === bucketId); if (!bucket) return 0;
  return data.movements.reduce((sum, m) => m.kind === 'savings' && m.bucketId === bucketId ? sum + (m.savingsAction === 'deposit' ? m.amount : -m.amount) : sum, bucket.openingBalance);
}
/** Valor a liquidar: capital mais o extra combinado. Registos antigos não têm `total`. */
export const loanTotal = (loan: Loan) => loan.total ?? loan.amount;
/** Calcula o total a partir de uma percentagem de juros ou de um valor exacto. Vazio = sem extra. */
export const agreedTotal = (amount: number, mode: string, raw: string) => {
  if (!raw.trim()) return amount;
  const value = Number(raw.replace(',', '.'));
  return mode === 'percent' ? Math.round(amount * (100 + value)) / 100 : value;
};
export const loanRemaining = (data: AppData, loan: Loan) => Math.max(0, loanTotal(loan) - data.repayments.filter(r => r.loanId === loan.id).reduce((s, r) => s + r.amount, 0));
export const loanStatus = (data: AppData, loan: Loan) => { const remaining = loanRemaining(data, loan); if (remaining <= 0) return 'Pago'; if (loan.dueDate && loan.dueDate < today()) return 'Em atraso'; return remaining < loanTotal(loan) ? 'Parcialmente pago' : 'Pendente'; };
export function totalByCurrency(data: AppData, currency: Currency) { return data.wallets.filter(w => w.currency === currency).reduce((s, w) => s + balanceFor(data, w.id), 0); }
export function protectedByCurrency(data: AppData, currency: Currency) { return data.savings.filter(b => b.currency === currency).reduce((s, b) => s + savingsBalance(data, b.id), 0); }
export const currencyLabel = (c: Currency) => c === 'AOA' ? 'Kz' : 'USD';
export function money(value: number, currency: Currency, compact = false) { return new Intl.NumberFormat('pt-PT', { style: 'currency', currency, maximumFractionDigits: currency === 'AOA' ? 0 : 2, notation: compact ? 'compact' : 'standard' }).format(value).replace('AOA', 'Kz'); }
export const withinDays = (iso: string, days: number) => Date.now() - new Date(iso).getTime() < days * 86400000;
export function expenseSummary(data: AppData, days: number, currency: Currency) {
  const since = Date.now() - days * 86400000; const result: Record<string, number> = {};
  data.movements.filter(m => m.kind === 'expense' && new Date(m.createdAt).getTime() >= since && data.wallets.find(w => w.id === m.walletId)?.currency === currency).forEach(m => { result[m.category] = (result[m.category] || 0) + m.amount; });
  return Object.entries(result).sort((a, b) => b[1] - a[1]);
}
export function addMovement(data: AppData, movement: Movement): AppData { return { ...data, movements: [movement, ...data.movements] }; }
