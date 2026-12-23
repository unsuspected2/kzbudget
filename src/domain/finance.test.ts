import { describe, expect, it } from 'vitest';
import { balanceFor, loanRemaining, loanStatus, savingsBalance, totalByCurrency } from './finance';
import { initialData } from './types';
import type { AppData } from './types';
const base = () => ({ ...initialData(), wallets: initialData().wallets.map(w => ({...w, openingBalance: w.id==='bai'?10000:0})) });
describe('regras de saldo Kwanza', () => {
  it('movimenta transferências entre carteiras sem alterar o total agregado', () => { const d=base();d.movements=[{id:'t',kind:'transfer',amount:2500,walletId:'bai',toWalletId:'bfa',category:'Transferência',note:'',tag:'personal',createdAt:new Date().toISOString()}];expect(balanceFor(d,'bai')).toBe(7500);expect(balanceFor(d,'bfa')).toBe(2500);expect(totalByCurrency(d,'AOA')).toBe(10000); });
  it('separa depósito de poupança do saldo disponível e do total guardado', () => { const d=base();d.savings=[{id:'s',name:'Emergência',currency:'AOA',walletId:'bai',target:0,openingBalance:0}];d.movements=[{id:'m',kind:'savings',amount:3000,walletId:'bai',bucketId:'s',savingsAction:'deposit',category:'Poupança',note:'',tag:'personal',createdAt:new Date().toISOString()}];expect(balanceFor(d,'bai')).toBe(7000);expect(savingsBalance(d,'s')).toBe(3000); });
  it('calcula corretamente saldo em aberto e pagamento total ou parcial', () => { const d=base();const loan={id:'l',person:'Ana',type:'lent' as const,amount:5000,currency:'AOA' as const,walletId:'bai',createdAt:'2025-01-01',notes:''};d.repayments=[{id:'r',loanId:'l',amount:2000,date:'2025-01-02'}];expect(loanRemaining(d,loan)).toBe(3000);expect(loanStatus(d,loan)).toBe('Parcialmente pago'); });
  it('trata o saldo já liquidado como zero', () => { const d=base();d.repayments=[{id:'r',loanId:'l',amount:5000,date:'2025-01-02'}];const loan={id:'l',person:'Ana',type:'debt' as const,amount:5000,currency:'AOA' as const,walletId:'bai',createdAt:'2025-01-01',notes:''};expect(loanRemaining(d,loan)).toBe(0);expect(loanStatus(d,loan)).toBe('Pago'); });
});
