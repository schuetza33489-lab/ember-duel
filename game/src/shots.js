// The screenshot scenes behind ?shot=title|play|win|loss. Each one plays
// the real rules forward from a fresh game with a fixed seed, steered by
// the rules' own autopilots, so the frame is what a real game looks like
// and the same seed always gives the same frame. No animation delays run
// here: every action applies at once.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { PLAYER, RIVAL, aiChooseAction, applyAction, createGame } from './rules.js';

const MAX_TURNS = 60;

/** Run `aiChooseAction` for `side` until it ends its turn or the game ends. */
function runSideTurn(game, side, style) {
  let guard = 0;
  while (game.phase === 'play' && game.active === side && guard < 40) {
    guard += 1;
    const action = aiChooseAction(game, side, style);
    applyAction(game, action);
    if (action.type === 'end') break;
  }
}

/** Play whole turns until `stop(game)` is true or the game ends. */
function runUntil(game, playerStyle, rivalStyle, stop) {
  let turns = 0;
  while (game.phase === 'play' && turns < MAX_TURNS) {
    runSideTurn(game, PLAYER, playerStyle);
    if (stop(game) || game.phase !== 'play') break;
    runSideTurn(game, RIVAL, rivalStyle);
    turns += 1;
    if (stop(game)) break;
  }
}

/**
 * Set up the named scene and return the screen to draw over the game.
 * Unknown names are the title screen.
 */
export function stageShot(name, seed) {
  if (name === 'title' || !name) {
    return { game: createGame(seed), screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    const game = createGame(seed);
    // A mid-game table: both sides have creatures out and cards in hand.
    runUntil(game, 'smart', 'smart', (state) => {
      const totalBoard = state.players[PLAYER].board.length + state.players[RIVAL].board.length;
      return (state.turn >= 6 && totalBoard >= 3 && state.players[PLAYER].hand.length > 0)
        || state.turn >= 9;
    });
    return { game, screen: SCREEN_PLAY };
  }
  if (name === 'win') {
    const game = createGame(seed);
    runUntil(game, 'reckless', 'passive', () => false);
    return { game, screen: SCREEN_OVER };
  }
  if (name === 'loss') {
    const game = createGame(seed);
    runUntil(game, 'passive', 'reckless', () => false);
    return { game, screen: SCREEN_OVER };
  }
  return { game: createGame(seed), screen: SCREEN_TITLE };
}
