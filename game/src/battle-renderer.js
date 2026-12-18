// Drawing the duel. The renderer is a pure function of run state: header life
// and score plates, Sable's face-up hand, her INCOMING ghost in its exact slot,
// three lanes with Front and Support per side, combo and energy panels, the
// player's big hand, and the title / draft / help / victory / defeat overlays.

import { cardById, factionOf, FACTIONS } from './card-catalog.js';
import { comboBannerText, ladderPips, laneHasResonance } from './combo-chain-engine.js';
import { intentThreatLevel } from './enemy-intent-planner.js';
import { effectivePower, LANE_TERRAINS, powerBreakdown } from './lane-combat-resolver.js';
import { isTrumpCard, trumpBannerText, trumpFactionForTurn } from './trump-rotation.js';

function factionStyle(card) {
  const faction = factionOf(card);
  return `--hue:${faction.hue};--deep:${faction.deep}`;
}

export function handCardHtml(state, cardId, index) {
  const card = cardById(cardId);
  const faction = factionOf(card);
  const selected = state.selected === index;
  const affordable = card.cost <= state.energy;
  const trump = isTrumpCard(card, state.turn);
  return `<button class="card hand-card ${selected ? 'selected' : ''} ${affordable ? '' : 'unaffordable'}"
    style="${factionStyle(card)}" data-action="select" data-index="${index}" draggable="true"
    aria-label="${card.name}, cost ${card.cost}, power ${card.power}, health ${card.hp}">
    <span class="cost-badge">${card.cost}</span>
    ${trump ? '<span class="trump-tag">TRUMP +2</span>' : ''}
    <span class="card-glyph shape-${card.faction}">${faction.glyph}</span>
    <span class="card-name">${card.name}</span>
    <span class="card-faction">${faction.name} · SUP +${card.support}</span>
    <span class="card-stats"><b>⚔ ${card.power}</b><b>♥ ${card.hp}</b></span>
    <span class="card-text">${card.text}</span>
    <span class="key-hint">${index + 1}</span>
  </button>`;
}

function miniCardHtml(cardId, extraClass) {
  const card = cardById(cardId);
  const faction = factionOf(card);
  return `<div class="card mini-card ${extraClass || ''}" style="${factionStyle(card)}"
    title="${card.name} — ${card.text}">
    <span class="cost-badge small">${card.cost}</span>
    <span class="mini-glyph shape-${card.faction}">${faction.glyph}</span>
    <span class="mini-name">${card.name}</span>
    <span class="mini-stats">⚔${card.power} ♥${card.hp}</span>
  </div>`;
}

function boardCardHtml(state, unit, laneIndex, side, slot) {
  const card = cardById(unit.cardId);
  const faction = factionOf(card);
  const resonant = laneHasResonance(state.lanes[laneIndex][side]);
  const shownPower = slot === 'front' ? effectivePower(state, laneIndex, side) : card.power;
  const boosted = slot === 'front' && shownPower !== card.power;
  return `<div class="card board-card ${resonant ? 'resonant' : ''}" style="${factionStyle(card)}"
    title="${card.name} — ${card.text}${slot === 'front' ? ` · power: ${powerBreakdown(state, laneIndex, side).join(', ')}` : ''}">
    <span class="cost-badge small">${card.cost}</span>
    <span class="board-glyph shape-${card.faction}">${faction.glyph}</span>
    <span class="board-name">${card.name}</span>
    <span class="board-stats"><b class="${boosted ? 'boosted' : ''}">⚔ ${shownPower}</b><b>♥ ${unit.hp}</b>${unit.shield ? `<b class="shield">🛡 ${unit.shield}</b>` : ''}</span>
    <span class="board-role">${slot === 'front' ? 'FRONT' : `SUPPORT +${card.support}`}${resonant ? ' · RESONANCE' : ''}</span>
  </div>`;
}

function ghostCardHtml(state) {
  const card = cardById(state.intent.cardId);
  const faction = factionOf(card);
  return `<div class="card board-card ghost-card" style="${factionStyle(card)}">
    <span class="cost-badge small">${card.cost}</span>
    <span class="board-glyph shape-${card.faction}">${faction.glyph}</span>
    <span class="board-name">${card.name}</span>
    <span class="board-stats"><b>⚔ ${state.intent.power}</b><b>♥ ${card.hp}</b></span>
    <span class="board-role incoming">INCOMING · effect ?</span>
  </div>`;
}

