import { CURATED_EXPERIMENTS, MOOD_STAMPS } from '../data/experiments';
import type { LabState, LabStats, MoodId } from '../types';
import { allExperiments, DURATION_MINUTES } from './experiments';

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
