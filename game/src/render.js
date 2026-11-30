// render.js — all canvas drawing: the Emberwind arena, both fighters, HUD, sparks,
// damage numbers and every screen. One clear job: turn a match object into pixels.
// Fighters are drawn from code (no images): Rook is stocky with a headband and big
// fists; Mira is tall and slim with a long ponytail and a scarf.
import { ARENA, COMBAT } from './config.js';
import { timerSeconds } from './state.js';

const W = ARENA.width;
const H = ARENA.height;
const GROUND = ARENA.groundY;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage(ctx, match) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, '#2b1a4e');
  sky.addColorStop(0.45, '#7a2d5e');
  sky.addColorStop(0.8, '#e8632c');
  sky.addColorStop(1, '#ffb347');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND + 2);
  // Low sun and its glow.
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(480, 330, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 210, 62, 0.18)';
  ctx.beginPath();
  ctx.arc(480, 330, 110, 0, Math.PI * 2);
  ctx.fill();
  // Distant rooftops and torii-style gate, kept dark so sprites stay readable.
  ctx.fillStyle = '#3a1f4d';
  ctx.beginPath();
  ctx.moveTo(0, GROUND);
  ctx.lineTo(0, 380);
  ctx.lineTo(120, 340);
  ctx.lineTo(240, 385);
  ctx.lineTo(360, 350);
  ctx.lineTo(480, 390);
  ctx.lineTo(600, 350);
  ctx.lineTo(720, 385);
  ctx.lineTo(840, 345);
  ctx.lineTo(960, 380);
  ctx.lineTo(960, GROUND);
  ctx.closePath();
  ctx.fill();
  // Gate posts.
  ctx.fillStyle = '#241231';
  ctx.fillRect(430, 300, 14, 162);
  ctx.fillRect(516, 300, 14, 162);
  ctx.fillRect(410, 288, 140, 14);
  ctx.fillRect(424, 312, 112, 8);
  // Paper lanterns, gently swaying with the round clock (deterministic).
  const sway = Math.sin(match.timerFrames * 0.02) * 3;
  for (const lx of [150, 810]) {
    ctx.fillStyle = '#ff5a4e';
    ctx.beginPath();
    ctx.ellipse(lx + sway, 330, 16, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(lx + sway - 2, 306, 4, 6);
    ctx.fillRect(lx + sway - 2, 350, 4, 6);
  }
  // Wooden floor: warm planks, a flat fighting line, no clutter under the fighters.
  const floor = ctx.createLinearGradient(0, GROUND, 0, H);
  floor.addColorStop(0, '#8a5a33');
  floor.addColorStop(1, '#5e3a1e');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let y = GROUND + 18; y < H; y += 18) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(60, GROUND + 4);
  ctx.lineTo(900, GROUND + 4);
  ctx.stroke();
}

