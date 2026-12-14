import { CURATED_EXPERIMENTS, DURATION_OPTIONS, MOOD_STAMPS } from '../data/experiments';
import type { Duration, LabState, LabStats, MoodId } from '../types';
import { allExperiments, DURATION_MINUTES } from './experiments';
import { currentStreak, localDateKey, longestStreak, pad } from './format';

export interface ActivitySummary {
  year: number;
  month: number;
  monthCount: number;
  streak: number;
  longestStreak: number;
  weekCount: number;
  monthlyCounts: number[];
}

export function yearlyMonthlyCounts(state: LabState, year: number): number[] {
  const yearPrefix = `${year}-`;
  const monthlyCounts = Array.from({ length: 12 }, () => 0);
  for (const exp of allExperiments(state)) {
    const log = state.logs[exp.id];
    if (!log) continue;
    const timestamp = Date.parse(log.completedAt);
    if (Number.isNaN(timestamp)) continue;
    const date = new Date(timestamp);
    if (localDateKey(date).startsWith(yearPrefix)) monthlyCounts[date.getMonth()] += 1;
  }
  return monthlyCounts;
}

export function computeDurationBreakdown(state: LabState): Array<{ duration: Duration; done: number; total: number }> {
  const experiments = allExperiments(state);
  return DURATION_OPTIONS.map((duration) => {
    const matching = experiments.filter((exp) => exp.duration === duration);
    const done = matching.filter((exp) => state.logs[exp.id]).length;
    return { duration, done, total: matching.length };
  });
}

export function computeActivitySummary(state: LabState, now = new Date()): ActivitySummary {
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const yearPrefix = `${year}-`;
  const monthPrefix = `${year}-${pad(month)}-`;
  const weekAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const dayKeys = new Set<string>();
  const monthlyCounts = Array.from({ length: 12 }, () => 0);
  let monthCount = 0;
  let weekCount = 0;

  for (const exp of allExperiments(state)) {
    const log = state.logs[exp.id];
    if (!log) continue;
    const timestamp = Date.parse(log.completedAt);
    if (Number.isNaN(timestamp)) continue;
    const date = new Date(timestamp);
    const key = localDateKey(date);
    dayKeys.add(key);
    if (key.startsWith(yearPrefix)) monthlyCounts[date.getMonth()] += 1;
    if (key.startsWith(monthPrefix)) monthCount += 1;
    if (timestamp >= weekAgo) weekCount += 1;
  }

  return {
    year,
    month,
    monthCount,
    streak: currentStreak(dayKeys, now),
    longestStreak: longestStreak(dayKeys),
    weekCount,
    monthlyCounts,
  };
}

export function computeStats(state: LabState): LabStats {
  const donePairs = allExperiments(state)
    .filter((exp) => state.logs[exp.id])
    .map((exp) => ({ exp, log: state.logs[exp.id] }))
    .sort((a, b) => Date.parse(b.log.completedAt) - Date.parse(a.log.completedAt));

  const moodCounts = Object.fromEntries(MOOD_STAMPS.map((mood) => [mood.id, 0])) as Record<MoodId, number>;
  let totalMinutes = 0;
  let happinessTotal = 0;
  for (const { exp, log } of donePairs) {
    moodCounts[log.mood] += 1;
    happinessTotal += log.happiness;
    totalMinutes += DURATION_MINUTES[exp.duration] || 5;
  }

  let topMood: LabStats['topMood'] = null;
  let topMoodCount = 0;
  for (const mood of MOOD_STAMPS) {
    if (moodCounts[mood.id] > topMoodCount) {
      topMood = mood;
      topMoodCount = moodCounts[mood.id];
    }
  }

  return {
    curatedDoneCount: CURATED_EXPERIMENTS.filter((exp) => state.logs[exp.id]).length,
    customDoneCount: state.customExperiments.filter((exp) => state.logs[exp.id]).length,
    totalDone: donePairs.length,
    avgHappiness: donePairs.length ? happinessTotal / donePairs.length : 0,
    moodCounts,
    topMood,
    topMoodCount,
    totalMinutes,
    donePairs,
  };
}
