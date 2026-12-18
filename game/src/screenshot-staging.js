// Deterministic screenshot states, reached with ?shot=cover|title|win|loss.
// Each preset is a real run state pushed to a believable moment — the cover is
// a turn-5 board with resonance live, a ladder just completed, Sable's ghost
// incoming and one hand card lifted — never a mocked image.

import { makeUnit } from './card-catalog.js';
import { previewEnemyIntent } from './enemy-intent-planner.js';
import { scoreRunVictory } from './run-progression.js';

export function parseShotQuery(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || 1);
  return { shot: ['cover', 'title', 'win', 'loss'].includes(shot) ? shot : null, seed };
}

function place(state, side, lane, slot, cardId, hp, shield = 0) {
  const unit = makeUnit(cardId);
  if (hp !== undefined) unit.hp = hp;
  unit.shield = shield;
  state.lanes[lane][side][slot] = unit;
  return unit;
}

function stageCoverBoard(state) {
  state.phase = 'battle';
  state.turn = 5;
  state.playerLife = 17;
  state.enemyLife = 11;
  state.score = 1240;
  state.maxEnergy = 5;
  state.energy = 2;
  state.kills = 3;
  state.totalDamage = 13;
  state.bestCombo = 18;
  state.laddersCompleted = 1;
  state.ladder = [1, 2, 3];
  state.ladderJustCompleted = true;
  state.banner = 'LADDER 1-2-3! +2 ENERGY · DRAW 1';
  state.message = 'SABLE STRIKES LANE 2 — block the ghost or race Lane 3.';
  state.log = ['Zephyr Ace → Lane 3 front (+1 energy).', 'Cost Ladder complete: refund + draw.', 'Flare Duelist burned Reef Warden.'];
  // Lane 1: Ember resonance for the player vs a Tide wall.
  place(state, 'player', 0, 'front', 'flare-duelist', 3);
  place(state, 'player', 0, 'support', 'cinder-imp', 2);
  place(state, 'enemy', 0, 'front', 'reef-warden', 4, 2);
  place(state, 'enemy', 0, 'support', 'tide-sprite', 3);
  // Lane 2: Thorn resonance holding the centre; Sable's ghost lands here.
  place(state, 'player', 1, 'front', 'vine-lancer', 4);
  place(state, 'player', 1, 'support', 'briar-scout', 2, 1);
  place(state, 'enemy', 1, 'support', 'gale-pick', 1);
  // Lane 3: Gale ace racing an Ember brute.
  place(state, 'player', 2, 'front', 'zephyr-ace', 3);
  place(state, 'enemy', 2, 'front', 'magma-brute', 5);
  place(state, 'enemy', 2, 'support', 'cinder-imp', 2);
  state.hand = ['storm-dancer', 'undertow', 'grove-titan', 'tide-sprite', 'tempest'];
  state.enemyHand = ['sable-pyro', 'storm-dancer', 'thorn-queen', 'undertow', 'briar-scout'];
  state.selected = 0;
  state.focusLane = 1;
  state.focusSlot = 'front';
  state.intent = {
    cardId: 'sable-pyro', handIndex: 0, lane: 1, slot: 'front', power: 7,
    text: 'SABLE STRIKES LANE 2 — 7 INCOMING',
  };
  return state;
}

function stageVictory(state) {
  stageCoverBoard(state);
  state.phase = 'victory';
  state.turn = 9;
  state.playerLife = 14;
  state.enemyLife = 0;
  state.totalDamage = 27;
  state.bestCombo = 24;
  state.kills = 7;
  state.score = scoreRunVictory({ ...state, score: 2180 });
  state.banner = 'VICTORY — SABLE FOLDS';
  state.intent = null;
  return state;
}

function stageDefeat(state) {
  stageCoverBoard(state);
  state.phase = 'defeat';
  state.turn = 8;
  state.playerLife = 0;
  state.enemyLife = 9;
  state.totalDamage = 15;
  state.bestCombo = 12;
  state.score = 860;
  state.defeatCause = "Sable's telegraphed Pyre Herald broke Lane 2 for 7 — the ghost you left unblocked.";
  state.banner = 'DEFEAT';
  return state;
}

export function stageScreenshot(state, shot) {
  if (shot === 'title') {
    state.phase = 'title';
    state.draftChoices = ['magma-brute', 'thorn-queen', 'tempest'];
    return state;
  }
  if (shot === 'cover') return stageCoverBoard(state);
  if (shot === 'win') return stageVictory(state);
  if (shot === 'loss') return stageDefeat(state);
  return state;
}

export { previewEnemyIntent };