function slotHtml(state, laneIndex, side, slot) {
  const unit = state.lanes[laneIndex][side][slot];
  const isGhostSlot = side === 'enemy' && state.intent && state.intent.lane === laneIndex && state.intent.slot === slot && !unit;
  const focused = side === 'player' && state.focusLane === laneIndex && state.focusSlot === slot;
  const playable = side === 'player' && state.selected >= 0 && !unit;
  let inner;
  if (unit) inner = boardCardHtml(state, unit, laneIndex, side, slot);
  else if (isGhostSlot) inner = ghostCardHtml(state);
  else inner = `<div class="empty-slot"><span>${slot.toUpperCase()}</span><small>${side === 'player' ? (playable ? 'play here' : 'empty') : 'empty'}</small></div>`;
  return `<div class="slot slot-${side} ${focused ? 'focused' : ''} ${playable ? 'playable' : ''}"
    data-action="slot" data-lane="${laneIndex}" data-slot="${slot}" data-side="${side}">${inner}</div>`;
}

function laneRowHtml(state, laneIndex) {
  const terrain = LANE_TERRAINS[laneIndex];
  const enemyPower = effectivePower(state, laneIndex, 'enemy');
  const playerPower = effectivePower(state, laneIndex, 'player');
  return `<section class="lane lane-${terrain.key}">
    <div class="lane-label"><b>LANE ${laneIndex + 1}</b><span>${terrain.name}</span><small>${terrain.note}</small></div>
    ${slotHtml(state, laneIndex, 'enemy', 'support')}
    ${slotHtml(state, laneIndex, 'enemy', 'front')}
    <div class="clash"><span class="clash-enemy">${enemyPower || '–'}</span><b>⚔</b><span class="clash-player">${playerPower || '–'}</span></div>
    ${slotHtml(state, laneIndex, 'player', 'front')}
    ${slotHtml(state, laneIndex, 'player', 'support')}
  </section>`;
}

function headerHtml(state) {
  const trump = FACTIONS[trumpFactionForTurn(state.turn)];
  return `<header class="duel-header">
    <div class="life-plate player-plate"><span class="plate-name">YOU</span>
      <b class="life-number">♥ ${state.playerLife}</b><span class="score-number">SCORE ${state.score}</span></div>
    <div class="trump-banner" style="--hue:${trump.hue}">
      <span class="trump-glyph shape-${trump.key}">${trump.glyph}</span>
      <div><b>${trumpBannerText(state.turn)}</b><small>TURN ${state.turn} · trump cards fight at +2 power</small></div>
    </div>
    <div class="life-plate enemy-plate"><span class="plate-name">CAPTAIN SABLE</span>
      <b class="life-number">♥ ${state.enemyLife}</b><span class="score-number">DECK ${state.enemyDeck.length}</span></div>
  </header>`;
}

function enemyRowHtml(state) {
  const threat = intentThreatLevel(state);
  const intent = state.intent
    ? `<div class="intent-banner threat-${threat}"><b>⚠ ${state.intent.text}</b>
       <small>ghost shows her exact slot — block it, race it, or punish another lane</small></div>`
    : '<div class="intent-banner"><b>SABLE IS THINKING…</b><small>no ghost this turn</small></div>';
  return `<div class="enemy-row">
    <div class="enemy-hand"><span class="row-label">SABLE'S HAND</span>
      ${state.enemyHand.map((id) => miniCardHtml(id)).join('')}</div>
    ${intent}
  </div>`;
}

function leftPanelHtml(state) {
  const orbs = Array.from({ length: state.maxEnergy }, (_, i) =>
    `<span class="energy-orb ${i < state.energy ? 'lit' : ''}"></span>`).join('');
  const pips = ladderPips(state).map((pip) =>
    `<span class="ladder-pip ${pip.lit ? 'lit' : ''}">${pip.step}</span>`).join('<span class="ladder-arrow">→</span>');
  const combo = comboBannerText(state);
  return `<aside class="panel combo-panel">
    <h3>ENERGY ${state.energy}/${state.maxEnergy}</h3><div class="energy-orbs">${orbs}</div>
    <h3>COST LADDER</h3><div class="ladder-pips">${pips}</div>
    <p class="panel-note">play 1 → 2 → 3: refund 2 energy, draw 1</p>
    <h3>COMBOS</h3>
    <p class="combo-line">${combo || 'match Front + Support faction for RESONANCE +2'}</p>
    <p class="panel-note">deck ${state.deck.length} · discard ${state.discard.length} · kills ${state.kills}</p>
    <div class="battle-log">${state.log.slice(0, 3).map((line) => `<p>${line}</p>`).join('')}</div>
  </aside>`;
}

