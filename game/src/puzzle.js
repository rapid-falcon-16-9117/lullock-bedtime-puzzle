// The moon dial: eight moon-phase tiles ride a ring the player turns slowly.
// Each phase has one home slot around the dial. Turn the ring until the next
// moon rests beneath the little star at its home slot and it settles there
// with a soft chime, glowing, and stays put while the rest keep turning.
// There is no wrong move: a moon simply waits until it is home.
import { DIM_STAGES, PHASE_NAMES, SNAP_ANGLE, TILE_COUNT } from './config.js';
import { shuffled } from './random.js';

const TWO_PI = Math.PI * 2;
const HOME_TOP = -Math.PI / 2;

function angleDiff(a, b) {
  let d = (a - b) % TWO_PI;
  if (d > Math.PI) d -= TWO_PI;
  if (d < -Math.PI) d += TWO_PI;
  return d;
}

/** Home slot angle of phase `p` around the dial. */
export function homeAngle(p) {
  return HOME_TOP + (p * TWO_PI) / TILE_COUNT;
}

export function createPuzzle(random) {
  // The order the phases ride in on the ring, shuffled; phase 0 is the new moon.
  const order = shuffled(TILE_COUNT, random);
  const puzzle = {
    order,
    rotation: 0,
    velocity: 0,
    settled: new Array(TILE_COUNT).fill(false),
    settledCount: 0,
    settlePulse: 0,
    lastSettled: -1,
  };
  // Start turned so no moon begins already home.
  let rotation = random() * TWO_PI;
  for (let tries = 0; tries < 40; tries++) {
    const next = nextPhase(puzzle);
    if (Math.abs(angleDiff(currentAngle(puzzle, next, rotation), homeAngle(next))) > SNAP_ANGLE + 0.2) break;
    rotation += 0.35;
  }
  puzzle.rotation = rotation;
  return puzzle;
}

/** The next phase still waiting to rest, or -1 when all eight are home. */
export function nextPhase(puzzle) {
  for (let p = 0; p < TILE_COUNT; p++) {
    if (!puzzle.settled[p]) return p;
  }
  return -1;
}

export function nextPhaseName(puzzle) {
  const p = nextPhase(puzzle);
  return p < 0 ? '' : PHASE_NAMES[p];
}

/** Where phase `p` currently sits on the dial, given the ring's rotation. */
export function currentAngle(puzzle, p, rotation = puzzle.rotation) {
  const slot = puzzle.order.indexOf(p);
  return rotation + (slot * TWO_PI) / TILE_COUNT;
}

/** Turn the ring by `delta` radians (already eased by the caller). */
export function turnBy(puzzle, delta) {
  puzzle.rotation = (puzzle.rotation + delta) % TWO_PI;
}

/** Settle any moon that has drifted home. Returns the phase that settled, or -1. */
export function settleReady(puzzle) {
  const p = nextPhase(puzzle);
  if (p < 0) return -1;
  if (Math.abs(angleDiff(currentAngle(puzzle, p), homeAngle(p))) > SNAP_ANGLE) return -1;
  if (Math.abs(puzzle.velocity) > 0.9) return -1;
  puzzle.settled[p] = true;
  puzzle.settledCount += 1;
  puzzle.lastSettled = p;
  puzzle.settlePulse = 1;
  return p;
}

/** How far the session has dimmed: 0 at the first turn, DIM_STAGES at the last. */
export function dimStage(puzzle) {
  return Math.min(DIM_STAGES, Math.round((puzzle.settledCount / TILE_COUNT) * DIM_STAGES));
}

export function isComplete(puzzle) {
  return puzzle.settledCount >= TILE_COUNT;
}
