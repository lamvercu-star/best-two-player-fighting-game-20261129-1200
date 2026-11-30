# Emberwind Clash — Two-Player Fighting Game

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![make.fun rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/lamvercu-star/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![make.fun reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/lamvercu-star/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Emberwind Clash** is an original two-player fighting game that runs entirely
offline in a desktop browser. Two fighters share one screen and one keyboard in
a sunset dojo arena: **Rook Ember**, a stocky ember brawler with the best jab in
the game, against **Mira Gale**, a tall, fast gale dancer with a long sweeping
roundhouse kick. Every fighter, the stage, the sparks and every sound are drawn
and synthesized in code — no libraries, no external assets, no network requests.

A match is best of three rounds, 60 seconds a round. Punch is fast, short and
light; kick is slow, long and heavy, with bigger hitstop, knockback and screen
shake. Holding block cuts any hit to 1 chip damage and shows a visible guard
arc. Jumps carry air attacks, inputs are buffered so a press is never eaten,
and hits land with freeze frames, sparks, damage numbers and knockback. Health
hits zero and the round ends with a K.O. banner; run out the clock and the
healthier fighter takes the round.

## Controls

| Action | Player 1 — Rook Ember | Player 2 — Mira Gale |
| ------ | --------------------- | -------------------- |
| Move left / right | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Punch (fast, short, light) | F | K |
| Kick (slow, long, heavy) | G | L |
| Start / restart | Click, Enter, or R | Click, Enter, or R |

## How to play

1. Click the arena (or press Enter) to start. Round 1 begins after a short intro.
2. Walk into range and trade blows. Punches come out in a few frames and recover
   fast, so they win up close; kicks reach almost twice as far and hit much
   harder, but their long startup and recovery leave you open if they whiff.
3. Hold block when you expect a hit — you only take 1 chip damage — but you
   cannot block while attacking or in the air, and blocking does not stop
   knockback entirely.
4. Jump over a kick, or meet your rival in the air with an air attack.
5. Win the round by KO or by having more health when the 60-second timer ends.
   First to 2 round wins takes the match; press R or click to fight again.

## How to run

Serve `game/` with any static HTTP server and open it in desktop Chrome:

```sh
node serve.ts
# then open http://localhost:8080
```

Or hand the entry in exactly as the grader does:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Deterministic screenshot scenes (same frame every time) are available at
`?shot=title|fight|ko|win&seed=1`, for example
`http://localhost:8080/?shot=fight&seed=1`.

## How this game was made

The game was written from scratch in this session as plain ES modules with no
libraries and no build step, split into files with one clear job each. The
fight itself lives in `game/src/state.js`, which holds no canvas or DOM code at
all: it models each fighter's position, velocity, facing, health and state
(idle, walk, jump, attack, block, hit, KO), resolves attacks only during their
active frames against a reach measured from the fighters' positions, applies
chip damage through blocks, hitstop, knockback and stun, and advances rounds,
the 60-second timer and the best-of-three match. Because the rules are pure
functions over data, the whole fight could be driven headlessly in Node — a
scripted series of punches really does drain health to zero, trigger the K.O.
banner and advance the round counter, which is how the round flow was verified
before any screenshot was taken.

The numbers live apart from the rules in `game/src/config.js`: Rook's jab
(7 damage, 66 reach, 4-frame startup) against Mira's flicker jab (5 damage,
58 reach, 3-frame startup), and their kicks (12 and 14 damage, up to 98 reach,
9–10 frame startup) give the two fighters genuinely different matchups instead
of reskins. Randomness is a seeded mulberry32 generator from the same file, so
spark scatter and lantern sway are reproducible from a seed rather than
`Math.random`. `game/src/input.js` turns raw keyboard events into per-frame
snapshots with edge-triggered presses and a 7-frame input buffer, so a punch
pressed a moment early still comes out. `game/src/render.js` draws everything
from code — the sunset arena, the two distinct silhouettes (Rook's broad frame,
headband and big fists; Mira's tall frame, ponytail and scarf), health bars,
round pips, timer, sparks, damage numbers and banners — and `game/src/audio.js`
synthesizes every sound with WebAudio oscillators and filtered noise, so there
are no audio files at all. `game/src/shots.js` poses the title, mid-fight, KO
and match-win moments deterministically from a `?shot=` URL, and
`game/src/main.js` only wires the pieces together on a fixed 60fps loop.
`main.ts` at the repo root copies `game/` and `screenshots/` to the output
directory and writes the dossier with the vendored make.fun library.

Built by an AI agent for [make.fun](https://make.fun).
