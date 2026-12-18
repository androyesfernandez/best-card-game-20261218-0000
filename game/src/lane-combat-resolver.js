// Lane combat, resolved left lane to right lane when the player ends the turn.
// A Front strikes the opposing Front; overflow damage spills into life. An
// unblocked Front hits life for its full power. Supports never strike — they
// lend power, and step forward when their Front falls.

import { cardById } from './card-catalog.js';
import { laneHasResonance, RESONANCE_POWER_BONUS } from './combo-chain-engine.js';
import { applyTrumpBonus } from './trump-rotation.js';

export const LANE_TERRAINS = [
  { key: 'vent', name: 'EMBER VENT', faction: 'ember', note: 'Ember +1 here' },
  { key: 'pool', name: 'TIDE POOL', faction: 'tide', note: 'Tide +1 here' },
  { key: 'grove', name: 'THORN GROVE', faction: 'thorn', note: 'Thorn +1 here' },
];

export function terrainBonus(lane, laneIndex, unit) {
  if (!unit) return 0;
  return cardById(unit.cardId).faction === LANE_TERRAINS[laneIndex].faction ? 1 : 0;
}

// Everything that makes a Front hit harder than its printed power, in one place
// so the renderer can show the same number combat will use.
export function effectivePower(state, laneIndex, side) {
  const lane = state.lanes[laneIndex];
  const front = lane[side].front;
  if (!front) return 0;
  const card = cardById(front.cardId);
  let power = card.power + front.powerMod;
  power += applyTrumpBonus(card, state.turn);
  power += terrainBonus(lane, laneIndex, front);
  const support = lane[side].support;
  if (support) power += cardById(support.cardId).support;
  if (laneHasResonance(lane[side])) power += RESONANCE_POWER_BONUS;
  return power;
}

export function powerBreakdown(state, laneIndex, side) {
  const lane = state.lanes[laneIndex];
  const front = lane[side].front;
  if (!front) return [];
  const card = cardById(front.cardId);
  const parts = [`${card.power} base`];
  const trump = applyTrumpBonus(card, state.turn);
  if (trump) parts.push(`+${trump} trump`);
  const terrain = terrainBonus(lane, laneIndex, front);
  if (terrain) parts.push(`+${terrain} terrain`);
  if (lane[side].support) parts.push(`+${cardById(lane[side].support.cardId).support} support`);
  if (laneHasResonance(lane[side])) parts.push(`+${RESONANCE_POWER_BONUS} resonance`);
  return parts;
}

function strikeUnit(unit, damage) {
  let remaining = damage;
  if (unit.shield > 0) {
    const absorbed = Math.min(unit.shield, remaining);
    unit.shield -= absorbed;
    remaining -= absorbed;
  }
  unit.hp -= remaining;
  return remaining;
}

// One side's Front attacks in one lane. Returns an event the animation director
// and the log both read; mutates life totals and unit hp.
function resolveFrontAttack(state, laneIndex, attackerSide, events) {
  const defenderSide = attackerSide === 'player' ? 'enemy' : 'player';
  const lane = state.lanes[laneIndex];
  const attacker = lane[attackerSide].front;
  if (!attacker || attacker.hp <= 0) return;
  const power = effectivePower(state, laneIndex, attackerSide);
  const defender = lane[defenderSide].front;
  const event = {
    kind: 'strike', lane: laneIndex, side: attackerSide, power,
    attacker: attacker.cardId, target: defender ? defender.cardId : 'life', overflow: 0, killed: false,
  };
  if (defender) {
    const before = defender.hp + defender.shield;
    strikeUnit(defender, power);
    if (defender.hp <= 0) {
      event.killed = true;
      event.overflow = Math.max(0, power - before);
    }
  } else {
    event.overflow = power;
  }
  if (event.overflow > 0) {
    if (defenderSide === 'enemy') {
      state.enemyLife -= event.overflow;
      state.totalDamage += event.overflow;
    } else {
      state.playerLife -= event.overflow;
      state.damageTaken += event.overflow;
    }
  }
  if (event.killed) state.kills += attackerSide === 'player' ? 1 : 0;
  events.push(event);
}

// Dead Fronts leave; their Support advances into the Front slot. Resonance
// faction bonuses tick here: Ember burns, Tide mends, Thorn shields.
function settleLane(state, laneIndex, events) {
  const lane = state.lanes[laneIndex];
  for (const side of ['player', 'enemy']) {
    const slot = lane[side];
    if (slot.front && slot.front.hp <= 0) {
      events.push({ kind: 'fall', lane: laneIndex, side, cardId: slot.front.cardId });
      state.discard.push(slot.front.cardId);
      slot.front = slot.support;
      slot.support = null;
      if (slot.front) events.push({ kind: 'advance', lane: laneIndex, side, cardId: slot.front.cardId });
    }
    if (slot.support && slot.support.hp <= 0) {
      state.discard.push(slot.support.cardId);
      slot.support = null;
    }
  }
}

function applyResonanceBonuses(state, events) {
  state.lanes.forEach((lane, laneIndex) => {
    for (const side of ['player', 'enemy']) {
      if (!laneHasResonance(lane[side])) continue;
      const faction = cardById(lane[side].front.cardId).faction;
      if (faction === 'ember') {
        if (side === 'player') { state.enemyLife -= 1; state.totalDamage += 1; }
        else { state.playerLife -= 1; state.damageTaken += 1; }
        events.push({ kind: 'resonance-burn', lane: laneIndex, side });
      } else if (faction === 'tide') {
        if (side === 'player') state.playerLife = Math.min(24, state.playerLife + 1);
        else state.enemyLife = Math.min(24, state.enemyLife + 1);
        events.push({ kind: 'resonance-mend', lane: laneIndex, side });
      } else if (faction === 'thorn') {
        lane[side].front.shield += 1;
        events.push({ kind: 'resonance-shield', lane: laneIndex, side });
      }
    }
  });
}

export function resolveLaneCombat(state) {
  const events = [];
  for (let laneIndex = 0; laneIndex < 3; laneIndex += 1) {
    resolveFrontAttack(state, laneIndex, 'player', events);
    settleLane(state, laneIndex, events);
    resolveFrontAttack(state, laneIndex, 'enemy', events);
    settleLane(state, laneIndex, events);
  }
  applyResonanceBonuses(state, events);
  return events;
}

export function laneThreat(state, laneIndex, side) {
  return effectivePower(state, laneIndex, side);
}
