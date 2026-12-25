import { SecureStorage } from '@aparajita/capacitor-secure-storage';
import type { KeyValueStore } from '@myfinances/core';

/**
 * Conexão e sessão (refresh token) do Supabase, cifradas com uma chave do Android Keystore.
 * É o equivalente do safeStorage do desktop e do expo-secure-store do celular.
 */
export const tabletSecureStore: KeyValueStore = {
  async getItem(key) {
    try {
      return await SecureStorage.getItem(key);
    } catch (err) {
      console.error('[store] valor ilegível, tratado como ausente:', key, err);
      return null;
    }
  },
  setItem: (key, value) => SecureStorage.setItem(key, value),
  removeItem: (key) => SecureStorage.removeItem(key),
};
