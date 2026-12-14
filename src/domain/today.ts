import type { Duration, Experiment, LabState } from '../types';
import { localDateKey } from './format';
import { drawExperiment, findExperiment } from './experiments';

export function currentToday(state: LabState, now = new Date()): { exp: Experiment; replay: boolean } | null {
  const pick = state.todayPick;
  if (!pick || pick.date !== localDateKey(now)) return null;
  const exp = findExperiment(state, pick.experimentId);
  if (!exp) return null;
  return { exp, replay: pick.replay };
}

export function assignToday(
  state: LabState,
  options: { excludeId?: string; duration?: Duration | 'all'; now?: Date; random?: () => number } = {},
): { exp: Experiment; replay: boolean } | null {
  const drawn = drawExperiment(state, options);
  if (!drawn) {
    state.todayPick = null;
    return null;
  }
  state.todayPick = {
    date: localDateKey(options.now),
    experimentId: drawn.exp.id,
    replay: drawn.replay,
  };
  return drawn;
}

export function pinToday(
  state: LabState,
  experimentId: string,
  now = new Date(),
): { exp: Experiment; replay: boolean } | null {
  const exp = findExperiment(state, experimentId);
  if (!exp) return null;
  const replay = Boolean(state.logs[exp.id]);
  state.todayPick = {
    date: localDateKey(now),
    experimentId: exp.id,
    replay,
  };
  return { exp, replay };
}
