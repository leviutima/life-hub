import { useColorScheme } from 'react-native';

export type Accent = 'task' | 'habit' | 'goal' | 'impulse' | 'book';

export interface Theme {
  background: string;
  card: string;
  foreground: string;
  mutedForeground: string;
  disabled: string;
  border: string;
  subtle: string;
  subtleHover: string;
  recording: string;
  shadow?: string;
  accents: Record<Accent, { strong: string; soft: string }>;
}

const light: Theme = {
  background: '#f1f0ec',
  card: '#ffffff',
  foreground: '#37352f',
  mutedForeground: '#6b6a65',
  disabled: '#a6a5a1',
  border: '#dfdedb',
  subtle: '#f7f6f3',
  subtleHover: '#efeeeb',
  recording: '#c9372c',
  shadow: '0 1px 2px rgba(55, 53, 47, 0.06), 0 6px 16px rgba(55, 53, 47, 0.07)',
  accents: {
    task: { strong: '#1f5fbf', soft: '#e3edfb' },
    habit: { strong: '#1c7a4f', soft: '#def3e8' },
    goal: { strong: '#a15400', soft: '#fcebd3' },
    impulse: { strong: '#7a3fb5', soft: '#f0e5fa' },
    book: { strong: '#a33b52', soft: '#fbe4e9' },
  },
};

const dark: Theme = {
  background: '#141414',
  card: '#252525',
  foreground: '#d4d4d4',
  mutedForeground: '#9b9b9b',
  disabled: '#6b6b6b',
  border: '#3d3d3d',
  subtle: '#2b2b2b',
  subtleHover: '#333333',
  recording: '#f2665f',
  accents: {
    task: { strong: '#86b3f5', soft: '#26364f' },
    habit: { strong: '#74cc9f', soft: '#1f3d2f' },
    goal: { strong: '#eeaa5c', soft: '#45331d' },
    impulse: { strong: '#c49df0', soft: '#3a2a4f' },
    book: { strong: '#f09bae', soft: '#4a2630' },
  },
};

export const radius = { sm: 6, md: 12, lg: 18 };

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

const SERVICES: Record<string, Accent> = {
  'life-hub': 'task',
  gatehouse: 'goal',
};

export function toneOf(theme: Theme, service: string | undefined): string {
  return service
    ? theme.accents[SERVICES[service] ?? 'habit'].strong
    : theme.foreground;
}
