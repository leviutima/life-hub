import * as Crypto from 'expo-crypto';
import { useSyncExternalStore } from 'react';
import { assistant } from '@/shared/api';
import { ConversationStore } from '../model/conversation-store';
import { replySchema } from '../model/message';

const PATH = '/v1/conversation';

const post = (path: string, body: unknown = {}) =>
  assistant.post(`${PATH}${path}`, body, replySchema);

export const conversation = new ConversationStore(
  {
    history: (before, limit) =>
      assistant.get(
        `${PATH}?limit=${limit}${before === null ? '' : `&before=${before}`}`,
        replySchema,
      ),
    say: (id, text) => post('/messages', { id, text }),
    choose: (question, option) =>
      post(`/questions/${question}/choose`, { option }),
    confirm: (question) => post(`/questions/${question}/confirm`),
    dismiss: (question) => post(`/questions/${question}/dismiss`),
    undo: (action) => post(`/actions/${action}/undo`),
    erase: () => assistant.delete(PATH),
  },
  () => Crypto.randomUUID(),
);

export const useConversation = () =>
  useSyncExternalStore(conversation.subscribe, conversation.snapshot);
