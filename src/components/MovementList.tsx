import { useState } from 'react';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from 'lucide-react';
import type { AppData, Movement } from '../domain/types';
import { money } from '../domain/finance';
import { alreadyInBalance, editPayment, removePayment } from '../domain/rental';

type Props = { data: AppData; emptyText: string; update: (fn: (d: AppData) => AppData) => void; flash: (text: string) => void };
const day = (v: string) => new Date(v).toLocaleDateString('pt-PT');

export default function MovementList({ data, emptyText, update, flash }: Props) {
  const [all, setAll] = useState(false);
  const [openId, setOpenId] = useState('');
  const list = data.movements.filter(m => m.kind !== 'savings');
  const items = all ? list : list.slice(0, 5);
  if (!list.length) return <p className="muted">{emptyText}</p>;

  const without = (m: Movement) => update(d => alreadyInBalance(d, m.id));
  const edit = (m: Movement) => {
    const raw = window.prompt('Valor correcto:', String(m.amount)); if (!raw) return;
    const amount = Number(raw.replace(',', '.'));
    const rental = data.rentals.find(r => r.id === m.rentalId);
    if (!(amount > 0) || (rental && rental.paid - m.amount + amount > rental.amount)) return flash('Valor inválido.');
    update(d => editPayment(d, m.id, amount));
  };

  return <div className="movement-list">
    {items.map(m => {
      const wallet = data.wallets.find(w => w.id === m.walletId);
      const out = m.kind === 'expense' || (m.kind === 'loan' && m.loanAction === 'out');
      const value = money(m.amount, wallet?.currency || 'AOA');
      return <div key={m.id}>
        <button type="button" className="movement-row" style={{ width: '100%', background: 'none', border: 0, textAlign: 'left', color: 'inherit', font: 'inherit', cursor: 'pointer' }} onClick={() => setOpenId(openId === m.id ? '' : m.id)}>
          <span className={`movement-sign ${out ? 'rose' : 'blue'}`}>{m.kind === 'transfer' ? <ArrowLeftRight size={16} /> : out ? <ArrowUpRight size={16} /> : <ArrowDownLeft size={16} />}</span>
          <div className="movement-info"><b>{m.category}</b><span>{wallet?.name} · {day(m.createdAt)}{m.note ? ` · ${m.note}` : ''}</span></div>
          <b className={`movement-amount ${out ? 'expense-text' : ''}`}>{m.kind === 'transfer' ? '' : out ? '−' : '+'}{value}</b>
        </button>
        {openId === m.id && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingBottom: 10 }}>
          {!out && m.kind !== 'transfer' && <button className="mini-button" onClick={() => { if (window.confirm(`Os ${value} já estavam na carteira? Deixam de somar ao saldo.`)) without(m); }}>Já estava no saldo</button>}
          {(m.kind === 'income' || m.kind === 'expense') && <button className="mini-button" onClick={() => edit(m)}>Editar valor</button>}
          <button className="mini-button" onClick={() => { if (window.confirm(m.rentalId ? 'Este pagamento não aconteceu? Sai do saldo e do aluguer.' : 'Apagar este movimento? O saldo da carteira é corrigido.')) update(d => (m.rentalId ? removePayment(d, m.id) : alreadyInBalance(d, m.id))); }}>Apagar</button>
        </div>}
      </div>;
    })}
    {list.length > 5 && <button type="button" className="text-button" onClick={() => setAll(v => !v)}>{all ? 'Ver só os recentes' : `Ver todos (${list.length})`}</button>}
  </div>;
}
