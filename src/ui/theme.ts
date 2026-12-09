export type ThemeMode = 'light' | 'dark';

const THEME_KEY = 'anti_hustle_theme';

export function getSavedTheme(): ThemeMode | null {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    return raw === 'dark' || raw === 'light' ? raw : null;
  } catch {
    return null;
  }
}

export function resolveTheme(): ThemeMode {
  const saved = getSavedTheme();
  if (saved) return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(theme: ThemeMode): void {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = theme === 'dark' ? '#12100e' : '#1c1915';
}

export function toggleTheme(): ThemeMode {
  const current: ThemeMode = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  const next: ThemeMode = current === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    /* Ignore blocked localStorage. */
  }
  applyTheme(next);
  return next;
}

export function initTheme(): ThemeMode {
  const theme = resolveTheme();
  applyTheme(theme);
  return theme;
}
