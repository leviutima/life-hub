import type { Command, Computer } from './computer';

export const COUNTDOWN_SECONDS = 30;
export const START_LIMIT_SECONDS = 180;
export const STOP_LIMIT_SECONDS = 90;
export const PROBLEM_VISIBLE_SECONDS = 120;

export type PowerStatus =
  | { kind: 'on' | 'off' }
  | { kind: 'sending'; action: Command['action']; commandId: string }
  | {
      kind: 'counting';
      action: Command['action'];
      commandId: string;
      secondsLeft: number;
    }
  | { kind: 'starting' | 'stopping' | 'restarting' };

export type PowerProblem =
  'refused' | 'no-answer' | 'did-not-start' | 'did-not-stop';

export function powerStatusOf(computer: Computer, now: number): PowerStatus {
  const { activeCommand, online } = computer;
  if (activeCommand) {
    const { id: commandId, action, status, deliveredAt } = activeCommand;
    if (action === 'WAKE' || status === 'PENDING' || !deliveredAt) {
      return { kind: 'sending', action, commandId };
    }
    const elapsed = secondsSince(deliveredAt, now);
    return {
      kind: 'counting',
      action,
      commandId,
      secondsLeft: Math.min(
        COUNTDOWN_SECONDS,
        Math.max(0, Math.ceil(COUNTDOWN_SECONDS - elapsed)),
      ),
    };
  }
  const last = computer.recentCommands[0];
  if (last?.status === 'DONE' && last.finishedAt) {
    const elapsed = secondsSince(last.finishedAt, now);
    if (last.action === 'WAKE' && !online && elapsed < START_LIMIT_SECONDS) {
      return { kind: 'starting' };
    }
    if (last.action === 'SHUTDOWN' && online && !bootedAfter(computer, last)) {
      return elapsed < STOP_LIMIT_SECONDS
        ? { kind: 'stopping' }
        : { kind: 'on' };
    }
    if (
      last.action === 'RESTART' &&
      !bootedAfter(computer, last) &&
      elapsed < START_LIMIT_SECONDS
    ) {
      return { kind: 'restarting' };
    }
  }
  return { kind: online ? 'on' : 'off' };
}

export function powerProblemOf(
  computer: Computer,
  now: number,
): PowerProblem | null {
  const last = computer.recentCommands[0];
  if (!last || computer.activeCommand) {
    return null;
  }
  const visible = (moment: string, limit: number) => {
    const elapsed = secondsSince(moment, now);
    return elapsed >= limit && elapsed < limit + PROBLEM_VISIBLE_SECONDS;
  };
  if (last.status === 'FAILED' && last.finishedAt) {
    return visible(last.finishedAt, 0) ? 'refused' : null;
  }
  if (last.status === 'EXPIRED') {
    return visible(last.deliveredAt ?? last.requestedAt, 0)
      ? 'no-answer'
      : null;
  }
  if (last.status !== 'DONE' || !last.finishedAt) {
    return null;
  }
  if (last.action === 'SHUTDOWN') {
    return computer.online &&
      !bootedAfter(computer, last) &&
      visible(last.finishedAt, STOP_LIMIT_SECONDS)
      ? 'did-not-stop'
      : null;
  }
  return !computer.online && visible(last.finishedAt, START_LIMIT_SECONDS)
    ? 'did-not-start'
    : null;
}

function bootedAfter({ bootedAt }: Computer, { requestedAt }: Command) {
  return bootedAt !== null && Date.parse(bootedAt) > Date.parse(requestedAt);
}

function secondsSince(moment: string, now: number): number {
  return (now - Date.parse(moment)) / 1000;
}
