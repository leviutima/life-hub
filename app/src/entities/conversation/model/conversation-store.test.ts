import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, UnreachableError } from '@/shared/api/http';
import { ConversationStore, type ConversationApi } from './conversation-store';
import { noticeOf, replySchema, type Message, type Reply } from './message';

const message = (
  position: number,
  author: Message['author'] = 'assistant',
): Message => ({
  id: `m${position}`,
  position,
  at: '2026-12-28T12:00:00Z',
  author,
  text: `texto ${position}`,
  card: { items: [], notice: false },
});

const reply = (messages: Message[], pending: string | null = null): Reply => ({
  messages,
  state: { pending, undo: ['a1'] },
});

describe('ConversationStore', () => {
  const api = {
    history: vi.fn<ConversationApi['history']>(),
    say: vi.fn<ConversationApi['say']>(),
    choose: vi.fn<ConversationApi['choose']>(),
    confirm: vi.fn<ConversationApi['confirm']>(),
    dismiss: vi.fn<ConversationApi['dismiss']>(),
    undo: vi.fn<ConversationApi['undo']>(),
    erase: vi.fn<ConversationApi['erase']>(),
  };
  let ids = 0;
  const create = () => new ConversationStore(api, () => `id${(ids += 1)}`);

  beforeEach(() => {
    ids = 0;
    Object.values(api).forEach((call) => call.mockReset());
  });

  it('shows what was said while it waits for the answer', async () => {
    const store = create();
    api.say.mockResolvedValue(reply([message(1, 'owner'), message(2)], 'q1'));
    const saying = store.say('  oi ');
    expect(store.snapshot().sending).toBe('oi');
    await saying;
    expect(store.snapshot()).toMatchObject({
      sending: null,
      pending: 'q1',
      undo: ['a1'],
      heard: 1,
    });
    expect(store.snapshot().turn).toMatchObject({
      said: 'oi',
      answers: [{ id: 'm2' }],
    });
  });

  it('shows only the answer to a tapped button', async () => {
    const store = create();
    api.say.mockResolvedValue(reply([message(1, 'owner'), message(2)], 'q1'));
    await store.say('desliga');
    api.dismiss.mockResolvedValue(reply([message(3)]));
    await store.dismiss('q1');
    const turn = { said: 'Cancelar', answers: [{ id: 'm3' }] };
    expect(store.snapshot().turn).toMatchObject(turn);

    const all = [message(1, 'owner'), message(2), message(3)];
    api.history.mockResolvedValue(reply(all));
    await store.load();
    expect(store.snapshot().turn).toMatchObject(turn);
  });

  it('picks up the last answer when the app opens', async () => {
    const store = create();
    api.history.mockResolvedValue(
      reply([message(1, 'owner'), message(2), message(3)], 'q1'),
    );
    await store.load();
    expect(store.snapshot().turn).toMatchObject({
      said: 'texto 1',
      answers: [{ id: 'm3' }],
    });
  });

  it('sends the same message again, with the same id', async () => {
    const store = create();
    api.say.mockRejectedValueOnce(new UnreachableError());
    await store.say('oi');
    expect(store.snapshot().failure).toEqual({ offline: true, text: 'oi' });
    api.say.mockResolvedValue(reply([message(1, 'owner'), message(2)]));
    await store.retry();
    expect(api.say.mock.calls).toEqual([
      ['id1', 'oi'],
      ['id1', 'oi'],
    ]);
    expect(store.snapshot().failure).toBeNull();
  });

  it('remembers whether the request was spoken', async () => {
    const store = create();
    api.say.mockRejectedValueOnce(new UnreachableError());
    await store.say('oi', true);
    expect(store.snapshot().spoken).toBe(true);
    api.say.mockResolvedValue(reply([message(1, 'owner'), message(2)], 'q1'));
    await store.retry();
    api.history.mockResolvedValue(reply([message(1, 'owner'), message(2)]));
    await store.load();
    expect(store.snapshot().spoken).toBe(true);
    api.confirm.mockResolvedValue(reply([message(3)]));
    await store.confirm('q1');
    expect(store.snapshot().spoken).toBe(false);
  });

  it('does not send two things at once', async () => {
    const store = create();
    api.confirm.mockResolvedValue(reply([message(1)]));
    await Promise.all([store.confirm('q1'), store.confirm('q1')]);
    expect(api.confirm).toHaveBeenCalledTimes(1);
  });

  it('brings older messages when asked', async () => {
    const store = create();
    const page = (from: number) =>
      Array.from({ length: 50 }, (_, index) => message(from + index));
    api.history.mockResolvedValueOnce(reply(page(51)));
    await store.load();
    api.history.mockResolvedValueOnce(reply(page(1).slice(0, 20)));
    await store.loadMore();
    expect(api.history).toHaveBeenLastCalledWith(51, 50);
    expect(store.snapshot().messages).toHaveLength(70);
    expect(store.snapshot().messages[0]!.position).toBe(1);
    await store.loadMore();
    expect(api.history).toHaveBeenCalledTimes(2);
  });

  it('forgets an answer that arrives after leaving the account', async () => {
    const store = create();
    let answer: (value: Reply) => void = () => undefined;
    api.say.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const saying = store.say('oi');
    store.reset();
    answer(reply([message(1)]));
    await saying;
    expect(store.snapshot().messages).toEqual([]);
  });

  it('tells an error of the server from a lost connection', async () => {
    const store = create();
    api.history.mockRejectedValue(new ApiError(500, 'x'));
    await store.load();
    expect(store.snapshot()).toMatchObject({
      loaded: false,
      failure: { offline: false },
    });
    api.say.mockResolvedValue(reply([message(9, 'owner'), message(10)]));
    await store.say('oi');
    expect(store.snapshot()).toMatchObject({ loaded: true, hasMore: true });
  });
});

describe('replySchema', () => {
  it('fills what the server leaves out', () => {
    const parsed = replySchema.parse({
      messages: [
        {
          id: 'm1',
          position: 1,
          at: 'x',
          author: 'assistant',
          text: 'oi',
          card: {
            question: { id: 'q1', options: null },
            items: [{ title: 'a' }],
          },
        },
      ],
      state: { pending: null, undo: [] },
    });
    expect(parsed.messages[0]!.card).toMatchObject({
      question: { options: [] },
      items: [{ title: 'a', detail: '', done: false }],
    });
  });
});

describe('noticeOf', () => {
  const at = Date.parse('2026-12-28T18:00:00Z');
  const said = (notice: boolean) => ({
    id: 'n',
    position: 9,
    at: '2026-12-28T17:00:00Z',
    author: 'assistant' as const,
    text: 'O servidor está fora da tomada.',
    card: { items: [], notice },
  });

  it('shows a recent notice until something else is said', () => {
    expect(noticeOf([said(false), said(true)], at)?.id).toBe('n');
    expect(noticeOf([said(true), said(false)], at)).toBeNull();
    expect(noticeOf([said(true)], at + 24 * 60 * 60_000)).toBeNull();
    expect(noticeOf([], at)).toBeNull();
  });
});
