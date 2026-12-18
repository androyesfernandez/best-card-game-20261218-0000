// One duel, start to finish: title, opening draft, turns of play against
// Sable's telegraphed ghost, combat, materialisation, the next draft, and the
// victory or defeat reckoning. All rules live here and in the resolver; the
// renderer only draws what this state says.

import { cardById, makeUnit } from './card-catalog.js';
import { calculateComboMultiplier, recordLadderPlay } from './combo-chain-engine.js';
import { addDraftPick, buildEnemyDeck, buildStarterDeck, draftRewardChoices, drawCards, isDraftTurn } from './deckbuilder-draft.js';
import { previewEnemyIntent } from './enemy-intent-planner.js';
import { resolveLaneCombat } from './lane-combat-resolver.js';
import { createSeededRandom } from './seeded-random.js';
import { trumpFactionForTurn } from './trump-rotation.js';

export const STARTING_LIFE = 24;
export const HAND_SIZE = 5;

function emptyLane() {
  return { player: { front: null, support: null }, enemy: { front: null, support: null } };
}

export function energyForTurn(turn) {
  return Math.min(7, 3 + Math.floor((turn - 1) / 2));
}

export function createRun(seed) {
  const random = createSeededRandom(seed);
  const state = {
    seed, random,
    phase: 'title',
    turn: 1,
    playerLife: STARTING_LIFE,
    enemyLife: STARTING_LIFE,
    score: 0,
    energy: energyForTurn(1),
    maxEnergy: energyForTurn(1),
    hand: [], deck: buildStarterDeck(random), discard: [], drafted: [],
    enemyHand: [], enemyDeck: buildEnemyDeck(random),
    lanes: [emptyLane(), emptyLane(), emptyLane()],
    intent: null,
    ladder: [], laddersCompleted: 0, ladderJustCompleted: false,
    selected: -1, focusLane: 1, focusSlot: 'front',
    draftChoices: [], draftTitle: '',
    banner: '', message: 'Captain Sable shuffles. She always shows her next card.',
    log: [], lastEvents: [],
    kills: 0, totalDamage: 0, damageTaken: 0, bestCombo: 0, cardsPlayed: 0,
    defeatCause: '', muted: false, helpReturn: 'battle',
  };
  drawCards(state, HAND_SIZE);
  for (let i = 0; i < HAND_SIZE && state.enemyDeck.length > 0; i += 1) {
    state.enemyHand.push(state.enemyDeck.pop());
  }
  state.draftChoices = draftRewardChoices(state, random);
  state.draftTitle = 'OPENING GAMBIT — DRAFT 1 OF 3';
  return state;
}

export function beginDraft(state) {
  state.phase = 'draft';
  return state;
}

export function pickDraftCard(state, index) {
  const cardId = state.draftChoices[index];
  if (!cardId) return null;
  const card = addDraftPick(state, cardId);
  state.draftChoices = [];
  state.phase = 'battle';
  state.message = `${card.name} joins your deck. Answer Sable's ghost.`;
  if (!state.intent) state.intent = previewEnemyIntent(state);
  return card;
}

function applyOnPlayAbility(state, card, laneIndex, unit) {
  const lane = state.lanes[laneIndex];
  const notes = [];
  const burn = { burn1: 1, burn2: 2, burn3: 3 }[card.ability] || 0;
  if (burn > 0) {
    const target = lane.enemy.front;
    if (target) {
      target.hp -= burn;
      notes.push(`burn ${burn} on ${cardById(target.cardId).name}`);
      if (target.hp <= 0) {
        state.discard.push(target.cardId);
        lane.enemy.front = lane.enemy.support;
        lane.enemy.support = null;
        state.kills += 1;
        notes.push('front destroyed');
      }
    } else {
      state.enemyLife -= 1;
      state.totalDamage += 1;
      notes.push('burn singes Sable for 1');
    }
  }
  if (card.ability === 'heal2' || card.ability === 'heal3') {
    const amount = card.ability === 'heal2' ? 2 : 3;
    state.playerLife = Math.min(STARTING_LIFE, state.playerLife + amount);
    notes.push(`healed ${amount}`);
  }
  if (card.ability === 'shield1' || card.ability === 'shield2') {
    unit.shield += card.ability === 'shield1' ? 1 : 2;
    notes.push(`shield ${unit.shield}`);
  }
  if (card.ability === 'draw1') {
    drawCards(state, 1);
    notes.push('drew a card');
  }
  if (card.ability === 'energy1') {
    state.energy += 1;
    notes.push('+1 energy');
  }
  return notes;
}

export function canPlayCard(state, handIndex, laneIndex, slot) {
  if (state.phase !== 'battle') return 'not in battle';
  const cardId = state.hand[handIndex];
  if (!cardId) return 'no card selected';
  const card = cardById(cardId);
  if (card.cost > state.energy) return `needs ${card.cost} energy`;
  if (state.lanes[laneIndex].player[slot]) return 'slot occupied';
  return null;
}

