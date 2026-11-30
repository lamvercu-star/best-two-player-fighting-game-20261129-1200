// state.js — the whole fight, as pure data + functions: fighters, health, rounds, timer,
// hit resolution, hitstop, knockback, sparks and damage numbers. No canvas, no DOM, no audio
// in here, so a headless Node script can run a full round and prove a KO happens.
import { ARENA, COMBAT, FIGHTERS, clamp, makeRng } from './config.js';

export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: ARENA.groundY,
    vx: 0,
    vy: 0,
    facing,
    health: COMBAT.maxHealth,
    state: 'idle', // idle | walk | jump | attack | block | hit | ko
    stateFrames: 0,
    attackKind: null, // 'punch' | 'kick' | null
    attackHasHit: false,
    attackWasAir: false,
    blocking: false,
    roundsWon: 0,
    buffered: null, // { kind: 'punch'|'kick', framesLeft: number }
  };
}

export function createMatch(seed = 1) {
  const rng = makeRng(seed);
  const match = {
    seed,
    rng,
    phase: 'title', // title | intro | fight | roundEnd | matchEnd
    phaseFrames: 0,
    round: 1,
    timerFrames: ARENA.roundSeconds * 60,
    hitstop: 0,
    shake: 0,
    winner: null,
    roundWinner: null,
    roundEndReason: null, // 'ko' | 'time'
    fighters: [
      createFighter(FIGHTERS.rook, 300, 1),
      createFighter(FIGHTERS.mira, 660, -1),
    ],
    sparks: [],
    damageNumbers: [],
    banner: 'EMBERWIND CLASH',
    bannerSub: 'P1  A/D move · W jump · S block · F punch · G kick',
  };
  return match;
}

export function startMatch(match) {
  match.fighters[0].roundsWon = 0;
  match.fighters[1].roundsWon = 0;
  match.winner = null;
  match.round = 1;
  startRound(match);
}

export function startRound(match) {
  const [a, b] = match.fighters;
  for (const f of match.fighters) {
    f.health = COMBAT.maxHealth;
    f.state = 'idle';
    f.stateFrames = 0;
    f.attackKind = null;
    f.vx = 0;
    f.vy = 0;
    f.blocking = false;
  }
  a.x = 300;
  b.x = 660;
  a.y = ARENA.groundY;
  b.y = ARENA.groundY;
  a.facing = 1;
  b.facing = -1;
  match.timerFrames = ARENA.roundSeconds * 60;
  match.hitstop = 0;
  match.shake = 0;
  match.sparks.length = 0;
  match.damageNumbers.length = 0;
  match.roundWinner = null;
  match.roundEndReason = null;
  match.phase = 'intro';
  match.phaseFrames = 0;
  match.banner = `ROUND ${match.round}`;
  match.bannerSub = 'First to 2 rounds takes the match';
}

function startAttack(fighter, kind) {
  const move = fighter.def[kind];
  fighter.state = 'attack';
  fighter.stateFrames = 0;
  fighter.attackKind = kind;
  fighter.attackHasHit = false;
  fighter.attackWasAir = fighter.y < ARENA.groundY;
  fighter.vx = 0;
  return move;
}

function attackTotalFrames(move) {
  return move.startup + move.active + move.recover;
}

function spawnSparks(match, x, y, count, big) {
  for (let i = 0; i < count; i++) {
    const angle = match.rng() * Math.PI * 2;
    const speed = (big ? 3.2 : 1.8) + match.rng() * (big ? 4.5 : 2.6);
    match.sparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.2,
      life: 14 + Math.floor(match.rng() * 10),
      maxLife: 24,
      size: big ? 4 + match.rng() * 4 : 2 + match.rng() * 3,
      color: match.rng() < 0.5 ? '#ffd23e' : '#ffffff',
    });
  }
}

function dealHit(match, attacker, defender, move, kind) {
  const blocked = defender.blocking && defender.y >= ARENA.groundY
    && defender.state !== 'hit' && defender.facing === -attacker.facing;
  let damage = move.damage;
  if (attacker.attackWasAir) damage = Math.max(1, Math.round(damage * COMBAT.airAttackDamageScale));
  if (blocked) damage = COMBAT.blockChipDamage;
  defender.health = Math.max(0, defender.health - damage);
  match.damageNumbers.push({
    x: defender.x,
    y: defender.y - defender.def.height - 14,
    text: blocked ? 'BLOCK' : String(damage),
    life: 34,
    blocked,
  });
  const hx = defender.x - defender.facing * defender.def.width * 0.4;
  const hy = defender.y - defender.def.height * 0.62;
  spawnSparks(match, hx, hy, kind === 'kick' ? 14 : 8, kind === 'kick');
  match.hitstop = move.hitstop;
  if (kind === 'kick') match.shake = 7;
  if (blocked) {
    defender.state = 'hit';
    defender.stateFrames = 0;
    defender.vx = attacker.facing * 1.2;
  } else {
    defender.state = defender.health <= 0 ? 'ko' : 'hit';
    defender.stateFrames = 0;
    defender.vx = attacker.facing * move.knockback;
    if (defender.health <= 0) defender.vx = attacker.facing * (move.knockback + 3);
  }
  return { blocked, damage };
}

