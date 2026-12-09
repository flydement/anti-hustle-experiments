import { DURATION_MINUTES } from '../domain/experiments';
import { formatTimer } from '../domain/format';
import type { Duration } from '../types';

function playGentleChime(): void {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [528, 660];
    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + index * 0.24);
      gain.gain.setValueAtTime(0.0001, now + index * 0.24);
      gain.gain.exponentialRampToValueAtTime(0.08, now + index * 0.24 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.24 + 1.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + index * 0.24);
      osc.stop(now + index * 0.24 + 1.5);
    });
    window.setTimeout(() => { void ctx.close(); }, 2200);
  } catch {
    /* Ignore blocked Web Audio playback. */
  }
}

export interface TimerHandle {
  destroy: () => void;
}

export function mountGentleTimer(
  container: HTMLElement,
  duration: Duration,
  onComplete: () => void,
): TimerHandle {
  const totalSeconds = (DURATION_MINUTES[duration] || 5) * 60;
  let remaining = totalSeconds;
  let running = false;
  let muted = false;
  let endAt = 0;
  let intervalId = 0;

  container.innerHTML = `
    <div class="gentle-timer">
      <div class="gentle-timer-head">
        <span>慢下来计时器 · ${duration === '随时' ? '默认 5 分钟' : duration}</span>
        <strong id="timer-display" aria-live="off">${formatTimer(remaining)}</strong>
      </div>
      <div class="gentle-timer-track" aria-hidden="true"><span id="timer-fill" style="width:0%"></span></div>
      <div class="gentle-timer-actions">
        <button class="btn btn-secondary btn-sm" id="timer-toggle" type="button">开始计时</button>
        <button class="btn btn-ghost btn-sm" id="timer-reset" type="button" hidden>重置</button>
        <button class="btn btn-ghost btn-sm" id="timer-mute" type="button" aria-pressed="false">结束轻响</button>
      </div>
    </div>`;

  const display = container.querySelector<HTMLElement>('#timer-display')!;
  const fill = container.querySelector<HTMLElement>('#timer-fill')!;
  const toggleBtn = container.querySelector<HTMLButtonElement>('#timer-toggle')!;
  const resetBtn = container.querySelector<HTMLButtonElement>('#timer-reset')!;
  const muteBtn = container.querySelector<HTMLButtonElement>('#timer-mute')!;

  const sync = (): void => {
    display.textContent = formatTimer(remaining);
    const percent = totalSeconds ? Math.min(100, Math.round(((totalSeconds - remaining) / totalSeconds) * 100)) : 0;
    fill.style.width = `${percent}%`;
    toggleBtn.textContent = running ? '暂停' : remaining < totalSeconds && remaining > 0 ? '继续' : '开始计时';
    resetBtn.hidden = remaining === totalSeconds && !running;
  };

  const stop = (): void => {
    running = false;
    window.clearInterval(intervalId);
    intervalId = 0;
  };

  const tick = (): void => {
    const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    remaining = left;
    sync();
    if (left <= 0) {
      stop();
      if (!muted) playGentleChime();
      onComplete();
    }
  };

  toggleBtn.addEventListener('click', () => {
    if (running) {
      remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      stop();
      sync();
      return;
    }
    if (remaining <= 0) remaining = totalSeconds;
    running = true;
    endAt = Date.now() + remaining * 1000;
    sync();
    intervalId = window.setInterval(tick, 250);
  });

  resetBtn.addEventListener('click', () => {
    stop();
    remaining = totalSeconds;
    sync();
  });

  muteBtn.addEventListener('click', () => {
    muted = !muted;
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.textContent = muted ? '静音结束' : '结束轻响';
  });

  sync();
  return { destroy: stop };
}
