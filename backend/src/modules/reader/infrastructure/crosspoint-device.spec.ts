import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { ReaderUnreachableError } from '../domain/errors.js';
import { CrossPointDevice } from './crosspoint-device.js';

const SIZE = 300_000;
const content = Uint8Array.from({ length: SIZE }, (_, i) => i % 251);

describe('CrossPointDevice', () => {
  const device = new CrossPointDevice();
  let server: Server;
  let address: string;

  const file = (path: string, size = SIZE) => ({ path, name: 'x', size });

  beforeAll(async () => {
    server = createServer((request, response) => {
      const { searchParams } = new URL(request.url!, 'http://reader');
      const path = searchParams.get('path');
      if (path === '/Ação & 100%.epub' || path === '/cut.epub') {
        response.writeHead(200, { 'Content-Length': SIZE });
        response.write(content.subarray(0, 100_000));
        setTimeout(() => {
          if (path === '/cut.epub') {
            response.destroy();
          } else {
            response.end(content.subarray(100_000));
          }
        }, 20);
        return;
      }
      response.writeHead(404).end('Item not found');
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    address = `127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(() => {
    server.closeAllConnections();
    server.close();
  });

  it('puts together a book that arrives in pieces', async () => {
    const received = await device.download(address, file('/Ação & 100%.epub'));
    expect(Buffer.from(received!).equals(content)).toBe(true);
  });

  it('gives up on a book that stops midway or changes size', async () => {
    for (const broken of [
      file('/cut.epub'),
      file('/Ação & 100%.epub', SIZE - 1),
      file('/Ação & 100%.epub', SIZE + 1),
    ]) {
      await expect(device.download(address, broken)).rejects.toThrow(
        ReaderUnreachableError,
      );
    }
  });

  it('goes without a book that the reader does not hand over', async () => {
    expect(await device.download(address, file('/gone.epub'))).toBeNull();
  });
});
