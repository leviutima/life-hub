import { UnreachableError } from '@/shared/api/http';
import {
  joined,
  lastTurn,
  turnOf,
  type Message,
  type Reply,
  type Turn,
} from './message';

export const PAGE_SIZE = 50;

export interface ConversationApi {
  history(before: number | null, limit: number): Promise<Reply>;
  say(id: string, text: string): Promise<Reply>;
  choose(question: string, option: string): Promise<Reply>;
  confirm(question: string): Promise<Reply>;
  dismiss(question: string): Promise<Reply>;
  undo(action: string): Promise<Reply>;
  erase(): Promise<void>;
}

export interface Failure {
  offline: boolean;
  text: string;
}

export interface ConversationState {
  loaded: boolean;
  messages: readonly Message[];
  turn: Turn;
  pending: string | null;
  undo: readonly string[];
  sending: string | null;
  failure: Failure | null;
  hasMore: boolean;
  heard: number;
  aloud: boolean;
  spoken: boolean;
}

const EMPTY: ConversationState = {
  loaded: false,
  messages: [],
  turn: { said: '', answers: [] },
  pending: null,
  undo: [],
  sending: null,
  failure: null,
  hasMore: false,
  heard: 0,
  aloud: false,
  spoken: false,
};

export class ConversationStore {
  private state = EMPTY;
  private again: (() => Promise<void>) | null = null;
  private generation = 0;
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly api: ConversationApi,
    private readonly createId: () => string,
  ) {}

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly snapshot = (): ConversationState => this.state;

  load(): Promise<void> {
    if (this.state.sending !== null) {
      return Promise.resolve();
    }
    return this.run('', false, () => this.api.history(null, PAGE_SIZE), {
      replace: true,
    });
  }

  async loadMore(): Promise<void> {
    const { messages, hasMore } = this.state;
    const first = messages[0];
    if (!hasMore || !first) {
      return;
    }
    const { generation } = this;
    this.publish({ hasMore: false });
    try {
      const reply = await this.api.history(first.position, PAGE_SIZE);
      if (generation === this.generation) {
        this.publish({
          messages: joined(this.state.messages, reply.messages),
          hasMore: reply.messages.length === PAGE_SIZE,
        });
      }
    } catch {
      if (generation === this.generation) {
        this.publish({ hasMore: true });
      }
    }
  }

  say(text: string, aloud = false): Promise<void> {
    if (this.state.sending !== null) {
      return Promise.resolve();
    }
    const id = this.createId();
    this.publish({ aloud });
    return this.run(text.trim(), true, () => this.api.say(id, text.trim()), {
      spoken: aloud,
    });
  }

  choose(question: string, option: string, label: string): Promise<void> {
    return this.run(label, true, () => this.api.choose(question, option));
  }

  confirm(question: string): Promise<void> {
    return this.run('Confirmar', true, () => this.api.confirm(question));
  }

  dismiss(question: string): Promise<void> {
    return this.run('Cancelar', true, () => this.api.dismiss(question));
  }

  undo(action: string): Promise<void> {
    return this.run('Desfazer', true, () => this.api.undo(action));
  }

  retry(): Promise<void> {
    return this.again?.() ?? Promise.resolve();
  }

  async erase(): Promise<void> {
    await this.api.erase();
    this.reset();
    this.publish({ loaded: true });
  }

  reset(): void {
    this.generation += 1;
    this.again = null;
    this.publish(EMPTY);
  }

  private async run(
    text: string,
    visible: boolean,
    call: () => Promise<Reply>,
    { replace = false, spoken = false } = {},
  ): Promise<void> {
    if (this.state.sending !== null) {
      return;
    }
    const { generation } = this;
    this.again = () => this.run(text, visible, call, { replace, spoken });
    this.publish({
      sending: visible ? text : null,
      failure: null,
      spoken: visible ? spoken : this.state.spoken,
    });
    try {
      const { messages, state } = await call();
      if (generation !== this.generation) {
        return;
      }
      this.again = null;
      this.publish({
        loaded: true,
        messages: replace ? messages : joined(this.state.messages, messages),
        turn: visible ? turnOf(text, messages) : this.turnAfter(messages),
        pending: state.pending,
        undo: state.undo,
        sending: null,
        heard: visible ? this.state.heard + 1 : this.state.heard,
        hasMore: replace
          ? messages.length === PAGE_SIZE
          : this.state.hasMore || !this.state.loaded,
      });
    } catch (error) {
      if (generation === this.generation) {
        this.publish({
          sending: null,
          failure: { offline: error instanceof UnreachableError, text },
        });
      }
    }
  }

  private turnAfter(messages: readonly Message[]): Turn {
    const { turn } = this.state;
    const shown = turn.answers.at(-1);
    return shown && shown.id === messages.at(-1)?.id
      ? turn
      : lastTurn(messages);
  }

  private publish(changes: Partial<ConversationState>): void {
    this.state = { ...this.state, ...changes };
    this.listeners.forEach((listener) => listener());
  }
}
