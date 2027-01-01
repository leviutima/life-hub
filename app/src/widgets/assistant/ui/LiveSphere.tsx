import type { StyleProp, ViewStyle } from 'react-native';
import { useTalkLevel } from '@/features/talk';
import { useTheme } from '@/shared/ui';
import { Sphere, type SphereMode } from '../../../../modules/sphere';

interface Props {
  mode: SphereMode;
  tone: string;
  style?: StyleProp<ViewStyle>;
}

export function LiveSphere(props: Props) {
  const { foreground } = useTheme();
  const level = useTalkLevel();
  return <Sphere {...props} ink={foreground} level={level} />;
}
