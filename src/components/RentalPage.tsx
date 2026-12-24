import { useState } from 'react';
import type React from 'react';
import { Plus } from 'lucide-react';
import type { AppData, Movement, Rental } from '../domain/types';
import { id, money } from '../domain/finance';
import { available, listPrice, rentalDue, rentedOut } from '../domain/rental';

type Props = { data: AppData; update: (fn: (d: AppData) => AppData) => void; flash: (text: string) => void };
const EXPENSES = ['Transporte', 'Lavagem e limpeza', 'Reparação', 'Ajudantes', 'Compra de material', 'Outros'];
const sameMonth = (v: string) => new Date(v).toISOString().slice(0, 7) === new Date().toISOString().slice(0, 7);
const movement = (kind: 'income' | 'expense', amount: number, walletId: string, category: string, note: string, rentalId?: string): Movement =>
  ({ id: id(), kind, amount, walletId, category, note, rentalId, tag: 'business', createdAt: new Date().toISOString() });

export default function RentalPage({ data, update, flash }: Props) {
  const [form, setForm] = useState<'rental' | 'expense' | 'stock' | null>(null);
  const [qty, setQty] = useState<Record<string, string>>({});
  const [days, setDays] = useState('1');
  const [agreed, setAgreed] = useState('');
  const wallets = data.wallets.filter(w => w.currency === 'AOA');
  const lines = data.items.map(i => ({ itemId: i.id, qty: Number(qty[i.id] || 0), price: i.price })).filter(l => l.qty > 0);
  const table = listPrice(lines, Number(days) || 1);
  const open = data.rentals.filter(r => !r.returnedAt || rentalDue(r) > 0);
  const closed = data.rentals.length - open.length;
  const income = data.movements.filter(m => m.category === 'Aluguer' && sameMonth(m.createdAt)).reduce((s, m) => s + m.amount, 0);
  const spent = data.movements.filter(m => m.kind === 'expense' && m.tag === 'business' && sameMonth(m.createdAt) && wallets.some(w => w.id === m.walletId)).reduce((s, m) => s + m.amount, 0);
  const toReceive = data.rentals.reduce((s, r) => s + rentalDue(r), 0);
  const toggle = (next: 'rental' | 'expense' | 'stock') => setForm(f => (f === next ? null : next));

  const createRental = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    const client = String(f.get('client') || '').trim(); const walletId = String(f.get('walletId'));
    const amount = agreed.trim() ? Number(agreed) : table; const paid = Number(f.get('paid') || 0);
    if (!client || !lines.length) return flash('Indique o cliente e pelo menos um material.');
    const short = data.items.find(i => (lines.find(l => l.itemId === i.id)?.qty || 0) > available(data, i));
    if (short) return flash(`Só há ${available(data, short)} ${short.name.toLowerCase()} disponíveis.`);
    if (!(amount >= 0) || !(paid >= 0) || paid > amount) return flash('Verifique o valor combinado e o valor pago.');
    const rental: Rental = { id: id(), client, lines, days: Number(days) || 1, amount, paid, walletId, createdAt: new Date().toISOString() };
    const counted = paid > 0 && !f.get('inBalance');
    update(d => ({ ...d, rentals: [rental, ...d.rentals], movements: counted ? [movement('income', paid, walletId, 'Aluguer', client, rental.id), ...d.movements] : d.movements }));
    setQty({}); setDays('1'); setAgreed(''); setForm(null); flash('Aluguer registado.');
  };
  const receive = (r: Rental) => {
    const raw = window.prompt(`Falta receber ${money(rentalDue(r), 'AOA')}.\nValor recebido agora:`, String(rentalDue(r))); if (!raw) return;
    const amount = Number(raw.replace(',', '.')); if (!(amount > 0) || amount > rentalDue(r)) return flash('Valor inválido.');
    update(d => ({ ...d, rentals: d.rentals.map(x => (x.id === r.id ? { ...x, paid: x.paid + amount } : x)), movements: [movement('income', amount, r.walletId, 'Aluguer', r.client, r.id), ...d.movements] }));
    flash('Pagamento registado.');
  };
  const giveBack = (r: Rental) => { if (!window.confirm(`O material de ${r.client} já foi todo devolvido?`)) return; update(d => ({ ...d, rentals: d.rentals.map(x => (x.id === r.id ? { ...x, returnedAt: new Date().toISOString() } : x)) })); };
  const cancel = (r: Rental) => { if (!window.confirm(`Anular o aluguer de ${r.client}? Os pagamentos registados neste aluguer também são apagados.`)) return; update(d => ({ ...d, rentals: d.rentals.filter(x => x.id !== r.id), movements: d.movements.filter(m => m.rentalId !== r.id) })); };
  const createExpense = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); const amount = Number(f.get('amount'));
    if (!(amount > 0)) return flash('Introduza um valor válido.');
    update(d => ({ ...d, movements: [movement('expense', amount, String(f.get('walletId')), String(f.get('category')), String(f.get('note') || '')), ...d.movements] }));
    setForm(null); flash('Despesa registada.');
  };
  const setItem = (itemId: string, key: 'price' | 'total', value: number) => update(d => ({ ...d, items: d.items.map(i => (i.id === itemId ? { ...i, [key]: Math.max(0, value) } : i)) }));
  const walletSelect = <label>Carteira<select name="walletId">{wallets.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}</select></label>;

  return <>
    <div className="page-heading"><div><div className="eyebrow">ALUGUER DE MATERIAL</div><h1>Negócio</h1><p>Stock, clientes, pagamentos e despesas.</p></div><button className="primary" onClick={() => toggle('rental')}><Plus size={17} />Novo aluguer</button></div>
    <div className="loan-stats">
      <div className="panel"><span className="muted">A receber</span><strong>{money(toReceive, 'AOA')}</strong></div>
      <div className="panel"><span className="muted">Recebido este mês</span><strong>{money(income, 'AOA')}</strong></div>
      <div className="panel"><span className="muted">Despesas este mês</span><strong>{money(spent, 'AOA')}</strong></div>
      <div className="panel"><span className="muted">Resultado do mês</span><strong>{money(income - spent, 'AOA')}</strong></div>
    </div>
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
      <button className="secondary" onClick={() => toggle('expense')}>Despesa rápida</button>
      <button className="secondary" onClick={() => toggle('stock')}>Editar stock e preços</button>
    </div>

    {form === 'rental' && <section className="panel" style={{ marginBottom: 14 }}><form className="form-stack" onSubmit={createRental}>
      <label>Cliente<input name="client" required placeholder="Nome" /></label>
      {data.items.map(i => <label key={i.id}>{i.name} · {money(i.price, 'AOA')} (há {available(data, i)})<input type="number" min="0" max={available(data, i)} inputMode="numeric" placeholder="0" value={qty[i.id] || ''} onChange={e => setQty(q => ({ ...q, [i.id]: e.target.value }))} /></label>)}
      <div className="form-row"><label>Períodos de 24 horas<input type="number" min="1" value={days} onChange={e => setDays(e.target.value)} /></label><label>Valor combinado<input type="number" min="0" value={agreed} placeholder={String(table)} onChange={e => setAgreed(e.target.value)} /></label></div>
      <div className="form-row"><label>Já pagou<input name="paid" type="number" min="0" step="any" placeholder="0" /></label>{walletSelect}</div>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}><input name="inBalance" type="checkbox" style={{ width: 'auto' }} />Este pagamento já está no saldo da carteira</label>
      <button className="primary full">Guardar aluguer</button>
    </form></section>}

    {form === 'expense' && <section className="panel" style={{ marginBottom: 14 }}><form className="form-stack" onSubmit={createExpense}>
      <div className="form-row"><label>Valor<input name="amount" type="number" min="1" step="any" required autoFocus /></label><label>Tipo<select name="category">{EXPENSES.map(c => <option key={c}>{c}</option>)}</select></label></div>
      {walletSelect}<label>Nota<input name="note" placeholder="Opcional" /></label><button className="primary full">Guardar despesa</button>
    </form></section>}

    {form === 'stock' && <section className="panel form-stack" style={{ marginBottom: 14 }}>{data.items.map(i => <div className="form-row" key={i.id}><label>{i.name}: total que tens<input type="number" min={rentedOut(data, i.id)} value={i.total} onChange={e => setItem(i.id, 'total', Number(e.target.value))} /></label><label>Preço por 24 h<input type="number" min="0" value={i.price} onChange={e => setItem(i.id, 'price', Number(e.target.value))} /></label></div>)}</section>}

    <div className="loan-stats">{data.items.map(i => <div className="panel" key={i.id}><span className="muted">{i.name}</span><strong>{available(data, i)} de {i.total}</strong><span className="muted">{rentedOut(data, i.id)} alugados</span></div>)}</div>

    <section className="panel"><div className="section-head"><div><h2>Alugueres em aberto</h2><p>Por devolver ou por pagar.{closed > 0 ? ` ${closed} já concluídos.` : ''}</p></div></div>
      {open.length === 0 ? <p className="muted">Sem alugueres em aberto.</p> : <div className="loan-list">{open.map(r => <article key={r.id} style={{ borderTop: '1px solid var(--border)', padding: '12px 0', display: 'grid', gap: 6 }}>
        <b>{r.client}</b>
        <span className="muted">{r.lines.map(l => `${l.qty} ${data.items.find(i => i.id === l.itemId)?.name.toLowerCase()}`).join(', ')} · {new Date(r.createdAt).toLocaleDateString('pt-PT')}</span>
        <span>Pago {money(r.paid, 'AOA')} de {money(r.amount, 'AOA')}{r.returnedAt ? ' · devolvido' : ''}</span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {rentalDue(r) > 0 && <button className="mini-button" onClick={() => receive(r)}>Receber pagamento</button>}
          {!r.returnedAt && <button className="mini-button" onClick={() => giveBack(r)}>Material devolvido</button>}
          <button className="mini-button" onClick={() => cancel(r)}>Anular</button>
        </div>
      </article>)}</div>}
    </section>
  </>;
}
