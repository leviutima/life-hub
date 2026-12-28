import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { areaName } from '@/entities/area';
import { formatDay, type Day } from '@/shared/lib';
import { Checkbox, ErrorIcon, Text, useTheme } from '@/shared/ui';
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
  const theme = useTheme();
  const done = task.doneAt !== null;
  const day = task.day && formatDay(task.day, today);
  const late = !done && !showDay && task.day !== null && task.day < today;
  const details = [
    late && `Atrasada: ${[day, task.time].filter(Boolean).join(', ')}`,
    task.repeat && describeRepeat(task.repeat),
    areaName(task.area),
  ].filter(Boolean);
  return (
    <View style={styles.row}>
      <Checkbox
        label={task.title}
        checked={done}
        accent="task"
        onPress={() => toggleTask(task)}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Abre a tarefa"
        onPress={() =>
          router.push({ pathname: '/task/[id]', params: { id: task.id } })
        }
        style={styles.open}
      >
        <View style={styles.text}>
          <Text
            tone={done ? 'mutedForeground' : 'foreground'}
            numberOfLines={2}
            style={done && styles.done}
          >
            {task.title}
          </Text>
          {details.length > 0 && (
            <View style={styles.details}>
              {late && <ErrorIcon color={theme.foreground} size={14} />}
              <Text
                variant="small"
                medium={late}
                tone={late ? 'foreground' : 'mutedForeground'}
                style={styles.shrink}
              >
                {details.join(' · ')}
              </Text>
            </View>
          )}
        </View>
        {!late && (
          <View style={styles.moment}>
            {showDay && day && (
              <Text variant="small" medium>
                {day}
              </Text>
            )}
            {task.time && (
              <Text
                variant="small"
                medium={!showDay}
                tone={showDay ? 'mutedForeground' : 'foreground'}
              >
                {task.time}
              </Text>
            )}
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', marginLeft: -12 },
  open: {
    flex: 1,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  text: { flex: 1 },
  details: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  shrink: { flexShrink: 1 },
  moment: { alignItems: 'flex-end' },
  done: { textDecorationLine: 'line-through' },
});
