// main.js — boot and the 60fps loop. One clear job: wire input, state, audio and
// rendering together and own the screen flow (title → intro → fight → round end
// → match end). All fight rules live in state.js; all pixels in render.js.
import { createMatch, startMatch, updateMatch } from './state.js';
import { createInput, playerInputs, RESTART_KEY, START_KEYS } from './input.js';
import { createAudio } from './audio.js';
import { drawScene } from './render.js';
import { sceneFromQuery } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = createAudio();
const input = createInput();

const params = new URLSearchParams(window.location.search);
const hasShot = params.has('shot');
const { match } = hasShot ? sceneFromQuery(window.location.search) : { match: createMatch(1) };

function playEvents(events) {
  for (const event of events) {
    if (event.sound === 'punch') audio.punch();
    else if (event.sound === 'kick') audio.kick();
    else if (event.sound === 'block') audio.block();
    else if (event.sound === 'win') audio.win();
  }
}

function startFight() {
  audio.unlock();
  audio.stopDrone();
  startMatch(match);
  audio.bell();
}

window.addEventListener('keydown', (event) => {
  input.onKeyDown(event);
  audio.unlock();
  if (event.code === RESTART_KEY && (match.phase === 'matchEnd' || match.phase === 'roundEnd')) {
    startFight();
    return;
  }
  if (START_KEYS.has(event.code) && match.phase === 'title') {
    startFight();
  }
});
window.addEventListener('keyup', (event) => input.onKeyUp(event));
canvas.addEventListener('pointerdown', () => {
  audio.unlock();
  if (match.phase === 'title' || match.phase === 'matchEnd') startFight();
});

if (match.phase === 'title') audio.startDrone();

let lastTime = 0;
let accumulator = 0;
const STEP = 1000 / 60;

function frame(time) {
  requestAnimationFrame(frame);
  if (!lastTime) lastTime = time;
  accumulator += Math.min(100, time - lastTime);
  lastTime = time;
  while (accumulator >= STEP) {
    accumulator -= STEP;
    const inputs = playerInputs(input);
    // Jump whoosh on the press edge, before the state consumes it.
    if (inputs[0].jumpPressed || inputs[1].jumpPressed) audio.jump();
    const events = updateMatch(match, inputs);
    // Bell on round start, gong on KO: infer from phase edges, throttled.
    if (match.phase === 'roundEnd' && match.roundEndReason === 'ko' && match.phaseFrames < 3) {
      audio.ko();
    }
    if (match.phase === 'fight' && match.phaseFrames === 1) audio.bell();
    playEvents(events);
    input.endFrame();
  }
  drawScene(ctx, match);
}

// Screenshot scenes are frozen poses: render once, no loop needed.
if (hasShot) {
  drawScene(ctx, match);
} else {
  requestAnimationFrame(frame);
}
