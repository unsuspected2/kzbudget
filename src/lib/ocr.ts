import { createWorker } from 'tesseract.js';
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
export { suggestFromOCR } from '../domain/receipt';
