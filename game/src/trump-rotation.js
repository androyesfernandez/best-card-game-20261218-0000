// The trump faction rotates every two turns: Ember, Tide, Thorn, Gale, repeat.
// Trump cards fight at +2 power, so the same board is strong or weak depending
// on when you commit — the banner in the middle of the table always names it.

import { FACTIONS, FACTION_ORDER } from './card-catalog.js';

export const TRUMP_PERIOD_TURNS = 2;
export const TRUMP_POWER_BONUS = 2;

export function trumpFactionForTurn(turn) {
  const step = Math.floor((Math.max(1, turn) - 1) / TRUMP_PERIOD_TURNS);
  return FACTION_ORDER[step % FACTION_ORDER.length];
}

export function nextTrumpFaction(turn) {
  const step = Math.floor((Math.max(1, turn) - 1) / TRUMP_PERIOD_TURNS) + 1;
  return FACTION_ORDER[step % FACTION_ORDER.length];
}

export function turnsUntilTrumpShift(turn) {
  return TRUMP_PERIOD_TURNS - ((Math.max(1, turn) - 1) % TRUMP_PERIOD_TURNS);
}

export function isTrumpCard(card, turn) {
  return card.faction === trumpFactionForTurn(turn);
}

export function applyTrumpBonus(card, turn) {
  return isTrumpCard(card, turn) ? TRUMP_POWER_BONUS : 0;
}

export function trumpBannerText(turn) {
  const now = FACTIONS[trumpFactionForTurn(turn)];
  const next = FACTIONS[nextTrumpFaction(turn)];
  const left = turnsUntilTrumpShift(turn);
  return `${now.glyph} ${now.name} TRUMP +2 · ${next.name} in ${left} turn${left === 1 ? '' : 's'}`;
}