// One attack's active frames against the other fighter. Returns a hit record or null.
function resolveAttack(match, attacker, defender) {
  if (attacker.state !== 'attack' || attacker.attackHasHit) return null;
  const move = attacker.def[attacker.attackKind];
  const f = attacker.stateFrames;
  if (f < move.startup || f >= move.startup + move.active) return null;
  const reach = move.reach + attacker.def.width / 2 + defender.def.width / 2;
  const gap = Math.abs(defender.x - attacker.x);
  const verticalOverlap = Math.abs(defender.y - attacker.y) < 110;
  if (gap > reach || !verticalOverlap) return null;
  if (Math.sign(defender.x - attacker.x) !== attacker.facing && gap > 4) return null;
  attacker.attackHasHit = true;
  return dealHit(match, attacker, defender, move, attacker.attackKind);
}

function updateFighter(match, fighter, foe, input) {
  const onGround = fighter.y >= ARENA.groundY;
  fighter.stateFrames++;

  // Face the foe whenever free to act.
  if (fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'block') {
    fighter.facing = foe.x >= fighter.x ? 1 : -1;
  }

  if (fighter.state === 'ko') {
    fighter.vx *= 0.86;
    fighter.x = clamp(fighter.x + fighter.vx, ARENA.leftWall, ARENA.rightWall);
    return;
  }

  if (fighter.state === 'hit') {
    const stun = fighter.attackKind === 'kick' ? COMBAT.hitStunKick : COMBAT.hitStunPunch;
    fighter.vx *= 0.82;
    fighter.x = clamp(fighter.x + fighter.vx, ARENA.leftWall, ARENA.rightWall);
    if (fighter.stateFrames >= (fighter.blocking ? COMBAT.blockStunFrames : stun)) {
      fighter.state = 'idle';
      fighter.stateFrames = 0;
      fighter.vx = 0;
    }
    return;
  }

  if (fighter.state === 'attack') {
    const move = fighter.def[fighter.attackKind];
    // Ground attacks step in slightly during startup, so a punch thrown at
    // the edge of its range still connects after the foe is knocked back.
    if (onGround && fighter.stateFrames < move.startup) {
      fighter.x = clamp(fighter.x + fighter.facing * 0.7, ARENA.leftWall, ARENA.rightWall);
    }
    if (fighter.stateFrames >= attackTotalFrames(move)) {
      fighter.state = onGround ? 'idle' : 'jump';
      fighter.stateFrames = 0;
      fighter.attackKind = null;
      // A buffered attack comes out the moment the last one ends.
      if (fighter.buffered && fighter.buffered.framesLeft > 0) {
        startAttack(fighter, fighter.buffered.kind);
        fighter.buffered = null;
      }
    }
    // Air attacks drift with the jump; ground attacks plant the feet.
    if (!onGround) fighter.x = clamp(fighter.x + fighter.vx, ARENA.leftWall, ARENA.rightWall);
    return;
  }

  // Free to act: buffer fresh attack presses so inputs are never eaten.
  if (input.punchPressed || input.kickPressed) {
    fighter.buffered = { kind: input.punchPressed ? 'punch' : 'kick', framesLeft: COMBAT.inputBufferFrames };
  }
  if (fighter.buffered) {
    fighter.buffered.framesLeft--;
    if (fighter.buffered.framesLeft <= 0) fighter.buffered = null;
  }

  fighter.blocking = Boolean(input.block) && onGround;
  if (fighter.blocking) {
    fighter.state = 'block';
    fighter.vx = 0;
  } else if (!onGround) {
    fighter.state = 'jump';
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    fighter.vx = dir * fighter.def.walkSpeed * 0.85;
  } else if (input.jumpPressed) {
    fighter.vy = -ARENA.jumpSpeed;
    fighter.y += fighter.vy;
    fighter.state = 'jump';
    fighter.vx = ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * fighter.def.walkSpeed * 0.85;
  } else if (input.left || input.right) {
    fighter.state = 'walk';
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    fighter.vx = dir * fighter.def.walkSpeed;
  } else {
    fighter.state = 'idle';
    fighter.vx = 0;
  }

  if (fighter.buffered && fighter.state !== 'block') {
    startAttack(fighter, fighter.buffered.kind);
    fighter.buffered = null;
  }

  // Gravity + ground.
  fighter.vy += ARENA.gravity;
  fighter.y += fighter.vy;
  if (fighter.y >= ARENA.groundY) {
    fighter.y = ARENA.groundY;
    fighter.vy = 0;
    if (fighter.state === 'jump') {
      fighter.state = 'idle';
      fighter.stateFrames = 0;
    }
  }
  fighter.x = clamp(fighter.x + fighter.vx, ARENA.leftWall, ARENA.rightWall);
  // Fighters cannot walk through each other.
  const minGap = (fighter.def.width + foe.def.width) / 2 - 6;
  if (Math.abs(foe.x - fighter.x) < minGap && Math.abs(foe.y - fighter.y) < 100) {
    fighter.x = foe.x - Math.sign(foe.x - fighter.x || 1) * minGap;
    fighter.x = clamp(fighter.x, ARENA.leftWall, ARENA.rightWall);
  }
}

