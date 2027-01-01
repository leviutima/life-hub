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

export function TodayIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Circle cx={8} cy={8} r={2.75} />
      <Path d="M8 1.5v1.25M8 13.25v1.25M1.5 8h1.25M13.25 8h1.25M3.4 3.4l.9.9M11.7 11.7l.9.9M3.4 12.6l.9-.9M11.7 4.3l.9-.9" />
    </Icon>
  );
}

export function TasksIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Rect x={2} y={2} width={12} height={12} rx={2} />
      <Path d="M5.25 8.25l2 2 3.75-4.25" />
    </Icon>
  );
}

export function GoalIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M3.5 14.25V2.25M3.5 2.75h8.75l-2 3 2 3H3.5" />
    </Icon>
  );
}

export function HabitIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M13.5 6.5A5.75 5.75 0 0 0 3.25 4.75M2.5 9.5a5.75 5.75 0 0 0 10.25 1.75M3 2v3h3M13 14v-3h-3" />
    </Icon>
  );
}

export function ImpulseIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M8 1.75l5.25 2v4c0 3.1-2.1 5.4-5.25 6.5-3.15-1.1-5.25-3.4-5.25-6.5v-4z" />
      <Path d="M5.75 8l1.6 1.6 2.9-3.2" />
    </Icon>
  );
}

export function HouseIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M2 7.5l6-5 6 5M3.75 6.25v7.25h8.5V6.25M6.5 13.5V9.75h3v3.75" />
    </Icon>
  );
}

export function BookIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M8 4C6.75 3 4.75 2.5 2 2.5v10c2.75 0 4.75.5 6 1.5 1.25-1 3.25-1.5 6-1.5v-10c-2.75 0-4.75.5-6 1.5zM8 4v10" />
    </Icon>
  );
}

export function ReaderIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Rect x={3} y={1.75} width={10} height={12.5} rx={1.5} />
      <Path d="M5.5 4.75h5M5.5 7.25h5M5.5 9.75h3" />
    </Icon>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M8 2.75v10.5M2.75 8h10.5" />
    </Icon>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M3.5 8.5l3 3 6-7" />
    </Icon>
  );
}

export function SendIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M8 13V3M3.75 7.25L8 3l4.25 4.25" />
    </Icon>
  );
}

export function MicIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M8 1.75a2 2 0 0 1 2 2V8a2 2 0 0 1-4 0V3.75a2 2 0 0 1 2-2z" />
      <Path d="M3.5 7.5V8a4.5 4.5 0 0 0 9 0v-.5M8 12.5v1.75" />
    </Icon>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M4 4l8 8M12 4l-8 8" />
    </Icon>
  );
}

export function BackIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M9.75 3.25L5 8l4.75 4.75" />
    </Icon>
  );
}

export function ForwardIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M6.25 3.25L11 8l-4.75 4.75" />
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
