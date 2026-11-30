// shots.js — deterministic screenshot scenes, driven by the URL query:
//   ?shot=title|fight|ko|win&seed=1
// One clear job: build a match object already posed in the named moment, so the
// screenshot agent (and anyone opening the link) gets the same frame every time.
// Nothing here is random beyond the match's own seeded RNG.
import { ARENA, COMBAT } from './config.js';
import { createMatch, startMatch, updateMatch } from './state.js';

function idleInput() {
  return { left: false, right: false, jump: false, block: false, punchPressed: false, kickPressed: false, jumpPressed: false };
}

function fightStep(match, p1, p2) {
  updateMatch(match, [p1, p2]);
}

// Pose a mid-fight exchange: Rook's kick landing on Mira, sparks flying, both
// health bars already dented, timer mid-round.
function poseFight(match) {
  startMatch(match);
  const rookPunch = { ...idleInput(), punchPressed: true };
  const miraKick = { ...idleInput(), kickPressed: true };
  for (let i = 0; i < 90; i++) fightStep(match, idleInput(), idleInput());
  // Walk the fighters together, then trade blows.
  for (let i = 0; i < 40; i++) fightStep(match, { ...idleInput(), right: true }, { ...idleInput(), left: true });
  fightStep(match, rookPunch, idleInput());
  for (let i = 0; i < 12; i++) fightStep(match, idleInput(), idleInput());
  fightStep(match, idleInput(), miraKick);
  for (let i = 0; i < 14; i++) fightStep(match, idleInput(), idleInput());
  fightStep(match, { ...idleInput(), kickPressed: true }, idleInput());
  for (let i = 0; i < 8; i++) fightStep(match, idleInput(), idleInput());
  match.phase = 'fight';
  match.phaseFrames = 20;
  match.banner = '';
}

// Pose a knockout: Mira at 0 health, Rook standing over her, K.O. banner up.
function poseKo(match) {
  poseFight(match);
  const [rook, mira] = match.fighters;
  mira.health = 1;
  rook.x = mira.x - 70;
  rook.facing = 1;
  mira.facing = -1;
  fightStep(match, { ...idleInput(), kickPressed: true }, idleInput());
  for (let i = 0; i < 30; i++) fightStep(match, idleInput(), idleInput());
}

// Pose the match-end screen: Rook has taken two rounds and the match.
function poseWin(match) {
  poseKo(match);
  const [rook, mira] = match.fighters;
  // The KO in poseKo already gave Rook one round; hand him the second here so
  // the round-end transition crowns him instead of starting another round.
  rook.roundsWon = ARENA.roundsToWin;
  mira.roundsWon = 1;
  match.round = 3;
  // Finish the KO round, let the round-end timer run out, then settle on matchEnd.
  for (let i = 0; i < COMBAT.roundEndFrames + 5; i++) fightStep(match, idleInput(), idleInput());
  match.phase = 'matchEnd';
  match.phaseFrames = 60;
  match.banner = `${rook.def.name} WINS!`;
  match.bannerSub = `Match ${rook.roundsWon} – ${mira.roundsWon} · press R to fight again`;
}

export function sceneFromQuery(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot') || 'title';
  const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
  const match = createMatch(seed);
  if (shot === 'fight') poseFight(match);
  else if (shot === 'ko') poseKo(match);
  else if (shot === 'win') poseWin(match);
  else match.phase = 'title';
  return { match, shot };
}

export function currentShotName() {
  return new URLSearchParams(window.location.search).get('shot') || 'title';
}