function endRound(match, winnerIndex, reason) {
  match.roundWinner = winnerIndex;
  match.roundEndReason = reason;
  match.phase = 'roundEnd';
  match.phaseFrames = 0;
  if (winnerIndex !== null) {
    match.fighters[winnerIndex].roundsWon++;
    match.banner = reason === 'ko' ? 'K.O.!' : 'TIME UP!';
    match.bannerSub = `${match.fighters[winnerIndex].def.name} takes Round ${match.round}`;
  } else {
    match.banner = 'DRAW';
    match.bannerSub = 'No round awarded — fight it again';
  }
}

function checkRoundEnd(match) {
  const [a, b] = match.fighters;
  if (a.health <= 0 && b.health <= 0) {
    endRound(match, null, 'ko');
    return true;
  }
  if (a.health <= 0) {
    endRound(match, 1, 'ko');
    return true;
  }
  if (b.health <= 0) {
    endRound(match, 0, 'ko');
    return true;
  }
  if (match.timerFrames <= 0) {
    if (a.health === b.health) endRound(match, null, 'time');
    else endRound(match, a.health > b.health ? 0 : 1, 'time');
    return true;
  }
  return false;
}

function updateFx(match) {
  for (const s of match.sparks) {
    s.x += s.vx;
    s.y += s.vy;
    s.vy += 0.22;
    s.life--;
  }
  match.sparks = match.sparks.filter((s) => s.life > 0 && s.y < ARENA.groundY + 30);
  for (const d of match.damageNumbers) {
    d.y -= 1.1;
    d.life--;
  }
  match.damageNumbers = match.damageNumbers.filter((d) => d.life > 0);
  if (match.shake > 0) match.shake *= 0.86;
}

// Advance the match one 60fps frame. `inputs` is [p1Input, p2Input], each
// { left, right, jump, block, punchPressed, kickPressed, jumpPressed }.
// Returns an array of hit events (with .sound: 'punch'|'kick'|'block') for audio.
export function updateMatch(match, inputs) {
  const events = [];
  match.phaseFrames++;

  if (match.phase === 'title' || match.phase === 'matchEnd') {
    updateFx(match);
    return events;
  }

  if (match.phase === 'intro') {
    if (match.phaseFrames >= COMBAT.roundIntroFrames) {
      match.phase = 'fight';
      match.phaseFrames = 0;
      match.banner = 'FIGHT!';
      match.bannerSub = '';
    }
    return events;
  }

  if (match.phase === 'roundEnd') {
    updateFx(match);
    if (match.phaseFrames >= COMBAT.roundEndFrames) {
      const [a, b] = match.fighters;
      const champ = a.roundsWon >= ARENA.roundsToWin ? 0 : b.roundsWon >= ARENA.roundsToWin ? 1 : -1;
      if (champ >= 0) {
        match.winner = champ;
        match.phase = 'matchEnd';
        match.phaseFrames = 0;
        match.banner = `${match.fighters[champ].def.name} WINS!`;
        match.bannerSub = `Match ${match.fighters[champ].roundsWon} – ${match.fighters[1 - champ].roundsWon} · press R to fight again`;
        events.push({ sound: 'win' });
      } else {
        match.round++;
        startRound(match);
      }
    }
    return events;
  }

  // phase === 'fight'
  if (match.hitstop > 0) {
    match.hitstop--;
    updateFx(match);
    return events;
  }
  match.timerFrames = Math.max(0, match.timerFrames - 1);
  const [a, b] = match.fighters;
  updateFighter(match, a, b, inputs[0]);
  updateFighter(match, b, a, inputs[1]);
  for (const [att, def] of [[a, b], [b, a]]) {
    const hit = resolveAttack(match, att, def);
    if (hit) events.push({ sound: hit.blocked ? 'block' : att.attackKind, blocked: hit.blocked, damage: hit.damage });
  }
  updateFx(match);
  checkRoundEnd(match);
  return events;
}

export function timerSeconds(match) {
  return Math.ceil(match.timerFrames / 60);
}
