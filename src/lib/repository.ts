import type { AppData } from '../domain/types';

/** Persistência de domínio. Adaptadores futuros podem implementar este contrato sem alterar a UI. */
export interface FinanceRepository {
  load<T>(fallback: T): Promise<T>;
  save(data: AppData): Promise<void>;
  saveAttachment(key: string, file: Blob): Promise<void>;
  loadAttachment(key: string): Promise<Blob | undefined>;
}

/** Implementação da primeira fase: dados e anexos permanecem neste navegador. */
export class LocalFinanceRepository implements FinanceRepository {
  constructor(private readonly storage: typeof import('./storage')) {}
  load = <T,>(fallback: T) => { return this.storage.loadData(fallback); }
  save = (data: AppData) => { return this.storage.saveData(data); }
  saveAttachment = (key: string, file: Blob) => { return this.storage.saveFile(key, file); }
  loadAttachment = (key: string) => { return this.storage.loadFile(key); }
}
