import { StyleSheet, View } from 'react-native';
import { describeServices, percentOf, type Server } from '@/entities/server';
import { formatAgo, formatPercent, useNow } from '@/shared/lib';
import { Card, Meter, Row, Text } from '@/shared/ui';

const CLOCK_MS = 5000;

export function ServerCard({ server }: { server: Server }) {
  const now = useNow(CLOCK_MS);
  const { fresh, measuredAt, measurement } = server;
  if (!measurement) {
    return (
      <Card>
        <Text tone="mutedForeground">Ainda não há medições.</Text>
      </Card>
    );
  }
  const { cpuPercent, memory, disk, applications, lastBackupAt } = measurement;
  return (
    <Card>
      {!fresh && measuredAt && (
        <Text medium>{`Dados de ${formatAgo(measuredAt, now)}`}</Text>
      )}
      <Usage label="Processador" percent={cpuPercent} />
      <Usage label="Memória" percent={percentOf(memory)} />
      <Usage label="Disco" percent={percentOf(disk)} />
      <Row label="Serviços">{describeServices(applications)}</Row>
      <Row label="Último backup">
        {lastBackupAt ? formatAgo(lastBackupAt, now) : 'nenhum concluído'}
      </Row>
    </Card>
  );
}

function Usage({ label, percent }: { label: string; percent: number }) {
  return (
    <View style={styles.usage}>
      <Row label={label}>{formatPercent(percent)}</Row>
      <Meter label={label} percent={percent} />
    </View>
  );
}

const styles = StyleSheet.create({ usage: { gap: 6 } });
