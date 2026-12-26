import { View } from 'react-native';
import type { Command } from '@/entities/computer';
import { formatAgo } from '@/shared/lib';
import { Badge, Card, Row, Text } from '@/shared/ui';

const VISIBLE_COMMANDS = 5;

const actions: Record<Command['action'], string> = {
  WAKE: 'Ligar',
  SHUTDOWN: 'Desligar',
  RESTART: 'Reiniciar',
};

const results: Record<Command['status'], string> = {
  PENDING: 'Enviado',
  DELIVERED: 'Em andamento',
  DONE: 'Feito',
  FAILED: 'Falhou',
  CANCELED: 'Cancelado',
  EXPIRED: 'Venceu',
};

export function RecentCommands({
  commands,
  now,
}: {
  commands: Command[];
  now: number;
}) {
  if (commands.length === 0) {
    return null;
  }
  return (
    <Card>
      <Text variant="heading" accessibilityRole="header">
        Últimos pedidos
      </Text>
      {commands
        .slice(0, VISIBLE_COMMANDS)
        .map(({ id, action, status, requestedAt }) => (
          <Row key={id} label={formatAgo(requestedAt, now)}>
            <View
              style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
            >
              <Text>{actions[action]}</Text>
              <Badge variant={status === 'DONE' ? 'solid' : 'outline'}>
                {results[status]}
              </Badge>
            </View>
          </Row>
        ))}
    </Card>
  );
}
