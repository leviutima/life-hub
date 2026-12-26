import { describe, expect, it } from 'vitest';
import type { Command, Computer } from './computer';
import { powerProblemOf, powerStatusOf } from './power-status';

const now = Date.parse('2026-01-01T12:00:00.000Z');
const ago = (seconds: number) => new Date(now - seconds * 1000).toISOString();

const command = (changes: Partial<Command>): Command => ({
  id: 'c1',
  action: 'SHUTDOWN',
  status: 'DONE',
  requestedAt: ago(300),
  deliveredAt: null,
  finishedAt: null,
  ...changes,
});

const computer = (online: boolean, last?: Command): Computer => ({
  online,
  name: 'PC',
  lastSeenAt: ago(online ? 1 : 600),
  bootedAt: ago(9000),
  activeCommand:
    last && ['PENDING', 'DELIVERED'].includes(last.status) ? last : null,
  recentCommands: last ? [last] : [],
});

describe('powerStatusOf', () => {
  it('is on or off when nothing was asked', () => {
    expect(powerStatusOf(computer(true), now)).toEqual({ kind: 'on' });
    expect(powerStatusOf(computer(false), now)).toEqual({ kind: 'off' });
  });

  it('counts down from the moment the computer received it', () => {
    const at = (seconds: number) =>
      powerStatusOf(
        computer(
          true,
          command({ status: 'DELIVERED', deliveredAt: ago(seconds) }),
        ),
        now,
      );
    expect(at(10)).toMatchObject({ kind: 'counting', secondsLeft: 20 });
    expect(at(-5)).toMatchObject({ secondsLeft: 30 });
    expect(at(40)).toMatchObject({ secondsLeft: 0 });
  });

  it('waits for the one who runs it', () => {
    const pending = command({ status: 'PENDING' });
    expect(powerStatusOf(computer(true, pending), now).kind).toBe('sending');
    const wake = command({
      action: 'WAKE',
      status: 'DELIVERED',
      deliveredAt: ago(1),
    });
    expect(powerStatusOf(computer(false, wake), now).kind).toBe('sending');
  });

  it.each([
    ['WAKE', false, 60, 'starting'],
    ['WAKE', false, 200, 'off'],
    ['WAKE', true, 60, 'on'],
    ['SHUTDOWN', true, 10, 'stopping'],
    ['SHUTDOWN', false, 20, 'off'],
    ['SHUTDOWN', true, 100, 'on'],
    ['RESTART', true, 5, 'restarting'],
    ['RESTART', false, 60, 'restarting'],
    ['RESTART', false, 200, 'off'],
  ] as const)(
    'after %s, online %s and %i s later, is %s',
    (action, online, seconds, kind) => {
      const last = command({ action, finishedAt: ago(seconds) });
      expect(powerStatusOf(computer(online, last), now).kind).toBe(kind);
    },
  );

  it('knows the computer already came back', () => {
    for (const action of ['RESTART', 'SHUTDOWN'] as const) {
      const last = command({ action, finishedAt: ago(60) });
      const back = { ...computer(true, last), bootedAt: ago(20) };
      expect(powerStatusOf(back, now).kind).toBe('on');
    }
  });
});

describe('powerProblemOf', () => {
  it.each([
    [{ status: 'FAILED', finishedAt: ago(5) }, true, 'refused'],
    [{ status: 'EXPIRED', requestedAt: ago(61) }, true, 'no-answer'],
    [{ action: 'WAKE', finishedAt: ago(190) }, false, 'did-not-start'],
    [{ action: 'SHUTDOWN', finishedAt: ago(95) }, true, 'did-not-stop'],
    [{ action: 'SHUTDOWN', finishedAt: ago(20) }, false, null],
    [{ action: 'WAKE', finishedAt: ago(60) }, false, null],
    [{ status: 'CANCELED', finishedAt: ago(5) }, true, null],
    [{ status: 'FAILED', finishedAt: ago(500) }, true, null],
  ] as const)('of %o, online %s, is %s', (changes, online, problem) => {
    expect(powerProblemOf(computer(online, command(changes)), now)).toBe(
      problem,
    );
  });

  it('says nothing when nothing was asked', () => {
    expect(powerProblemOf(computer(false), now)).toBeNull();
  });
});
