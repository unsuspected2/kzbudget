import { useState } from 'react';
import type React from 'react';
import { Landmark, Plus } from 'lucide-react';
import type { AppData, Currency, Wallet } from '../domain/types';
import { balanceFor, id, money } from '../domain/finance';
import { walletInUse } from '../domain/wallets';

type Props = { data: AppData; update: (fn: (d: AppData) => AppData) => void; flash: (t: string) => void };

export default function WalletsGrid({ data, update, flash }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const save = (e: React.FormEvent<HTMLFormElement>, wallet?: Wallet) => {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    const name = String(f.get('name') || '').trim(); if (!name) return flash('Indique o nome da carteira.');
    const used = wallet ? walletInUse(data, wallet.id) : false;
    const next: Wallet = { id: wallet?.id || id(), name, label: String(f.get('label') || '').trim(), currency: used ? wallet!.currency : String(f.get('currency')) as Currency, openingBalance: Number(f.get('openingBalance') || 0) };
    update(d => ({ ...d, wallets: wallet ? d.wallets.map(w => (w.id === wallet.id ? next : w)) : [...d.wallets, next] }));
    setEditing(null); flash('Carteira guardada.');
  };
  const remove = (wallet: Wallet) => {
    if (walletInUse(data, wallet.id)) return flash('Esta carteira tem registos e não pode ser apagada.');
    if (data.wallets.length === 1) return flash('Tem de existir pelo menos uma carteira.');
    if (window.confirm(`Apagar a carteira ${wallet.name}?`)) { update(d => ({ ...d, wallets: d.wallets.filter(w => w.id !== wallet.id) })); setEditing(null); }
  };
  const form = (wallet?: Wallet) => <form className="form-stack" onSubmit={e => save(e, wallet)}>
    <label>Nome<input name="name" required defaultValue={wallet?.name} placeholder="Ex.: Banco Sol" /></label>
    <label>Descrição<input name="label" defaultValue={wallet?.label} placeholder="Opcional" /></label>
    <label>Moeda<select name="currency" defaultValue={wallet?.currency || 'AOA'} disabled={wallet ? walletInUse(data, wallet.id) : false}><option value="AOA">AOA</option><option value="USD">USD / USDC</option></select></label>
    <label>Saldo inicial<input name="openingBalance" type="number" step="any" defaultValue={wallet?.openingBalance ?? 0} /></label>
    <button className="primary full">Guardar</button>
    <button type="button" className="secondary" onClick={() => setEditing(null)}>Cancelar</button>
    {wallet && <button type="button" className="danger-outline" onClick={() => remove(wallet)}>Apagar carteira</button>}
  </form>;

  return <div className="wallet-grid">
    {data.wallets.map(w => <article className="wallet-card panel" key={w.id}>{editing === w.id ? form(w) : <>
      <div className="wallet-card-head"><span className="wallet-bank-icon"><Landmark size={18} /></span><span className="currency-chip">{w.currency === 'AOA' ? 'AOA' : 'USD / USDC'}</span></div>
      <div className="wallet-name">{w.name}</div><div className="wallet-label">{w.label}</div>
      <strong className="wallet-balance">{money(balanceFor(data, w.id), w.currency)}</strong>
      <button className="mini-button" onClick={() => setEditing(w.id)}>Editar</button>
    </>}</article>)}
    <article className="wallet-card panel">{editing === 'new' ? form() : <button className="secondary" onClick={() => setEditing('new')}><Plus size={15} />Nova carteira</button>}</article>
  </div>;
}
