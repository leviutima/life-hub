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
  files: Record<string, Uint8Array> = {};
  downloads: string[] = [];
  on = true;

  readonly fetch = (url: string, init?: RequestInit): Promise<Response> => {
    if (!this.on || !url.startsWith(`http://${ADDRESS}/`)) {
      return Promise.reject(new TypeError('fetch failed'));
    }
    const { pathname, searchParams } = new URL(url);
    const asked = searchParams.get('path') ?? '/';
    if (pathname === '/api/files') {
      return answer(this.list(asked));
    }
    if (pathname === '/download') {
      this.downloads.push(asked);
      const content = this.files[asked];
      return Promise.resolve(
        content
          ? new Response(Buffer.from(content))
          : new Response('Item not found', { status: 404 }),
      );
    }
    const path = pathname.slice('/api/'.length);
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

  private list(folder: string) {
    const start = folder === '/' ? '/' : `${folder}/`;
    const inside = Object.entries(this.files).filter(([path]) =>
      path.startsWith(start),
    );
    const names = new Set(
      inside.map(([path]) => path.slice(start.length).split('/')[0]!),
    );
    return [...names].map((name) => {
      const content = this.files[start + name];
      return {
        name,
        size: content?.length ?? 0,
        isDirectory: !content,
        isEpub: Boolean(content) && name.endsWith('.epub'),
      };
    });
  }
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
      import: null,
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

  describe('with books of its own', () => {
    const titled = (title: string) =>
      sampleEpub({ metadata: `<dc:title>${title}</dc:title>` });

    const bring = () =>
      hub
        .call('post', '/reader-access/import', ana)
        .send({ address: ADDRESS })
        .expect(202);

    const ended = () =>
      vi.waitFor(
        async () => {
          const { body } = await hub.call('get', '/reader-access', ana);
          const { import: latest } = body as { import: { state: string } };
          expect(latest.state).not.toBe('running');
          return latest;
        },
        { timeout: 4000, interval: 20 },
      );

    it('fills the shelf once and keeps what was already there', async () => {
      await connect().expect(200);
      await as()
        .put(position(byContent, 0.16, { title: 'Dom Casmurro.doc' }))
        .expect(200);
      const [key] = Object.keys(await shelf());
      await hub.prisma.record.updateMany({
        where: { kind: 'book' },
        data: {
          data: {
            ...(await shelf())[key!],
            title: 'Meu nome para ele',
          },
        },
      });
      reader.files = {
        '/Dom.epub': content,
        '/Livros/Ação & cia/Cosmos 100%.epub': titled('Cosmos'),
        '/Livros/cópia.epub': titled('Cosmos'),
        '/Livros/ruim.epub': Buffer.from('nada'),
        '/notas.txt': Buffer.from('oi'),
        '/.oculta/x.epub': titled('Oculto'),
      };

      await bring();
      expect(await ended()).toEqual({
        state: 'finished',
        total: 4,
        added: 2,
        known: 1,
        refused: ['ruim.epub'],
      });
      const rows = await shelf();
      expect(rows[key!]).toMatchObject({
        title: 'Meu nome para ele',
        status: 'reading',
        file: { size: content.length, cover: true },
      });
      expect(
        new Set(Object.values(rows).flatMap(({ title }) => title ?? [])),
      ).toEqual(new Set(['Cosmos', 'Meu nome para ele']));
      expect(
        Object.keys(rows).filter((row) => row.startsWith('book/')),
      ).toHaveLength(2);

      reader.files['/Dom.epub'] = content;
      delete reader.files['/Livros/cópia.epub'];
      reader.downloads = [];
      await bring();
      expect(await ended()).toMatchObject({ added: 0, known: 2 });
      expect(reader.downloads).toEqual(['/Livros/ruim.epub']);
    });

    it('stops when the reader leaves and goes on from there', async () => {
      reader.on = false;
      const refused = await hub
        .call('post', '/reader-access/import', ana)
        .send({ address: ADDRESS })
        .expect(409);
      expect(refused.body).toMatchObject({ error: 'reader_unreachable' });
      await hub
        .call('post', '/reader-access/import', ana)
        .send({ address: '127.0.0.1' })
        .expect(400);

      reader.on = true;
      reader.files = {
        '/a.epub': titled('Primeiro'),
        '/b.epub': titled('O segundo livro'),
      };
      const answers = reader.fetch;
      vi.stubGlobal('fetch', (url: string, init?: RequestInit) =>
        url.includes('b.epub')
          ? Promise.reject(new TypeError('fetch failed'))
          : answers(url, init),
      );
      await bring();
      expect(await ended()).toMatchObject({ state: 'interrupted', added: 1 });
      expect(Object.keys(await shelf())).toHaveLength(1);

      vi.stubGlobal('fetch', answers);
      await bring();
      expect(await ended()).toMatchObject({
        state: 'finished',
        added: 1,
        known: 1,
      });
    });
  });

  it('refuses a position it cannot understand', async () => {
    await connect().expect(200);
    await as().put(position('../x', 0.1)).expect(400);
    await as().put({ document: byContent }).expect(400);
  });
});
