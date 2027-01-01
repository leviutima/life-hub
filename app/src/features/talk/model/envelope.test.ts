import { expect, it } from 'vitest';
import { envelopeOf } from './envelope';

function wav(samples: number[], rate = 1000): Uint8Array {
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const write = (at: number, text: string) =>
    [...text].forEach((letter, index) =>
      view.setUint8(at + index, letter.charCodeAt(0)),
    );
  write(0, 'RIFF');
  write(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint32(24, rate, true);
  write(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((value, index) => view.setInt16(44 + index * 2, value, true));
  return new Uint8Array(view.buffer);
}

it('follows the volume of the speech', () => {
  const quietThenLoud = [
    ...Array.from({ length: 50 }, () => 0),
    ...Array.from({ length: 50 }, () => 16384),
  ];
  const level = envelopeOf(wav(quietThenLoud));
  expect(level(0.01)).toBe(0);
  expect(level(0.06)).toBe(1);
  expect(level(5)).toBe(0);
});

it('stays still when the file is not what it expects', () => {
  expect(envelopeOf(new Uint8Array())(0)).toBe(0);
  expect(envelopeOf(new Uint8Array(60))(0)).toBe(0);
});
