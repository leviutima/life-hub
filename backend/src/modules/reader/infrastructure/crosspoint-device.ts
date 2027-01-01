import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import {
  ReaderDevice,
  type ReaderSetup,
} from '../application/ports/reader-device.js';
import { ReaderUnreachableError } from '../domain/errors.js';

const PATIENCE_MS = 8000;
const CATALOG = 'Life Hub';
const BY_CONTENT = 1;
const FURTHEST = 1;

const statusSchema = z.object({ version: z.string(), device: z.string() });
const catalogsSchema = z.array(
  z.object({ index: z.number().int(), name: z.string() }),
);

@Injectable()
export class CrossPointDevice extends ReaderDevice {
  async setUp(
    address: string,
    { url, username, password }: ReaderSetup,
  ): Promise<void> {
    try {
      statusSchema.parse(await (await this.ask(address, 'status')).json());
      const catalogs = catalogsSchema.parse(
        await (await this.ask(address, 'opds')).json(),
      );
      await this.ask(address, 'opds', {
        index: catalogs.find(({ name }) => name === CATALOG)?.index,
        name: CATALOG,
        url: `${url}/opds`,
        username,
        password,
      });
      await this.ask(address, 'settings', {
        koUsername: username,
        koPassword: password,
        koServerUrl: url,
        koMatchMethod: BY_CONTENT,
        koSendMetadata: 1,
        koSyncBehavior: FURTHEST,
      });
    } catch {
      throw new ReaderUnreachableError();
    }
  }

  private async ask(
    address: string,
    path: string,
    body?: object,
  ): Promise<Response> {
    const response = await fetch(`http://${address}/api/${path}`, {
      method: body ? 'POST' : 'GET',
      headers: body && { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(PATIENCE_MS),
    });
    if (!response.ok) {
      throw new ReaderUnreachableError();
    }
    return response;
  }
}
