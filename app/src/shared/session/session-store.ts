import { z } from 'zod';
import { SessionEndedError, type Tokens } from './gatehouse';
import { claimsOf } from './claims';

export interface SessionStorage {
  load(): Promise<string | null>;
  save(value: string): Promise<void>;
  clear(): Promise<void>;
}

export interface SessionGatehouse {
  refresh(refreshToken: string): Promise<Tokens>;
  revoke(refreshToken: string): Promise<void>;
}

export interface SessionState {
  status: 'loading' | 'signed-out' | 'signed-in';
  subject: string | null;
  username: string;
  canControlPower: boolean;
  ended: boolean;
}

const savedSchema = z.object({
  refreshToken: z.string(),
  subject: z.string(),
  username: z.string(),
  canControlPower: z.boolean(),
});

type SavedSession = z.infer<typeof savedSchema>;

const EXPIRY_MARGIN_MS = 30_000;

export class SessionStore {
  private state: SessionState = {
    status: 'loading',
    subject: null,
    username: '',
    canControlPower: false,
    ended: false,
  };
  private saved: SavedSession | null = null;
  private access: { token: string; expiresAt: number } | null = null;
  private refreshing: Promise<string> | null = null;
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly gatehouse: SessionGatehouse,
    private readonly storage: SessionStorage,
    private readonly powerRole: string,
    private readonly now: () => number = Date.now,
  ) {}

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly snapshot = (): SessionState => this.state;

  async restore(): Promise<void> {
    const saved = await this.read();
    if (this.state.status !== 'loading') {
      return;
    }
    this.saved = saved;
    this.publish({
      status: saved ? 'signed-in' : 'signed-out',
      subject: saved?.subject ?? null,
      username: saved?.username ?? '',
      canControlPower: saved?.canControlPower ?? false,
      ended: false,
    });
  }

  async open(username: string, tokens: Tokens): Promise<void> {
    this.refreshing = null;
    await this.keep(username, tokens);
  }

  accessToken(): Promise<string> {
    if (this.access && this.now() < this.access.expiresAt) {
      return Promise.resolve(this.access.token);
    }
    if (!this.refreshing) {
      const refreshing = this.refresh().finally(() => {
        if (this.refreshing === refreshing) {
          this.refreshing = null;
        }
      });
      this.refreshing = refreshing;
    }
    return this.refreshing;
  }

  discard(token: string): void {
    if (this.access?.token === token) {
      this.access = null;
    }
  }

  async signOut(): Promise<void> {
    const refreshToken = this.saved?.refreshToken;
    await this.end(false);
    if (refreshToken) {
      await this.gatehouse.revoke(refreshToken).catch(() => undefined);
    }
  }

  private async refresh(): Promise<string> {
    const saved = this.saved;
    if (!saved) {
      throw new SessionEndedError();
    }
    let tokens: Tokens;
    try {
      tokens = await this.gatehouse.refresh(saved.refreshToken);
    } catch (error) {
      if (error instanceof SessionEndedError && this.saved === saved) {
        await this.end(true);
      }
      throw error;
    }
    if (this.saved !== saved) {
      await this.gatehouse.revoke(tokens.refreshToken).catch(() => undefined);
      throw new SessionEndedError();
    }
    await this.keep(saved.username, tokens);
    return tokens.accessToken;
  }

  private async keep(username: string, tokens: Tokens): Promise<void> {
    const { subject, roles } = claimsOf(tokens.accessToken);
    const canControlPower = roles.includes(this.powerRole);
    this.saved = {
      refreshToken: tokens.refreshToken,
      subject,
      username,
      canControlPower,
    };
    this.access = {
      token: tokens.accessToken,
      expiresAt: this.now() + tokens.expiresInSeconds * 1000 - EXPIRY_MARGIN_MS,
    };
    await this.storage.save(JSON.stringify(this.saved));
    if (this.saved?.refreshToken === tokens.refreshToken) {
      this.publish({
        status: 'signed-in',
        subject,
        username,
        canControlPower,
        ended: false,
      });
    }
  }

  private async end(ended: boolean): Promise<void> {
    const username = this.state.username;
    this.saved = null;
    this.access = null;
    this.refreshing = null;
    this.publish({
      status: 'signed-out',
      subject: null,
      username,
      canControlPower: false,
      ended,
    });
    await this.storage.clear();
  }

  private async read(): Promise<SavedSession | null> {
    try {
      const text = await this.storage.load();
      return text === null ? null : savedSchema.parse(JSON.parse(text));
    } catch {
      await this.storage.clear().catch(() => undefined);
      return null;
    }
  }

  private publish(state: SessionState): void {
    const current = this.state;
    if (
      current.status === state.status &&
      current.subject === state.subject &&
      current.username === state.username &&
      current.canControlPower === state.canControlPower &&
      current.ended === state.ended
    ) {
      return;
    }
    this.state = state;
    this.listeners.forEach((listener) => listener());
  }
}
