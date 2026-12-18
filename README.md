# TRILANE — Sable's Gambit

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/androyesfernandez/best-card-game-20261218-0000/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/androyesfernandez/best-card-game-20261218-0000/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

A lane-battler deckbuilder card duel against Captain Sable. Three lanes, four
factions (Ember ▲, Tide ●, Thorn ◆, Gale ☾), and one rule that changes every
fight: Sable always telegraphs her next card as a ghost in the exact slot it
will land — so every turn is a counter-pick puzzle, not a guess.

## How to play

- Both duelists start at **24 life**. Reduce Sable to 0 before she does the same to you.
- Each lane holds a **Front** and a **Support** card per side. Supports buff the
  Front in their lane; when a Front falls, its Support steps forward.
- **Resonance:** a Front and Support of the same faction gain +2 power and a faction bonus.
- **Cost Ladder:** play cards costing 1, then 2, then 3 in one turn to refund energy and draw.
- **Trump faction** rotates every two turns — trump cards fight at +2 power.
- Sable's **INCOMING ghost** shows the faction, cost and power of her next card
  and the exact slot. Block it, race it, or punish the lane she left open.
- Draft 1 of 3 cards at the start and every four turns to grow your deck.
  Energy starts at 3 and climbs to 7.

## Controls

- Mouse: click a card, then click a lane slot (or drag the card onto a slot).
- Keyboard: `1`–`7` select a hand card, `Q`/`W`/`E` pick a lane,
  `A`/`S` choose Front/Support, `Space` ends the turn,
  `H` help, `M` mute, `R` restart.

## Running it

Open `game/index.html` in a desktop browser — static files only, fully offline,
synthesised WebAudio sound, no libraries. `node main.ts` packages `game/` and
`screenshots/` into `/output` (or `$MAKEFUN_OUTPUT_DIR`) with a `dossier.json`.
