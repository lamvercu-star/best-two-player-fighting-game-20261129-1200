// audio.js — every sound is synthesized with WebAudio: no audio files, no network.
// One clear job: a tiny synth kit (thud, boom, tick, whoosh, bell, fanfare) plus a
// low menu drone. The audio context is created lazily on the first user gesture,
// so the page never tries to play sound before the player interacts.
export function createAudio() {
  let ctx = null;
  let master = null;
  let droneNodes = null;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return ctx;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return ctx;
  }

  function tone({ freq, endFreq, type, seconds, volume, when = 0 }) {
    const c = ensureContext();
    if (!c) return;
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  function noise({ seconds, volume, lowFreq, when = 0 }) {
    const c = ensureContext();
    if (!c) return;
    const t0 = c.currentTime + when;
    const length = Math.max(1, Math.floor(c.sampleRate * seconds));
    const buffer = c.createBuffer(1, length, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = c.createBufferSource();
    source.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq;
    const gain = c.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
  }

  const sounds = {
    unlock() {
      ensureContext();
    },
    punch() {
      tone({ freq: 180, endFreq: 55, type: 'square', seconds: 0.09, volume: 0.5 });
      noise({ seconds: 0.07, volume: 0.35, lowFreq: 900 });
    },
    kick() {
      tone({ freq: 120, endFreq: 38, type: 'sine', seconds: 0.18, volume: 0.8 });
      noise({ seconds: 0.14, volume: 0.5, lowFreq: 500 });
    },
    block() {
      tone({ freq: 1200, endFreq: 900, type: 'triangle', seconds: 0.05, volume: 0.3 });
      noise({ seconds: 0.04, volume: 0.2, lowFreq: 3200 });
    },
    jump() {
      noise({ seconds: 0.16, volume: 0.12, lowFreq: 1400 });
    },
    bell() {
      tone({ freq: 880, type: 'sine', seconds: 0.5, volume: 0.35 });
      tone({ freq: 1318, type: 'sine', seconds: 0.5, volume: 0.2, when: 0.02 });
    },
    ko() {
      tone({ freq: 90, endFreq: 30, type: 'sawtooth', seconds: 0.7, volume: 0.6 });
      noise({ seconds: 0.5, volume: 0.5, lowFreq: 300 });
      tone({ freq: 220, endFreq: 110, type: 'square', seconds: 0.4, volume: 0.25, when: 0.05 });
    },
    win() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((freq, i) => tone({ freq, type: 'triangle', seconds: 0.35, volume: 0.3, when: i * 0.13 }));
    },
    startDrone() {
      const c = ensureContext();
      if (!c || droneNodes) return;
      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 55;
      const gain = c.createGain();
      gain.gain.value = 0.05;
      const lfo = c.createOscillator();
      lfo.frequency.value = 0.4;
      const lfoGain = c.createGain();
      lfoGain.gain.value = 0.02;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      osc.connect(gain);
      gain.connect(master);
      osc.start();
      lfo.start();
      droneNodes = { osc, lfo, gain };
    },
    stopDrone() {
      if (!droneNodes) return;
      try {
        droneNodes.osc.stop();
        droneNodes.lfo.stop();
      } catch {
        // Already stopped; nothing to do.
      }
      droneNodes = null;
    },
  };
  return sounds;
}
