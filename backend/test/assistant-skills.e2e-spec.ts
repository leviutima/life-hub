import { randomUUID } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { TestApp } from './support/test-app.js';

interface Result {
  situation: string;
  values?: Record<string, string>;
  items?: { title: string }[];
  confirm?: boolean;
  undo?: boolean;
}

describe('Assistant skills (e2e)', () => {
  let app: TestApp;
  let assistant: string;
  let ana: string;

  const today = () => app.clock.now().toISOString().slice(0, 10);

  const run = async (
    name: string,
    values: Record<string, string> = {},
    { requestId = randomUUID() as string, confirmed = false } = {},
  ) => {
    const { body } = await app
      .call('post', `/assistant/skills/${name}`, assistant)
      .send({ requestId, values, confirmed, today: today(), timeZone: 'UTC' })
      .expect(200);
    return body as Result;
  };

  const undo = async (id: string) => {
    const { body } = await app
      .call('post', `/assistant/requests/${id}/undo`, assistant)
      .expect(200);
    return (body as Result).situation;
  };

  const phone = async (changes: unknown[] = []) => {
    const { body } = await app
      .call('post', '/sync', ana)
      .send({ cursor: 0, changes })
      .expect(200);
    return (
      body as {
        records: {
          id: string;
          data: Record<string, unknown> | null;
          editedAt: string;
        }[];
      }
    ).records;
  };

  beforeAll(async () => {
    app = await TestApp.start();
    app.app.get(ConfigService).set('LIFEHUB_ASSISTANT_OWNER', 'ana');
    assistant = await app.token({
      clientId: 'assistant-core',
      subject: 'service-account',
    });
    ana = await app.token({ subject: 'ana' });
  });

  beforeEach(async () => {
    await app.prisma.record.deleteMany();
    await app.prisma.assistantRequest.deleteMany();
    await app.prisma.powerCommand.deleteMany();
    await app.prisma.computerPresence.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  it('only answers the assistant', async () => {
    const body = { requestId: randomUUID(), today: today(), timeZone: 'UTC' };
    const path = '/assistant/skills/day.show';
    await app.request().post(path).send(body).expect(401);
    for (const clientId of ['life-hub-app', 'life-hub-pc', 'life-hub-events']) {
      const other = await app.token({ clientId, subject: 'ana' });
      await app.call('post', path, other).send(body).expect(403);
    }
    await app.call('post', '/sync', assistant).send({}).expect(403);
  });

  it('refuses what it does not know', async () => {
    const good = { requestId: randomUUID(), today: today(), timeZone: 'UTC' };
    for (const [name, body] of [
      ['door.open', good],
      ['day.show', { ...good, timeZone: 'Nowhere/City' }],
      ['day.show', { ...good, values: { dia: 'amanhã' } }],
      ['day.show', { ...good, requestId: '1' }],
    ] as const) {
      await app
        .call('post', `/assistant/skills/${name}`, assistant)
        .send(body)
        .expect(400);
    }
  });

  it('creates a task that the phone receives, once, and undoes it', async () => {
    const requestId = randomUUID();
    const first = await run('task.create', { titulo: 'Pão' }, { requestId });
    expect(first).toMatchObject({ situation: 'tarefa_sem_dia', undo: true });
    expect(await run('task.create', { titulo: 'Pão' }, { requestId })).toEqual(
      first,
    );
    expect(await phone()).toMatchObject([{ data: { title: 'Pão' } }]);

    expect(await undo(requestId)).toBe('desfeito');
    expect(await undo(requestId)).toBe('desfeito');
    expect(await phone()).toMatchObject([{ data: null }]);
  });

  it('does not undo over what the phone changed later', async () => {
    const requestId = randomUUID();
    await run('task.create', { titulo: 'Pão' }, { requestId });
    const [record] = await phone();
    await phone([
      {
        kind: 'task',
        id: record!.id,
        editedAt: new Date(Date.parse(record!.editedAt) + 1000).toISOString(),
        data: { ...record!.data, title: 'Pão e leite' },
      },
    ]);
    expect(await undo(requestId)).toBe('nao_da_para_desfazer');
    expect(await phone()).toMatchObject([{ data: { title: 'Pão e leite' } }]);
  });

  it('wins over an edit from a phone whose clock is ahead', async () => {
    const ahead = new Date(app.clock.now().getTime() + 60_000);
    await run('task.create', { titulo: 'Pão' });
    const [record] = await phone();
    await phone([
      {
        kind: 'task',
        id: record!.id,
        editedAt: ahead.toISOString(),
        data: { ...record!.data, title: 'Leite' },
      },
    ]);
    const requestId = randomUUID();
    await run('task.complete', { titulo: 'leite' }, { requestId });
    const [done] = await phone();
    expect(done!.data!.doneAt).not.toBeNull();
    expect(Date.parse(done!.editedAt)).toBeGreaterThan(ahead.getTime());
    await undo(requestId);
    expect((await phone())[0]!.data).toMatchObject({ doneAt: null });
  });

  it('never touches the data of someone else', async () => {
    const bia = await app.token({ subject: 'bia' });
    await app
      .call('post', '/sync', bia)
      .send({
        cursor: 0,
        changes: [
          {
            kind: 'habit',
            id: 'h1',
            editedAt: app.clock.now().toISOString(),
            data: {
              title: 'Segredo',
              weekdays: [0, 1, 2, 3, 4, 5, 6],
              time: null,
              archived: false,
              createdAt: app.clock.now().toISOString(),
            },
          },
        ],
      })
      .expect(200);
    expect((await run('day.show')).situation).toBe('dia_livre');
    expect((await run('habit.check', { habito: 'segredo' })).situation).toBe(
      'habito_nao_encontrado',
    );
  });

  it('says it is not sure about a request that was left halfway', async () => {
    const requestId = randomUUID();
    await app.prisma.assistantRequest.create({
      data: {
        id: requestId,
        skill: 'task.create',
        createdAt: app.clock.now(),
      },
    });
    await app
      .call('post', '/assistant/skills/task.create', assistant)
      .send({
        requestId,
        values: { titulo: 'Pão' },
        today: today(),
        timeZone: 'UTC',
      })
      .expect(504);
    expect(await phone()).toEqual([]);
  });

  it('removes a task after the confirmation and brings it back', async () => {
    await run('task.create', { titulo: 'Mercado' });
    expect(await run('task.remove', { titulo: 'mercado' })).toMatchObject({
      situation: 'tarefa_confirmar_apagar',
      confirm: true,
      undo: false,
    });
    expect(await phone()).toMatchObject([{ data: { title: 'Mercado' } }]);

    const requestId = randomUUID();
    const values = { titulo: 'mercado' };
    expect(
      await run('task.remove', values, { requestId, confirmed: true }),
    ).toMatchObject({ situation: 'tarefa_apagada', undo: true });
    expect(await phone()).toMatchObject([{ data: null }]);
    expect(await undo(requestId)).toBe('desfeito');
    expect(await phone()).toMatchObject([{ data: { title: 'Mercado' } }]);
  });

  it('creates a habit with the days and the time of the phrase', async () => {
    await run('habit.create', { habito: 'Ler toda segunda às 21h' });
    expect(await phone()).toMatchObject([
      { data: { title: 'Ler', weekdays: [1], time: '21:00' } },
    ]);
  });

  it('only turns the computer off after the confirmation', async () => {
    const presence = {
      name: 'pc',
      lastSeenAt: app.clock.now(),
      bootedAt: app.clock.now(),
    };
    await app.prisma.computerPresence.create({ data: presence });
    expect(await run('computer.off')).toMatchObject({ confirm: true });
    expect(await app.prisma.powerCommand.count()).toBe(0);

    expect((await run('computer.on')).situation).toBe('computador_ja_ligado');
    const done = await run('computer.off', {}, { confirmed: true });
    expect(done).toMatchObject({
      situation: 'desligando_computador',
      undo: false,
    });
    expect(await app.prisma.powerCommand.findMany()).toMatchObject([
      { action: 'SHUTDOWN', requestedBy: 'ana' },
    ]);
    expect(
      (await run('computer.restart', {}, { confirmed: true })).situation,
    ).toBe('comando_em_andamento');
  });
});
