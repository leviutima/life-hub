import { useIsFocused } from 'expo-router';
import {
  useServer,
  useServerHistory,
  type History,
  type Measurement,
} from '@/entities/server';
import {
  formatAgo,
  formatBytes,
  formatDuration,
  formatNumber,
  formatPercent,
  useNow,
} from '@/shared/lib';
import {
  Alert,
  Card,
  ConnectionAlert,
  Meter,
  Row,
  Screen,
  Text,
} from '@/shared/ui';
import { ApplicationCard } from './ApplicationCard';
import { UsageCard } from './UsageCard';

const CLOCK_MS = 5000;

export function ServerPage() {
  const visible = useIsFocused();
  const now = useNow(CLOCK_MS);
  const { data, error } = useServer(visible);
  const { data: history = [] } = useServerHistory(visible);
  const measurement = data?.measurement;
  return (
    <Screen
      back
      title="Servidor"
      subtitle={measurement?.hostname}
      loading={!data && !error}
    >
      {error && <ConnectionAlert error={error} />}
      {!error && data && !data.fresh && (
        <Alert
          tone="error"
          title={
            data.measuredAt
              ? `Dados de ${formatAgo(data.measuredAt, now)}`
              : 'Ainda não há medições'
          }
        >
          O programa que mede o servidor não está enviando dados.
        </Alert>
      )}
      {measurement && (
        <ServerDetails measurement={measurement} history={history} now={now} />
      )}
    </Screen>
  );
}

function ServerDetails({
  measurement,
  history,
  now,
}: {
  measurement: Measurement;
  history: History;
  now: number;
}) {
  const { cpuPercent, memory, disk, network, battery, temperatureCelsius } =
    measurement;
  const memoryPercent = percentOf(memory);
  const diskPercent = percentOf(disk);
  return (
    <>
      <UsageCard
        title="Processador"
        percent={cpuPercent}
        points={history.map((point) => ({
          at: Date.parse(point.at),
          value: point.cpuPercent,
        }))}
        now={now}
      />
      <UsageCard
        title="Memória"
        detail={`${formatBytes(memory.usedBytes)} de ${formatBytes(memory.totalBytes)}`}
        percent={memoryPercent}
        points={history.map((point) => ({
          at: Date.parse(point.at),
          value: point.memoryPercent,
        }))}
        now={now}
      />
      <Card>
        <Row label="Disco">
          {`${formatBytes(disk.usedBytes)} de ${formatBytes(disk.totalBytes)}`}
        </Row>
        <Meter label="Disco usado" percent={diskPercent} />
      </Card>
      {measurement.applications.map((application) => (
        <ApplicationCard key={application.name} application={application} />
      ))}
      <Card>
        <Text variant="heading" accessibilityRole="header">
          Máquina
        </Text>
        {temperatureCelsius !== null && (
          <Row label="Temperatura">
            {`${formatNumber(temperatureCelsius)} °C`}
          </Row>
        )}
        {battery && (
          <Row label="Energia">
            {battery.charging
              ? `Na tomada, bateria em ${formatPercent(battery.percent)}`
              : `Só na bateria, ${formatPercent(battery.percent)}`}
          </Row>
        )}
        <Row label="Rede">
          {`↓ ${formatBytes(network.receivedPerSecond)}/s  ↑ ${formatBytes(network.sentPerSecond)}/s`}
        </Row>
        <Row label="Ligado há">{formatDuration(measurement.uptimeSeconds)}</Row>
        <Row label="Último backup">
          {measurement.lastBackupAt
            ? formatAgo(measurement.lastBackupAt, now)
            : 'nenhum concluído'}
        </Row>
      </Card>
    </>
  );
}

function percentOf(usage: { usedBytes: number; totalBytes: number }): number {
  return usage.totalBytes === 0
    ? 0
    : (usage.usedBytes / usage.totalBytes) * 100;
}
