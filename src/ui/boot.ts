import { loadState, STORAGE_KEY } from '../state/store';
import type { LabState } from '../types';
import { consumeFlashToast, renderShell, toast } from './shell';
import { initTheme } from './theme';

function readStorageSnapshot(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function boot(): { state: LabState; warning?: string } {
  initTheme();
  renderShell();
  consumeFlashToast();
  const initialSnapshot = readStorageSnapshot();
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    if (readStorageSnapshot() !== initialSnapshot) location.reload();
  });
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined);
    }, { once: true });
  }
  const loaded = loadState();
  if (loaded.warning) toast(loaded.warning, 'error');
  return loaded;
}
