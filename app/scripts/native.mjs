import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createFingerprintAsync, SourceSkips } from '@expo/fingerprint';

const root = fileURLToPath(new URL('..', import.meta.url));
const recordFile = `${root}/native.json`;
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));

process.env.EXPO_NO_DOTENV = '1';
delete process.env.EXPO_PUBLIC_LIFEHUB_URL;
delete process.env.EXPO_PUBLIC_ASSISTANT_URL;
delete process.env.EXPO_PUBLIC_GATEHOUSE_ISSUER;

const { version } = read(`${root}/app.json`).expo;
const { hash, sources } = await createFingerprintAsync(root, {
  platforms: ['android'],
  extraSources: ['certs/certificate.pem', 'assets/notification-icon.png'].map(
    (filePath) => ({ type: 'file', filePath, reasons: ['native'] }),
  ),
  ignorePaths: ['android/**', 'ios/**'],
  sourceSkips:
    SourceSkips.ExpoConfigVersions |
    SourceSkips.ExpoConfigExtraSection |
    SourceSkips.PackageJsonScriptsAll |
    SourceSkips.GitIgnore |
    SourceSkips.AutolinkingConfigPaths,
});

const [command, option] = process.argv.slice(2);
if (command === 'record') {
  let recorded = {};
  try {
    recorded = read(recordFile);
  } catch {}
  if (
    recorded.version === version &&
    recorded.fingerprint !== hash &&
    option !== '--unpublished'
  ) {
    console.error(
      `The native part changed and the version is still ${version}. Raise version and versionCode in app.json. If no phone has ${version} yet, run again with --unpublished.`,
    );
    process.exit(1);
  }
  writeFileSync(
    recordFile,
    `${JSON.stringify({ version, fingerprint: hash }, null, 2)}\n`,
  );
  console.log(`${version} ${hash}`);
} else if (command === 'check') {
  const recorded = read(recordFile);
  if (recorded.version !== version || recorded.fingerprint !== hash) {
    console.error(
      `native.json says ${recorded.version} ${recorded.fingerprint}, but this is ${version} ${hash}. A change in the native part only reaches the phone in a new APK: raise version and versionCode in app.json and run "npm run native:record".`,
    );
    process.exit(1);
  }
  console.log(`${version} ${hash}`);
} else if (command === 'sources') {
  for (const source of sources) {
    console.log(source.hash, source.filePath ?? source.id);
  }
} else {
  console.error('usage: node scripts/native.mjs record|check|sources');
  process.exit(1);
}
