import { App } from '@capacitor/app';
import { Device } from '@capacitor/device';
import { createClient } from '@supabase/supabase-js';
import { AppSession, SUPABASE_AUTH_STORAGE_KEY, type AppSupabaseClient, type FetchLike } from '@myfinances/core';
import { LocalDatabaseFile } from './localDatabase';
import { CapacitorNetworkMonitor } from './network';
import { tabletSecureStore } from './secureStore';

let model = 'Android';

/** "SM-X200 (tablet)": aparece no pedido de aprovação e em Aparelhos conectados. */
export const deviceName = () => `${model.slice(0, 50)} (tablet)`;

/**
 * O core só usa o endpoint fora do projeto para saber se há internet, e ele não libera CORS:
 * em `no-cors` a resposta vem opaca, mas chega (o que basta para a verificação).
 */
const webFetch: FetchLike = (url, init) =>
  fetch(url, { ...init, ...(url.startsWith('https://api.supabase.com/') ? { mode: 'no-cors' } : {}) } as RequestInit);

/** O mesmo AppSession do desktop e do celular, com as peças do tablet. */
export const appSession = new AppSession({
  secure: tabletSecureStore,
  network: new CapacitorNetworkMonitor(),
  fetch: webFetch,
  createClient: (connection) =>
    createClient(connection.url, connection.key, {
      auth: {
        storage: tabletSecureStore,
        storageKey: SUPABASE_AUTH_STORAGE_KEY,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    }) as unknown as AppSupabaseClient,
  openDatabase: (fileName) => LocalDatabaseFile.open(fileName),
  device: { name: deviceName, platform: 'android' },
  // Como no computador: pedidos de "Conectar celular" podem ser aprovados aqui
  watchPairingRequests: true,
  log: (message, err) => console.error(message, err),
});

export async function startSession() {
  model = await Device.getInfo()
    .then((info) => info.name || info.model || model)
    .catch(() => model);

  App.addListener('appStateChange', ({ isActive }) => {
    if (isActive) {
      appSession.resume();
      return;
    }
    // O Android pode encerrar o app em segundo plano: grava primeiro, depois envia o que falta
    LocalDatabaseFile.flushAll()
      .then(() => appSession.pause())
      .then(() => LocalDatabaseFile.flushAll())
      .catch((err) => console.error('[app] falha ao ir para segundo plano', err));
  }).catch(() => undefined);

  await appSession.init();
}
