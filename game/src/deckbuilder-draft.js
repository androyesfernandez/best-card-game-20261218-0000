// Deckbuilding: a twelve-card starter spread across all four factions, then a
// draft of 1-from-3 at the start of the duel and every four turns. Draft offers
// lean toward factions you already hold, so resonance builds itself if you let it.

import { CARD_CATALOG, cardById } from './card-catalog.js';
import { pickDistinct, shuffleWithSeed } from './seeded-random.js';

export const DRAFT_EVERY_TURNS = 4;

const STARTER_IDS = [
  'cinder-imp', 'flare-duelist', 'tide-sprite', 'undertow',
  'briar-scout', 'vine-lancer', 'gale-pick', 'storm-dancer',
  'reef-warden', 'zephyr-ace', 'magma-brute', 'grove-titan',
];

export function buildStarterDeck(random) {
  return shuffleWithSeed(STARTER_IDS, random);
}

export function buildEnemyDeck(random) {
  const heavy = CARD_CATALOG.filter((card) => card.cost >= 2).map((card) => card.id);
  const light = CARD_CATALOG.filter((card) => card.cost <= 2).map((card) => card.id);
  return shuffleWithSeed([...heavy, ...light, ...heavy.slice(0, 4)], random);
}

export function draftRewardChoices(state, random) {
  const owned = new Set([...state.deck, ...state.hand, ...state.discard]);
  const ownedFactions = new Set([...owned].map((id) => cardById(id).faction));
  const pool = CARD_CATALOG.map((card) => card.id);
  const leaning = pool.filter((id) => ownedFactions.has(cardById(id).faction));
  const first = pickDistinct(random, leaning.length >= 2 ? leaning : pool, 2);
  const rest = pool.filter((id) => !first.includes(id));
  const third = pickDistinct(random, rest, 1);
  return shuffleWithSeed([...first, ...third], random);
}

export function isDraftTurn(turn) {
  return turn > 1 && (turn - 1) % DRAFT_EVERY_TURNS === 0;
}

export function addDraftPick(state, cardId) {
  state.deck.push(cardId);
  state.drafted.push(cardId);
  return cardById(cardId);
}

export function drawCards(state, count) {
  const drawn = [];
  for (let i = 0; i < count; i += 1) {
    if (state.deck.length === 0 && state.discard.length > 0) {
      state.deck = shuffleWithSeed(state.discard, state.random);
      state.discard = [];
    }
    if (state.deck.length === 0) break;
    const id = state.deck.pop();
    state.hand.push(id);
    drawn.push(id);
  }
  return drawn;
}
