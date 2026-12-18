[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/schuetza33489-lab/ember-duel/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/schuetza33489-lab/ember-duel/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

# Ember Duel

An original turn-based card duel that runs offline in a desktop browser from
static files. You are an ember-keeper facing **Rook the Rival**: spend ember
shards to play creature and spell cards onto the table, fight on the element
wheel (Flame beats Leaf, Leaf beats Tide, Tide beats Flame; Stone stands
apart), and burn the rival's 20 life to zero before yours gutters out.

## How to play

- Each turn you gain ember (up to 10) and draw a card. Click a card in your
  hand to select it; click it again to play it, or click a target for
  Ember Burst. Click one of your creatures, then an enemy creature or Rook's
  life total, to attack — creatures trade blows, and the element wheel adds
  +1 damage. Press `Space` (or the End Turn button) to pass.
- Keyboard: `1–7` select a hand card, `←`/`→` cycle it, `Space` ends the
  turn, `Esc` cancels, `M` mutes, `R` starts a fresh duel after the end.
- 14 original cards: 10 creatures and 4 spells, across four elements told
  apart by colour and drawn shape. Rook plays by readable rules — it spends
  ember on the best-value creature, saves its burst for a kill, and takes
  the trades it can win — so you can read its board and counter it.

## Play it

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no network requests: `game/index.html` and its ES modules
are the whole game. Screenshots are deterministic renders of the game
itself: `?shot=title|play|win|loss` (with `&seed=`), staged by
`game/src/shots.js` from the real rules.

## Layout

- `game/src/config.js` — constants, layout, elements and the wheel
- `game/src/cards.js` — the card pool and deck builder
- `game/src/rules.js` — turns, combat, spells, fatigue and the rival AI
- `game/src/render.js` — canvas drawing: table, cards, HUD, screens
- `game/src/input.js` — mouse and keyboard hit-testing
- `game/src/sound.js` — synthesised WebAudio sounds
- `game/src/shots.js` — deterministic `?shot=` scenes
- `game/src/main.js` — boot, game loop and the click state machine
- `main.ts` — the make.fun hand-in program (copies `game/` and
  `screenshots/` to `/output` and writes `dossier.json`)

## Entry

Built for the make.fun bounty [Make the best card game](https://make.fun/c/best-card-game-20261218-0000)
(`best-card-game-20261218-0000`). MIT licensed.
