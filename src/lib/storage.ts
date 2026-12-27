import type { AppData } from '../domain/types';
const DB = 'kwanza-local', STORE = 'records', FILES = 'files';
function openDB(): Promise<IDBDatabase> { return new Promise((resolve, reject) => { const req = indexedDB.open(DB, 1); req.onupgradeneeded = () => { const db = req.result; if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE); if (!db.objectStoreNames.contains(FILES)) db.createObjectStore(FILES); }; req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); }); }
/** Só devolve `fallback` quando não há mesmo nada guardado. Se a leitura falhar, lança erro (para não gravar vazio por cima). */
export async function loadData<T>(fallback: T): Promise<T> {
  const spare = () => { try { return JSON.parse(localStorage.getItem('kwanza-backup') || 'null') as T | null; } catch { return null; } };
  try {
    const db = await openDB();
    const stored = await new Promise<T | undefined>((resolve, reject) => { const r = db.transaction(STORE).objectStore(STORE).get('app'); r.onsuccess = () => resolve(r.result as T | undefined); r.onerror = () => reject(r.error); });
    return stored ?? spare() ?? fallback;
  } catch (error) { const copy = spare(); if (copy) return copy; throw error; }
}
export async function saveData(data: AppData) { try { const db = await openDB(); await new Promise<void>((resolve, reject) => { const r = db.transaction(STORE, 'readwrite').objectStore(STORE).put(data, 'app'); r.onsuccess = () => resolve(); r.onerror = () => reject(r.error); }); } catch { localStorage.setItem('kwanza-backup', JSON.stringify(data)); } }
export async function saveFile(key: string, blob: Blob) { const db = await openDB(); await new Promise<void>((resolve, reject) => { const r = db.transaction(FILES, 'readwrite').objectStore(FILES).put(blob, key); r.onsuccess = () => resolve(); r.onerror = () => reject(r.error); }); }
export async function loadFile(key: string): Promise<Blob | undefined> { const db = await openDB(); return new Promise((resolve, reject) => { const r = db.transaction(FILES).objectStore(FILES).get(key); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); }); }
