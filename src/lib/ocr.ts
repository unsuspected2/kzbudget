import { createWorker } from 'tesseract.js';
import type { Currency } from '../domain/types';
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
export async function extractText(file: File, progress?: (n: number) => void): Promise<string> {
  if (file.type === 'application/pdf') {
    const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    let all = '';
    for (let pageNo = 1; pageNo <= Math.min(pdf.numPages, 3); pageNo++) {
      const page = await pdf.getPage(pageNo); const text = await page.getTextContent();
      const parsed = text.items.map((item: any) => item.str || '').join(' ');
      if (parsed.trim().length > 12) all += parsed + '\n';
      else if (pageNo === 1) {
        const viewport = page.getViewport({ scale: 1.6 }); const canvas = document.createElement('canvas'); canvas.width = viewport.width; canvas.height = viewport.height;
        await page.render({ canvas, canvasContext: canvas.getContext('2d')!, viewport } as any).promise;
        all += await imageOCR(canvas, progress);
      }
    }
    return all;
  }
  return imageOCR(file, progress);
}
async function imageOCR(source: Blob | HTMLCanvasElement, progress?: (n: number) => void) {
  const worker = await createWorker('por+eng', 1, { logger: m => { if (m.status === 'recognizing text') progress?.(Math.round(m.progress * 100)); } });
  try { const { data } = await worker.recognize(source); return data.text; } finally { await worker.terminate(); }
}
export function suggestFromOCR(text: string) {
  const normalized = text.replace(/\s/g, ' ').toUpperCase();
  const amounts = [...normalized.matchAll(/(?:KZ|AOA|USD|\$)?\s*([0-9][0-9., ]{2,})\s*(?:KZ|AOA|USD)?/g)].map(m => Number(m[1].replace(/[ ,.]/g, ''))).filter(n => n > 0 && n < 1e10);
  const date = text.match(/\b(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2,4})\b/);
  const currency: Currency = /USD|\$|USDC/i.test(text) ? 'USD' : 'AOA';
  const category = /COMBUST|GASOL|FUEL/i.test(text) ? 'Combustível' : /RESTAUR|FAST ?FOOD|ALIMENTO/i.test(text) ? 'Fast Food' : /RECARG|UNITEL|MOVICEL|TOP.?UP/i.test(text) ? 'Carregamento móvel' : 'Outros';
  return { amount: amounts.sort((a,b) => b-a)[0] || 0, date: date ? `${date[3].length === 2 ? `20${date[3]}` : date[3]}-${date[2].padStart(2,'0')}-${date[1].padStart(2,'0')}` : new Date().toISOString().slice(0,10), currency, category, direction: /RECEBID|TRANSFER[IÍ]NCIA RECEB/i.test(text) ? 'income' as const : 'expense' as const };
}
