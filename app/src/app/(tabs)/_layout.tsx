import { Tabs, useSegments } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { QuickAdd } from '@/features/quick-add';
import { useReminderTaps } from '@/features/reminders';
import {
  GoalIcon,
  MoreIcon,
  TasksIcon,
  TodayIcon,
  useTheme,
} from '@/shared/ui';

const TAB_BAR_HEIGHT = 56;

export default function TabsLayout() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const tab = useSegments().at(1);
  useReminderTaps();
  return (
    <View style={styles.page}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarHideOnKeyboard: true,
          tabBarActiveTintColor: theme.foreground,
          tabBarInactiveTintColor: theme.mutedForeground,
          tabBarLabelStyle: { fontFamily: 'Inter', fontWeight: '500' },
          tabBarStyle: {
            height: TAB_BAR_HEIGHT + insets.bottom,
            backgroundColor: theme.background,
            borderTopColor: theme.border,
            elevation: 0,
          },
          sceneStyle: { backgroundColor: theme.background },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Hoje',
            tabBarIcon: ({ color }) => <TodayIcon color={String(color)} />,
          }}
        />
        <Tabs.Screen
          name="tasks"
          options={{
            title: 'Tarefas',
            tabBarIcon: ({ color }) => <TasksIcon color={String(color)} />,
          }}
        />
        <Tabs.Screen
          name="goals"
          options={{
            title: 'Metas',
            tabBarIcon: ({ color }) => <GoalIcon color={String(color)} />,
          }}
        />
        <Tabs.Screen
          name="more"
          options={{
            title: 'Mais',
            tabBarIcon: ({ color }) => <MoreIcon color={String(color)} />,
          }}
        />
      </Tabs>
      {tab !== 'more' && (
        <QuickAdd
          key={tab ?? 'today'}
          initialKind={tab === 'goals' ? 'goal' : 'task'}
          forToday={tab === undefined}
          bottom={TAB_BAR_HEIGHT + insets.bottom + 20}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ page: { flex: 1 } });
