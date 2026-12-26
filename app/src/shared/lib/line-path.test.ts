import { expect, it } from 'vitest';
import { linePath, nearestPoint, placePoints } from './line-path';

const area = {
  width: 100,
  height: 50,
  from: 0,
  to: 100,
  max: 100,
  maxGapMs: 20,
};

it('places by time and keeps values inside the area', () => {
  const points = placePoints(
    [
      { at: -10, value: 1 },
      { at: 0, value: 0 },
      { at: 50, value: 50 },
      { at: 100, value: 140 },
    ],
    area,
  );
  expect(points.map(({ x, y }) => [x, y])).toEqual([
    [0, 50],
    [50, 25],
    [100, 0],
  ]);
});

it('breaks the line where measurements are missing', () => {
  const points = placePoints(
    [0, 10, 60, 70].map((at) => ({ at, value: 100 })),
    area,
  );
  expect(linePath(points, area.maxGapMs)).toBe(
    'M0.0 0.0L10.0 0.0M60.0 0.0L70.0 0.0',
  );
  expect(linePath([], 1)).toBe('');
});

it('finds the point under the finger', () => {
  const points = placePoints(
    [0, 40, 80].map((at) => ({ at, value: at })),
    area,
  );
  expect(nearestPoint(points, 55)?.at).toBe(40);
  expect(nearestPoint([], 5)).toBeNull();
});
