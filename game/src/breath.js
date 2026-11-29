// The closing breathing cue: four slow breaths, in for four seconds and out
// for six, a circle that swells and sighs back down. No counting aloud, no
// hurry — the words change only when the breath does.
import { BREATH_COUNT, BREATH_IN_MS, BREATH_OUT_MS } from './config.js';

export function createBreath() {
  return { active: false, index: 0, phase: 'in', elapsed: 0, done: false };
}

export function startBreath(breath) {
  breath.active = true;
  breath.index = 0;
  breath.phase = 'in';
  breath.elapsed = 0;
  breath.done = false;
}

/** Advance the cue by `dt` seconds. Returns true on the breath that ends it. */
export function stepBreath(breath, dt) {
  if (!breath.active || breath.done) return false;
  breath.elapsed += dt * 1000;
  const span = breath.phase === 'in' ? BREATH_IN_MS : BREATH_OUT_MS;
  if (breath.elapsed < span) return false;
  breath.elapsed = 0;
  if (breath.phase === 'in') {
    breath.phase = 'out';
    return false;
  }
  breath.phase = 'in';
  breath.index += 1;
  if (breath.index >= BREATH_COUNT) {
    breath.done = true;
    return true;
  }
  return false;
}

/** 0..1 through the current breath, for the circle's swell. */
export function breathProgress(breath) {
  const span = breath.phase === 'in' ? BREATH_IN_MS : BREATH_OUT_MS;
  return Math.max(0, Math.min(1, breath.elapsed / span));
}

export function breathWord(breath) {
  if (breath.done) return 'good night';
  return breath.phase === 'in' ? 'breathe in…' : 'breathe out…';
}
