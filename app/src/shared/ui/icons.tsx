import type { ReactNode } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export interface IconProps {
  color: string;
  size?: number;
}

function Icon({
  color,
  size = 20,
  children,
}: IconProps & { children: ReactNode }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke={color}
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </Svg>
  );
}

export function ErrorIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Circle cx={8} cy={8} r={6.25} />
      <Path d="M8 4.75v3.75M8 11.25v.01" />
    </Icon>
  );
}

export function PowerIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M8 1.75v5.5M4.4 4a5.5 5.5 0 1 0 7.2 0" />
    </Icon>
  );
}

export function ComputerIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Rect x={1.75} y={2.5} width={12.5} height={8.5} rx={1.25} />
      <Path d="M8 11v2.5M5.25 13.5h5.5" />
    </Icon>
  );
}

export function ServerIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Rect x={2} y={2.25} width={12} height={5} rx={1.25} />
      <Rect x={2} y={8.75} width={12} height={5} rx={1.25} />
      <Path d="M4.75 4.75v.01M4.75 11.25v.01" />
    </Icon>
  );
}

export function AccountIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Circle cx={8} cy={5.25} r={2.75} />
      <Path d="M2.75 13.75a5.25 5.25 0 0 1 10.5 0" />
    </Icon>
  );
}

export function EyeIcon({ off, ...props }: IconProps & { off?: boolean }) {
  return (
    <Icon {...props}>
      <Path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z" />
      <Circle cx={8} cy={8} r={2} />
      {off && <Path d="M2.5 13.5l11-11" />}
    </Icon>
  );
}
