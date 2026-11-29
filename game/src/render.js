// The painter: one canvas, one soft evening. A deep indigo sky that darkens
// with the dimmer, a field of quiet stars, a pale moon at the centre and the
// ring of eight moon-phase tiles turning slowly around it. Everything is
// drawn, nothing is loaded: the whole look is code.
import { HEIGHT, PHASE_NAMES, TILE_COUNT, WIDTH } from './config.js';
import { breathProgress, breathWord } from './breath.js';
import { currentAngle, homeAngle, nextPhase } from './puzzle.js';

const CX = WIDTH / 2;
const CY = HEIGHT / 2 + 10;
const RING_R = 235;
const TILE_R = 46;
const TWO_PI = Math.PI * 2;

function stars(seedRandom) {
  const out = [];
  for (let i = 0; i < 90; i++) {
    out.push({
      x: seedRandom() * WIDTH,
      y: seedRandom() * (HEIGHT - 120),
      r: 0.6 + seedRandom() * 1.6,
      tw: seedRandom() * TWO_PI,
    });
  }
  return out;
}

export function createRenderer(canvas, random) {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  const starField = stars(random);
  const settledGlow = new Map();

  /** One moon phase, drawn as a disc with its lit part showing. */
  function drawPhase(x, y, r, phase, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    // Dark disc first, then the lit part clipped to the phase's shape.
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TWO_PI);
    ctx.fillStyle = '#2a3352';
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TWO_PI);
    ctx.clip();
    const lit = phase / (TILE_COUNT - 1); // 0 new .. 1 full .. back toward new
    const sweep = phase <= 4 ? lit : 1 - (phase - 4) / 4;
    ctx.fillStyle = '#f2e3b3';
    if (phase === 0) {
      // New moon: only a hairline rim catches the light.
      ctx.beginPath();
      ctx.arc(x, y, r, -0.5, 0.5);
      ctx.arc(x, y, r * 0.86, 0.5, -0.5, true);
      ctx.fill();
    } else if (phase === 4) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TWO_PI);
      ctx.fill();
    } else {
      // Lit from the right while waxing, from the left while waning. The
      // terminator is a gentle curve: it bites into the lit side for a
      // crescent and bulges out past it for a gibbous moon.
      const dir = phase < 4 ? 1 : -1;
      const k = dir * r * (2 * sweep - 1);
      ctx.beginPath();
      if (dir > 0) {
        ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, false);
      } else {
        ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, true);
      }
      ctx.quadraticCurveTo(x + k, y, x, y - r);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TWO_PI);
    ctx.strokeStyle = 'rgba(242,227,179,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function drawSky(brightness, now) {
    const g = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    const top = Math.round(16 + 22 * brightness);
    const mid = Math.round(26 + 34 * brightness);
    const bot = Math.round(40 + 44 * brightness);
    g.addColorStop(0, `rgb(${top},${top + 6},${top + 26})`);
    g.addColorStop(0.6, `rgb(${mid},${mid + 8},${mid + 30})`);
    g.addColorStop(1, `rgb(${bot},${bot + 10},${bot + 26})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    for (const s of starField) {
      const tw = 0.45 + 0.35 * Math.sin(now / 1600 + s.tw);
      ctx.globalAlpha = tw * (0.35 + 0.65 * brightness);
      ctx.fillStyle = '#dfe6ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TWO_PI);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMoon(brightness) {
    const g = ctx.createRadialGradient(CX, CY, 10, CX, CY, 120);
    g.addColorStop(0, `rgba(242,227,179,${0.5 * brightness + 0.12})`);
    g.addColorStop(0.5, `rgba(242,227,179,${0.12 * brightness + 0.03})`);
    g.addColorStop(1, 'rgba(242,227,179,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(CX, CY, 120, 0, TWO_PI);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(CX, CY, 58, 0, TWO_PI);
    ctx.fillStyle = `rgba(244,232,190,${0.55 + 0.4 * brightness})`;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(CX - 18, CY - 12, 10, 0, TWO_PI);
    ctx.arc(CX + 16, CY + 14, 7, 0, TWO_PI);
    ctx.fillStyle = `rgba(214,198,150,${0.5 * brightness + 0.15})`;
    ctx.fill();
  }

  function drawDial(puzzle, brightness, now) {
    // The faint guide ring and the rest marker: a small star above the dial.
    ctx.beginPath();
    ctx.arc(CX, CY, RING_R, 0, TWO_PI);
    ctx.strokeStyle = `rgba(223,230,255,${0.22 * brightness + 0.06})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    const next = nextPhase(puzzle);
    for (let p = 0; p < TILE_COUNT; p++) {
      const home = homeAngle(p);
      const hx = CX + Math.cos(home) * RING_R;
      const hy = CY + Math.sin(home) * RING_R;
      if (puzzle.settled[p]) {
        const pulse = puzzle.lastSettled === p ? puzzle.settlePulse : 0;
        ctx.beginPath();
        ctx.arc(hx, hy, TILE_R + 8 + pulse * 10, 0, TWO_PI);
        ctx.strokeStyle = `rgba(242,227,179,${0.35 + 0.4 * pulse})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        drawPhase(hx, hy, TILE_R, p, 0.55 + 0.45 * brightness);
      } else {
        // A hollow home slot, waiting.
        ctx.beginPath();
        ctx.arc(hx, hy, TILE_R, 0, TWO_PI);
        ctx.strokeStyle = `rgba(223,230,255,${0.16 * brightness + 0.05})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (p === next) {
        // The rest marker: a small four-point star over the next home slot.
        const s = 10 + 2 * Math.sin(now / 700);
        ctx.save();
        ctx.translate(hx, hy - TILE_R - 26);
        ctx.fillStyle = `rgba(255,214,130,${0.75 * brightness + 0.2})`;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(2, -2, s, 0);
        ctx.quadraticCurveTo(2, 2, 0, s);
        ctx.quadraticCurveTo(-2, 2, -s, 0);
        ctx.quadraticCurveTo(-2, -2, 0, -s);
        ctx.fill();
        ctx.restore();
      }
    }
    // The travelling tiles, still on the ring.
    for (let slot = 0; slot < TILE_COUNT; slot++) {
      const p = puzzle.order[slot];
      if (puzzle.settled[p]) continue;
      const a = currentAngle(puzzle, p);
      const x = CX + Math.cos(a) * RING_R;
      const y = CY + Math.sin(a) * RING_R;
      const glow = p === next ? 0.25 + 0.1 * Math.sin(now / 700) : 0;
      if (glow > 0) {
        ctx.beginPath();
        ctx.arc(x, y, TILE_R + 6, 0, TWO_PI);
        ctx.strokeStyle = `rgba(255,214,130,${glow})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      drawPhase(x, y, TILE_R, p, 0.5 + 0.5 * brightness);
    }
  }

  function drawDots(filled, total, y) {
    for (let i = 0; i < total; i++) {
      const x = CX + (i - (total - 1) / 2) * 26;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, TWO_PI);
      ctx.fillStyle = i < filled ? 'rgba(242,227,179,0.9)' : 'rgba(223,230,255,0.25)';
      ctx.fill();
    }
  }

  function text(str, x, y, size, color, weight = '400') {
    ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawPlay(session, now) {
    const { puzzle, dimmer } = session;
    const b = dimmer.brightness;
    drawSky(b, now);
    drawMoon(b);
    drawDial(puzzle, b, now);
    const next = nextPhase(puzzle);
    if (next >= 0) {
      text(`Let the ${PHASE_NAMES[next]} rest beneath the star.`, CX, 96, 26, `rgba(233,236,248,${0.55 + 0.4 * b})`);
      text('Drag the dial slowly, or use ← →  ·  M for sound', CX, 132, 16, `rgba(200,208,230,${0.4 + 0.35 * b})`);
    }
    drawDots(puzzle.settledCount, TILE_COUNT, HEIGHT - 56);
    text('eight moons, one slow evening', CX, HEIGHT - 28, 15, `rgba(200,208,230,${0.35 + 0.3 * b})`);
  }

  function drawBreath(session, now) {
    const { breath, dimmer } = session;
    const b = Math.max(0.22, dimmer.brightness - 0.1);
    drawSky(b, now);
    const prog = breathProgress(breath);
    const r = breath.phase === 'in' ? 70 + prog * 90 : 160 - prog * 90;
    const g = ctx.createRadialGradient(CX, CY, 10, CX, CY, r + 40);
    g.addColorStop(0, `rgba(242,227,179,${0.28 + 0.2 * prog})`);
    g.addColorStop(1, 'rgba(242,227,179,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(CX, CY, r + 40, 0, TWO_PI);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(CX, CY, r, 0, TWO_PI);
    ctx.strokeStyle = `rgba(242,227,179,${0.5 + 0.3 * b})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(breathWord(breath), CX, CY - 8, 34, `rgba(240,238,226,${0.6 + 0.35 * b})`, '300');
    text(`breath ${Math.min(breath.index + 1, 4)} of four`, CX, CY + 34, 16, `rgba(200,208,230,${0.45 + 0.3 * b})`);
    drawDots(breath.index, 4, HEIGHT - 56);
  }

  function drawTitle(session, now) {
    const b = session.dimmer.brightness;
    drawSky(b, now);
    drawMoon(b);
    // The dial at rest behind the title, moons half-turned, waiting.
    drawDial(session.puzzle, b, now);
    ctx.fillStyle = 'rgba(10,12,26,0.25)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    text('Lullock', CX, 250, 64, 'rgba(244,238,220,0.95)', '300');
    text('a slow puzzle for the end of the day', CX, 312, 24, 'rgba(220,226,244,0.85)');
    text('Turn the dial. Let each moon rest beneath the star.', CX, 356, 18, 'rgba(200,208,230,0.8)');
    text('No score. No timer. Just the evening, dimming.', CX, 386, 18, 'rgba(200,208,230,0.8)');
    const blink = 0.55 + 0.35 * Math.sin(now / 600);
    text('click, or press Space, to begin', CX, 470, 18, `rgba(242,227,179,${blink})`);
    drawDots(0, TILE_COUNT, HEIGHT - 56);
  }

  function drawNight(session, now) {
    const b = 0.3;
    drawSky(b, now);
    drawMoon(b);
    drawDial(session.puzzle, b, now);
    ctx.fillStyle = 'rgba(8,10,22,0.35)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    text('Good night.', CX, 250, 54, 'rgba(244,238,220,0.95)', '300');
    text('All eight moons are home. Lullock will keep the light low.', CX, 312, 22, 'rgba(220,226,244,0.85)');
    text('Press Space to begin another slow evening.', CX, 356, 17, 'rgba(200,208,230,0.75)');
    drawDots(TILE_COUNT, TILE_COUNT, HEIGHT - 56);
  }

  return {
    draw(session, screen, now = 0) {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      if (session.puzzle.settlePulse > 0) {
        session.puzzle.settlePulse = Math.max(0, session.puzzle.settlePulse - 0.01);
      }
      if (screen === 'title') drawTitle(session, now);
      else if (screen === 'play') drawPlay(session, now);
      else if (screen === 'breath') drawBreath(session, now);
      else if (screen === 'night') drawNight(session, now);
    },
  };
}
