import type { AppData, Loan, Movement, Repayment } from './types';
import { loanTotal } from './finance';

/** Movimento que o empréstimo criou na carteira ('debt' não mexe no saldo). */
const principalAction = (loan: Loan) => (loan.type === 'lent' ? 'out' : loan.type === 'taken' ? 'in' : null);
const repaymentAction = (loan: Loan) => (loan.type === 'taken' ? 'out' : 'in');
export const repaidTotal = (d: AppData, loanId: string) => d.repayments.filter(r => r.loanId === loanId).reduce((s, r) => s + r.amount, 0);

/** Os movimentos antigos não guardam o id do empréstimo: reconhecem-se pela carteira, valor, pessoa e hora. */
function findMovement(d: AppData, loan: Loan, action: 'in' | 'out' | null, amount: number, when: string): Movement | undefined {
  const gap = (m: Movement) => Math.abs(Date.parse(m.createdAt) - Date.parse(when));
  return d.movements
    .filter(m => m.kind === 'loan' && m.loanAction === action && m.walletId === loan.walletId && m.amount === amount && m.note === loan.person && gap(m) < 5000)
    .sort((a, b) => gap(a) - gap(b))[0];
}
const repaymentMovement = (d: AppData, loan: Loan, r: Repayment) => findMovement(d, loan, repaymentAction(loan), r.amount, r.date);

export type LoanChanges = Pick<Loan, 'person' | 'type' | 'amount' | 'total' | 'currency' | 'walletId' | 'dueDate' | 'notes'>;

/** Devolve uma mensagem quando a alteração não é possível. */
export function checkLoanChanges(d: AppData, loan: Loan, next: LoanChanges): string | null {
  const repayments = d.repayments.some(r => r.loanId === loan.id);
  if (!next.person || !(next.amount > 0)) return 'Preencha a pessoa e o valor.';
  if (!((next.total ?? next.amount) >= next.amount)) return 'O total a devolver não pode ser menor que o valor original.';
  if (loanTotal({ ...loan, ...next }) < repaidTotal(d, loan.id)) return 'O total não pode ser menor que o que já foi reembolsado.';
  if (repayments && next.currency !== loan.currency) return 'Já há reembolsos: não pode mudar de moeda.';
  if (repayments && (next.type === 'taken') !== (loan.type === 'taken')) return 'Já há reembolsos: não pode trocar entre "devo" e "devem-me".';
  return null;
}

export function editLoan(d: AppData, loanId: string, next: LoanChanges): AppData {
  const loan = d.loans.find(l => l.id === loanId);
  if (!loan) return d;
  const updated: Loan = { ...loan, ...next };
  let movements = d.movements;
  for (const r of d.repayments.filter(r => r.loanId === loanId)) {
    const m = repaymentMovement(d, loan, r);
    if (m) movements = movements.map(x => (x.id === m.id ? { ...x, walletId: updated.walletId, note: updated.person } : x));
  }
  const old = findMovement(d, loan, principalAction(loan), loan.amount, loan.createdAt);
  const action = principalAction(updated);
  // Se o registo antigo devia ter movimento e não foi encontrado, não se cria outro (evita contar a dobrar).
  if (old || !principalAction(loan)) {
    movements = movements.filter(m => m.id !== old?.id);
    if (action) movements = [{ id: old?.id ?? `loan-${loan.id}`, kind: 'loan', loanAction: action, amount: updated.amount, walletId: updated.walletId, category: action === 'out' ? 'Empréstimo concedido' : 'Empréstimo recebido', note: updated.person, tag: 'personal', createdAt: loan.createdAt }, ...movements];
  }
  return { ...d, movements, loans: d.loans.map(l => (l.id === loanId ? updated : l)) };
}

export function removeRepayment(d: AppData, repaymentId: string): AppData {
  const r = d.repayments.find(x => x.id === repaymentId);
  const loan = d.loans.find(l => l.id === r?.loanId);
  if (!r || !loan) return d;
  const m = repaymentMovement(d, loan, r);
  return { ...d, repayments: d.repayments.filter(x => x.id !== r.id), movements: d.movements.filter(x => x.id !== m?.id) };
}

export function editRepayment(d: AppData, repaymentId: string, amount: number): AppData {
  const r = d.repayments.find(x => x.id === repaymentId);
  const loan = d.loans.find(l => l.id === r?.loanId);
  if (!r || !loan) return d;
  const m = repaymentMovement(d, loan, r);
  return { ...d, repayments: d.repayments.map(x => (x.id === r.id ? { ...x, amount } : x)), movements: d.movements.map(x => (x.id === m?.id ? { ...x, amount } : x)) };
}

/** Apaga o registo, os reembolsos e os movimentos que criaram. */
export function removeLoan(d: AppData, loanId: string): AppData {
  const loan = d.loans.find(l => l.id === loanId);
  if (!loan) return d;
  const cleared = d.repayments.filter(r => r.loanId === loanId).reduce((acc, r) => removeRepayment(acc, r.id), d);
  const principal = findMovement(cleared, loan, principalAction(loan), loan.amount, loan.createdAt);
  return { ...cleared, loans: cleared.loans.filter(l => l.id !== loanId), movements: cleared.movements.filter(m => m.id !== principal?.id), receipts: cleared.receipts.map(r => (r.loanId === loanId ? { ...r, loanId: undefined } : r)) };
}
