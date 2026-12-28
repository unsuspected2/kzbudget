import type { Currency } from './types';

/** Lê "1 250,00", "1.250,00", "1,250.00" ou "5000" como número. */
export function parseAmount(raw: string): number {
  const compact = raw.replace(/\s/g, '');
  const decimals = compact.match(/[.,](\d{1,2})$/);
  const whole = (decimals ? compact.slice(0, -decimals[0].length) : compact).replace(/[.,]/g, '');
  return Number(decimals ? `${whole}.${decimals[1]}` : whole);
}

const NUMBER = String.raw`\d{1,3}(?:[ .,]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?`;
const MONEY = new RegExp(String.raw`(KZS?|AOA|USDC?|US\$|\$)?[ \t:]*(?<![\d.,])(${NUMBER})(?![\d.,]*\d)[ \t]*(KZS?\b|AOA\b|USDC?\b)?`, 'g');

/** Só aceita um valor com rótulo (Montante, Valor…) ou moeda; nunca o "maior número" do documento. */
export function findAmount(text: string): number {
  const upper = text.toUpperCase().replace(/\u00a0/g, ' ');
  let best = { score: 0, value: 0 };
  for (const m of upper.matchAll(MONEY)) {
    const before = upper.slice(Math.max(0, m.index - 28), m.index);
    const label = before.match(/(SALDO|COMISS|TAXA|IMPOSTO|IVA|MONTANTE|IMPORT[ÂA]NCIA|VALOR|QUANTIA|TOTAL)(?!.*(SALDO|COMISS|TAXA|IMPOSTO|IVA|MONTANTE|IMPORT[ÂA]NCIA|VALOR|QUANTIA|TOTAL))/s)?.[1];
    if (label && /^(SALDO|COMISS|TAXA|IMPOSTO|IVA)/.test(label)) continue;
    const currency = m[1] || m[3];
    const value = parseAmount(m[2]);
    const score = (label ? 2 : 0) + (currency ? 1 : 0);
    if (!score || !(value > 0) || value >= 1e9) continue;
    if (score > best.score) best = { score, value };
  }
  return best.value;
}

export function findDate(text: string, today: string): string {
  const iso = text.match(/\b(20\d{2})[-/.](\d{2})[-/.](\d{2})\b/);
  const local = text.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2}|\d{2})\b/);
  const [y, m, d] = iso ? [iso[1], iso[2], iso[3]] : local ? [local[3].length === 2 ? `20${local[3]}` : local[3], local[2], local[1]] : ['', '', ''];
  return y && Number(m) >= 1 && Number(m) <= 12 && Number(d) >= 1 && Number(d) <= 31 ? `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}` : today;
}

/** Banco da conta de origem: no rodapé do Multicaixa Express o IBAN aparece sem "AO06" (0006 = BFA, 0040 = BAI). */
export function findSourceWallet(text: string): string | undefined {
  const origin = text.match(/IBAN\s*:\s*(0006|0040)\d{17}/i)?.[1];
  if (origin) return origin === '0006' ? 'bfa' : 'bai';
  return /BFA App|Atendimento BFA/i.test(text) ? 'bfa' : /BAI Directo|Atendimento BAI/i.test(text) ? 'bai' : undefined;
}
/** "Transferência Bancária · NOME · nº 123", para reconhecer o comprovativo mais tarde. */
export function describeReceipt(text: string): string {
  const field = (label: string) => text.match(new RegExp(`${label}(?:[ \\t]{2,}|[ \\t]*:[ \\t]*)(.+?)(?=\\s{2,}|\\n|$)`, 'i'))?.[1].trim();
  const transaction = text.match(/Transac[çc]?[ãa]o[ \t:]+(\d{4,})/i)?.[1];
  return [field('Opera[çc][ãa]o'), field('Destinat[áa]rio'), transaction && `nº ${transaction}`].filter(Boolean).join(' · ');
}

export function suggestFromOCR(text: string) {
  const currency: Currency = /\bUSDC?\b|US\$|\$\s*\d/i.test(text) ? 'USD' : 'AOA';
  const category = /COMBUST|GASOL|FUEL/i.test(text) ? 'Combustível' : /RESTAUR|FAST ?FOOD|ALIMENTO/i.test(text) ? 'Fast Food' : /RECARG|UNITEL|MOVICEL|TOP.?UP/i.test(text) ? 'Carregamento móvel' : 'Outros';
  return { walletId: findSourceWallet(text), description: describeReceipt(text), amount: findAmount(text), date: findDate(text, new Date().toISOString().slice(0, 10)), currency, category, direction: /RECEBID|TRANSFER[EÊ]?[IÍ]?NCIA RECEB/i.test(text) ? 'income' as const : 'expense' as const };
}
