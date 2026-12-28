import type { StoredMeasurement } from '../../server/domain/measurement.js';
import { findByName } from './matching.js';
import type { SkillCall, SkillItem, SkillOutcome } from './skill.js';
import { amount, percent } from './wording.js';

const HOUR_MS = 3_600_000;
const BACKUP_LATE_HOURS = 26;
const LIMITS = { memory: 90, disk: 90, cpu: 95, temperature: 85 };

type Application = StoredMeasurement['measurement']['applications'][number];

export interface ServerView {
  fresh: boolean;
  latest: StoredMeasurement | null;
}

export function showServer({ fresh, latest }: ServerView): SkillOutcome {
  if (!latest || !fresh) {
    return noSignal(latest);
  }
  const { applications, memory, disk, cpuPercent, temperatureCelsius } =
    latest.measurement;
  const measures = [
    {
      title: 'Memória',
      named: 'a memória',
      value: share(memory),
      limit: LIMITS.memory,
      written: percent(share(memory)),
    },
    {
      title: 'Disco',
      named: 'o disco',
      value: share(disk),
      limit: LIMITS.disk,
      written: percent(share(disk)),
    },
    {
      title: 'Processador',
      named: 'o processador',
      value: cpuPercent,
      limit: LIMITS.cpu,
      written: percent(cpuPercent),
    },
    ...(temperatureCelsius === null
      ? []
      : [
          {
            title: 'Temperatura',
            named: 'a temperatura',
            value: temperatureCelsius,
            limit: LIMITS.temperature,
            written: `${Math.round(temperatureCelsius)} °C`,
          },
        ]),
  ];
  const items: SkillItem[] = [
    ...measures.map(({ title, written }) => ({ title, detail: written })),
    ...applications.map((application) => ({
      title: application.name,
      detail: isUp(application) ? 'no ar' : 'com problema',
    })),
  ];
  const down = applications.filter((application) => !isUp(application));
  if (down.length > 0) {
    return {
      result: {
        situation: 'servidor_com_problema',
        values: { aplicacoes: down.map(({ name }) => name).join(', ') },
        items,
      },
    };
  }
  const high = measures.find(({ value, limit }) => value >= limit);
  if (high) {
    return {
      result: {
        situation: 'servidor_carregado',
        values: { medida: high.named, valor: high.written },
        items,
      },
    };
  }
  return {
    result: {
      situation: 'servidor_bem',
      values: {
        aplicacoes: amount(applications.length, 'aplicação', 'aplicações'),
      },
      items,
    },
  };
}

export function showApplication(
  { fresh, latest }: ServerView,
  history: readonly StoredMeasurement[],
  { values }: SkillCall,
): SkillOutcome {
  if (!latest || !fresh) {
    return noSignal(latest);
  }
  const said = values.aplicacao ?? '';
  const [found] = findByName(
    latest.measurement.applications,
    ({ name }) => name,
    said,
  );
  if (!found) {
    return {
      result: {
        situation: 'aplicacao_nao_encontrada',
        values: { aplicacao: said },
        notFound: true,
      },
    };
  }
  const items = found.services.map(({ name, state }) => ({
    title: name,
    detail: {
      running: 'no ar',
      starting: 'iniciando',
      unhealthy: 'com problema',
      stopped: 'parado',
    }[state],
  }));
  if (isUp(found)) {
    return {
      result: {
        situation: 'aplicacao_no_ar',
        values: { aplicacao: found.name },
        items,
      },
    };
  }
  const since = downSince(found.name, history);
  return {
    result: {
      situation: since ? 'aplicacao_parada' : 'aplicacao_com_problema',
      values: { aplicacao: found.name, hora: since?.toISOString() ?? '' },
      items,
    },
  };
}

export function showBackup(
  { latest }: Pick<ServerView, 'latest'>,
  now: Date,
): SkillOutcome {
  const last = latest?.measurement.lastBackupAt;
  if (!last) {
    return { result: { situation: 'sem_backup' } };
  }
  const hours = (now.getTime() - new Date(last).getTime()) / HOUR_MS;
  return {
    result: {
      situation:
        hours > BACKUP_LATE_HOURS ? 'backup_atrasado' : 'backup_em_dia',
      values: { quando: last },
    },
  };
}

function noSignal(latest: StoredMeasurement | null): SkillOutcome {
  return {
    result: latest
      ? {
          situation: 'servidor_sem_sinal',
          values: { quando: latest.measuredAt.toISOString() },
        }
      : { situation: 'servidor_sem_dados' },
  };
}

function isUp({ services }: Application): boolean {
  return services.every(
    ({ state }) => state === 'running' || state === 'starting',
  );
}

function downSince(
  name: string,
  history: readonly StoredMeasurement[],
): Date | null {
  const ups = history.map(({ measurement }) => {
    const found = measurement.applications.find((app) => app.name === name);
    return found !== undefined && isUp(found);
  });
  const lastUp = ups.lastIndexOf(true);
  return lastUp < 0 ? null : (history[lastUp + 1]?.measuredAt ?? null);
}

function share({
  usedBytes,
  totalBytes,
}: {
  usedBytes: number;
  totalBytes: number;
}): number {
  return totalBytes > 0 ? (usedBytes / totalBytes) * 100 : 0;
}
