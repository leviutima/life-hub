import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sampleEpub } from '../src/modules/books/testing/sample-epub.js';
import { TestApp } from './support/test-app.js';

const ADDRESS = '192.168.0.50';

class FakeReader {
  catalogs: Record<string, unknown>[] = [{ name: 'Outro', url: 'http://x' }];
  settings: Record<string, unknown> = {};
  on = true;

  readonly fetch = (url: string, init?: RequestInit): Promise<Response> => {
    if (!this.on || !url.startsWith(`http://${ADDRESS}/api/`)) {
      return Promise.reject(new TypeError('fetch failed'));
    }
    const path = url.split('/api/')[1];
    const body = init?.body
      ? (JSON.parse(init.body as string) as Record<string, unknown>)
      : null;
    if (path === 'status') {
      return answer({ version: '1.6.5', device: 'X4', ip: ADDRESS });
    }
    if (path === 'opds' && !body) {
      return answer(this.catalogs.map((item, index) => ({ index, ...item })));
    }
    if (path === 'opds' && body) {
      const { index = this.catalogs.length, ...catalog } = body;
      this.catalogs[index as number] = catalog;
      return answer('OK');
    }
    Object.assign(this.settings, body);
    return answer('Applied 6 setting(s)');
  };
}

const answer = (body: unknown) =>
  Promise.resolve(new Response(JSON.stringify(body)));

