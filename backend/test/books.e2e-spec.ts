import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PNG, sampleEpub } from '../src/modules/books/testing/sample-epub.js';
import { TestApp } from './support/test-app.js';

describe('Books', () => {
  let directory: string;
  let hub: TestApp;
  let ana: string;
  let bia: string;

  const call = (method: 'get' | 'put' | 'delete', path: string, token = ana) =>
    hub.request()[method](path).auth(token, { type: 'bearer' });

  const upload = (id: string, content = sampleEpub(), token = ana) =>
    call('put', `/books/${id}/file`, token)
      .set('Content-Type', 'application/epub+zip')
      .send(Buffer.from(content));

  const sync = async (changes: object[] = []) =>
    (
      await hub
        .call('post', '/sync', ana)
        .send({ cursor: 0, changes })
        .expect(200)
    ).body as {
      records: { id: string; kind: string; data: Record<string, unknown> }[];
      rejected: object[];
    };

  const later = () => {
    hub.clock.advance(1);
    return hub.clock.now().toISOString();
  };

  const filesKept = () =>
    readdirSync(directory, { recursive: true, encoding: 'utf8' }).filter(
      (name) => /\.(epub|cover|part)$/.test(name),
    );

  beforeAll(async () => {
    directory = mkdtempSync(join(tmpdir(), 'life-hub-books-'));
    vi.stubEnv('LIFEHUB_BOOKS_DIR', directory);
    hub = await TestApp.start();
    ana = await hub.token({ subject: 'ana' });
    bia = await hub.token({ subject: 'bia' });
  });

  beforeEach(async () => {
    await hub.prisma.record.deleteMany();
    for (const name of readdirSync(directory)) {
      rmSync(join(directory, name), { recursive: true });
    }
  });

  afterAll(async () => {
    await hub.close();
    vi.unstubAllEnvs();
    rmSync(directory, { recursive: true, force: true });
  });

  it('creates the book from its file and gives the file and the cover back', async () => {
    const content = sampleEpub();
    await upload('b1', content).expect(204);

    const { records } = await sync();
    expect(records).toMatchObject([
      {
        kind: 'book',
        id: 'b1',
        data: {
          title: 'Dom Casmurro',
          author: 'Machado de Assis',
          status: 'queue',
          file: { size: content.length, cover: true },
        },
      },
    ]);
    const file = await call('get', '/books/b1/file').buffer(true).expect(200);
    expect(file.headers['content-length']).toBe(String(content.length));
    const cover = await call('get', '/books/b1/cover').expect(200);
    expect(cover.headers['content-type']).toBe('image/png');
    expect(Buffer.compare(cover.body as Buffer, Buffer.from(PNG))).toBe(0);
  });

  it('completes a book already on the shelf without changing what was written', async () => {
    const now = later();
    const data = {
      title: 'Meu título',
      author: '',
      status: 'reading',
      pages: 300,
      startedAt: now,
      doneAt: null,
      file: null,
      createdAt: now,
    };
    const { rejected } = await sync([
      { kind: 'book', id: 'b1', editedAt: now, data },
      {
        kind: 'book_progress',
        id: 'b1',
        editedAt: now,
        data: { bookId: 'b1', percent: 40, at: now },
      },
    ]);
    expect(rejected).toEqual([]);
    later();
    await upload('b1').expect(204);

    const { records } = await sync();
    expect(records.find(({ kind }) => kind === 'book')!.data).toMatchObject({
      ...data,
      file: { cover: true },
    });
  });

  it('refuses what is not a book and keeps nothing', async () => {
    const answer = await upload('b1', Buffer.from('hello')).expect(422);
    expect(answer.body).toMatchObject({ error: 'invalid_book' });
    await upload('b1', new Uint8Array(50 * 1024 * 1024 + 1)).expect(413);
    await upload('..%2Fb1').expect(400);
    expect((await sync()).records).toEqual([]);
    expect(filesKept()).toEqual([]);
  });

  it('keeps the books of each account apart', async () => {
    await upload('b1').expect(204);
    await call('get', '/books/b1/file', bia).expect(404);
    await call('delete', '/books/b1/file', bia).expect(204);
    await call('get', '/books/b1/cover').expect(200);
    await hub.request().get('/books/b1/cover').expect(401);
  });

  it('removes the file when asked, or later when the book was deleted', async () => {
    await upload('b1').expect(204);
    await call('delete', '/books/b1/file').expect(204);
    await call('get', '/books/b1/file').expect(404);
    expect(filesKept()).toEqual([]);

    await upload('b2').expect(204);
    await sync([{ kind: 'book', id: 'b2', editedAt: later(), data: null }]);
    await upload('b3').expect(204);
    await call('get', '/books/b2/file').expect(404);
    await call('get', '/books/b3/file').expect(200);
  });
});
