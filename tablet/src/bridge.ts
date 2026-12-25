import QRCode from 'qrcode';
import type { Database } from 'sql.js';
import { AppError, createSqlJsAdapter, type V1ImportProgress } from '@myfinances/core';
import { createDataApi } from '@desktop/api/dataApi';
import type { IAppAPI } from '@desktop/interfaces/AppBridge';
import type { IElectronAPI } from '@desktop/interfaces/IElectronBridge';
import setupSql from '../../supabase/setup.sql?raw';
import { pickFile } from './engine/files';
import { loadSqlJs } from './engine/localDatabase';
import { appSession as s } from './engine/session';

const toQr = (code: string) => QRCode.toDataURL(code, { margin: 1, width: 320, errorCorrectionLevel: 'M' });

/** Cópia em memória do banco da v1 escolhido (o arquivo original nunca é alterado). */
let v1Source: Database | null = null;
const v1Listeners = new Set<(progress: V1ImportProgress) => void>();
const closeV1Source = () => {
  v1Source?.close();
  v1Source = null;
};

const electronAPI: IElectronAPI = {
  ...createDataApi(() => s.core()),
  async selectImportFile() {
    const file = await pickFile();
    if (!file) return { success: false, error: 'Seleção cancelada pelo usuário' };
    try {
      return { success: true, content: await file.text(), fileName: file.name };
    } catch (err: any) {
      return { success: false, error: `Falha ao ler o arquivo: ${err?.message || err}` };
    }
  },
};

const appAPI: IAppAPI = {
  getState: () => s.getState(),
  onStateChanged: (cb) => s.onState(cb),
  onDataChanged: (cb) => s.onDataChanged(cb),

  checkConnection: (url, key) => s.checkConnection(url, key),
  testConnection: () => s.testConnection(),
  saveConnection: (url, key) => s.saveConnection(url, key),
  useConnectionCode: (code) => s.useConnectionCode(code),
  forgetConnection: () => s.forgetConnection(),
  getSetupSql: async () => setupSql,

  signIn: (email, password) => s.signIn(email, password),
  signUp: (name, email, password) => s.signUp(name, email, password),
  requestPasswordReset: (email) => s.requestPasswordReset(email),
  pendingChanges: () => s.pendingChanges(),
  signOut: (force) => s.signOut(!!force),
  changePassword: (password) => s.changePassword(password),
  updateProfile: (data) => s.updateProfile(data),

  createFamily: (name) => s.createFamily(name),
  joinFamily: (code) => s.joinFamily(code),
  selectFamily: (id) => s.selectFamily(id),
  async createInvite() {
    const { code } = await s.createInvite();
    return { code, qrDataUrl: await toQr(code) };
  },
  setMemberActive: (userId, active) => s.setMemberActive(userId, active),

  async createDeviceLink() {
    const link = await s.createDeviceLink();
    return { ...link, qrDataUrl: await toQr(link.code) };
  },
  pendingPairings: () => s.pendingPairings(),
  resolvePairing: (id, approve) => s.resolvePairing(id, approve),
  listDevices: () => s.listDevices(),
  revokeDevice: (id) => s.revokeDevice(id),
  onPairingRequest: (cb) => s.onPairingRequest(cb),

  async selectV1File() {
    const file = await pickFile();
    if (!file) return null;
    closeV1Source();
    const SQL = await loadSqlJs();
    let db: Database;
    try {
      db = new SQL.Database(new Uint8Array(await file.arrayBuffer()));
    } catch {
      throw AppError.validation('Não foi possível abrir o arquivo. Escolha o db_myfinances.sqlite da v1.');
    }
    try {
      const preview = await s.core().importV1.preview.execute(createSqlJsAdapter(db));
      v1Source = db;
      return { fileName: file.name, preview };
    } catch (err) {
      db.close();
      throw err;
    }
  },
  async importV1(memberId) {
    if (!v1Source) throw AppError.validation('Escolha o arquivo da v1 primeiro');
    try {
      return await s.core().importV1.execute.execute(createSqlJsAdapter(v1Source), {
        memberId,
        onProgress: (p) => v1Listeners.forEach((l) => l(p)),
      });
    } finally {
      closeV1Source();
    }
  },
  cancelV1Import: async () => closeV1Source(),
  dismissV1Offer: () => s.dismissV1Offer(),
  onV1Progress(cb) {
    v1Listeners.add(cb);
    return () => {
      v1Listeners.delete(cb);
    };
  },

  getSyncStatus: async () => s.syncStatus(),
  onSyncStatus: (cb) => s.onSyncStatus(cb),
  syncNow: () => s.syncNow(),
  listSyncFailed: () => s.listSyncFailed(),
  retrySyncFailed: async () => {
    await s.retrySyncFailed();
  },
  discardSyncFailed: async (id) => {
    await s.discardSyncFailed(id);
  },
};

/** No desktop esta ponte atravessa o IPC do Electron; aqui o core roda na própria WebView. */
export function installBridge() {
  window.electronAPI = electronAPI;
  window.appAPI = appAPI;
}
