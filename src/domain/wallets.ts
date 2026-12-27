import type { AppData } from './types';

export const walletInUse = (d: AppData, walletId: string) =>
  d.movements.some(m => m.walletId === walletId || m.toWalletId === walletId) || d.loans.some(l => l.walletId === walletId) ||
  d.savings.some(s => s.walletId === walletId) || d.receipts.some(r => r.walletId === walletId) || d.rentals.some(r => r.walletId === walletId);

/** A carteira "PayPal" inicial era um engano: é PayPay, em kwanzas. Com registos, a moeda não muda. */
export const migrateWallets = (d: AppData): AppData => ({ ...d, wallets: d.wallets.map(w => w.id === 'paypal' && w.name === 'PayPal'
  ? { ...w, name: 'PayPay', label: 'Carteira digital', currency: walletInUse(d, w.id) || w.openingBalance ? w.currency : 'AOA' } : w) });
