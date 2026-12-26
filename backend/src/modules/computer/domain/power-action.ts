export const PowerAction = {
  WAKE: 'WAKE',
  SHUTDOWN: 'SHUTDOWN',
  RESTART: 'RESTART',
} as const;

export type PowerAction = (typeof PowerAction)[keyof typeof PowerAction];

export type PowerAgent = 'pc' | 'server';

export function actionsOf(agent: PowerAgent): PowerAction[] {
  return agent === 'server'
    ? [PowerAction.WAKE]
    : [PowerAction.SHUTDOWN, PowerAction.RESTART];
}
