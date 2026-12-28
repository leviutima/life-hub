import { ComputerPresence } from '../../computer/domain/entities/computer-presence.entity.js';
import { computerChange, type ComputerWatch } from './computer-watch.js';

const start = Date.UTC(2026, 11, 28, 12);
const at = (seconds: number) => new Date(start + seconds * 1000);
const presence = (lastSeen: number, booted: number) =>
  new ComputerPresence({
    name: 'pc',
    lastSeenAt: at(lastSeen),
    bootedAt: at(booted),
  });
const watch = (on: boolean, booted: number): ComputerWatch => ({
  on,
  bootedAt: at(booted).getTime(),
});

describe('computerChange', () => {
  it('tells when the computer turned on, at the moment it started', () => {
    const change = computerChange(watch(false, -9000), presence(0, -30), at(2));
    expect(change?.event).toMatchObject({ type: 'computer.on', at: at(-30) });
    expect(change?.watch).toEqual(watch(true, -30));
  });

  it('tells when it turned off, at the moment it was last seen', () => {
    const change = computerChange(watch(true, -900), presence(0, -900), at(61));
    expect(change?.event).toMatchObject({ type: 'computer.off', at: at(0) });
  });

  it('says nothing while nothing changes', () => {
    expect(
      computerChange(watch(true, -900), presence(0, -899), at(30)),
    ).toBeNull();
    expect(
      computerChange(watch(false, -900), presence(0, -900), at(9000)),
    ).toBeNull();
  });

  it('notices a restart that happened between two looks', () => {
    const change = computerChange(watch(true, -9000), presence(0, -40), at(5));
    expect(change?.event).toMatchObject({ type: 'computer.on', at: at(-40) });
  });

  it('notices the computer waking up without starting again', () => {
    const change = computerChange(
      watch(false, -9000),
      presence(0, -9000),
      at(5),
    );
    expect(change?.event).toMatchObject({ type: 'computer.on', at: at(0) });
  });
});
