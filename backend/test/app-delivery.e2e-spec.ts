import { ConfigService } from '@nestjs/config';
import { createHash, generateKeyPairSync, verify } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { TestApp } from './support/test-app.js';

const PUBLIC_URL = 'https://hub.example:8444';
const ASSISTANT_URL = 'https://hub.example:8445';
const BUNDLE = 'the code of the app';
const ICON = 'an icon';
const APK = 'an apk';

const { publicKey, privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
});

const sha256 = (content: string, encoding: 'hex' | 'base64url') =>
  createHash('sha256').update(content).digest(encoding);

describe('App delivery', () => {
  let directory: string;
  let hub: TestApp;

  const write = (name: string, content: string) =>
    writeFileSync(join(directory, name), content);

  const askUpdate = (headers: Record<string, string> = {}) =>
    hub
      .request()
      .get('/app/update')
      .set({
        'expo-protocol-version': '1',
        'expo-platform': 'android',
        'expo-runtime-version': '0.3.0',
        accept: 'multipart/mixed,application/expo+json,application/json',
        ...headers,
      })
      .buffer(true)
      .parse((response, done) => {
        let text = '';
        response.on('data', (chunk: Buffer) => (text += chunk.toString()));
        response.on('end', () => done(null, text));
      });

  beforeAll(async () => {
    directory = mkdtempSync(join(tmpdir(), 'life-hub-'));
    for (const name of ['update/js', 'update/assets', 'releases']) {
      mkdirSync(join(directory, name), { recursive: true });
    }
    write('update/js/index.hbc', BUNDLE);
    write('update/assets/icon', ICON);
    write(
      'update/metadata.json',
      JSON.stringify({
        fileMetadata: {
          android: {
            bundle: 'js/index.hbc',
            assets: [{ path: 'assets/icon', ext: 'png' }],
          },
        },
      }),
    );
    write(
      'update/update.json',
      JSON.stringify({
        createdAt: '2026-12-27T01:00:00.000Z',
        runtimeVersion: '0.3.0',
      }),
    );
    write(
      'update/expo-config.json',
      JSON.stringify({ name: 'Life Hub', extra: { router: {} } }),
    );
    write(
      'key.pem',
      privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
    );

    vi.stubEnv('LIFEHUB_PUBLIC_URL', PUBLIC_URL);
    vi.stubEnv('LIFEHUB_UPDATE_DIR', join(directory, 'update'));
    vi.stubEnv('LIFEHUB_UPDATE_KEY_FILE', join(directory, 'key.pem'));
    vi.stubEnv('LIFEHUB_RELEASES_DIR', join(directory, 'releases'));
    hub = await TestApp.start();
    hub.app.get(ConfigService).set('LIFEHUB_ASSISTANT_URL', ASSISTANT_URL);
  });

  afterAll(async () => {
    await hub.close();
    vi.unstubAllEnvs();
    rmSync(directory, { recursive: true });
  });

  it('gives the phone a signed update with the addresses of this server', async () => {
    const response = await askUpdate().expect(200);
    const body = response.body as string;

    expect(response.headers['content-type']).toContain('application/expo+json');
    expect(response.headers['expo-protocol-version']).toBe('1');
    const signature =
      /^sig="([^"]+)", keyid="main", alg="rsa-v1_5-sha256"$/.exec(
        response.headers['expo-signature']!,
      )![1]!;
    expect(
      verify(
        'RSA-SHA256',
        Buffer.from(body),
        publicKey,
        Buffer.from(signature, 'base64'),
      ),
    ).toBe(true);

    expect(JSON.parse(body)).toEqual({
      id: expect.stringMatching(
        /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      ),
      createdAt: '2026-12-27T01:00:00.000Z',
      runtimeVersion: '0.3.0',
      launchAsset: {
        hash: sha256(BUNDLE, 'base64url'),
        key: createHash('md5').update(BUNDLE).digest('hex'),
        contentType: 'application/javascript',
        url: `${PUBLIC_URL}/app/update/files/${sha256(BUNDLE, 'base64url')}`,
      },
      assets: [
        {
          hash: sha256(ICON, 'base64url'),
          key: createHash('md5').update(ICON).digest('hex'),
          contentType: 'image/png',
          fileExtension: '.png',
          url: `${PUBLIC_URL}/app/update/files/${sha256(ICON, 'base64url')}`,
        },
      ],
      metadata: {},
      extra: {
        expoClient: {
          name: 'Life Hub',
          extra: {
            router: {},
            lifeHubUrl: PUBLIC_URL,
            issuer: process.env['LIFEHUB_ISSUER'],
            assistantUrl: ASSISTANT_URL,
          },
        },
      },
    });
  });

  it('has nothing for a phone that is up to date or needs another APK', async () => {
    const { id } = JSON.parse(
      (await askUpdate().expect(200)).body as string,
    ) as { id: string };

    const current = await askUpdate({ 'expo-current-update-id': id });
    expect(current.status).toBe(204);
    expect(current.headers['expo-protocol-version']).toBe('1');
    await askUpdate({ 'expo-runtime-version': '0.2.0' }).expect(204);
    await askUpdate({ 'expo-platform': 'ios' }).expect(204);
  });

  it('sends only the files of the update', async () => {
    const hash = sha256(ICON, 'base64url');
    const response = await hub
      .request()
      .get(`/app/update/files/${hash}`)
      .expect(200)
      .expect('Content-Type', 'image/png');
    expect((response.body as Buffer).toString()).toBe(ICON);

    for (const name of ['nothing', '..%2Fkey.pem', '..%2F..%2Fkey.pem']) {
      await hub.request().get(`/app/update/files/${name}`).expect(404);
    }
  });

  it('offers the APK as soon as it is published', async () => {
    await hub.request().get('/app/release').expect(200, { release: null });

    const release = {
      versionCode: 4,
      version: '0.4.0',
      size: APK.length,
      sha256: sha256(APK, 'hex'),
    };
    write('releases/life-hub-4.apk', APK);
    write('releases/release.json', JSON.stringify(release));

    await hub.request().get('/app/release').expect(200, { release });
    const response = await hub
      .request()
      .get('/app/release/4/life-hub.apk')
      .buffer(true)
      .expect(200)
      .expect('Content-Type', 'application/vnd.android.package-archive')
      .expect('Content-Length', String(APK.length));
    expect(response.headers['content-disposition']).toContain(
      'life-hub-0.4.0.apk',
    );
    await hub.request().get('/app/release/3/life-hub.apk').expect(404);
    await hub.request().get('/app/release/x/life-hub.apk').expect(400);
  });
});
