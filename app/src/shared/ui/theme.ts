import { useColorScheme } from 'react-native';

export interface Theme {
  background: string;
  foreground: string;
  mutedForeground: string;
  disabled: string;
  border: string;
  subtle: string;
  subtleHover: string;
}

const light: Theme = {
  background: '#ffffff',
  foreground: '#37352f',
  mutedForeground: '#6f6e69',
  disabled: '#a6a5a1',
  border: '#dfdedb',
  subtle: '#f7f6f3',
  subtleHover: '#efeeeb',
};

const dark: Theme = {
  background: '#191919',
  foreground: '#d4d4d4',
  mutedForeground: '#9b9b9b',
  disabled: '#6b6b6b',
  border: '#373737',
  subtle: '#252525',
  subtleHover: '#2f2f2f',
};

export const radius = { sm: 6, md: 8 };

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
