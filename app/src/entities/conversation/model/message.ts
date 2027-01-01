import { z } from 'zod';

const itemSchema = z.object({
  title: z.string(),
  detail: z.string().default(''),
  done: z.boolean().default(false),
});

const cardSchema = z.object({
  items: z.array(itemSchema).default([]),
  question: z
    .object({
      id: z.string(),
      options: z
        .array(z.object({ id: z.string(), label: z.string() }))
        .nullish()
        .transform((options) => options ?? []),
    })
    .optional(),
  confirmation: z.object({ id: z.string(), title: z.string() }).optional(),
  undo: z.string().optional(),
  service: z.string().optional(),
  notice: z.boolean().default(false),
});

export const messageSchema = z.object({
  id: z.string(),
  position: z.number(),
  at: z.string(),
  author: z.enum(['owner', 'assistant']),
  text: z.string(),
  card: cardSchema,
});

export const replySchema = z.object({
  messages: z
    .array(messageSchema)
    .nullish()
    .transform((messages) => messages ?? []),
  state: z.object({
    pending: z.string().nullable(),
    undo: z.array(z.string()),
  }),
});

export type Item = z.infer<typeof itemSchema>;
export type Message = z.infer<typeof messageSchema>;
export type Reply = z.infer<typeof replySchema>;

export interface Turn {
  said: string;
  answers: Message[];
}

const NOTICE_LIFE_MS = 24 * 60 * 60_000;

export function noticeOf(
  messages: readonly Message[],
  now: number,
): Message | null {
  const latest = messages.at(-1);
  return latest?.card.notice && now - Date.parse(latest.at) < NOTICE_LIFE_MS
    ? latest
    : null;
}

export function turnOf(said: string, messages: readonly Message[]): Turn {
  return {
    said,
    answers: messages.filter(({ author }) => author === 'assistant'),
  };
}

export function lastTurn(messages: readonly Message[]): Turn {
  const said = messages.findLast(({ author }) => author === 'owner');
  return turnOf(said?.text ?? '', messages.slice(-1));
}

export function joined(
  current: readonly Message[],
  added: readonly Message[],
): Message[] {
  const known = new Map(current.map((message) => [message.id, message]));
  added.forEach((message) => known.set(message.id, message));
  return [...known.values()].sort((a, b) => a.position - b.position);
}
