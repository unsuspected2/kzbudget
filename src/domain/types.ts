import { DEFAULT_ITEMS } from './rental';
export type Currency = 'AOA' | 'USD';
export type Wallet = { id: string; name: string; currency: Currency; label: string; openingBalance: number };
export type MovementKind = 'income' | 'expense' | 'transfer' | 'savings' | 'loan';
export type Movement = { id: string; kind: MovementKind; amount: number; walletId: string; toWalletId?: string; bucketId?: string; savingsAction?: 'deposit' | 'withdraw'; loanAction?: 'in' | 'out'; category: string; note: string; tag: 'personal' | 'business'; createdAt: string; recipient?: 'mine' | 'other'; recipientLabel?: string; attachmentId?: string; rentalId?: string };
export type SavingsBucket = { id: string; name: string; currency: Currency; walletId: string; target: number; openingBalance: number };
export type LoanType = 'lent' | 'debt' | 'taken';
export type Loan = { id: string; person: string; type: LoanType; amount: number; total?: number; currency: Currency; walletId: string; createdAt: string; dueDate?: string; notes: string };
export type Repayment = { id: string; loanId: string; amount: number; date: string };
export type Receipt = { id: string; filename: string; attachmentId: string; text: string; amount: number; date: string; currency: Currency; walletId: string; category: string; direction: 'income' | 'expense'; description: string; status: 'review' | 'saved'; loanId?: string; savingsBucketId?: string };
export type Limit = { category: string; weekly: number; monthly: number; currency: Currency };
export type RentalItem = { id: string; name: string; price: number; total: number };
export type RentalLine = { itemId: string; qty: number; price: number };
export type Rental = { id: string; client: string; lines: RentalLine[]; days: number; amount: number; paid: number; walletId: string; createdAt: string; returnedAt?: string };
export type AppData = { items: RentalItem[]; rentals: Rental[]; wallets: Wallet[]; movements: Movement[]; savings: SavingsBucket[]; loans: Loan[]; repayments: Repayment[]; receipts: Receipt[]; limits: Limit[]; theme: 'dark' | 'light'; pinHash: string; lastUpload: string | null; reminders: boolean };
export const DEFAULT_WALLETS: Wallet[] = [
  { id: 'bai', name: 'BAI', label: 'Conta / cartão', currency: 'AOA', openingBalance: 0 },
  { id: 'bfa', name: 'BFA', label: 'Conta / cartão', currency: 'AOA', openingBalance: 0 },
  { id: 'multicaixa', name: 'Multicaixa Express', label: 'Pagamentos e transferências', currency: 'AOA', openingBalance: 0 },
  { id: 'paypal', name: 'PayPal', label: 'Pagamentos internacionais', currency: 'USD', openingBalance: 0 },
  { id: 'redotpay', name: 'RedotPay', label: 'Cartão USD / USDC', currency: 'USD', openingBalance: 0 },
];
export const CATEGORIES = ['Fast Food', 'Combustível', 'Transporte', 'Carregamento móvel', 'Compras e lazer', 'Casa', 'Saúde', 'Salário', 'Trabalho', 'Outros'];
export const initialData = (): AppData => ({ items: DEFAULT_ITEMS, rentals: [], wallets: DEFAULT_WALLETS, movements: [], savings: [], loans: [], repayments: [], receipts: [], limits: [{ category: 'Fast Food', weekly: 15000, monthly: 60000, currency: 'AOA' }, { category: 'Combustível', weekly: 25000, monthly: 100000, currency: 'AOA' }, { category: 'Transporte', weekly: 10000, monthly: 40000, currency: 'AOA' }, { category: 'Carregamento móvel', weekly: 5000, monthly: 20000, currency: 'AOA' }, { category: 'Compras e lazer', weekly: 20000, monthly: 80000, currency: 'AOA' }], theme: 'dark', pinHash: '', lastUpload: null, reminders: false });
