import { useState } from 'react';
import type React from 'react';
import type { AppData, Rental } from '../domain/types';
import { money } from '../domain/finance';
import { alreadyInBalance, checkRentalChanges, countedPaid, editPayment, removePayment, rentalDue, rentalPayments, type RentalChanges } from '../domain/rental';

type Props = { rental: Rental; data: AppData; update: (fn: (d: AppData) => AppData) => void; flash: (text: string) => void; onReceive: () => void; onReturn: () => void; onCancel: () => void };
const day = (v: string) => new Date(v).toLocaleDateString('pt-PT');
const row: React.CSSProperties = { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' };

export default function RentalCard({ rental: r, data, update, flash, onReceive, onReturn, onCancel }: Props) {
  const [editing, setEditing] = useState(false);
  const payments = rentalPayments(data, r.id);
  const outside = r.paid - countedPaid(data, r.id);

  const save = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    const lines = data.items.map(i => ({ itemId: i.id, qty: Number(f.get(`qty-${i.id}`) || 0), price: r.lines.find(l => l.itemId === i.id)?.price ?? i.price })).filter(l => l.qty > 0);
    const next: RentalChanges = { client: String(f.get('client') || '').trim(), lines, days: Number(f.get('days')) || 1, amount: Number(f.get('amount')), paid: Number(f.get('paid') || 0) };
    const problem = checkRentalChanges(data, r, next);
    if (problem) return flash(problem);
    update(d => ({ ...d, rentals: d.rentals.map(x => (x.id === r.id ? { ...x, ...next } : x)), movements: d.movements.map(m => (m.rentalId === r.id ? { ...m, note: next.client } : m)) }));
    setEditing(false); flash('Aluguer actualizado.');
  };
  const changePayment = (id: string, current: number) => {
    const raw = window.prompt('Valor correcto deste pagamento:', String(current)); if (!raw) return;
    const amount = Number(raw.replace(',', '.'));
    if (!(amount > 0) || r.paid - current + amount > r.amount) return flash('Valor inválido.');
    update(d => editPayment(d, id, amount));
  };

  return <article style={{ borderTop: '1px solid var(--border)', padding: '12px 0', display: 'grid', gap: 6 }}>
    <b>{r.client}</b>
    <span className="muted">{r.lines.map(l => `${l.qty} ${data.items.find(i => i.id === l.itemId)?.name.toLowerCase()}`).join(', ')} · {day(r.createdAt)}</span>
    <span>Pago {money(r.paid, 'AOA')} de {money(r.amount, 'AOA')}{r.returnedAt ? ' · devolvido' : ''}</span>
    <div style={row}>
      {rentalDue(r) > 0 && <button className="mini-button" onClick={onReceive}>Receber pagamento</button>}
      {!r.returnedAt && <button className="mini-button" onClick={onReturn}>Material devolvido</button>}
      <button className="mini-button" onClick={() => setEditing(v => !v)}>{editing ? 'Fechar' : 'Editar'}</button>
      <button className="mini-button" onClick={onCancel}>Apagar</button>
    </div>
    {editing && <>
      {payments.map(m => <div key={m.id} style={row}>
        <span className="muted" style={{ flex: '1 0 100%' }}>{day(m.createdAt)} · {money(m.amount, 'AOA')} somado ao saldo</span>
        <button className="mini-button" onClick={() => { if (window.confirm(`Os ${money(m.amount, 'AOA')} já estavam na conta? Deixam de somar ao saldo, mas o cliente continua como tendo pago.`)) update(d => alreadyInBalance(d, m.id)); }}>Já estava na conta</button>
        <button className="mini-button" onClick={() => changePayment(m.id, m.amount)}>Editar valor</button>
        <button className="mini-button" onClick={() => { if (window.confirm('Este pagamento não aconteceu? Sai do saldo e do aluguer.')) update(d => removePayment(d, m.id)); }}>Apagar</button>
      </div>)}
      {outside > 0 && <span className="muted">{money(outside, 'AOA')} pagos sem somar ao saldo (já estavam na conta).</span>}
      <form className="form-stack" onSubmit={save}>
        <label>Cliente<input name="client" defaultValue={r.client} required /></label>
        {data.items.map(i => <label key={i.id}>{i.name}<input name={`qty-${i.id}`} type="number" min="0" defaultValue={r.lines.find(l => l.itemId === i.id)?.qty || ''} placeholder="0" /></label>)}
        <div className="form-row"><label>Períodos de 24 h<input name="days" type="number" min="1" defaultValue={r.days} /></label><label>Valor combinado<input name="amount" type="number" min="0" step="any" defaultValue={r.amount} /></label></div>
        <label>Total já pago<input key={r.paid} name="paid" type="number" min="0" step="any" defaultValue={r.paid} /></label>
        <small className="muted">Aumentar o total pago aqui não mexe no saldo das carteiras.</small>
        {r.returnedAt && <button type="button" className="secondary" onClick={() => update(d => ({ ...d, rentals: d.rentals.map(x => (x.id === r.id ? { ...x, returnedAt: undefined } : x)) }))}>Marcar como ainda não devolvido</button>}
        <button className="primary full">Guardar alterações</button>
      </form>
    </>}
  </article>;
}