function previewHtml(state) {
  if (state.selected >= 0 && state.hand[state.selected]) {
    const card = cardById(state.hand[state.selected]);
    const faction = factionOf(card);
    return `<div class="preview" style="${factionStyle(card)}">
      <b>${faction.glyph} ${card.name}</b>
      <span>cost ${card.cost} · ⚔ ${card.power} · ♥ ${card.hp} · support +${card.support}</span>
      <p>${card.text}</p><small>click a glowing slot, or Q/W/E + A/S</small></div>`;
  }
  if (state.intent) {
    const card = cardById(state.intent.cardId);
    return `<div class="preview intent-preview">
      <b>INCOMING: ${card.name}</b>
      <span>Lane ${state.intent.lane + 1} ${state.intent.slot} · ⚔ ${state.intent.power} · effect hidden</span>
      <p>Front blocks the strike. Support feeds its Front. An empty lane takes full damage to life.</p>
      <small>select a card (1–7), then a slot</small></div>`;
  }
  return '<div class="preview"><b>Your move</b><p>Select a card, then a lane slot.</p></div>';
}

function rightPanelHtml(state) {
  return `<aside class="panel command-panel">
    ${previewHtml(state)}
    <button class="end-turn" data-action="end">END TURN ▶<small>Space · lanes clash left to right</small></button>
    <div class="command-row">
      <button data-action="help">H · HELP</button>
      <button data-action="mute">${state.muted ? 'M · UNMUTE' : 'M · MUTE'}</button>
      <button data-action="restart">R · RESTART</button>
    </div>
    <p class="message-line">${state.message}</p>
  </aside>`;
}

function playerHandHtml(state) {
  return `<div class="player-hand">
    <span class="row-label">YOUR HAND · energy ${state.energy}</span>
    <div class="hand-cards">${state.hand.map((id, i) => handCardHtml(state, id, i)).join('')}</div>
  </div>`;
}

function draftCardsHtml(state, action) {
  return state.draftChoices.map((id, index) => {
    const card = cardById(id);
    const faction = factionOf(card);
    return `<button class="card draft-card" style="${factionStyle(card)}" data-action="${action}" data-index="${index}">
      <span class="cost-badge">${card.cost}</span>
      <span class="card-glyph shape-${card.faction}">${faction.glyph}</span>
      <span class="card-name">${card.name}</span>
      <span class="card-faction">${faction.name} · SUP +${card.support}</span>
      <span class="card-stats"><b>⚔ ${card.power}</b><b>♥ ${card.hp}</b></span>
      <span class="card-text">${card.text}</span>
    </button>`;
  }).join('');
}

function titleOverlayHtml(state) {
  const legend = Object.values(FACTIONS).map((f) =>
    `<span class="legend-chip" style="--hue:${f.hue}"><b class="shape-${f.key}">${f.glyph}</b> ${f.name}</span>`).join('');
  return `<div class="overlay title-overlay">
    <div class="title-left">
      <p class="title-kicker">A LANE-BATTLER DECKBUILDER DUEL</p>
      <h1 class="game-logo">TRILANE</h1>
      <p class="game-subtitle">SABLE'S GAMBIT</p>
      <div class="sable-portrait"><span class="sable-moon">☾</span>
        <div><b>CAPTAIN SABLE</b><p>“I always show my next card, darling. Beat it anyway.”</p></div></div>
      <button class="start-duel" data-action="start">START DUEL ▶</button>
      <p class="controls-line">Mouse: click card → click slot · Keys: 1–7 select, Q/W/E lane, A/S front/support, Space end turn, H help, M mute</p>
      <div class="faction-legend">${legend}</div>
    </div>
    <div class="title-right">
      <h2>OPENING GAMBIT — YOUR DRAFT</h2>
      <div class="draft-row">${draftCardsHtml(state, 'start')}</div>
      <p>3 lanes · Front + Support · Resonance combos · rotating trump faction · 24 life each</p>
    </div>
  </div>`;
}

