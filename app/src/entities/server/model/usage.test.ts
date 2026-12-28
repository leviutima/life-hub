import { expect, it } from 'vitest';
import type { Application, Service } from './server';
import { describeServices, percentOf } from './usage';

const application = (...states: Service['state'][]): Application => ({
  name: 'app',
  version: null,
  services: states.map((state) => ({ name: state, state, memoryBytes: null })),
});

it('turns bytes into a percentage', () => {
  expect(percentOf({ usedBytes: 1, totalBytes: 4 })).toBe(25);
  expect(percentOf({ usedBytes: 0, totalBytes: 0 })).toBe(0);
});

it.each([
  [[], 'Nenhum'],
  [[application('running'), application('running')], 'Todos no ar'],
  [[application('running', 'starting')], '1 fora do ar'],
  [[application('stopped'), application('unhealthy')], '2 fora do ar'],
])('sums up the services of %j', (applications, text) => {
  expect(describeServices(applications)).toBe(text);
});
