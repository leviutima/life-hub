import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Card } from './Card';
import { Text } from './Text';

interface Props {
  open: boolean;
  title: string;
  description: string;
  onClose: () => void;
  children: ReactNode;
}

export function Dialog({ open, title, description, onClose, children }: Props) {
  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.center}>
        <Pressable
          accessibilityLabel="Fechar"
          style={styles.backdrop}
          onPress={onClose}
        />
        <Card accessibilityViewIsModal style={styles.card}>
          <Text variant="heading" accessibilityRole="header">
            {title}
          </Text>
          <Text tone="mutedForeground">{description}</Text>
          <View style={styles.actions}>{children}</View>
        </Card>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', padding: 24 },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  card: { width: '100%', maxWidth: 420, alignSelf: 'center' },
  actions: { gap: 8, marginTop: 4 },
});
