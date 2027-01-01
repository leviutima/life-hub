import { requireNativeView } from 'expo';
import type { ViewProps } from 'react-native';

export type SphereMode = 'idle' | 'listen' | 'think' | 'speak' | 'wait';

export interface SphereProps extends ViewProps {
  mode: SphereMode;
  ink: string;
  tone: string;
  level: number;
}

export const Sphere = requireNativeView<SphereProps>('Sphere');
