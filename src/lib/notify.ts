/** Mostra uma notificação sem nunca deitar a aplicação abaixo.
 *  No Android, `new Notification()` lança erro: é preciso usar o service worker. */
export async function notify(title: string, body: string): Promise<void> {
  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration?.active) return await registration.showNotification(title, { body });
    }
    new Notification(title, { body });
  } catch {
    // Sem suporte neste dispositivo: o lembrete é ignorado.
  }
}
