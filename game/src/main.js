// Boot and the one loop: input is read every frame, the puzzle advances in
// fixed 1/60 s steps, and the renderer paints what is there. The session moves
// through four screens — title, play, breath, night — and never hurries:
// the dial turns slowly, the room dims a little with every moon that comes
// home, and four slow breaths close the evening.
//
// ?seed=N fixes the shuffle. ?shot=start|play|dim|breath (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createPuzzle, dimStage, isComplete, nextPhase, settleReady, turnBy } from './puzzle.js';
import { createDimmer, updateDimmer } from './dimmer.js';
import { createSound } from './sound.js';
import { createBreath, startBreath, stepBreath } from './breath.js';
import { ACTION_CONFIRM, ACTION_SOUND, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const session = {
  screen: 'title',
  puzzle: createPuzzle(createRandom(seed)),
  dimmer: createDimmer(),
  breath: createBreath(),
  sound: createSound(),
};
const renderer = createRenderer(canvas, createRandom(seed ^ 0x5f3759df));

function runShot(name) {
  const staged = stageShot(name, session);
  let painted = 0;
  function paint() {
    renderer.draw(session, staged.screen, staged.now);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function begin() {
    session.screen = 'play';
    session.sound.start();
    announce(`Playing. Let the ${nextPhase(session.puzzle) >= 0 ? 'next moon' : 'moons'} rest beneath the star.`);
  }

  function step() {
    const { puzzle, dimmer, breath, sound } = session;
    if (session.screen === 'play') {
      turnBy(puzzle, input.turnDelta(STEP));
      puzzle.velocity *= 0.9;
      const settled = settleReady(puzzle);
      if (settled >= 0) {
        sound.chime();
        announce(`A moon came home. ${puzzle.settledCount} of eight resting.`);
      }
      updateDimmer(dimmer, dimStage(puzzle), STEP);
      sound.setVolume(dimmer.volume);
      if (isComplete(puzzle)) {
        session.screen = 'breath';
        startBreath(breath);
        announce('All eight moons are home. Breathe in…');
      }
    } else if (session.screen === 'breath') {
      if (stepBreath(breath, STEP)) {
        session.screen = 'night';
        announce('Good night. Lullock will keep the light low.');
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_SOUND) {
      const on = session.sound.toggle();
      announce(on ? 'Sound on.' : 'Sound off.');
    }
    if (actions & ACTION_CONFIRM) {
      if (session.screen === 'title' || session.screen === 'night') {
        session.puzzle = createPuzzle(createRandom(Math.floor(Math.random() * 4294967296)));
        session.dimmer = createDimmer();
        session.breath = createBreath();
        begin();
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (session.screen === 'play' || session.screen === 'breath') {
      while (accumulator >= STEP) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(session, session.screen, now);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && session.screen === 'play') {
      announce('Paused while you were away. The moons are still there.');
    }
  });

  canvas.addEventListener('pointerdown', () => session.sound.start(), { once: true });
  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
