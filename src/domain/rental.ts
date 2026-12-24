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
