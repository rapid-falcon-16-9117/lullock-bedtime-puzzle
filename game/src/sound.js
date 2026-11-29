// The sound of Lullock: nothing recorded, nothing loaded — a soft pad woven
// live by the Web Audio API. Two low oscillators through a low-pass filter,
// a slow swell, and one gentle chime when a moon comes home. The pad starts
// only after the first gesture, and it fades with the dimmer as the night goes on.
export function createSound() {
  const sound = {
    ctx: null,
    master: null,
    padGain: null,
    enabled: true,
    started: false,
    volume: 1,
  };

  function ensure() {
    if (sound.ctx || !sound.enabled) return false;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      sound.ctx = new Ctx();
      sound.master = sound.ctx.createGain();
      sound.master.gain.value = 0;
      sound.master.connect(sound.ctx.destination);
      const filter = sound.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 640;
      filter.connect(sound.master);
      sound.padGain = sound.ctx.createGain();
      sound.padGain.gain.value = 0.05;
      sound.padGain.connect(filter);
      // A low A and its fifth, slightly detuned, breathing against each other.
      for (const [freq, type, gain] of [
        [110, 'sine', 0.5],
        [164.81, 'triangle', 0.22],
        [220, 'sine', 0.12],
      ]) {
        const osc = sound.ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = freq;
        osc.detune.value = (freq === 110 ? 3 : -4);
        const g = sound.ctx.createGain();
        g.gain.value = gain;
        osc.connect(g);
        g.connect(sound.padGain);
        osc.start();
      }
      // A swell so slow you notice it only when it is gone.
      const lfo = sound.ctx.createOscillator();
      lfo.frequency.value = 0.07;
      const lfoGain = sound.ctx.createGain();
      lfoGain.gain.value = 0.02;
      lfo.connect(lfoGain);
      lfoGain.connect(sound.padGain.gain);
      lfo.start();
      sound.started = true;
      return true;
    } catch {
      return false;
    }
  }

  return {
    get enabled() {
      return sound.enabled;
    },
    /** Begin the pad on a user gesture; safe to call before any gesture. */
    start() {
      if (!ensure()) return;
      if (sound.ctx.state === 'suspended') sound.ctx.resume().catch(() => {});
      sound.master.gain.setTargetAtTime(0.5 * sound.volume, sound.ctx.currentTime, 1.2);
    },
    /** Follow the dimmer: quieter as the room darkens, never a sudden cut. */
    setVolume(v) {
      sound.volume = Math.max(0, Math.min(1, v));
      if (sound.ctx && sound.master) {
        sound.master.gain.setTargetAtTime(0.5 * sound.volume, sound.ctx.currentTime, 1.5);
      }
    },
    /** One soft chime when a moon comes home. */
    chime() {
      if (!sound.ctx || !sound.enabled) return;
      try {
        const t = sound.ctx.currentTime;
        const osc = sound.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = 523.25;
        const g = sound.ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.16 * sound.volume, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
        osc.connect(g);
        g.connect(sound.master);
        osc.start(t);
        osc.stop(t + 3);
      } catch {
        // A missed chime is nothing against a quiet night.
      }
    },
    toggle() {
      sound.enabled = !sound.enabled;
      if (!sound.enabled && sound.ctx && sound.master) {
        sound.master.gain.setTargetAtTime(0, sound.ctx.currentTime, 0.4);
      } else if (sound.enabled && sound.ctx) {
        this.start();
      }
      return sound.enabled;
    },
  };
}