function draftOverlayHtml(state) {
  return `<div class="overlay draft-overlay">
    <h2 class="overlay-title">${state.draftTitle}</h2>
    <p class="overlay-sub">The pick joins your deck (${state.deck.length} cards). Same-faction picks build Resonance.</p>
    <div class="draft-row big">${draftCardsHtml(state, 'draft')}</div>
  </div>`;
}

function helpOverlayHtml() {
  return `<div class="overlay help-overlay">
    <h2 class="overlay-title">HOW TRILANE WORKS</h2>
    <div class="help-grid">
      <p><b>Goal.</b> Bring Captain Sable from 24 life to 0 before she does it to you.</p>
      <p><b>Lanes.</b> Each of 3 lanes has a Front and Support per side. Fronts clash; overflow hits life; empty lanes take full damage.</p>
      <p><b>Support.</b> Never attacks — lends its +power to the lane Front, then advances when the Front falls.</p>
      <p><b>The ghost.</b> Sable telegraphs her exact next card and slot. You always get a turn to answer it.</p>
      <p><b>Resonance.</b> Front + Support of one faction: +2 power and a faction bonus each combat.</p>
      <p><b>Cost Ladder.</b> Play costs 1, then 2, then 3 in one turn: refund 2 energy and draw.</p>
      <p><b>Trump.</b> One faction is trump (+2 power); it rotates every two turns. Terrain lanes add +1 to their faction.</p>
      <p><b>Draft.</b> Pick 1 of 3 at the start and every four turns. Energy grows 3 → 7.</p>
    </div>
    <button class="start-duel" data-action="close-help">BACK TO THE DUEL</button>
  </div>`;
}

function victoryOverlayHtml(state) {
  return `<div class="overlay victory-overlay">
    <p class="title-kicker">SABLE FOLDS HER HAND</p>
    <h2 class="end-title victory-title">VICTORY</h2>
    <div class="end-stats">
      <div><b>${state.turn}</b><span>TURNS</span></div>
      <div><b>${state.bestCombo}</b><span>BEST COMBO</span></div>
      <div><b>${state.totalDamage}</b><span>DAMAGE DEALT</span></div>
      <div><b>♥ ${state.playerLife}</b><span>LIFE LEFT</span></div>
      <div><b>${state.kills}</b><span>KILLS</span></div>
      <div class="final-score"><b>${state.score}</b><span>FINAL SCORE</span></div>
    </div>
    <button class="start-duel" data-action="restart">PLAY AGAIN ▶</button>
  </div>`;
}

function defeatOverlayHtml(state) {
  return `<div class="overlay defeat-overlay">
    <p class="title-kicker">THE GHOST WAS NEVER A BLUFF</p>
    <h2 class="end-title defeat-title">DEFEAT</h2>
    <p class="defeat-cause">${state.defeatCause}</p>
    <p class="defeat-tip">Counter-tip: block the ghost's lane with a Front, pair same-faction Support for Resonance,
    and save a 1-2-3 Cost Ladder for the turn trump favours your hand.</p>
    <div class="end-stats small">
      <div><b>${state.turn}</b><span>TURNS SURVIVED</span></div>
      <div><b>${state.totalDamage}</b><span>DAMAGE DEALT</span></div>
      <div><b>${state.score}</b><span>SCORE</span></div>
    </div>
    <button class="start-duel" data-action="restart">TRY AGAIN ▶</button>
  </div>`;
}

export function renderGame(state, root) {
  const overlays = {
    title: titleOverlayHtml, draft: draftOverlayHtml, help: helpOverlayHtml,
    victory: victoryOverlayHtml, defeat: defeatOverlayHtml,
  };
  const overlay = overlays[state.phase] ? overlays[state.phase](state) : '';
  root.innerHTML = `<div class="table phase-${state.phase}">
    ${headerHtml(state)}
    ${enemyRowHtml(state)}
    <div class="battlefield">
      ${leftPanelHtml(state)}
      <div class="lanes">${[0, 1, 2].map((i) => laneRowHtml(state, i)).join('')}</div>
      ${rightPanelHtml(state)}
    </div>
    ${playerHandHtml(state)}
    ${state.banner && state.phase === 'battle' ? `<div class="turn-banner">${state.banner}</div>` : ''}
    ${overlay}
    <div class="fx-layer" aria-hidden="true"></div>
  </div>`;
}
