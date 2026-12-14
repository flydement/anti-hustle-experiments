export type CategoryId = 'sensory' | 'creation' | 'slow' | 'connection' | 'poetic';
export type MoodId = 'relaxed' | 'giggle' | 'wonder' | 'calm' | 'healed' | 'daze' | 'bright' | 'tender' | 'settled' | 'idle';
export type Duration = '5 分钟' | '15 分钟' | '半小时' | '随时';
export type PosterTheme = 'paper' | 'lamp' | 'moss';
export type PosterAspect = 'portrait' | 'square';

export interface Category {
  id: CategoryId;
  name: string;
  en: string;
  description: string;
  color: string;
  softBg: string;
  glyph: string;
}

export interface Mood {
  id: MoodId;
  label: string;
  en: string;
  tagline: string;
  color: string;
  bg: string;
  mark: string;
}

export interface Experiment {
  id: string;
  day?: number;
  /** 1–12，策展实验所属的月份。 */
  month?: number;
  isCustom?: boolean;
  customIndex?: number;
  title: string;
  category: CategoryId;
  duration: Duration;
  uselessness: number;
  steps: string[];
  why: string;
  prompt: string;
}

export interface LogEntry {
  completedAt: string;
  updatedAt: string;
  mood: MoodId;
  happiness: number;
  note: string;
}

export interface Preferences {
  author: string;
  manifestoIndex: number | 'custom';
  customManifesto: string;
  selectedNoteExpId: string;
  posterTheme: PosterTheme;
  posterAspect: PosterAspect;
}

export interface TodayPick {
  date: string;
  experimentId: string;
  replay: boolean;
}

export interface LabState {
  logs: Record<string, LogEntry>;
  customExperiments: Experiment[];
  prefs: Preferences;
  savedIds: string[];
  checks: Record<string, number[]>;
  todayPick: TodayPick | null;
}

export interface BackupPayload extends LabState {
  app: 'anti-hustle-life-lab';
  version: 2 | 3;
  exportedAt: string;
}

export interface LabStats {
  curatedDoneCount: number;
  customDoneCount: number;
  totalDone: number;
  avgHappiness: number;
  moodCounts: Record<MoodId, number>;
  topMood: Mood | null;
  topMoodCount: number;
  totalMinutes: number;
  donePairs: Array<{ exp: Experiment; log: LogEntry }>;
}

export type SaveResult = { ok: true } | { ok: false; message: string };
