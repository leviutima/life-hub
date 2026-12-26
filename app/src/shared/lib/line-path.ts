export interface LinePoint {
  at: number;
  value: number;
}

export interface LineArea {
  width: number;
  height: number;
  from: number;
  to: number;
  max: number;
  maxGapMs: number;
}

export interface PlacedPoint extends LinePoint {
  x: number;
  y: number;
}

export function placePoints(
  points: LinePoint[],
  { width, height, from, to, max }: LineArea,
): PlacedPoint[] {
  return points
    .filter(({ at }) => at >= from && at <= to)
    .map((point) => ({
      ...point,
      x: ((point.at - from) / (to - from)) * width,
      y: height - (Math.min(max, Math.max(0, point.value)) / max) * height,
    }));
}

export function linePath(points: PlacedPoint[], maxGapMs: number): string {
  return points
    .map(({ at, x, y }, index) => {
      const before = points[index - 1];
      const move = !before || at - before.at > maxGapMs;
      return `${move ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join('');
}

export function nearestPoint(
  points: PlacedPoint[],
  x: number,
): PlacedPoint | null {
  return points.reduce<PlacedPoint | null>(
    (best, point) =>
      best && Math.abs(best.x - x) <= Math.abs(point.x - x) ? best : point,
    null,
  );
}
