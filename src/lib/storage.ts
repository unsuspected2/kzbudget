import type { AppData } from '../domain/types';
const DB = 'kwanza-local', STORE = 'records', FILES = 'files';
function openDB(): Promise<IDBDatabase> { return new Promise((resolve, reject) => { const req = indexedDB.open(DB, 1); req.onupgradeneeded = () => { const db = req.result; if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE); if (!db.objectStoreNames.contains(FILES)) db.createObjectStore(FILES); }; req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); }); }
const MIRROR = 'kwanza-backup';
const get = <T,>(db: IDBDatabase, key: string) => new Promise<T | undefined>((resolve, reject) => { const r = db.transaction(STORE).objectStore(STORE).get(key); r.onsuccess = () => resolve(r.result as T | undefined); r.onerror = () => reject(r.error); });
const put = (db: IDBDatabase, key: string, value: unknown) => new Promise<void>((resolve, reject) => { const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(value, key); t.oncomplete = () => resolve(); t.onerror = () => reject(t.error); t.onabort = () => reject(t.error); });
const mirror = <T,>(): T | null => { try { return JSON.parse(localStorage.getItem(MIRROR) || 'null') as T | null; } catch { return null; } };
export async function loadData<T>(fallback: T): Promise<T> {
  void navigator.storage?.persist?.().catch(() => false);
  try { const db = await openDB(); return (await get<T>(db, 'app')) ?? mirror<T>() ?? fallback; } catch { return mirror<T>() ?? fallback; }
}
/** Grava em dois sítios e guarda, uma vez por dia, o estado anterior (últimos 7 dias). */
export async function saveData(data: AppData) {
  try { localStorage.setItem(MIRROR, JSON.stringify(data)); } catch { /* sem espaço: fica o IndexedDB */ }
  const db = await openDB();
  const snapshot = `snap-${new Date().toISOString().slice(0, 10)}`;
  const previous = await get<AppData>(db, 'app');
  if (previous && !(await get(db, snapshot))) {
    await put(db, snapshot, previous);
    const old = (await listSnapshots()).slice(7);
    const t = db.transaction(STORE, 'readwrite'); old.forEach(key => t.objectStore(STORE).delete(key));
  }
  await put(db, 'app', data);
}
export async function listSnapshots(): Promise<string[]> { const db = await openDB(); return new Promise((resolve, reject) => { const r = db.transaction(STORE).objectStore(STORE).getAllKeys(); r.onsuccess = () => resolve(r.result.map(String).filter(k => k.startsWith('snap-')).sort().reverse()); r.onerror = () => reject(r.error); }); }
export async function loadSnapshot(key: string): Promise<AppData | undefined> { return get<AppData>(await openDB(), key); }
export async function saveFile(key: string, blob: Blob) { const db = await openDB(); await new Promise<void>((resolve, reject) => { const r = db.transaction(FILES, 'readwrite').objectStore(FILES).put(blob, key); r.onsuccess = () => resolve(); r.onerror = () => reject(r.error); }); }
export async function loadFile(key: string): Promise<Blob | undefined> { const db = await openDB(); return new Promise((resolve, reject) => { const r = db.transaction(FILES).objectStore(FILES).get(key); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); }); }