describe('The e-reader', () => {
  let directory: string;
  let hub: TestApp;
  let ana: string;
  let reader: FakeReader;
  const content = sampleEpub();

  const connect = (address = ADDRESS) =>
    hub.call('post', '/reader-access', ana).send({ address });

  const as = (password = reader.settings['koPassword'] as string) => ({
    get: (path: string) =>
      hub.request().get(`/reader/${path}`).auth('leitor', password),
    put: (body: object) =>
      hub
        .request()
        .put('/reader/syncs/progress')
        .auth('leitor', password)
        .send(body),
  });

  const upload = (id: string) =>
    hub
      .request()
      .put(`/books/${id}/file`)
      .auth(ana, { type: 'bearer' })
      .set('Content-Type', 'application/epub+zip')
      .send(Buffer.from(content))
      .expect(204);

  const shelf = async () => {
    const rows = await hub.prisma.record.findMany({
      where: { owner: 'ana' },
      orderBy: { version: 'asc' },
    });
    return Object.fromEntries(
      rows.map(({ kind, id, data }) => [
        `${kind}/${id}`,
        data as Record<string, unknown>,
      ]),
    );
  };

  const position = (
    document: string,
    percentage: number,
    metadata?: object,
  ) => ({
    document,
    progress: '/body/DocFragment[3]/body/p[7]/text().0',
    percentage,
    device: 'CrossPoint',
    device_id: 'crosspoint-reader',
    ...(metadata && { metadata }),
  });

  const byContent = createHash('md5')
    .update(content.subarray(0, 1024))
    .update(content.subarray(1024, 2048))
    .digest('hex');

  beforeAll(async () => {
    directory = mkdtempSync(join(tmpdir(), 'life-hub-reader-'));
    vi.stubEnv('LIFEHUB_BOOKS_DIR', directory);
    vi.stubEnv('LIFEHUB_READER_URL', 'http://192.168.0.10:8446/');
    hub = await TestApp.start();
    ana = await hub.token({ subject: 'ana' });
  });

  beforeEach(async () => {
    await hub.prisma.record.deleteMany();
    await hub.prisma.readerAccess.deleteMany();
    await hub.prisma.readerPosition.deleteMany();
    reader = new FakeReader();
    vi.stubGlobal('fetch', reader.fetch);
    hub.clock.advance(60);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  afterAll(async () => {
    await hub.close();
    vi.unstubAllEnvs();
    rmSync(directory, { recursive: true, force: true });
  });

  it('is set up by the server and only its last password works', async () => {
    const before = await hub.call('get', '/reader-access', ana).expect(200);
    expect(before.body).toEqual({
      available: true,
      connectedAt: null,
      seenAt: null,
    });
    await connect().expect(200);
    const first = reader.settings['koPassword'] as string;
    expect(reader.settings).toMatchObject({
      koUsername: 'leitor',
      koServerUrl: 'http://192.168.0.10:8446/reader',
      koMatchMethod: 1,
    });
    expect(reader.catalogs).toMatchObject([
      { name: 'Outro' },
      { url: 'http://192.168.0.10:8446/reader/opds', password: first },
    ]);
    await as().get('users/auth').expect(200);
    const after = await hub.call('get', '/reader-access', ana).expect(200);
    expect((after.body as { seenAt: string }).seenAt).toBe(
      hub.clock.now().toISOString(),
    );

    await connect().expect(200);
    expect(reader.catalogs).toHaveLength(2);
    await as(first).get('users/auth').expect(401);
    await as().get('users/auth').expect(200);

    await hub.call('delete', '/reader-access', ana).expect(204);
    await as().get('users/auth').expect(401);
  });

  it('keeps the old password when the reader does not answer', async () => {
    await connect().expect(200);
    reader.on = false;
    const answer = await connect().expect(409);
    expect(answer.body).toMatchObject({ error: 'reader_unreachable' });
    await as().get('users/auth').expect(200);
    for (const address of ['127.0.0.1', '8.8.8.8', '172.17.0.1', 'x', '']) {
      await connect(address).expect(400);
    }
  });

  it('opens nothing without the password, and nothing else with it', async () => {
    await connect().expect(200);
    for (const path of ['opds', 'users/auth', 'books/b1/book.epub']) {
      await hub.request().get(`/reader/${path}`).expect(401);
      await as('errada').get(path).expect(401);
      await hub.call('get', `/reader/${path}`, ana).expect(401);
    }
    const password = reader.settings['koPassword'] as string;
    for (const path of ['/reader-access', '/books/b1/file', '/computer']) {
      await hub.request().get(path).auth('leitor', password).expect(401);
    }
  });

  it('downloads from the catalog the same file that was sent', async () => {
    await connect().expect(200);
    await upload('b1');
    const catalog = await as().get('opds').expect(200);
    expect(catalog.headers['content-type']).toContain('application/atom+xml');
    const text = catalog.text || (catalog.body as Buffer).toString();
    const href = /href="\/reader\/([^"]+\.epub)"/.exec(text)![1]!;
    const book = await as().get(href).buffer(true).expect(200);
    expect(book.headers['content-length']).toBe(String(content.length));
  });

  it('moves the book on the shelf, by its content or by its name', async () => {
    await connect().expect(200);
    await upload('b1');
    await as().get(`syncs/progress/${byContent}`).expect(404);
    await as().put(position(byContent, 0.4217)).expect(200);

    let books = await shelf();
    expect(books['book/b1']).toMatchObject({ status: 'reading' });
    expect(books['book_progress/b1']).toMatchObject({ percent: 42.17 });
    const stored = await as().get(`syncs/progress/${byContent}`).expect(200);
    expect(stored.body).toMatchObject({
      ...position(byContent, 0.4217),
      timestamp: Math.floor(hub.clock.now().getTime() / 1000),
    });

    const byName = createHash('md5')
      .update('Machado de Assis - Dom Casmurro.epub')
      .digest('hex');
    await as().put(position(byName, 0.997)).expect(200);
    books = await shelf();
    expect(books['book/b1']).toMatchObject({ status: 'done' });
    expect(Object.keys(books)).toHaveLength(2);

    await as().put(position(byContent, 0.5)).expect(200);
    books = await shelf();
    expect(books['book/b1']).toMatchObject({ status: 'done' });
    expect(books['book_progress/b1']).toMatchObject({ percent: 100 });
  });

  it('brings to the shelf a book that was only on the reader', async () => {
    await connect().expect(200);
    const cosmos = 'a'.repeat(32);
    await as().put(position(cosmos, 0.1)).expect(200);
    expect(await shelf()).toEqual({});

    const metadata = { title: 'Cosmos', authors: 'Carl Sagan', filename: 'c' };
    await as()
      .put(position(cosmos, 0.1, metadata))
      .expect(200);
    await as()
      .put(position(cosmos, 0.2, metadata))
      .expect(200);
    await as()
      .put(position('b'.repeat(32), 0.3, { title: 'COSMOS!' }))
      .expect(200);
    const books = Object.values(await shelf());
    expect(books).toHaveLength(2);
    expect(books).toMatchObject([
      { title: 'Cosmos', author: 'Carl Sagan', status: 'reading', file: null },
      { percent: 30 },
    ]);
  });

  it('refuses a position it cannot understand', async () => {
    await connect().expect(200);
    await as().put(position('../x', 0.1)).expect(400);
    await as().put({ document: byContent }).expect(400);
  });
});