export function playCardToLane(state, handIndex, laneIndex, slot) {
  const problem = canPlayCard(state, handIndex, laneIndex, slot);
  if (problem) {
    state.message = `Cannot play there: ${problem}.`;
    return null;
  }
  const cardId = state.hand.splice(handIndex, 1)[0];
  const card = cardById(cardId);
  state.energy -= card.cost;
  state.cardsPlayed += 1;
  const unit = makeUnit(cardId);
  unit.bornTurn = state.turn;
  state.lanes[laneIndex].player[slot] = unit;
  const notes = applyOnPlayAbility(state, card, laneIndex, unit);
  const ladder = recordLadderPlay(state, card.cost);
  state.ladderJustCompleted = ladder.completed;
  if (ladder.completed) {
    state.energy += 2;
    drawCards(state, 1);
    state.score += 60;
    state.banner = 'COST LADDER 1-2-3! +2 ENERGY, DRAW 1';
  }
  state.selected = -1;
  state.message = `${card.name} → Lane ${laneIndex + 1} ${slot}${notes.length ? ` (${notes.join(', ')})` : ''}.`;
  state.log.unshift(state.message);
  checkDuelEnd(state);
  return { card, lane: laneIndex, slot, ladder };
}

function materialiseIntent(state, events) {
  if (!state.intent) return;
  const { cardId, lane, slot } = state.intent;
  const handIndex = state.enemyHand.indexOf(cardId);
  if (handIndex >= 0) state.enemyHand.splice(handIndex, 1);
  let targetLane = lane;
  let targetSlot = slot;
  if (state.lanes[targetLane].enemy[targetSlot]) {
    targetSlot = slot === 'front' ? 'support' : 'front';
  }
  if (state.lanes[targetLane].enemy[targetSlot]) {
    const open = state.lanes.findIndex((l) => !l.enemy.front || !l.enemy.support);
    if (open === -1) return;
    targetLane = open;
    targetSlot = state.lanes[open].enemy.front ? 'support' : 'front';
  }
  const unit = makeUnit(cardId);
  unit.bornTurn = state.turn;
  state.lanes[targetLane].enemy[targetSlot] = unit;
  events.push({ kind: 'materialise', lane: targetLane, slot: targetSlot, cardId });
  if (state.enemyDeck.length > 0 && state.enemyHand.length < 6) {
    state.enemyHand.push(state.enemyDeck.pop());
  }
  state.intent = null;
}

export function endPlayerTurn(state) {
  if (state.phase !== 'battle') return [];
  const damageBefore = state.totalDamage;
  const events = resolveLaneCombat(state);
  const turnDamage = state.totalDamage - damageBefore;
  const multiplier = calculateComboMultiplier(state);
  const comboValue = Math.round(turnDamage * multiplier);
  state.bestCombo = Math.max(state.bestCombo, comboValue);
  state.score += comboValue * 10 + events.filter((e) => e.killed && e.side === 'player').length * 25;
  state.lastEvents = events;
  state.ladder = [];
  state.ladderJustCompleted = false;
  if (checkDuelEnd(state)) return events;
  materialiseIntent(state, events);
  if (checkDuelEnd(state)) return events;
  state.turn += 1;
  state.maxEnergy = energyForTurn(state.turn);
  state.energy = state.maxEnergy;
  drawCards(state, state.hand.length < HAND_SIZE ? 2 : 1);
  state.intent = previewEnemyIntent(state);
  const trump = trumpFactionForTurn(state.turn);
  state.banner = `TURN ${state.turn} — ${trump.toUpperCase()} TRUMP`;
  state.message = state.intent ? state.intent.text : 'Sable hesitates…';
  if (isDraftTurn(state.turn)) {
    state.draftChoices = draftRewardChoices(state, state.random);
    state.draftTitle = `TURN ${state.turn} — DRAFT 1 OF 3`;
    state.phase = 'draft';
  }
  return events;
}

export function scoreRunVictory(state) {
  return state.score + state.playerLife * 40 + Math.max(0, 30 - state.turn) * 15;
}

export function checkDuelEnd(state) {
  if (state.enemyLife <= 0 && state.phase !== 'victory') {
    state.enemyLife = Math.max(0, state.enemyLife);
    state.phase = 'victory';
    state.score = scoreRunVictory(state);
    state.banner = 'VICTORY — SABLE FOLDS';
    return true;
  }
  if (state.playerLife <= 0 && state.phase !== 'defeat') {
    state.playerLife = 0;
    state.phase = 'defeat';
    state.defeatCause = state.intent
      ? `Sable's telegraphed ${cardById(state.intent.cardId).name} broke Lane ${state.intent.lane + 1}.`
      : 'Your lanes collapsed under steady pressure.';
    state.banner = 'DEFEAT';
    return true;
  }
  return state.phase === 'victory' || state.phase === 'defeat';
}

export function restartRun(state, seed) {
  const fresh = createRun(seed ?? state.seed + 1);
  fresh.muted = state.muted;
  return fresh;
}
