import type { AppData, Rental, RentalItem, RentalLine } from './types';

export const DEFAULT_ITEMS: RentalItem[] = [
  { id: 'mesa', name: 'Mesas', price: 3000, total: 10 },
  { id: 'cadeira', name: 'Cadeiras', price: 700, total: 100 },
  { id: 'cuba', name: 'Cubas', price: 3000, total: 10 },
];
/** Quantidade que está fora (alugueres ainda não devolvidos). */
export const rentedOut = (data: AppData, itemId: string) =>
  data.rentals.filter(r => !r.returnedAt).reduce((s, r) => s + r.lines.filter(l => l.itemId === itemId).reduce((t, l) => t + l.qty, 0), 0);
export const available = (data: AppData, item: RentalItem) => item.total - rentedOut(data, item.id);
/** Preço de tabela: quantidade × preço por 24 horas × número de dias. */
export const listPrice = (lines: RentalLine[], days: number) => lines.reduce((s, l) => s + l.qty * l.price, 0) * days;
export const rentalDue = (rental: Rental) => Math.max(0, rental.amount - rental.paid);

/** Pagamentos deste aluguer que somaram ao saldo de uma carteira. */
export const rentalPayments = (data: AppData, rentalId: string) => data.movements.filter(m => m.rentalId === rentalId);
export const countedPaid = (data: AppData, rentalId: string) => rentalPayments(data, rentalId).reduce((s, m) => s + m.amount, 0);

/** O pagamento continua como pago, mas deixa de somar ao saldo (o dinheiro já lá estava). */
export const alreadyInBalance = (data: AppData, movementId: string): AppData => ({ ...data, movements: data.movements.filter(m => m.id !== movementId) });

/** O pagamento nunca aconteceu (ou foi registado por engano): sai do saldo e do aluguer. */
export function removePayment(data: AppData, movementId: string): AppData {
  const movement = data.movements.find(m => m.id === movementId);
  if (!movement) return data;
  return { ...alreadyInBalance(data, movementId), rentals: data.rentals.map(r => (r.id === movement.rentalId ? { ...r, paid: Math.max(0, r.paid - movement.amount) } : r)) };
}

export function editPayment(data: AppData, movementId: string, amount: number): AppData {
  const movement = data.movements.find(m => m.id === movementId);
  if (!movement) return data;
  return { ...data,
    movements: data.movements.map(m => (m.id === movementId ? { ...m, amount } : m)),
    rentals: data.rentals.map(r => (r.id === movement.rentalId ? { ...r, paid: Math.max(0, r.paid + amount - movement.amount) } : r)) };
}

export type RentalChanges = Pick<Rental, 'client' | 'lines' | 'days' | 'amount' | 'paid'>;

export function checkRentalChanges(data: AppData, rental: Rental, next: RentalChanges): string | null {
  if (!next.client || !next.lines.length) return 'Indique o cliente e pelo menos um material.';
  if (!(next.amount >= 0) || !(next.paid >= 0) || next.paid > next.amount) return 'O valor pago não pode ser maior que o valor combinado.';
  if (next.paid < countedPaid(data, rental.id)) return 'Há pagamentos acima desse valor. Edite ou apague primeiro o pagamento na lista.';
  if (!rental.returnedAt) {
    const short = data.items.find(i => (next.lines.find(l => l.itemId === i.id)?.qty || 0) > available(data, i) + (rental.lines.find(l => l.itemId === i.id)?.qty || 0));
    if (short) return `Não há ${short.name.toLowerCase()} suficientes.`;
  }
  return null;
}
