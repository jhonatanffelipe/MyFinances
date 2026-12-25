import { BrowserWindow, dialog } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { createDataApi, type DataApi } from '../../src/api/dataApi';
import { IPC_CHANNELS } from '../../src/interfaces/IElectronBridge';
import type { AppController } from '../app/appController';
import { handle } from '../app/ipcHelpers';
import { getMainWindow } from '../window';

/** Canal IPC → método da API de dados (compartilhada com o tablet em src/api/dataApi.ts). */
const DATA_CHANNELS: Record<string, Exclude<keyof DataApi, 'parseImportFile'>> = {
  [IPC_CHANNELS.CATEGORIES_LIST]: 'getCategories',
  [IPC_CHANNELS.CATEGORIES_CREATE]: 'createCategory',
  [IPC_CHANNELS.CATEGORIES_UPDATE]: 'updateCategory',
  [IPC_CHANNELS.CATEGORIES_DELETE]: 'deleteCategory',
  [IPC_CHANNELS.CREDIT_CARDS_LIST]: 'getCreditCards',
  [IPC_CHANNELS.CREDIT_CARDS_CREATE]: 'createCreditCard',
  [IPC_CHANNELS.CREDIT_CARDS_UPDATE]: 'updateCreditCard',
  [IPC_CHANNELS.CREDIT_CARDS_DELETE]: 'deleteCreditCard',
  [IPC_CHANNELS.MOVEMENTS_LIST]: 'getMovements',
  [IPC_CHANNELS.MOVEMENTS_CREATE]: 'createMovement',
  [IPC_CHANNELS.MOVEMENTS_UPDATE]: 'updateMovement',
  [IPC_CHANNELS.MOVEMENTS_DELETE]: 'deleteMovement',
  [IPC_CHANNELS.MOVEMENTS_BULK_DELETE_PREVIEW]: 'previewBulkDeleteCardMovements',
  [IPC_CHANNELS.MOVEMENTS_BULK_DELETE]: 'bulkDeleteCardMovements',
  [IPC_CHANNELS.MOVEMENTS_IMPORT_EXECUTE]: 'executeImportMovements',
  [IPC_CHANNELS.FIXED_EXPENSES_LIST]: 'getFixedExpenses',
  [IPC_CHANNELS.FIXED_EXPENSES_CREATE]: 'createFixedExpense',
  [IPC_CHANNELS.FIXED_EXPENSES_UPDATE]: 'updateFixedExpense',
  [IPC_CHANNELS.FIXED_EXPENSES_DELETE]: 'deleteFixedExpense',
  [IPC_CHANNELS.FIXED_EXPENSES_TOGGLE_PAID]: 'toggleFixedExpensePaid',
  [IPC_CHANNELS.DASHBOARD_GET_DATA]: 'getDashboardData',
};

export function registerDataIpc(controller: AppController) {
  const api = createDataApi(() => controller.core());
  for (const [channel, method] of Object.entries(DATA_CHANNELS)) {
    handle(channel, api[method] as (...args: unknown[]) => Promise<unknown>);
  }

  // ---------------------------------------------------------------- importação (arquivos do computador)
  handle(IPC_CHANNELS.MOVEMENTS_IMPORT_SELECT_FILE, async () => {
    const win = getMainWindow() ?? BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0];
    if (!win) return { success: false, error: 'Janela principal não encontrada' };
    const result = await dialog.showOpenDialog(win, {
      title: 'Selecione o arquivo CSV da Fatura (Nubank ou Banco Inter)',
      properties: ['openFile'],
      filters: [
        { name: 'Planilha CSV', extensions: ['csv'] },
        { name: 'Todos os arquivos', extensions: ['*'] },
      ],
    });
    if (result.canceled || result.filePaths.length === 0) return { success: false, error: 'Seleção cancelada pelo usuário' };
    const filePath = result.filePaths[0];
    try {
      return { success: true, filePath, content: fs.readFileSync(filePath, 'utf8'), fileName: path.basename(filePath) };
    } catch (err: any) {
      return { success: false, error: `Falha ao ler o arquivo: ${err?.message || err}` };
    }
  });

  handle(IPC_CHANNELS.MOVEMENTS_IMPORT_PARSE, async (params: any = {}) => {
    const fromDisk = !params.content && params.filePath;
    return api.parseImportFile(
      fromDisk
        ? { ...params, content: fs.readFileSync(params.filePath, 'utf8'), fileName: path.basename(params.filePath) }
        : params,
    );
  });
}
