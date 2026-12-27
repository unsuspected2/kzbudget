import { useEffect, useState } from 'react';
import type { AppData } from '../domain/types';
import { canAutoFile, chooseFile, hasContent, listSnapshots, resumeFile, shareBackup, signature, writeFile, keepSnapshot, type Snapshot } from '../lib/backup';

const COPIED = 'kwanza-copied';
type Props = { data: AppData; ready: boolean; full: boolean; onRestore: (d: AppData) => void; flash: (t: string) => void };

/** Faz as cópias a cada alteração e avisa quando não há cópia fora do dispositivo. */
export default function BackupPanel({ data, ready, full, onRestore, flash }: Props) {
  const [status, setStatus] = useState<'ok' | 'none' | 'blocked'>('none');
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [copied, setCopied] = useState(() => localStorage.getItem(COPIED));
  const [tick, setTick] = useState(0);
  useEffect(() => { void navigator.storage?.persist?.(); }, []);
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(async () => {
      try { await keepSnapshot(data); setStatus(await writeFile(data)); setSnapshots(await listSnapshots()); }
      catch { setStatus('blocked'); }
    }, 800);
    return () => window.clearTimeout(timer);
  }, [data, ready, tick]);

  const send = async () => { if (!(await shareBackup(data))) return; const s = signature(data); localStorage.setItem(COPIED, s); setCopied(s); flash('Cópia criada. Confirma que ficou guardada.'); };
  const choose = async () => { try { await chooseFile(); setTick(t => t + 1); flash('Cópia automática activada.'); } catch { /* cancelado */ } };
  const resume = async () => { if (await resumeFile()) setTick(t => t + 1); };
  const restore = (s: Snapshot) => { if (window.confirm(`Voltar à versão de ${new Date(`${s.at}Z`).toLocaleString('pt-PT')}? Os dados actuais são substituídos.`)) { onRestore(s.data); flash('Versão restaurada.'); } };
  const pending = hasContent(data) && status !== 'ok' && copied !== signature(data);
  const empty = !hasContent(data) && snapshots.length > 0;

  if (!full) {
    if (status === 'blocked') return <div className="panel" style={{ marginBottom: 14 }}><b>A cópia automática parou.</b><button className="secondary" onClick={resume}>Reactivar</button></div>;
    if (empty) return <div className="panel" style={{ marginBottom: 14 }}><b>A aplicação está vazia, mas há uma cópia guardada.</b><button className="primary" onClick={() => restore(snapshots[0])}>Recuperar dados</button></div>;
    if (pending) return <div className="panel" style={{ marginBottom: 14 }}><b>Há alterações sem cópia fora deste dispositivo.</b><button className="secondary" onClick={send}>Guardar cópia agora</button></div>;
    return null;
  }
  return <section className="panel" style={{ marginBottom: 14, display: 'grid', gap: 10 }}>
    <h2>Cópia de segurança</h2>
    <p>A cada registo é guardada uma versão neste dispositivo. Se limpares os dados do navegador ou perderes o telemóvel, só te salva uma cópia guardada fora.</p>
    {canAutoFile()
      ? <><p>{status === 'ok' ? 'Cópia automática para ficheiro: activa.' : 'Escolhe um ficheiro (por exemplo, numa pasta sincronizada com o Drive) para ser actualizado sozinho.'}</p><button className="secondary" onClick={status === 'blocked' ? resume : choose}>{status === 'blocked' ? 'Reactivar cópia automática' : 'Escolher ficheiro'}</button></>
      : <p>Este navegador não permite gravar sozinho num ficheiro. Usa o botão abaixo e envia para o Drive ou para o WhatsApp.</p>}
    <button className="primary" onClick={send}>Enviar ou descarregar cópia</button>
    {snapshots.length > 0 && <><b>Versões neste dispositivo</b>{snapshots.slice(0, 8).map(s => <div key={s.at} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}><span className="muted">{new Date(`${s.at}Z`).toLocaleString('pt-PT')} · {s.data.movements.length} mov.</span><button className="mini-button" onClick={() => restore(s)}>Restaurar</button></div>)}</>}
  </section>;
}
