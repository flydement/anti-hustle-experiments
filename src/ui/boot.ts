import { loadState } from '../state/store';
import type { LabState } from '../types';
import { renderShell, toast } from './shell';

export function boot(): { state: LabState; warning?: string } {
  renderShell();
  const loaded = loadState();
  if (loaded.warning) toast(loaded.warning, 'error');
  return loaded;
}
