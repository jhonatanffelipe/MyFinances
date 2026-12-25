import { Network } from '@capacitor/network';
import type { NetworkMonitor } from '@myfinances/core';

/** Online/offline para o SyncEngine. Falhas reais de acesso ao Supabase ficam com o backoff dele. */
export class CapacitorNetworkMonitor implements NetworkMonitor {
  private online = true;
  private readonly listeners = new Set<(online: boolean) => void>();

  constructor() {
    Network.addListener('networkStatusChange', (status) => this.update(status.connected)).catch(() => undefined);
    Network.getStatus()
      .then((status) => this.update(status.connected))
      .catch(() => undefined);
  }

  private update(next: boolean) {
    if (next === this.online) return;
    this.online = next;
    this.listeners.forEach((l) => l(next));
  }

  isOnline() {
    return this.online;
  }

  subscribe(listener: (online: boolean) => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
