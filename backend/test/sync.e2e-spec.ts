import type { PrismaService } from '../src/shared/infrastructure/prisma/prisma.service.js';
import { TestApp } from './support/test-app.js';

interface SyncBody {
  reset: boolean;
  cursor: number;
  more: boolean;
  records: { kind: string; id: string; editedAt: string; data: unknown }[];
  rejected: { kind: string; id: string }[];
}

const at = (minute: number) =>
  new Date(Date.UTC(2026, 11, 26, 12, minute)).toISOString();

const task = (title: string) => ({
  title,
  notes: '',
  area: 'casa',
  day: '2026-12-27',
  time: '09:00',
  reminder: 0,
  repeat: null,
  goalId: null,
  seriesId: null,
  doneAt: null,
  createdAt: at(0),
});

const change = (id: string, minute: number, data: unknown, kind = 'task') => ({
  kind,
  id,
  editedAt: at(minute),
  data,
});

describe('Sync (e2e)', () => {
  let app: TestApp;
  let prisma: PrismaService;
  let ana: string;
  let bia: string;

  const sync = async (bearer: string, cursor = 0, changes: unknown[] = []) => {
    const { body } = await app
      .call('post', '/sync', bearer)
      .send({ cursor, changes })
      .expect(200);
    return body as SyncBody;
  };

  beforeAll(async () => {
    app = await TestApp.start();
    ({ prisma } = app);
    ana = await app.token({ subject: 'ana' });
    bia = await app.token({ subject: 'bia' });
  });

  beforeEach(async () => {
    await prisma.record.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  it('is only for people signed in to the app', async () => {
    await app.request().post('/sync').send({}).expect(401);
    const pc = await app.token({ clientId: 'life-hub-pc' });
    await app
      .call('post', '/sync', pc)
      .send({ cursor: 0, changes: [] })
      .expect(403);
  });

  it('sends to a second phone what the first one wrote, once', async () => {
    const sent = await sync(ana, 0, [change('t1', 1, task('Pagar internet'))]);
    expect(sent).toMatchObject({ records: [], rejected: [], more: false });

    const second = await sync(ana);
    expect(second.records).toEqual([change('t1', 1, task('Pagar internet'))]);
    expect(second.cursor).toBe(sent.cursor);
    expect((await sync(ana, second.cursor)).records).toEqual([]);
  });

  it('never shows the data of someone else', async () => {
    await sync(ana, 0, [change('t1', 1, task('Segredo'))]);
    await sync(bia, 0, [change('t1', 5, task('Outra'))]);

    expect((await sync(bia)).records).toMatchObject([
      { data: { title: 'Outra' } },
    ]);
    expect((await sync(ana)).records).toMatchObject([
      { data: { title: 'Segredo' } },
    ]);
  });

  it('keeps the newest edit and returns it to who sent an old one', async () => {
    await sync(ana, 0, [change('t1', 5, task('Nova'))]);

    const late = await sync(ana, 0, [change('t1', 2, task('Antiga'))]);

    expect(late.records).toMatchObject([{ id: 't1', data: { title: 'Nova' } }]);
    await sync(ana, 0, [change('t1', 6, task('Mais nova'))]);
    expect((await sync(ana)).records).toMatchObject([
      { data: { title: 'Mais nova' } },
    ]);
  });

  it('tells the other phone that something was deleted', async () => {
    const { cursor } = await sync(ana, 0, [change('t1', 1, task('Some'))]);
    await sync(ana, cursor, [change('t1', 2, null)]);

    expect((await sync(ana, cursor)).records).toEqual([change('t1', 2, null)]);
  });

  it('accepts the same request twice without changing anything', async () => {
    const changes = [change('t1', 1, task('Uma vez'))];
    const first = await sync(ana, 0, changes);
    await sync(ana, 0, changes);
    expect((await sync(ana)).cursor).toBe(first.cursor);
  });

  it('loses nothing when two phones write at the same time', async () => {
    await Promise.all(
      Array.from({ length: 8 }, (_, phone) =>
        sync(ana, 0, [
          change(`a${phone}`, 1, task(`A${phone}`)),
          change(`b${phone}`, 1, task(`B${phone}`)),
        ]),
      ),
    );
    const { records, cursor } = await sync(ana);
    expect(records).toHaveLength(16);
    expect(cursor).toBe(16);
  });

  it('asks for everything when the phone is ahead of the server', async () => {
    const changes = [change('t1', 1, task('Do backup'))];
    expect(await sync(ana, 40, changes)).toEqual({
      reset: true,
      cursor: 0,
      more: true,
      records: [],
      rejected: [],
    });
    expect(await prisma.record.count()).toBe(0);
  });

  it('refuses only the items that do not make sense', async () => {
    const { rejected } = await sync(ana, 0, [
      change('ok', 1, task('Boa')),
      change('bad', 1, { ...task('Ruim'), time: '25:00' }),
      change('empty', 1, task('   ')),
      change('new', 1, {}, 'spaceship'),
    ]);

    expect(rejected.map(({ id }) => id)).toEqual(['bad', 'empty', 'new']);
    expect((await sync(ana)).records).toHaveLength(1);
  });

  it('keeps habits, checks and both kinds of goal', async () => {
    const goal = {
      title: 'Ler',
      notes: '',
      area: null,
      deadline: null,
      measure: { kind: 'tasks' },
      focusedAt: null,
      doneAt: null,
      createdAt: at(0),
    };
    const { rejected } = await sync(ana, 0, [
      change(
        'h1',
        1,
        {
          title: 'Beber água',
          weekdays: [1, 2, 3],
          time: null,
          archived: false,
          createdAt: at(0),
        },
        'habit',
      ),
      change(
        'h1:2026-12-26',
        1,
        { habitId: 'h1', day: '2026-12-26' },
        'habit_check',
      ),
      change('g1', 1, goal, 'goal'),
      change(
        'g2',
        1,
        {
          ...goal,
          measure: {
            kind: 'number',
            current: 2,
            target: 12,
            unit: 'livros',
            countTasks: true,
          },
        },
        'goal',
      ),
    ]);

    expect(rejected).toEqual([]);
    expect((await sync(ana)).records).toHaveLength(4);
  });

  it('keeps skipped habits with a known reason and days off', async () => {
    const skip = { habitId: 'h1', day: '2026-12-26', reason: 'tired' };
    const { rejected } = await sync(ana, 0, [
      change('h1:2026-12-26', 1, skip, 'habit_skip'),
      change('h2:2026-12-26', 1, { ...skip, reason: 'maybe' }, 'habit_skip'),
      change('2026-12-26', 1, { day: '2026-12-26' }, 'day_off'),
    ]);

    expect(rejected.map(({ id }) => id)).toEqual(['h2:2026-12-26']);
    expect((await sync(ana)).records).toHaveLength(2);
  });

  it('keeps impulses, their entries, closed days and rewards', async () => {
    const impulse = {
      title: 'Compras',
      reason: 'Quero viajar',
      alternatives: ['Dar uma volta'],
      freeDays: [],
      cost: 35.5,
      archived: false,
      createdAt: at(0),
    };
    const entry = {
      impulseId: 'i1',
      at: at(0),
      pauseUntil: at(10),
      outcome: null,
      free: false,
      place: null,
      feeling: null,
    };
    const reward = {
      title: 'Livro novo',
      level: 5,
      claimedAt: null,
      createdAt: at(0),
    };
    const { rejected } = await sync(ana, 0, [
      change('i1', 1, impulse, 'impulse'),
      change('i2', 1, { ...impulse, freeDays: [7] }, 'impulse'),
      change('e1', 1, entry, 'impulse_entry'),
      change('e2', 1, { ...entry, outcome: 'resisted' }, 'impulse_entry'),
      change('e3', 1, { ...entry, outcome: 'maybe' }, 'impulse_entry'),
      change('2026-12-26', 1, { day: '2026-12-26' }, 'impulse_day'),
      change('r1', 1, reward, 'reward'),
      change('r2', 1, { ...reward, level: 0 }, 'reward'),
    ]);

    expect(rejected.map(({ id }) => id)).toEqual(['i2', 'e3', 'r2']);
    expect((await sync(ana)).records).toHaveLength(5);
  });

  it('delivers a long history in pages', async () => {
    await prisma.record.createMany({
      data: Array.from({ length: 501 }, (_, index) => ({
        owner: 'ana',
        kind: 'task',
        id: `t${index}`,
        data: task(`T${index}`),
        editedAt: at(1),
        version: index + 1,
      })),
    });

    const first = await sync(ana);
    expect(first).toMatchObject({ more: true, cursor: 500 });
    const second = await sync(ana, first.cursor);
    expect(second).toMatchObject({ more: false, cursor: 501 });
    expect(second.records).toHaveLength(1);
  });

  it('refuses a request with too many changes or a strange id', async () => {
    const many = Array.from({ length: 101 }, (_, index) =>
      change(`t${index}`, 1, null),
    );
    for (const changes of [many, [change('a b', 1, null)]]) {
      await app
        .call('post', '/sync', ana)
        .send({ cursor: 0, changes })
        .expect(400);
    }
  });
});
