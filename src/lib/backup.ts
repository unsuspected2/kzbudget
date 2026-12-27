import type { AppData } from '../domain/types';
import { loadFile } from './storage';

// Base separada: um erro na base principal não leva as cópias com ele.
const DB = 'kwanza-backups', SNAPSHOTS = 'snapshots', META = 'meta', KEEP = 30;
export type Snapshot = { at: string; data: AppData };

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(SNAPSHOTS, { keyPath: 'at' }); req.result.createObjectStore(META); };
    req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
  });
}
async function run<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => { const r = fn(db.transaction(store, mode).objectStore(store)); r.onsuccess = () => resolve(r.result as T); r.onerror = () => reject(r.error); });
}

export const hasContent = (d: AppData) =>
  Boolean(d.movements.length || d.loans.length || d.receipts.length || d.savings.length || d.rentals.length || d.wallets.some(w => w.openingBalance));
/** Assinatura curta dos dados, para saber se há alterações desde a última cópia. */
export function signature(d: AppData) {
  const text = JSON.stringify({ ...d, theme: '' }); let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return String(h);
}

/** Guarda uma versão no dispositivo (uma por minuto, as últimas 30). Dados vazios não apagam versões boas. */
export async function keepSnapshot(data: AppData) {
  if (!hasContent(data)) return;
  await run(SNAPSHOTS, 'readwrite', s => s.put({ at: new Date().toISOString().slice(0, 16), data }));
  const keys = await run<string[]>(SNAPSHOTS, 'readonly', s => s.getAllKeys());
  for (const key of keys.sort().slice(0, -KEEP)) await run(SNAPSHOTS, 'readwrite', s => s.delete(key));
}
export const listSnapshots = async () => (await run<Snapshot[]>(SNAPSHOTS, 'readonly', s => s.getAll())).reverse();

export async function buildBackup(data: AppData): Promise<string> {
  const keys = [...new Set([...data.movements.map(m => m.attachmentId), ...data.receipts.map(r => r.attachmentId)].filter((x): x is string => Boolean(x)))];
  const attachmentData: Record<string, { type: string; data: string }> = {};
  for (const key of keys) {
    const blob = await loadFile(key); if (!blob) continue;
    const bytes = new Uint8Array(await blob.arrayBuffer()); let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    attachmentData[key] = { type: blob.type, data: btoa(binary) };
  }
  return JSON.stringify({ ...data, attachmentData });
}

// Cópia automática para um ficheiro escolhido pelo utilizador (só em navegadores com File System Access).
type Handle = { name: string; queryPermission(o: object): Promise<string>; requestPermission(o: object): Promise<string>; createWritable(): Promise<{ write(t: string): Promise<void>; close(): Promise<void> }> };
type Picker = (o: object) => Promise<Handle>;
const picker = () => (window as unknown as { showSaveFilePicker?: Picker }).showSaveFilePicker;
export const canAutoFile = () => Boolean(picker());
const mode = { mode: 'readwrite' };
const getHandle = () => run<Handle | undefined>(META, 'readonly', s => s.get('file'));
export async function chooseFile() {
  const handle = await picker()!({ suggestedName: 'kwanza-backup-automatico.json', types: [{ description: 'Backup Kwanza', accept: { 'application/json': ['.json'] } }] });
  await run(META, 'readwrite', s => s.put(handle, 'file'));
}
export async function resumeFile() { const h = await getHandle(); return h ? (await h.requestPermission(mode)) === 'granted' : false; }
/** 'none' = sem ficheiro escolhido; 'blocked' = o navegador pede nova autorização. */
export async function writeFile(data: AppData): Promise<'ok' | 'none' | 'blocked'> {
  const h = await getHandle(); if (!h) return 'none';
  if ((await h.queryPermission(mode)) !== 'granted') return 'blocked';
  if (!hasContent(data)) return 'ok';
  const w = await h.createWritable(); await w.write(await buildBackup(data)); await w.close(); return 'ok';
}

/** Envia a cópia para fora (Drive, WhatsApp, email) ou descarrega-a. Devolve false se for cancelado. */
export async function shareBackup(data: AppData): Promise<boolean> {
  const text = await buildBackup(data); const name = `kwanza-backup-${new Date().toISOString().slice(0, 10)}.json`;
  // O Android só partilha alguns tipos de ficheiro; .txt é aceite e o restauro lê-o na mesma.
  const file = new File([text], `${name}.txt`, { type: 'text/plain' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Backup Kwanza' }); return true; }
    catch (e) { if ((e as Error).name === 'AbortError') return false; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return true;
}
