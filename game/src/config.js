// config.js — every tunable number for Emberwind Clash: arena, fighters, moves, timing.
// One clear job: constants only. No logic lives here, so balancing is editing this file.
export const ARENA = {
  width: 960,
  height: 540,
  groundY: 462,
  leftWall: 48,
  rightWall: 912,
  roundSeconds: 60,
  roundsToWin: 2,
  gravity: 0.62,
  jumpSpeed: 11.4,
};

export const FIGHTERS = {
  rook: {
    id: 'rook',
    name: 'Rook Ember',
    title: 'The Ember Brawler',
    body: '#e8632c',
    dark: '#8f2f12',
    accent: '#ffd23e',
    trim: '#fff3d6',
    height: 116,
    width: 54,
    walkSpeed: 3.1,
    // Rook hits harder up close: his punch is the best jab in the game, his kick is a heavy boot.
    punch: { damage: 7, reach: 66, startup: 4, active: 4, recover: 9, hitstop: 3, knockback: 4, height: 34 },
    kick: { damage: 12, reach: 88, startup: 9, active: 5, recover: 15, hitstop: 6, knockback: 9, height: 26 },
  },
  mira: {
    id: 'mira',
    name: 'Mira Gale',
    title: 'The Gale Dancer',
    body: '#2bb3a3',
    dark: '#0f5f58',
    accent: '#b8f1ff',
    trim: '#eafffb',
    height: 128,
    width: 44,
    walkSpeed: 3.6,
    // Mira is faster and rangier: a flicker jab and a long sweeping roundhouse kick.
    punch: { damage: 5, reach: 58, startup: 3, active: 4, recover: 7, hitstop: 2, knockback: 3, height: 34 },
    kick: { damage: 14, reach: 98, startup: 10, active: 5, recover: 16, hitstop: 7, knockback: 10, height: 26 },
  },
};

export const COMBAT = {
  maxHealth: 100,
  blockChipDamage: 1,
  blockStunFrames: 8,
  hitStunPunch: 12,
  hitStunKick: 18,
  airAttackDamageScale: 0.8,
  inputBufferFrames: 7,
  roundIntroFrames: 90,
  roundEndFrames: 150,
  matchEndFrames: 240,
};

// Deterministic seeded RNG (mulberry32). Gameplay-visible randomness — spark scatter,
// crowd drift, intro dust — always comes from one of these, never Math.random.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}
