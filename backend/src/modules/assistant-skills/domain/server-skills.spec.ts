import type { StoredMeasurement } from '../../server/domain/measurement.js';
import { showApplication, showBackup, showServer } from './server-skills.js';

type State = 'running' | 'starting' | 'unhealthy' | 'stopped';

const now = new Date('2026-12-28T18:00:00Z');

const measured = (
  states: Record<string, State>,
  changes: Partial<StoredMeasurement['measurement']> = {},
  measuredAt = now,
): StoredMeasurement => ({
  measuredAt,
  measurement: {
    hostname: 'server',
    uptimeSeconds: 1,
    cpuPercent: 5,
    load: 1,
    memory: { usedBytes: 40, totalBytes: 100 },
    disk: { usedBytes: 10, totalBytes: 100 },
    network: { receivedPerSecond: 1, sentPerSecond: 1 },
    temperatureCelsius: 50,
    battery: null,
    lastBackupAt: '2026-12-28T06:00:00.000Z',
    applications: Object.entries(states).map(([name, state]) => ({
      name,
      version: null,
      services: [{ name: 'api', state, memoryBytes: 1 }],
    })),
    ...changes,
  },
});

const view = (latest: StoredMeasurement | null, fresh = true) => ({
  latest,
  fresh,
});

const call = (aplicacao: string) => ({
  requestId: 'r1',
  values: { aplicacao },
  confirmed: false,
  today: '2026-12-28',
  timeZone: 'America/Sao_Paulo',
});

describe('server skills', () => {
  it.each([
    ['servidor_bem', view(measured({ shop: 'running' }))],
    ['servidor_com_problema', view(measured({ shop: 'stopped' }))],
    [
      'servidor_carregado',
      view(measured({}, { memory: { usedBytes: 95, totalBytes: 100 } })),
    ],
    ['servidor_sem_sinal', view(measured({ shop: 'running' }), false)],
    ['servidor_sem_dados', view(null, false)],
  ])('answers %s', (situation, state) => {
    expect(showServer(state).result.situation).toBe(situation);
  });

  it('tells since when an application is down', () => {
    const at = (hour: number) => new Date(Date.UTC(2026, 11, 28, hour));
    const history = [
      measured({ shop: 'running' }, {}, at(14)),
      measured({ shop: 'stopped' }, {}, at(15)),
      measured({ shop: 'stopped' }, {}, at(16)),
    ];
    expect(
      showApplication(view(history[2]!), history, call('a shop')).result,
    ).toMatchObject({
      situation: 'aplicacao_parada',
      values: { hora: at(15).toISOString() },
    });
    expect(
      showApplication(view(history[2]!), history, call('banco')).result,
    ).toMatchObject({ notFound: true });
  });

  it('notices a late backup', () => {
    const at = (lastBackupAt: string | null) =>
      showBackup(view(measured({}, { lastBackupAt })), now).result.situation;
    expect(at('2026-12-28T06:00:00.000Z')).toBe('backup_em_dia');
    expect(at('2026-12-26T06:00:00.000Z')).toBe('backup_atrasado');
    expect(at(null)).toBe('sem_backup');
  });
});
