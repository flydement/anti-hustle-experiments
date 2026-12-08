import { loadState } from '../state/store';
import type { LabState } from '../types';
import { consumeFlashToast, renderShell, toast } from './shell';

export function boot(): { state: LabState; warning?: string } {
  renderShell();
  consumeFlashToast();
  const loaded = loadState();
  if (loaded.warning) toast(loaded.warning, 'error');
  return loaded;
}
