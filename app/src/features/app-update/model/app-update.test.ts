import { describe, expect, it, vi } from 'vitest';
import { ApkInstaller, type ApkFiles } from './apk-installer';
import { newerRelease } from './release';

const release = { versionCode: 4, version: '0.4.0', size: 200, sha256: 'good' };

function installer(files: Partial<ApkFiles> = {}) {
  const all = {
    digest: vi
      .fn<ApkFiles['digest']>()
      .mockResolvedValueOnce(null)
      .mockResolvedValue('good'),
    download: vi.fn<ApkFiles['download']>().mockResolvedValue(),
    open: vi.fn<ApkFiles['open']>().mockResolvedValue(),
    ...files,
  };
  const subject = new ApkInstaller(all);
  const seen: unknown[] = [];
  subject.subscribe(() => seen.push(subject.snapshot()));
  return { subject, files: all, seen };
}

it('offers only a version above the installed one', () => {
  expect(newerRelease(release, '3')).toBe(release);
  expect(newerRelease(release, '4')).toBeNull();
  expect(newerRelease(release, '10')).toBeNull();
  expect(newerRelease(release, null)).toBeNull();
  expect(newerRelease(null, '3')).toBeNull();
});

describe('ApkInstaller', () => {
  it('downloads, tells the progress and opens the installer', async () => {
    const { subject, files, seen } = installer({
      download: async (_release, onProgress) => {
        [50, 50, 200].forEach(onProgress);
      },
    });
    await subject.install(release);
    expect(seen).toEqual([
      { step: 'downloading', percent: 0 },
      { step: 'downloading', percent: 25 },
      { step: 'downloading', percent: 100 },
      { step: 'idle' },
    ]);
    expect(files.open).toHaveBeenCalledWith(release);
  });

  it('uses the file it already has', async () => {
    const { subject, files } = installer({ digest: async () => 'good' });
    await subject.install(release);
    expect(files.download).not.toHaveBeenCalled();
    expect(files.open).toHaveBeenCalledOnce();
  });

  it('never opens a file that is not the published one', async () => {
    const { subject, files } = installer({ digest: async () => 'other' });
    await subject.install(release);
    expect(files.open).not.toHaveBeenCalled();
    expect(subject.snapshot()).toEqual({ step: 'failed' });
  });

  it('can try again after the connection drops', async () => {
    const download = vi
      .fn<ApkFiles['download']>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue();
    const { subject, files } = installer({
      download,
      digest: vi
        .fn<ApkFiles['digest']>()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null)
        .mockResolvedValue('good'),
    });
    await subject.install(release);
    expect(subject.snapshot()).toEqual({ step: 'failed' });
    await subject.install(release);
    expect(subject.snapshot()).toEqual({ step: 'idle' });
    expect(files.open).toHaveBeenCalledOnce();
  });

  it('ignores a second tap while downloading', async () => {
    const { subject, files } = installer();
    await Promise.all([subject.install(release), subject.install(release)]);
    expect(files.download).toHaveBeenCalledOnce();
  });
});