function drawHealthBar(ctx, fighter, index, match) {
  const barW = 380;
  const barH = 22;
  const y = 18;
  const x = index === 0 ? 24 : W - 24 - barW;
  const frac = Math.max(0, fighter.health / COMBAT.maxHealth);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 3, y - 3, barW + 6, barH + 6, 6);
  ctx.fill();
  ctx.fillStyle = '#3d0a0a';
  roundRect(ctx, x, y, barW, barH, 4);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, y, x, y + barH);
  grad.addColorStop(0, frac > 0.3 ? '#7dff6a' : '#ff5a4e');
  grad.addColorStop(1, frac > 0.3 ? '#2fae4e' : '#c22a1e');
  ctx.fillStyle = grad;
  if (index === 0) {
    roundRect(ctx, x, y, barW * frac, barH, 4);
  } else {
    roundRect(ctx, x + barW * (1 - frac), y, barW * frac, barH, 4);
  }
  ctx.fill();
  // Chip flash line at the bar's leading edge.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(index === 0 ? x + barW * frac - 2 : x + barW * (1 - frac), y, 3, barH);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = index === 0 ? 'left' : 'right';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(fighter.def.name.toUpperCase(), index === 0 ? x : x + barW, y + barH + 18);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(index === 0 ? 'P1 · A/D W S · F punch · G kick' : 'P2 · Arrows · K punch · L kick', index === 0 ? x : x + barW, y + barH + 34);
  // Round pips.
  for (let i = 0; i < ARENA.roundsToWin; i++) {
    ctx.beginPath();
    ctx.arc(index === 0 ? x + 12 + i * 22 : x + barW - 12 - i * 22, y + barH + 52, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < fighter.roundsWon ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawHud(ctx, match) {
  drawHealthBar(ctx, match.fighters[0], 0, match);
  drawHealthBar(ctx, match.fighters[1], 1, match);
  // Round timer in the middle.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(W / 2, 34, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = timerSeconds(match) <= 10 ? '#ff5a4e' : '#ffffff';
  ctx.fillText(String(timerSeconds(match)), W / 2, 35);
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(`ROUND ${match.round}`, W / 2, 76);
  ctx.textBaseline = 'alphabetic';
}

function drawFighter(ctx, fighter, match) {
  const def = fighter.def;
  const f = fighter.facing;
  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  ctx.scale(f, 1);
  const h = def.height;
  const w = def.width;
  const bob = fighter.state === 'idle' ? Math.sin(fighter.stateFrames * 0.09) * 2 : 0;
  const lean = fighter.state === 'hit' ? -0.22 : fighter.state === 'block' ? 0.08 : fighter.state === 'walk' ? 0.06 : 0;

  if (fighter.state === 'ko') {
    // Lying flat on the floor.
    ctx.rotate(-Math.PI / 2 + 0.12);
    ctx.translate(0, -h * 0.32);
  } else {
    ctx.rotate(lean);
    ctx.translate(0, bob);
  }

  const legSwing = fighter.state === 'walk' ? Math.sin(fighter.stateFrames * 0.35) * 10 : 0;
  const airTuck = fighter.state === 'jump' ? 14 : 0;
  // Legs.
  ctx.fillStyle = def.dark;
  ctx.fillRect(-w * 0.28 + legSwing * 0.4, -34 + airTuck * 0.4, 12, 34 - airTuck * 0.4);
  ctx.fillRect(w * 0.12 - legSwing * 0.4, -34 + airTuck * 0.4, 12, 34 - airTuck * 0.4);
  // Torso: Rook is broad, Mira is narrow.
  ctx.fillStyle = def.body;
  roundRect(ctx, -w / 2, -h + 26, w, h - 58, def.id === 'rook' ? 12 : 16);
  ctx.fill();
  // Belt / sash.
  ctx.fillStyle = def.accent;
  ctx.fillRect(-w / 2, -h + 52, w, 7);
  // Arms and the attack pose.
  const attacking = fighter.state === 'attack';
  const move = attacking ? def[fighter.attackKind] : null;
  const extended = attacking && fighter.stateFrames >= move.startup && fighter.stateFrames < move.startup + move.active;
  const winding = attacking && fighter.stateFrames < move.startup;
  ctx.fillStyle = def.body;
  if (fighter.attackKind === 'kick' && attacking) {
    // Extended leg for the kick, other leg planted.
    ctx.fillRect(-w * 0.28, -34, 12, 34);
    ctx.save();
    ctx.translate(w * 0.2, -30);
    ctx.rotate(extended ? -1.35 : winding ? 0.5 : -0.4);
    ctx.fillRect(0, -6, w * 0.95, 12);
    ctx.fillStyle = def.dark;
    ctx.fillRect(w * 0.95 - 8, -8, 12, 16);
    ctx.restore();
    // Arms tucked for balance.
    ctx.fillRect(-w / 2 - 8, -h + 40, 10, 26);
  } else {
    // Rear arm stays home; lead arm punches or guards.
    ctx.fillRect(-w / 2 - 8, -h + 40, 10, 26);
    if (fighter.attackKind === 'punch' && attacking) {
      ctx.save();
      ctx.translate(w * 0.2, -h + 52);
      ctx.fillRect(0, -6, extended ? 44 : winding ? -6 : 12, 12);
      ctx.fillStyle = def.trim;
      ctx.beginPath();
      ctx.arc(extended ? 48 : winding ? -2 : 16, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (fighter.state === 'block') {
      ctx.fillStyle = def.trim;
      ctx.fillRect(w * 0.1, -h + 34, 12, 34);
      ctx.fillRect(w * 0.1, -h + 62, 12, 30);
    } else {
      ctx.fillRect(w * 0.22, -h + 40, 10, 26);
      ctx.fillStyle = def.trim;
      ctx.beginPath();
      ctx.arc(w * 0.27, -h + 38, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Head.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(w * 0.08, -h + 14, 13, 0, Math.PI * 2);
  ctx.fill();
  // Hair / silhouette: Rook's spiky topknot and headband tails; Mira's long ponytail.
  ctx.fillStyle = def.id === 'rook' ? '#2a1608' : '#12233a';
  if (def.id === 'rook') {
    ctx.beginPath();
    ctx.moveTo(w * 0.08 - 13, -h + 10);
    ctx.lineTo(w * 0.08 - 4, -h - 4);
    ctx.lineTo(w * 0.08 + 4, -h + 2);
    ctx.lineTo(w * 0.08 + 13, -h - 2);
    ctx.lineTo(w * 0.08 + 13, -h + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.fillRect(w * 0.08 - 14, -h + 4, 28, 5);
    ctx.fillRect(w * 0.08 - 16, -h + 9, 5, 18 + Math.sin(fighter.stateFrames * 0.2) * 3);
    ctx.fillRect(w * 0.08 - 10, -h + 9, 4, 14);
  } else {
    ctx.beginPath();
    ctx.arc(w * 0.08, -h + 8, 13, Math.PI, Math.PI * 2);
    ctx.fill();
    const sway = Math.sin(fighter.stateFrames * 0.15) * 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.08 - 10, -h + 6);
    ctx.quadraticCurveTo(w * 0.08 - 26 + sway, -h + 34, w * 0.08 - 18 + sway, -h + 58);
    ctx.lineTo(w * 0.08 - 6, -h + 52);
    ctx.quadraticCurveTo(w * 0.08 - 12, -h + 28, w * 0.08 - 2, -h + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.moveTo(w * 0.08 + 12, -h + 22);
    ctx.quadraticCurveTo(w * 0.08 + 30, -h + 40, w * 0.08 + 22 + sway, -h + 62);
    ctx.lineTo(w * 0.08 + 14, -h + 58);
    ctx.quadraticCurveTo(w * 0.08 + 18, -h + 38, w * 0.08 + 10, -h + 26);
    ctx.closePath();
    ctx.fill();
  }
  // Eyes: determined, facing the foe.
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(w * 0.08 + 4, -h + 12, 3, 4);
  // Block shimmer: a visible guard arc so a block always reads.
  if (fighter.state === 'block') {
    ctx.strokeStyle = 'rgba(184, 241, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w * 0.3, -h + 52, 30, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.stroke();
  }
  ctx.restore();

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(fighter.x, GROUND + 8, w * 0.62, 6, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFx(ctx, match) {
  for (const s of match.sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff9d00';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(s.x - s.vx * 2, s.y - s.vy * 2);
    ctx.lineTo(s.x + s.vx * 2, s.y + s.vy * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const d of match.damageNumbers) {
    ctx.globalAlpha = Math.min(1, d.life / 18);
    ctx.font = d.blocked ? 'bold 15px system-ui, sans-serif' : 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = d.blocked ? '#b8f1ff' : '#ffd23e';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 4;
    ctx.strokeText(d.text, d.x, d.y);
    ctx.fillText(d.text, d.x, d.y);
  }
  ctx.globalAlpha = 1;
}

function drawBanner(ctx, match) {
  const show = match.phase === 'intro' || match.phase === 'roundEnd' || match.phase === 'matchEnd'
    || (match.phase === 'fight' && match.phaseFrames < 40 && match.banner === 'FIGHT!');
  if (!show) return;
  ctx.save();
  ctx.textAlign = 'center';
  const big = match.phase === 'matchEnd' || match.banner === 'K.O.!';
  ctx.font = `bold ${big ? 64 : 52}px system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 190, W, big ? 120 : 108);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 190, W, big ? 120 : 108);
  ctx.fillStyle = match.banner === 'K.O.!' ? '#ff5a4e' : '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.lineWidth = 8;
  ctx.strokeText(match.banner, W / 2, 252);
  ctx.fillText(match.banner, W / 2, 252);
  if (match.bannerSub) {
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillStyle = '#ffd23e';
    ctx.fillText(match.bannerSub, W / 2, 284);
  }
  ctx.restore();
}

function drawTitleScreen(ctx, match) {
  ctx.fillStyle = 'rgba(20, 8, 40, 0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.lineWidth = 8;
  ctx.strokeText('EMBERWIND CLASH', W / 2, 150);
  ctx.fillText('EMBERWIND CLASH', W / 2, 150);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Two fighters. One arena. Best of three rounds.', W / 2, 190);
  // Fighter cards.
  const cards = [
    { def: match.fighters[0].def, x: 190, keys: 'A / D move · W jump · S block · F punch · G kick' },
    { def: match.fighters[1].def, x: 770, keys: '← / → move · ↑ jump · ↓ block · K punch · L kick' },
  ];
  for (const card of cards) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    roundRect(ctx, card.x - 150, 220, 300, 150, 12);
    ctx.fill();
    ctx.strokeStyle = card.def.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillStyle = card.def.accent;
    ctx.fillText(card.def.name, card.x, 258);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(card.def.title, card.x, 282);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#d8d8d8';
    ctx.fillText(card.keys, card.x, 312);
    ctx.fillText('Punch: fast, short, light  ·  Kick: slow, long, heavy', card.x, 338);
  }
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  const pulse = 0.6 + Math.sin(match.phaseFrames * 0.08) * 0.4;
  ctx.globalAlpha = pulse;
  ctx.fillText('CLICK OR PRESS ENTER TO FIGHT', W / 2, 430);
  ctx.globalAlpha = 1;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('Block cuts any hit to 1 chip damage · First to 2 rounds wins · R restarts', W / 2, 462);
}

function drawMatchEnd(ctx, match) {
  ctx.fillStyle = 'rgba(20, 8, 40, 0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  // Dark panel behind the score / restart lines so they never sit on top of
  // the winner's sprite or the torii gate behind them.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  roundRect(ctx, W / 2 - 270, 316, 540, 88, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  const champ = match.fighters[match.winner];
  const loser = match.fighters[1 - match.winner];
  ctx.fillText(`Final score  ${champ.roundsWon} – ${loser.roundsWon}`, W / 2, 340);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('Press R or click to fight again', W / 2, 380);
}

// Full frame: stage, fighters, effects, HUD, banners and screens.
export function drawScene(ctx, match) {
  ctx.save();
  if (match.shake > 0.4) {
    const mag = match.shake;
    ctx.translate(Math.sin(match.phaseFrames * 1.7) * mag, Math.cos(match.phaseFrames * 2.3) * mag * 0.6);
  }
  drawStage(ctx, match);
  for (const fighter of match.fighters) drawFighter(ctx, fighter, match);
  drawFx(ctx, match);
  drawHud(ctx, match);
  drawBanner(ctx, match);
  ctx.restore();
  if (match.phase === 'title') drawTitleScreen(ctx, match);
  if (match.phase === 'matchEnd') drawMatchEnd(ctx, match);
}
