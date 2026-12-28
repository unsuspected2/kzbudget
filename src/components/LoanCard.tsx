import { useState } from 'react';
import type React from 'react';
import type { AppData, Loan, LoanType } from '../domain/types';
import { loanRemaining, loanStatus, loanTotal, money } from '../domain/finance';
import { checkLoanChanges, editLoan, editRepayment, removeLoan, removeRepayment, type LoanChanges } from '../domain/loans';

type Props = { loan: Loan; data: AppData; onRepay: () => void; update: (fn: (d: AppData) => AppData) => void; flash: (text: string) => void };
const day = (v: string) => new Date(v.length === 10 ? `${v}T12:00:00` : v).toLocaleDateString('pt-PT');

export default function LoanCard({ loan, data, onRepay, update, flash }: Props) {
  const [editing, setEditing] = useState(false);
  const remaining = loanRemaining(data, loan);
  const status = loanStatus(data, loan);
  const repayments = data.repayments.filter(r => r.loanId === loan.id);

  const save = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    const wallet = data.wallets.find(w => w.id === String(f.get('walletId')));
    if (!wallet) return flash('Escolha uma carteira.');
    const amount = Number(f.get('amount'));
    const next: LoanChanges = { person: String(f.get('person') || '').trim(), type: String(f.get('type')) as LoanType, amount, total: Number(f.get('total') || amount), currency: wallet.currency, walletId: wallet.id, dueDate: String(f.get('dueDate') || '') || undefined, notes: String(f.get('notes') || '') };
    const problem = checkLoanChanges(data, loan, next);
    if (problem) return flash(problem);
    update(d => editLoan(d, loan.id, next)); setEditing(false); flash('Registo actualizado.');
  };
  const remove = () => { if (window.confirm(`Apagar o registo de ${loan.person}? Os reembolsos também são apagados e o saldo da carteira volta atrás.`)) update(d => removeLoan(d, loan.id)); };
  const changeRepayment = (id: string, current: number) => {
    const raw = window.prompt('Valor correcto do reembolso:', String(current)); if (!raw) return;
    const amount = Number(raw.replace(',', '.'));
    if (!(amount > 0) || amount > remaining + current) return flash('Valor de reembolso inválido.');
    update(d => editRepayment(d, id, amount));
  };

  return <article className="loan-card">
    <div className="loan-person"><span className="avatar">{loan.person.slice(0, 1).toUpperCase()}</span><div><b>{loan.person}</b><span>{day(loan.createdAt)}{loan.dueDate ? ` · previsto ${day(loan.dueDate)}` : ''}</span></div></div>
    <div className="loan-balance"><b>{money(remaining, loan.currency)}</b><span>de {money(loanTotal(loan), loan.currency)}{loanTotal(loan) > loan.amount ? ` · capital ${money(loan.amount, loan.currency)}` : ''}</span></div>
    <span className={`status ${status === 'Em atraso' ? 'overdue' : status === 'Pago' ? 'paid' : ''}`}>{status}</span>
    {loan.notes && <p className="loan-note">{loan.notes}</p>}
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', gridColumn: '1 / -1' }}>
      {remaining > 0 && <button className="mini-button" onClick={onRepay}>Adicionar reembolso</button>}
      <button className="mini-button" onClick={() => setEditing(v => !v)}>{editing ? 'Cancelar' : 'Editar'}</button>
      <button className="mini-button" onClick={remove}>Apagar</button>
    </div>
    {repayments.length > 0 && <div style={{ gridColumn: '1 / -1', display: 'grid', gap: 6 }}>{repayments.map(r => <div key={r.id} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      <span className="muted" style={{ flex: 1 }}>{day(r.date)} · {money(r.amount, loan.currency)}</span>
      <button className="mini-button" onClick={() => changeRepayment(r.id, r.amount)}>Editar</button>
      <button className="mini-button" onClick={() => { if (window.confirm('Apagar este reembolso?')) update(d => removeRepayment(d, r.id)); }}>Apagar</button>
    </div>)}</div>}
    {editing && <form className="form-stack" style={{ gridColumn: '1 / -1' }} onSubmit={save}>
      <label>Pessoa<input name="person" defaultValue={loan.person} required /></label>
      <label>Tipo<select name="type" defaultValue={loan.type}><option value="lent">Empréstimo concedido</option><option value="debt">Dívida a receber</option><option value="taken">Empréstimo contraído</option></select></label>
      <div className="form-row"><label>Valor original<input name="amount" type="number" step="any" min="1" defaultValue={loan.amount} required /></label><label>Total a devolver<input name="total" type="number" step="any" min="1" defaultValue={loanTotal(loan)} /></label></div>
      <label>Carteira<select name="walletId" defaultValue={loan.walletId}>{data.wallets.map(w => <option key={w.id} value={w.id}>{w.name} · {w.currency}</option>)}</select></label>
      <label>Data prevista<input name="dueDate" type="date" defaultValue={loan.dueDate || ''} /></label>
      <label>Notas<textarea name="notes" rows={2} defaultValue={loan.notes} /></label>
      <button className="primary full">Guardar alterações</button>
    </form>}
  </article>;
}
