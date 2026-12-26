import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import type { LocalRecord } from './record';
import type { RecordStorage, SavedRecords } from './record-store';

const DATABASE = 'life-hub.db';
const SCHEMA_VERSION = 1;

interface Row {
  kind: string;
  id: string;
  edited_at: string;
  data: string | null;
  dirty: number;
}

export class SqliteStorage implements RecordStorage {
  private database: Promise<SQLiteDatabase> | null = null;

  async load(owner: string): Promise<SavedRecords> {
    const database = await this.open();
    const rows = await database.getAllAsync<Row>(
      'SELECT kind, id, edited_at, data, dirty FROM records WHERE owner = ?',
      owner,
    );
    const position = await database.getFirstAsync<{ cursor: number }>(
      'SELECT cursor FROM positions WHERE owner = ?',
      owner,
    );
    return {
      cursor: position?.cursor ?? 0,
      records: rows.map((row) => ({
        kind: row.kind,
        id: row.id,
        editedAt: row.edited_at,
        data: row.data === null ? null : JSON.parse(row.data),
        dirty: row.dirty === 1,
      })),
    };
  }

  async save(
    owner: string,
    records: readonly LocalRecord[],
    cursor: number,
  ): Promise<void> {
    const database = await this.open();
    await database.withTransactionAsync(async () => {
      for (const { kind, id, editedAt, data, dirty } of records) {
        await database.runAsync(
          `INSERT OR REPLACE INTO records (owner, kind, id, edited_at, data, dirty)
           VALUES (?, ?, ?, ?, ?, ?)`,
          owner,
          kind,
          id,
          editedAt,
          data && JSON.stringify(data),
          dirty ? 1 : 0,
        );
      }
      await database.runAsync(
        'INSERT OR REPLACE INTO positions (owner, cursor) VALUES (?, ?)',
        owner,
        cursor,
      );
    });
  }

  async clear(owner: string): Promise<void> {
    const database = await this.open();
    await database.withTransactionAsync(async () => {
      await database.runAsync('DELETE FROM records WHERE owner = ?', owner);
      await database.runAsync('DELETE FROM positions WHERE owner = ?', owner);
    });
  }

  private open(): Promise<SQLiteDatabase> {
    this.database ??= prepare().catch((error: unknown) => {
      this.database = null;
      throw error;
    });
    return this.database;
  }
}

async function prepare(): Promise<SQLiteDatabase> {
  const database = await openDatabaseAsync(DATABASE);
  await database.execAsync('PRAGMA journal_mode = WAL;');
  const version = await database.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version',
  );
  if ((version?.user_version ?? 0) < SCHEMA_VERSION) {
    await database.withTransactionAsync(async () => {
      await database.execAsync(`
        CREATE TABLE records (
          owner TEXT NOT NULL,
          kind TEXT NOT NULL,
          id TEXT NOT NULL,
          edited_at TEXT NOT NULL,
          data TEXT,
          dirty INTEGER NOT NULL,
          PRIMARY KEY (owner, kind, id)
        ) WITHOUT ROWID;
        CREATE TABLE positions (
          owner TEXT PRIMARY KEY NOT NULL,
          cursor INTEGER NOT NULL
        ) WITHOUT ROWID;
        PRAGMA user_version = ${SCHEMA_VERSION};
      `);
    });
  }
  return database;
}
