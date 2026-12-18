// The sixteen TRILANE cards: four factions, four cards each, costs 1 to 5.
// Faction identity is carried by colour AND shape, so a card reads at thumbnail
// size: Ember is a red-orange triangle, Tide a blue circle, Thorn a green
// diamond, Gale a purple crescent.

export const FACTIONS = {
  ember: { key: 'ember', name: 'EMBER', glyph: '▲', hue: '#ff5a26', deep: '#7a1d05', bonus: 'burns for 1' },
  tide: { key: 'tide', name: 'TIDE', glyph: '●', hue: '#22a7ff', deep: '#073a63', bonus: 'heals you 1' },
  thorn: { key: 'thorn', name: 'THORN', glyph: '◆', hue: '#35d95f', deep: '#0c4d22', bonus: 'gains shield' },
  gale: { key: 'gale', name: 'GALE', glyph: '☾', hue: '#b26bff', deep: '#3c1470', bonus: 'strikes first' },
};

export const FACTION_ORDER = ['ember', 'tide', 'thorn', 'gale'];

// ability: what happens the moment the card is played (see applyOnPlayAbility).
// support: power this card lends its lane Front while it sits in Support.
export const CARD_CATALOG = [
  { id: 'cinder-imp', name: 'Cinder Imp', faction: 'ember', cost: 1, power: 2, hp: 2, support: 1, ability: 'burn1', text: 'Burn: 1 dmg to enemy Front here.' },
  { id: 'flare-duelist', name: 'Flare Duelist', faction: 'ember', cost: 2, power: 3, hp: 3, support: 1, ability: 'burn2', text: 'Burn: 2 dmg to enemy Front here.' },
  { id: 'magma-brute', name: 'Magma Brute', faction: 'ember', cost: 4, power: 6, hp: 5, support: 2, ability: 'none', text: 'Huge front. Melts blockers.' },
  { id: 'sable-pyro', name: 'Pyre Herald', faction: 'ember', cost: 5, power: 7, hp: 6, support: 2, ability: 'burn3', text: 'Burn: 3 dmg to enemy Front here.' },
  { id: 'tide-sprite', name: 'Tide Sprite', faction: 'tide', cost: 1, power: 1, hp: 3, support: 2, ability: 'heal2', text: 'Mend: heal your life 2.' },
  { id: 'reef-warden', name: 'Reef Warden', faction: 'tide', cost: 3, power: 3, hp: 6, support: 2, ability: 'shield2', text: 'Aegis: +2 shield to itself.' },
  { id: 'undertow', name: 'Undertow', faction: 'tide', cost: 3, power: 4, hp: 4, support: 1, ability: 'draw1', text: 'Flow: draw a card.' },
  { id: 'leviathan', name: 'Old Leviathan', faction: 'tide', cost: 5, power: 6, hp: 9, support: 3, ability: 'heal3', text: 'Mend: heal your life 3.' },
  { id: 'briar-scout', name: 'Briar Scout', faction: 'thorn', cost: 1, power: 2, hp: 2, support: 1, ability: 'shield1', text: 'Thorns: +1 shield to itself.' },
  { id: 'vine-lancer', name: 'Vine Lancer', faction: 'thorn', cost: 2, power: 3, hp: 4, support: 2, ability: 'none', text: 'Steady lance, strong support.' },
  { id: 'grove-titan', name: 'Grove Titan', faction: 'thorn', cost: 4, power: 5, hp: 8, support: 2, ability: 'shield2', text: 'Aegis: +2 shield to itself.' },
  { id: 'thorn-queen', name: 'Thorn Queen', faction: 'thorn', cost: 5, power: 6, hp: 7, support: 3, ability: 'draw1', text: 'Bloom: draw a card.' },
  { id: 'gale-pick', name: 'Gale Pickpocket', faction: 'gale', cost: 1, power: 2, hp: 1, support: 1, ability: 'energy1', text: 'Gust: gain 1 energy now.' },
  { id: 'storm-dancer', name: 'Storm Dancer', faction: 'gale', cost: 2, power: 4, hp: 2, support: 1, ability: 'none', text: 'Glass cannon. Hits like weather.' },
  { id: 'zephyr-ace', name: 'Zephyr Ace', faction: 'gale', cost: 3, power: 5, hp: 3, support: 2, ability: 'energy1', text: 'Gust: gain 1 energy now.' },
  { id: 'tempest', name: 'Living Tempest', faction: 'gale', cost: 5, power: 8, hp: 5, support: 2, ability: 'draw1', text: 'Cyclone: draw a card.' },
];

const BY_ID = new Map(CARD_CATALOG.map((card) => [card.id, card]));

export function cardById(id) {
  const card = BY_ID.get(id);
  if (!card) throw new Error(`unknown card id: ${id}`);
  return card;
}

export function factionOf(card) {
  return FACTIONS[card.faction];
}

export function cardsOfFaction(factionKey) {
  return CARD_CATALOG.filter((card) => card.faction === factionKey);
}

export function makeUnit(cardId) {
  const card = cardById(cardId);
  return { cardId, hp: card.hp, shield: 0, powerMod: 0, bornTurn: 0 };
}
