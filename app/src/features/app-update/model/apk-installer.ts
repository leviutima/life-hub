import type { Release } from './release';

export type InstallState =
  | { step: 'idle' }
  | { step: 'downloading'; percent: number }
  | { step: 'failed' };

export interface ApkFiles {
  digest(release: Release): Promise<string | null>;
  download(
    release: Release,
    onProgress: (bytes: number) => void,
  ): Promise<void>;
  open(release: Release): Promise<void>;
}

export class ApkInstaller {
  private state: InstallState = { step: 'idle' };
  private readonly listeners = new Set<() => void>();

  constructor(private readonly files: ApkFiles) {}

  readonly snapshot = (): InstallState => this.state;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  async install(release: Release): Promise<void> {
    if (this.state.step === 'downloading') {
      return;
    }
    this.set({ step: 'downloading', percent: 0 });
    try {
      if (!(await this.isReady(release))) {
        await this.files.download(release, (bytes) =>
          this.report(Math.floor((bytes / release.size) * 100)),
        );
        if (!(await this.isReady(release))) {
          throw new Error('The downloaded file is not the published one');
        }
      }
      this.set({ step: 'idle' });
      await this.files.open(release);
    } catch {
      this.set({ step: 'failed' });
    }
  }

  private async isReady(release: Release): Promise<boolean> {
    return (await this.files.digest(release)) === release.sha256;
  }

  private report(percent: number): void {
    if (this.state.step === 'downloading' && percent > this.state.percent) {
      this.set({ step: 'downloading', percent: Math.min(100, percent) });
    }
  }

  private set(state: InstallState): void {
    this.state = state;
    this.listeners.forEach((listener) => listener());
  }
}
