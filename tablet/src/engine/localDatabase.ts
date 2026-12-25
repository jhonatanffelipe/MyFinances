import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { createSqlJsAdapter, type DbAdapter } from '@myfinances/core';

const SAVE_DEBOUNCE_MS = 500;
/** Escritas seguidas (importação, sync) não adiam a gravação além disto. */
const SAVE_MAX_WAIT_MS = 2000;
const directory = Directory.Data; // pasta interna do app: outros apps não leem
type Slot = 'a' | 'b';

let sqlJs: Promise<SqlJsStatic> | null = null;
export function loadSqlJs(): Promise<SqlJsStatic> {
  sqlJs ??= initSqlJs({ locateFile: () => wasmUrl });
  return sqlJs;
}

function toBase64(bytes: Uint8Array): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(new Blob([bytes as BlobPart]));
  });
}

async function readBytes(path: string): Promise<Uint8Array> {
  const { data } = await Filesystem.readFile({ path, directory });
  if (typeof data !== 'string') return new Uint8Array(await data.arrayBuffer());
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/**
 * SQLite local do tablet: o mesmo sql.js do desktop, gravado na pasta interna do app.
 *
 * Cada escrita agenda a gravação (debounce de 500 ms); ao ir para segundo plano o app chama
 * `flushAll()`. São dois arquivos alternados: a gravação vai sempre para o que NÃO está em
 * uso e só depois o ponteiro muda. Se o Android matar o app no meio, o anterior está inteiro.
 */
export class LocalDatabaseFile {
  private static readonly open_ = new Set<LocalDatabaseFile>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private dirty = false;
  private pendingSince: number | null = null;
  private saving: Promise<void> = Promise.resolve();

  private constructor(
    private readonly basePath: string,
    private readonly db: Database,
    private slot: Slot,
    readonly adapter: DbAdapter,
  ) {}

  static async open(fileName: string): Promise<LocalDatabaseFile> {
    const SQL = await loadSqlJs();
    const basePath = `data/${fileName}`;
    const { db, slot } = (await LocalDatabaseFile.load(SQL, basePath)) ?? { db: new SQL.Database(), slot: 'b' as Slot };
    let instance: LocalDatabaseFile | null = null;
    const adapter = createSqlJsAdapter(db, { onWrite: () => instance?.scheduleSave() });
    instance = new LocalDatabaseFile(basePath, db, slot, adapter);
    LocalDatabaseFile.open_.add(instance);
    return instance;
  }

  /** Abre a cópia atual; se ela estiver ilegível, a outra. null = primeiro uso neste aparelho. */
  private static async load(SQL: SqlJsStatic, basePath: string): Promise<{ db: Database; slot: Slot } | null> {
    const found: Array<{ slot: Slot; mtime: number }> = [];
    for (const slot of ['a', 'b'] as const) {
      const info = await Filesystem.stat({ path: `${basePath}.${slot}`, directory }).catch(() => null);
      if (info) found.push({ slot, mtime: info.mtime });
    }
    if (found.length === 0) return null;
    const current = await Filesystem.readFile({ path: `${basePath}.current`, directory, encoding: Encoding.UTF8 })
      .then((r) => String(r.data).trim())
      .catch(() => '');
    found.sort((x, y) => Number(y.slot === current) - Number(x.slot === current) || y.mtime - x.mtime);
    for (const { slot } of found) {
      let db: Database | null = null;
      try {
        db = new SQL.Database(await readBytes(`${basePath}.${slot}`));
        if (db.exec('PRAGMA quick_check')[0]?.values[0]?.[0] === 'ok') return { db, slot };
      } catch (err) {
        console.error(`[db] cópia ${slot} ilegível`, err);
      }
      db?.close();
    }
    console.error('[db] nenhuma cópia local legível: os dados voltam do Supabase');
    return null;
  }

  private scheduleSave() {
    this.dirty = true;
    if (this.timer) clearTimeout(this.timer);
    this.pendingSince ??= Date.now();
    const wait = Math.min(SAVE_DEBOUNCE_MS, Math.max(0, this.pendingSince + SAVE_MAX_WAIT_MS - Date.now()));
    this.timer = setTimeout(() => {
      this.flush().catch((err) => console.error('[db] falha ao gravar; tenta de novo na próxima alteração', err));
    }, wait);
  }

  /** Grava agora o que estiver pendente (uma gravação por vez). */
  flush(): Promise<void> {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.pendingSince = null;
    const run = this.saving.then(() => this.save());
    this.saving = run.catch(() => undefined);
    return run;
  }

  private async save() {
    if (!this.dirty) return;
    this.dirty = false;
    try {
      const next: Slot = this.slot === 'a' ? 'b' : 'a';
      const data = await toBase64(this.db.export());
      await Filesystem.writeFile({ path: `${this.basePath}.${next}`, directory, data, recursive: true });
      await Filesystem.writeFile({ path: `${this.basePath}.current`, directory, data: next, encoding: Encoding.UTF8, recursive: true });
      this.slot = next;
    } catch (err) {
      this.dirty = true;
      throw err;
    }
  }

  async close() {
    await this.flush();
    LocalDatabaseFile.open_.delete(this);
    this.db.close();
  }

  static async flushAll() {
    await Promise.all([...LocalDatabaseFile.open_].map((f) => f.flush()));
  }
}
