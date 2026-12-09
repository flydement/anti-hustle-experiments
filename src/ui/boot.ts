import { loadState, STORAGE_KEY } from '../state/store';
import type { LabState } from '../types';
import { consumeFlashToast, renderShell, toast } from './shell';

function readStorageSnapshot(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function boot(): { state: LabState; warning?: string } {
  renderShell();
  consumeFlashToast();
  const initialSnapshot = readStorageSnapshot();
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    if (readStorageSnapshot() !== initialSnapshot) location.reload();
  });
  const loaded = loadState();
  if (loaded.warning) toast(loaded.warning, 'error');
  return loaded;
}
