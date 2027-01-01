import { keyOf, type SyncAnswer, type WireRecord } from './record';
import type { RecordStore } from './record-store';

export const SYNC_BATCH = 100;

export interface SyncRequest {
  cursor: number;
  changes: WireRecord[];
}

export interface SyncState {
  syncing: boolean;
  syncedAt: number | null;
  refused: number;
  error: Error | null;
}

const IDLE: SyncState = {
  syncing: false,
  syncedAt: null,
  refused: 0,
  error: null,
};

export class Synchronizer {
  private state = IDLE;
  private running: Promise<void> | null = null;
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly store: RecordStore,
    private readonly exchange: (request: SyncRequest) => Promise<SyncAnswer>,
    private readonly now: () => number = Date.now,
  ) {}

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly snapshot = (): SyncState => this.state;

  sync(): Promise<void> {
    this.running ??= this.run().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  async refresh(): Promise<void> {
    await this.running;
    await this.sync();
  }

  forget(): void {
    this.publish(IDLE);
  }

  private async run(): Promise<void> {
    const { owner } = this.store.snapshot();
    if (owner === null) {
      return;
    }
    this.publish({ ...this.state, syncing: true });
    try {
      const refused = await this.exchangeAll(owner);
      this.finish(owner, { syncedAt: this.now(), refused, error: null });
    } catch (error) {
      this.finish(owner, {
        ...this.state,
        error: error instanceof Error ? error : new Error(String(error)),
      });
    }
  }

  private async exchangeAll(owner: string): Promise<number> {
    const refused = new Set<string>();
    let restarted = false;
    let more = true;
    while (more && this.store.snapshot().owner === owner) {
      const sent = this.store.unsent(refused, SYNC_BATCH);
      const answer = await this.exchange({
        cursor: this.store.position(),
        changes: sent.map(({ kind, id, editedAt, data }) => ({
          kind,
          id,
          editedAt,
          data,
        })),
      });
      if (answer.reset) {
        if (restarted) {
          throw new Error('The server keeps asking to start over');
        }
        restarted = true;
        this.store.sendEverything(owner);
        continue;
      }
      answer.rejected.forEach((record) => refused.add(keyOf(record)));
      this.store.settle(owner, sent, answer);
      more = answer.more || this.store.unsent(refused, 1).length > 0;
    }
    return refused.size;
  }

  private finish(owner: string, state: Omit<SyncState, 'syncing'>): void {
    this.publish(
      this.store.snapshot().owner === owner
        ? { ...state, syncing: false }
        : IDLE,
    );
  }

  private publish(state: SyncState): void {
    this.state = state;
    this.listeners.forEach((listener) => listener());
  }
}
