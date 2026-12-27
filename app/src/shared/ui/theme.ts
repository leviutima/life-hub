import { useColorScheme } from 'react-native';

export interface Theme {
  background: string;
  card: string;
  foreground: string;
  mutedForeground: string;
  disabled: string;
  border: string;
  subtle: string;
  subtleHover: string;
  shadow?: string;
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
  shadow: '0 1px 2px rgba(55, 53, 47, 0.06), 0 6px 16px rgba(55, 53, 47, 0.07)',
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
};

export const radius = { sm: 6, md: 12, lg: 18 };

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
