// Staging for screenshots: ?shot=start|play|dim|breath (with &seed=N) poses one
// moment of the evening instead of running the loop, paints it twice and sets
// window.__shotReady, so a screenshot is a real render of the game's own code.
import { BREATH_COUNT } from './config.js';
import { startBreath } from './breath.js';
import { currentAngle, homeAngle, nextPhase, turnBy } from './puzzle.js';

const TWO_PI = Math.PI * 2;

function angleDiff(a, b) {
  let d = (a - b) % TWO_PI;
  if (d > Math.PI) d -= TWO_PI;
  if (d < -Math.PI) d += TWO_PI;
  return d;
}

/** Turn the ring so phase `p` sits just short of home, mid-turn. */
function nearHome(puzzle, p, gap) {
  const diff = angleDiff(currentAngle(puzzle, p), homeAngle(p));
  turnBy(puzzle, -diff + gap);
}

/** Settle phases 0..n-1 as if the player had brought each one home. */
function settleFirst(puzzle, n) {
  for (let p = 0; p < n; p++) {
    puzzle.settled[p] = true;
    puzzle.settledCount += 1;
    puzzle.lastSettled = p;
  }
}

export function stageShot(name, session) {
  const { puzzle, dimmer, breath } = session;
  if (name === 'start') {
    session.screen = 'title';
    return { screen: 'title', now: 1200 };
  }
  if (name === 'play') {
    settleFirst(puzzle, 3);
    nearHome(puzzle, nextPhase(puzzle), 0.35);
    dimmer.stage = 2;
    dimmer.brightness = 1 - (2 / 6) * 0.66;
    dimmer.volume = 1 - (2 / 6) * 0.84;
    session.screen = 'play';
    return { screen: 'play', now: 2400 };
  }
  if (name === 'dim') {
    settleFirst(puzzle, 7);
    nearHome(puzzle, nextPhase(puzzle), 0.22);
    dimmer.stage = 5;
    dimmer.brightness = 1 - (5 / 6) * 0.66;
    dimmer.volume = 1 - (5 / 6) * 0.84;
    session.screen = 'play';
    return { screen: 'play', now: 3600 };
  }
  if (name === 'breath') {
    settleFirst(puzzle, 8);
    dimmer.stage = 6;
    dimmer.brightness = 0.34;
    dimmer.volume = 0.16;
    startBreath(breath);
    breath.index = 1;
    breath.phase = 'in';
    breath.elapsed = 2200;
    session.screen = 'breath';
    return { screen: 'breath', now: 4800 };
  }
  session.screen = 'title';
  return { screen: 'title', now: 1200 };
}

export { BREATH_COUNT };
