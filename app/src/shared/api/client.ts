import { config } from '../config';
import { session } from '../session';
import { LifeHub } from './life-hub';

export const lifeHub = new LifeHub({
  url: config.lifeHubUrl,
  fetch: (url, init) => fetch(url, init),
  tokens: session,
});
