import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import {
  ReaderDevice,
  type ReaderFile,
  type ReaderSetup,
} from '../application/ports/reader-device.js';
import { ReaderUnreachableError } from '../domain/errors.js';

const PATIENCE_MS = 8000;
const SLOW_PATIENCE_MS = 30_000;
const MOST_FOLDERS = 500;
const CATALOG = 'Life Hub';
const BY_CONTENT = 1;
const FURTHEST = 1;

const statusSchema = z.object({ version: z.string(), device: z.string() });
const catalogsSchema = z.array(
  z.object({ index: z.number().int(), name: z.string() }),
);
const filesSchema = z.array(
  z.object({
    name: z.string().min(1),
    size: z.number().int().min(0),
    isDirectory: z.boolean(),
    isEpub: z.boolean(),
  }),
);

@Injectable()
export class CrossPointDevice extends ReaderDevice {
  check(address: string): Promise<void> {
    return reaching(async () => {
      statusSchema.parse(await read(address, 'api/status'));
    });
  }

  async setUp(
    address: string,
    { url, username, password }: ReaderSetup,
  ): Promise<void> {
    await this.check(address);
    await reaching(async () => {
      const catalogs = catalogsSchema.parse(await read(address, 'api/opds'));
      await send(address, 'api/opds', {
        index: catalogs.find(({ name }) => name === CATALOG)?.index,
        name: CATALOG,
        url: `${url}/opds`,
        username,
        password,
      });
      await send(address, 'api/settings', {
        koUsername: username,
        koPassword: password,
        koServerUrl: url,
        koMatchMethod: BY_CONTENT,
        koSendMetadata: 1,
        koSyncBehavior: FURTHEST,
      });
    });
  }

  books(address: string): Promise<ReaderFile[]> {
    return reaching(async () => {
      const books: ReaderFile[] = [];
      const folders = [''];
      for (const folder of folders) {
        const files = filesSchema.parse(
          await read(address, withPath('api/files', folder || '/'), {
            patience: SLOW_PATIENCE_MS,
          }),
        );
        for (const { name, size, isDirectory, isEpub } of files) {
          const path = `${folder}/${name}`;
          if (isDirectory) {
            if (!name.startsWith('.') && folders.length < MOST_FOLDERS) {
              folders.push(path);
            }
          } else if (isEpub && !name.startsWith('.')) {
            books.push({ path, name, size });
          }
        }
      }
      return books;
    });
  }

  download(
    address: string,
    { path, size }: ReaderFile,
  ): Promise<Uint8Array | null> {
    return reaching(async () => {
      const silence = new AbortController();
      const timer = setTimeout(() => silence.abort(), SLOW_PATIENCE_MS);
      try {
        const { ok, body } = await ask(
          address,
          withPath('download', path),
          silence.signal,
        );
        if (!ok || !body) {
          await body?.cancel();
          return null;
        }
        const content = new Uint8Array(size);
        let received = 0;
        for await (const chunk of body as unknown as AsyncIterable<Uint8Array>) {
          timer.refresh();
          content.set(chunk, received);
          received += chunk.length;
        }
        if (received !== size) {
          throw new ReaderUnreachableError();
        }
        return content;
      } finally {
        clearTimeout(timer);
      }
    });
  }
}

const withPath = (route: string, path: string): string =>
  `${route}?path=${encodeURIComponent(path)}`;

async function reaching<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch {
    throw new ReaderUnreachableError();
  }
}

const ask = (
  address: string,
  route: string,
  signal: AbortSignal,
  init?: RequestInit,
): Promise<Response> =>
  fetch(`http://${address}/${route}`, { ...init, redirect: 'error', signal });

async function read(
  address: string,
  route: string,
  { patience = PATIENCE_MS, ...init }: RequestInit & { patience?: number } = {},
): Promise<unknown> {
  const response = await ask(
    address,
    route,
    AbortSignal.timeout(patience),
    init,
  );
  if (!response.ok) {
    throw new ReaderUnreachableError();
  }
  const text = await response.text();
  return init.method === 'POST' ? text : JSON.parse(text);
}

const send = (address: string, route: string, body: object): Promise<unknown> =>
  read(address, route, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
