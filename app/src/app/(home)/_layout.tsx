import { Tabs } from 'expo-router';
import { AccountIcon, ComputerIcon, ServerIcon, useTheme } from '@/shared/ui';

export default function HomeLayout() {
  const theme = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.foreground,
        tabBarInactiveTintColor: theme.mutedForeground,
        tabBarLabelStyle: { fontFamily: 'Inter', fontWeight: '500' },
        tabBarStyle: {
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
          title: 'Computador',
          tabBarIcon: ({ color }) => <ComputerIcon color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="server"
        options={{
          title: 'Servidor',
          tabBarIcon: ({ color }) => <ServerIcon color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'Conta',
          tabBarIcon: ({ color }) => <AccountIcon color={String(color)} />,
        }}
      />
    </Tabs>
  );
}
