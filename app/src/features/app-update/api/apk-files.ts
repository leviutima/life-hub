import { File, Paths } from 'expo-file-system';
import { startActivityAsync } from 'expo-intent-launcher';
import { config } from '@/shared/config';
import type { ApkFiles } from '../model/apk-installer';
import type { Release } from '../model/release';

const APK_TYPE = 'application/vnd.android.package-archive';
const GRANT_READ_PERMISSION = 1;
const APK_NAME = /^life-hub-\d+\.apk$/;

const fileOf = ({ versionCode }: Release) =>
  new File(Paths.cache, `life-hub-${versionCode}.apk`);

export const apkFiles: ApkFiles = {
  digest: async (release) => {
    const file = fileOf(release);
    return file.exists ? file.digest('SHA-256') : null;
  },
  download: async (release, onProgress) => {
    removeApks();
    await File.downloadFileAsync(
      `${config.lifeHubUrl}/app/release/${release.versionCode}/life-hub.apk`,
      fileOf(release),
      {
        idempotent: true,
        onProgress: ({ bytesWritten }) => onProgress(bytesWritten),
      },
    );
  },
  open: async (release) => {
    await startActivityAsync('android.intent.action.VIEW', {
      data: fileOf(release).contentUri,
      type: APK_TYPE,
      flags: GRANT_READ_PERMISSION,
    });
  },
};

function removeApks(): void {
  for (const entry of Paths.cache.list()) {
    if (entry instanceof File && APK_NAME.test(entry.name)) {
      entry.delete();
    }
  }
}
