import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import type { Env } from '../../../shared/infrastructure/config/env.schema.js';
import { HistoryReceiver } from '../application/ports/history-receiver.js';
import type { HistoryEvent, HistoryMeasurement } from '../domain/history.js';
import { REGISTRATION } from '../domain/registration.js';

const TIMEOUT_MS = 10_000;
const EXPIRY_MARGIN_SECONDS = 30;
const SERVICE_NAME = 'life-hub';

const tokenSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().positive(),
});
const receivedSchema = z.object({
  rejected: z.array(z.object({ index: z.number(), reason: z.string() })),
});

@Injectable()
export class HttpHistoryReceiver extends HistoryReceiver {
  private readonly logger = new Logger(HttpHistoryReceiver.name);
  private token: { value: string; expiresAt: number } | null = null;
  private registered = false;

  constructor(private readonly config: ConfigService<Env, true>) {
    super();
  }

  sendEvents(events: readonly HistoryEvent[]): Promise<void> {
    return this.send('/v1/events', { events });
  }

  sendMeasurements(measurements: readonly HistoryMeasurement[]): Promise<void> {
    return this.send('/v1/measurements', { measurements });
  }

  private async send(path: string, body: unknown): Promise<void> {
    if (!this.registered) {
      await this.register();
    }
    let response = await this.call('POST', path, body);
    if (response.status === 409) {
      await this.register();
      response = await this.call('POST', path, body);
    }
    if (!response.ok) {
      throw new Error(`The history was refused with status ${response.status}`);
    }
    const { rejected } = receivedSchema.parse(await response.json());
    if (rejected.length > 0) {
      const reasons = [...new Set(rejected.map(({ reason }) => reason))];
      this.logger.warn(
        `${rejected.length} items of ${path} were not kept: ${reasons.join(', ')}`,
      );
    }
  }

  private async register(): Promise<void> {
    const response = await this.call(
      'PUT',
      `/v1/services/${SERVICE_NAME}`,
      REGISTRATION,
    );
    if (!response.ok) {
      throw new Error(
        `The registration was refused with status ${response.status}`,
      );
    }
    this.registered = true;
  }

  private async call(
    method: string,
    path: string,
    body: unknown,
  ): Promise<Response> {
    const attempt = async () =>
      fetch(
        `${this.config.get('LIFEHUB_ASSISTANT_URL', { infer: true })}${path}`,
        {
          method,
          headers: {
            Authorization: `Bearer ${await this.accessToken()}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
          redirect: 'error',
          signal: AbortSignal.timeout(TIMEOUT_MS),
        },
      );
    const response = await attempt();
    if (response.status !== 401) {
      return response;
    }
    this.token = null;
    return attempt();
  }

  private async accessToken(): Promise<string> {
    if (this.token && this.token.expiresAt > Date.now()) {
      return this.token.value;
    }
    const response = await fetch(
      `${this.config.get('LIFEHUB_ISSUER', { infer: true })}/protocol/openid-connect/token`,
      {
        method: 'POST',
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: this.config.get('LIFEHUB_ASSISTANT_CLIENT_ID', {
            infer: true,
          }),
          client_secret:
            this.config.get('LIFEHUB_ASSISTANT_CLIENT_SECRET', {
              infer: true,
            }) ?? '',
        }),
        redirect: 'error',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
    if (!response.ok) {
      throw new Error(`Gatehouse gave no token: status ${response.status}`);
    }
    const granted = tokenSchema.parse(await response.json());
    this.token = {
      value: granted.access_token,
      expiresAt:
        Date.now() +
        Math.max(granted.expires_in - EXPIRY_MARGIN_SECONDS, 5) * 1000,
    };
    return this.token.value;
  }
}
