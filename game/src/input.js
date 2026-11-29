// Input: drag the dial with the mouse, or turn it with the arrow keys.
// Nothing here can fail a session — there is no wrong key, only a slower turn.
import { MAX_TURN_SPEED, TURN_EASE } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_SOUND = 2;

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    dragging: false,
    lastAngle: 0,
    turnVelocity: 0,
    actions: 0,
  };

  function pointerAngle(e) {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2);
    const y = e.clientY - (r.top + r.height / 2) - 10;
    return Math.atan2(y, x);
  }

  canvas.addEventListener('pointerdown', (e) => {
    input.dragging = true;
    input.lastAngle = pointerAngle(e);
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!input.dragging) return;
    const a = pointerAngle(e);
    let d = a - input.lastAngle;
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    input.lastAngle = a;
    input.turnVelocity = d * 60;
  });
  const endDrag = () => {
    input.dragging = false;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      input.actions |= ACTION_CONFIRM;
      e.preventDefault();
    } else if (e.key === 'm' || e.key === 'M') {
      input.actions |= ACTION_SOUND;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      input.keys.add(e.key);
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.key);
  });

  return {
    /** Radians to turn the dial this frame, eased and capped so it never spins. */
    turnDelta(dt) {
      let target = 0;
      if (input.keys.has('ArrowLeft')) target -= MAX_TURN_SPEED;
      if (input.keys.has('ArrowRight')) target += MAX_TURN_SPEED;
      if (input.dragging) target += input.turnVelocity;
      input.turnVelocity *= Math.max(0, 1 - dt * 8);
      const speed = target;
      const capped = Math.max(-MAX_TURN_SPEED, Math.min(MAX_TURN_SPEED, speed));
      return capped * dt * TURN_EASE * 0.16;
    },
    takeActions() {
      const a = input.actions;
      input.actions = 0;
      return a;
    },
  };
}
