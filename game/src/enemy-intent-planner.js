// Captain Sable's brain, and her tell. She always telegraphs: the card she will
// play next appears as a translucent INCOMING ghost in the exact slot, with a
// banner naming the lane and the incoming power. The player always gets one
// full turn to answer it. Her placement scoring, in priority order: lethal,
// kill a dangerous Front, block the biggest lane, complete resonance, take an
// empty lane.

import { cardById } from './card-catalog.js';
import { laneHasResonance } from './combo-chain-engine.js';
import { effectivePower } from './lane-combat-resolver.js';
import { applyTrumpBonus } from './trump-rotation.js';

export function scoreEnemySlot(state, card, laneIndex, slot) {
  const lane = state.lanes[laneIndex];
  if (lane.enemy[slot]) return -Infinity;
  const incomingPower = card.power + applyTrumpBonus(card, state.turn + 1);
  let score = incomingPower * 2 + card.hp;
  const playerFront = lane.player.front;
  const playerPower = effectivePower(state, laneIndex, 'player');
  if (slot === 'front') {
    if (!playerFront && incomingPower >= state.playerLife) score += 500; // lethal
    if (playerFront && incomingPower >= playerFront.hp + playerFront.shield && playerPower >= 5) score += 160;
    if (playerPower >= 6) score += 90; // block the biggest lane
    if (!playerFront) score += 45; // open lane races life
    if (lane.enemy.support && cardById(lane.enemy.support.cardId).faction === card.faction) score += 55;
  } else {
    if (lane.enemy.front) {
      score += 30 + card.support * 12;
      if (cardById(lane.enemy.front.cardId).faction === card.faction) score += 55; // resonance
    } else {
      score += 8;
    }
  }
  if (playerFront && slot === 'front' && playerPower > card.hp + 4) score -= 25; // do not feed
  return score;
}

export function chooseEnemyPlacement(state, card) {
  let best = null;
  for (let laneIndex = 0; laneIndex < 3; laneIndex += 1) {
    for (const slot of ['front', 'support']) {
      const score = scoreEnemySlot(state, card, laneIndex, slot);
      if (score === -Infinity) continue;
      if (!best || score > best.score) best = { lane: laneIndex, slot, score };
    }
  }
  return best;
}

// Picks Sable's next card from her (visible) hand and fixes its slot. The ghost
// the player sees is this exact intent; it materialises after combat.
export function previewEnemyIntent(state) {
  if (state.enemyHand.length === 0) return null;
  const budget = Math.min(7, 2 + state.turn);
  const affordable = state.enemyHand
    .map((id, index) => ({ id, index, card: cardById(id) }))
    .filter((entry) => entry.card.cost <= budget + 1);
  const pool = affordable.length > 0 ? affordable : state.enemyHand.map((id, index) => ({ id, index, card: cardById(id) }));
  let chosen = null;
  for (const entry of pool) {
    const placement = chooseEnemyPlacement(state, entry.card);
    if (!placement) continue;
    const total = placement.score + entry.card.cost * 3;
    if (!chosen || total > chosen.total) chosen = { ...entry, placement, total };
  }
  if (!chosen) return null;
  const power = chosen.card.power + applyTrumpBonus(chosen.card, state.turn + 1);
  return {
    cardId: chosen.id,
    handIndex: chosen.index,
    lane: chosen.placement.lane,
    slot: chosen.placement.slot,
    power,
    text: `SABLE ${chosen.placement.slot === 'front' ? 'STRIKES' : 'REINFORCES'} LANE ${chosen.placement.lane + 1} — ${power} INCOMING`,
  };
}

export function intentThreatLevel(state) {
  if (!state.intent) return 'none';
  if (state.intent.power >= state.playerLife) return 'lethal';
  if (state.intent.power >= 6) return 'heavy';
  return 'light';
}

export { laneHasResonance };
