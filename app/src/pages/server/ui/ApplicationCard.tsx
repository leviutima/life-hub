import { StyleSheet, View } from 'react-native';
import type { Application, Service } from '@/entities/server';
import { formatBytes } from '@/shared/lib';
import { Badge, Card, Row, Text } from '@/shared/ui';

const states: Record<Service['state'], string> = {
  running: 'No ar',
  starting: 'Iniciando',
  unhealthy: 'Com problema',
  stopped: 'Parado',
};

export function ApplicationCard({ application }: { application: Application }) {
  const { name, version, services } = application;
  return (
    <Card>
      <View style={styles.header}>
        <Text variant="heading" accessibilityRole="header">
          {name}
        </Text>
        {version && (
          <Text variant="small" tone="mutedForeground">
            {version}
          </Text>
        )}
      </View>
      {services.map((service, index) => (
        <Row key={`${service.name}-${index}`} label={service.name}>
          <View style={styles.state}>
            {service.memoryBytes !== null && (
              <Text variant="small" tone="mutedForeground">
                {formatBytes(service.memoryBytes)}
              </Text>
            )}
            <Badge variant={service.state === 'running' ? 'outline' : 'solid'}>
              {states[service.state]}
            </Badge>
          </View>
        </Row>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
  },
  state: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
