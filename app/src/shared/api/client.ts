import { fetch as fetchBytes } from 'expo/fetch';
import { config } from '../config';
import { session } from '../session';
import { Assistant } from './assistant';
import type { Fetch } from './http';
import { LifeHub } from './life-hub';

export const lifeHub = new LifeHub({
  url: config.lifeHubUrl,
  fetch: (url, init) => fetch(url, init),
  tokens: session,
});

export const assistantAvailable = config.assistantUrl !== undefined;

export const assistant = new Assistant({
  url: config.assistantUrl ?? '',
  fetch: (url, init) => fetch(url, init),
  fetchBytes: fetchBytes as unknown as Fetch,
  tokens: session,
});
