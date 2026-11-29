// Lullock's numbers: one slow session, tuned so nothing ever hurries.
// A session is 8 moons to rest, 6 dimming stages, and 4 slow breaths.
export const TILE_COUNT = 8;
export const DIM_STAGES = 6;
export const BREATH_COUNT = 4;
export const BREATH_IN_MS = 4000;
export const BREATH_OUT_MS = 6000;
export const MAX_TURN_SPEED = 0.55;
export const TURN_EASE = 6.0;
export const SNAP_ANGLE = 0.14;
export const PHASE_NAMES = [
  'new moon',
  'waxing crescent',
  'first quarter',
  'waxing gibbous',
  'full moon',
  'waning gibbous',
  'last quarter',
  'waning crescent',
];
export const WIDTH = 1280;
export const HEIGHT = 800;
/** One fixed simulation step: the loop advances in 1/60 s slices. */
export const STEP = 1 / 60;
