// TRILANE's two combos. Resonance: a Front and Support of one faction in a lane
// fight at +2 power with a faction bonus. Cost Ladder: play costs 1, then 2,
// then 3 in a single turn to refund energy and draw — the pips by your hand
// light up as the ladder climbs.

import { cardById, FACTIONS } from './card-catalog.js';

export const RESONANCE_POWER_BONUS = 2;
export const LADDER_STEPS = [1, 2, 3];

export function laneHasResonance(laneSide) {
  if (!laneSide.front || !laneSide.support) return false;
  return cardById(laneSide.front.cardId).faction === cardById(laneSide.support.cardId).faction;
}

export function resonanceFaction(laneSide) {
  if (!laneHasResonance(laneSide)) return null;
  return FACTIONS[cardById(laneSide.front.cardId).faction];
}

export function countResonantLanes(lanes, side) {
  return lanes.filter((lane) => laneHasResonance(lane[side])).length;
}

// Records one played card against the ladder. Returns what the play earned:
// progress pips for the UI, and the reward when the 1-2-3 chain completes.
export function recordLadderPlay(state, cost) {
  const expected = LADDER_STEPS[state.ladder.length];
  if (cost === expected) {
    state.ladder.push(cost);
  } else if (cost === LADDER_STEPS[0]) {
    state.ladder = [cost];
  } else {
    state.ladder = [];
  }
  const completed = state.ladder.length === LADDER_STEPS.length;
  if (completed) {
    state.ladder = [];
    state.laddersCompleted += 1;
  }
  return { pips: completed ? LADDER_STEPS.slice() : state.ladder.slice(), completed };
}

export function ladderPips(state) {
  return LADDER_STEPS.map((step, index) => ({ step, lit: index < state.ladder.length }));
}

// Score multiplier for a turn's damage: resonance lanes and completed ladders
// are what separate a good turn from a great one.
export function calculateComboMultiplier(state) {
  const resonance = countResonantLanes(state.lanes, 'player');
  return 1 + resonance * 0.5 + (state.ladderJustCompleted ? 1 : 0);
}

export function comboBannerText(state) {
  const parts = [];
  const resonance = countResonantLanes(state.lanes, 'player');
  if (resonance > 0) parts.push(`RESONANCE x${resonance} (+2 POWER)`);
  if (state.ladderJustCompleted) parts.push('COST LADDER 1-2-3!');
  if (state.ladder.length > 0 && !state.ladderJustCompleted) parts.push(`LADDER ${state.ladder.join('-')}…`);
  return parts.join(' · ');
}
