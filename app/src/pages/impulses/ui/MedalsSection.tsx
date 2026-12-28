import { StyleSheet, View } from 'react-native';
import {
  medalsOf,
  useImpulseDays,
  useImpulseEntries,
} from '@/entities/impulse';
import { CheckIcon, Section, Text, useTheme } from '@/shared/ui';

export function MedalsSection() {
  const theme = useTheme();
  const medals = medalsOf(useImpulseEntries(), useImpulseDays());
  const earned = medals.filter((medal) => medal.earned).length;
  return (
    <Section title="Medalhas" count={`${earned} de ${medals.length}`}>
      {medals.map((medal) => (
        <View
          key={medal.id}
          accessible
          accessibilityLabel={`${medal.title}, ${medal.earned ? 'conquistada' : 'ainda não'}. ${medal.detail}`}
          style={styles.row}
        >
          <View
            style={[
              styles.mark,
              {
                backgroundColor: medal.earned
                  ? theme.foreground
                  : theme.subtleHover,
              },
            ]}
          >
            {medal.earned && <CheckIcon color={theme.background} size={18} />}
          </View>
          <View style={styles.text}>
            <Text medium tone={medal.earned ? 'foreground' : 'mutedForeground'}>
              {medal.title}
            </Text>
            <Text variant="small" tone="mutedForeground">
              {medal.detail}
            </Text>
          </View>
        </View>
      ))}
    </Section>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
  },
  mark: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1 },
});
