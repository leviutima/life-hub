import type { Application, Measurement } from './server';

export function percentOf({
  usedBytes,
  totalBytes,
}: Measurement['disk']): number {
  return totalBytes === 0 ? 0 : (usedBytes / totalBytes) * 100;
}

export function describeServices(applications: readonly Application[]): string {
  const services = applications.flatMap((application) => application.services);
  const down = services.filter(({ state }) => state !== 'running').length;
  if (services.length === 0) {
    return 'Nenhum';
  }
  if (down === 0) {
    return 'Todos no ar';
  }
  return down === 1 ? '1 fora do ar' : `${down} fora do ar`;
}
