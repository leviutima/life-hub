import Svg, { Circle } from 'react-native-svg';

const DOTS = 70;
const GOLDEN_ANGLE = 2.39996;
const RADIUS = 40;

const points = Array.from({ length: DOTS }, (_, index) => {
  const y = 1 - (2 * (index + 0.5)) / DOTS;
  const across = Math.sqrt(1 - y * y);
  const angle = index * GOLDEN_ANGLE;
  const depth = (Math.sin(angle) * across + 1) / 2;
  return {
    x: 50 + Math.cos(angle) * across * RADIUS,
    y: 50 + y * RADIUS,
    depth,
  };
});

export function DotSphere({ color, size }: { color: string; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {points.map(({ x, y, depth }, index) => (
        <Circle
          key={index}
          cx={x}
          cy={y}
          r={1.4 + depth * 1.6}
          fill={color}
          opacity={0.25 + depth * 0.75}
        />
      ))}
    </Svg>
  );
}
