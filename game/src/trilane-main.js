// TRILANE bootstrap: wires run state, renderer, input, sound and animation
// into one playable duel. Also honours ?shot= staging for screenshots and
// ?seed= for replayable duels.

import { confettiCardBurst, directCombatAnimations } from './battle-animation-director.js';
import { renderGame } from './battle-renderer.js';
import { bindInputController } from './input-controller.js';
import {
  beginDraft, createRun, endPlayerTurn, pickDraftCard, playCardToLane, restartRun,
} from './run-progression.js';
import { parseShotQuery, stageScreenshot } from './screenshot-staging.js';
import { SynthAudio } from './synth-audio.js';

const root = document.getElementById('stage');
const audio = new SynthAudio();
const { shot, seed } = parseShotQuery(window.location.search);
let state = createRun(seed);
if (shot) stageScreenshot(state, shot);

function draw() {
  state.muted = audio.muted;
  renderGame(state, root);
  if (state.phase === 'victory') {
    confettiCardBurst(root.querySelector('.fx-layer'));
  }
}

const actions = {
  selectCard(index) {
    if (state.phase !== 'battle' || !state.hand[index]) return;
    state.selected = state.selected === index ? -1 : index;
    audio.playMotif('select');
    draw();
  },
  playToSlot(lane, slot) {
    state.focusLane = lane;
    state.focusSlot = slot;
    if (state.selected < 0) { draw(); return; }
    const result = playCardToLane(state, state.selected, lane, slot);
    audio.playMotif(result ? (result.ladder.completed ? 'combo' : 'play') : 'error');
    draw();
  },
  playFocused() {
    actions.playToSlot(state.focusLane, state.focusSlot);
  },
  focusLane(lane) {
    state.focusLane = lane;
    draw();
  },
  focusSlot(slot) {
    state.focusSlot = slot;
    draw();
  },
  endTurn() {
    if (state.phase !== 'battle') return;
    const events = endPlayerTurn(state);
    audio.playMotif(state.phase === 'victory' ? 'victory'
      : state.phase === 'defeat' ? 'defeat' : 'strike');
    draw();
    directCombatAnimations(root.querySelector('.fx-layer'), events);
    if (state.intent) window.setTimeout(() => audio.playMotif('ghost'), 500);
  },
  startDuel() {
    if (state.phase !== 'title') return;
    beginDraft(state);
    audio.playMotif('draft');
    draw();
  },
  pickDraft(index) {
    if (state.phase !== 'draft') return;
    pickDraftCard(state, index);
    audio.playMotif('play');
    draw();
  },
  toggleHelp() {
    if (state.phase === 'help') state.phase = state.helpReturn;
    else if (state.phase === 'battle' || state.phase === 'title') {
      state.helpReturn = state.phase;
      state.phase = 'help';
    }
    draw();
  },
  toggleMute() {
    audio.toggleMute();
    draw();
  },
  restart() {
    state = restartRun(state);
    draw();
  },
};

bindInputController(root, actions);
draw();

// Exposed for headless verification of the full duel flow.
window.trilane = { getState: () => state, actions };
