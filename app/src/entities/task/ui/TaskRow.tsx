import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { areaName } from '@/entities/area';
import { formatDay, type Day } from '@/shared/lib';
import { Checkbox, Text } from '@/shared/ui';
import { toggleTask } from '../api/tasks';
import { describeRepeat } from '../model/repeat';
import type { Task } from '../model/task';

interface Props {
  task: Task;
  today: Day;
  showDay?: boolean;
}

export function TaskRow({ task, today, showDay = false }: Props) {
  const router = useRouter();
  const done = task.doneAt !== null;
  const details = [
    showDay && task.day && formatDay(task.day, today),
    task.time,
    task.repeat && describeRepeat(task.repeat),
    areaName(task.area),
  ].filter(Boolean);
  return (
    <View style={styles.row}>
      <Checkbox
        label={task.title}
        checked={done}
        onPress={() => toggleTask(task)}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Abre a tarefa"
        onPress={() =>
          router.push({ pathname: '/task/[id]', params: { id: task.id } })
        }
        style={styles.text}
      >
        <Text
          tone={done ? 'mutedForeground' : 'foreground'}
          numberOfLines={2}
          style={done && styles.done}
        >
          {task.title}
        </Text>
        {details.length > 0 && (
          <Text variant="small" tone="mutedForeground">
            {details.join(' · ')}
          </Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', marginLeft: -12 },
  text: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
    paddingVertical: 6,
  },
  done: { textDecorationLine: 'line-through' },
});
