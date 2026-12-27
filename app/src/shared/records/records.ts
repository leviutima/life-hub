import * as Crypto from 'expo-crypto';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import type { z } from 'zod';
import { lifeHub } from '../api';
import { Collection, type Item } from './collection';
import { syncAnswerSchema, type RecordKind } from './record';
import { RecordStore, type RecordsState } from './record-store';
import { SqliteStorage } from './sqlite-storage';
import { Synchronizer, type SyncState } from './synchronizer';

const SYNC_EVERY_MS = 60_000;
const SYNC_AFTER_EDIT_MS = 1500;

export const records = new RecordStore(new SqliteStorage());

export const synchronizer = new Synchronizer(records, (request) =>
  lifeHub.post('/sync', request, syncAnswerSchema),
);

export const createId = (): string => Crypto.randomUUID();

export function collection<T extends object>(
  kind: RecordKind,
  schema: z.ZodType<T>,
): Collection<T> {
  return new Collection(records, kind, schema);
}

export function useCollection<T extends object>(
  source: Collection<T>,
): readonly Item<T>[] {
  return useSyncExternalStore(records.subscribe, source.list);
}

export function useRecordsState(): RecordsState {
  return useSyncExternalStore(records.subscribe, records.snapshot);
}

export function useSyncState(): SyncState {
  return useSyncExternalStore(synchronizer.subscribe, synchronizer.snapshot);
}

export function useRecordsOf(owner: string | null): void {
  useEffect(() => {
    if (owner === null) {
      records.close();
      synchronizer.forget();
      return;
    }
    void records.open(owner).then(() => synchronizer.sync());
  }, [owner]);

  useEffect(() => {
    const sync = () => {
      if (AppState.currentState === 'active') {
        void synchronizer.sync();
      }
    };
    let edited: ReturnType<typeof setTimeout> | undefined;
    let seen = records.snapshot().edits;
    const unsubscribe = records.subscribe(() => {
      const { edits } = records.snapshot();
      if (edits > seen) {
        clearTimeout(edited);
        edited = setTimeout(() => void synchronizer.sync(), SYNC_AFTER_EDIT_MS);
      }
      seen = edits;
    });
    const timer = setInterval(sync, SYNC_EVERY_MS);
    const subscription = AppState.addEventListener('change', () => {
      void synchronizer.sync();
    });
    return () => {
      clearTimeout(edited);
      clearInterval(timer);
      unsubscribe();
      subscription.remove();
    };
  }, []);
}
