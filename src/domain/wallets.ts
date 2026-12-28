import type { AppData } from './types';

export const walletInUse = (d: AppData, id: string) =>
  d.movements.some(m => m.walletId === id || m.toWalletId === id) || d.loans.some(l => l.walletId === id) ||
  d.savings.some(s => s.walletId === id) || d.rentals.some(r => r.walletId === id);

/** Dados antigos: "PayPal" passa a "PayPay" (kwanzas, se ainda não tiver sido usada). */
export function migrateData(d: AppData): AppData {
  return { ...d, wallets: d.wallets.map(w => w.id !== 'paypal' || w.name !== 'PayPal' ? w :
    { ...w, name: 'PayPay', label: 'Carteira móvel', currency: walletInUse(d, w.id) || w.openingBalance ? w.currency : 'AOA' }) };
}
