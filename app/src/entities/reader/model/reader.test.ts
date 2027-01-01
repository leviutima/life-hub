import { expect, it } from 'vitest';
import { addressIn } from './reader';

it('understands the address shown by the reader', () => {
  for (const text of [
    '192.168.0.50',
    ' http://192.168.0.50/ ',
    '192,168,0,50',
  ]) {
    expect(addressIn(text)).toBe('192.168.0.50');
  }
  for (const text of ['', '192.168.0', '192.168.0.999', '8.8.8.8', 'x4']) {
    expect(addressIn(text)).toBeNull();
  }
});
