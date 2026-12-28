import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReminderTaps } from '@/features/reminders';
import { AccountIcon, HouseIcon, TodayIcon, useTheme } from '@/shared/ui';

const TAB_BAR_HEIGHT = 56;

export default function TabsLayout() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  useReminderTaps();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: theme.foreground,
        tabBarInactiveTintColor: theme.mutedForeground,
        tabBarLabelStyle: { fontFamily: 'Inter', fontWeight: '500' },
        tabBarStyle: {
          height: TAB_BAR_HEIGHT + insets.bottom,
          backgroundColor: theme.card,
          borderTopColor: theme.border,
          elevation: 0,
        },
        sceneStyle: { backgroundColor: theme.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          tabBarIcon: ({ color }) => <TodayIcon color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="house"
        options={{
          title: 'Casa',
          tabBarIcon: ({ color }) => <HouseIcon color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color }) => <AccountIcon color={String(color)} />,
        }}
      />
    </Tabs>
  );
}
