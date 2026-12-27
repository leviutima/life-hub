import { useQuery } from '@tanstack/react-query';
import { nativeBuildVersion } from 'expo-application';
import * as Updates from 'expo-updates';
import { useSyncExternalStore } from 'react';
import { lifeHub } from '@/shared/api';
import { apkFiles } from '../api/apk-files';
import { ApkInstaller } from './apk-installer';
import { newerRelease, releaseAnswerSchema } from './release';

const RELEASE_STALE_MS = 15 * 60_000;

const installer = new ApkInstaller(apkFiles);

export function useAppUpdate() {
  const { isUpdatePending } = Updates.useUpdates();
  const install = useSyncExternalStore(installer.subscribe, installer.snapshot);
  const answer = useQuery({
    queryKey: ['app-release'],
    queryFn: () => lifeHub.get('/app/release', releaseAnswerSchema),
    staleTime: RELEASE_STALE_MS,
  });
  return {
    release: newerRelease(answer.data?.release, nativeBuildVersion),
    install,
    startInstall: installer.install.bind(installer),
    readyToReload: isUpdatePending,
    lookForRelease: answer.refetch,
  };
}
