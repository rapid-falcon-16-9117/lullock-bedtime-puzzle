// The dimmer: as moons come home the evening deepens in small, even steps.
// Brightness and volume never jump — each settled moon takes the room a
// little darker and a little quieter, and the breathing cue dims it once more.
import { DIM_STAGES } from './config.js';

export function createDimmer() {
  return { stage: 0, brightness: 1, volume: 1 };
}

/** Ease the dimmer toward the stage the puzzle has reached. */
export function updateDimmer(dimmer, stage, dt) {
  const target = Math.max(0, Math.min(DIM_STAGES, stage));
  dimmer.stage += (target - dimmer.stage) * Math.min(1, dt * 0.8);
  dimmer.brightness = 1 - (dimmer.stage / DIM_STAGES) * 0.66;
  dimmer.volume = 1 - (dimmer.stage / DIM_STAGES) * 0.84;
}

/** One final step down for the breathing cue, darker still but never black. */
export function dimForBreath(dimmer) {
  return Math.max(0.22, dimmer.brightness - 0.1);
}
