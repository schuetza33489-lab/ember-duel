// Mouse and keyboard hit-testing for Ember Duel. This file only answers
// "what did the player point at?" — main.js decides what that means.
import { LAYOUT } from './config.js';
import { PLAYER, RIVAL } from './rules.js';
import { boardPositions, handPositions } from './render.js';

const BUTTONS = {
  endTurn: { x: 1040, y: 668, width: 200, height: 40 },
  mute: { x: 1040, y: 500, width: 200, height: 34 },
  begin: { x: 490, y: 500, width: 300, height: 52 },
  again: { x: 490, y: 470, width: 300, height: 48 },
};

function inside(x, y, box) {
  return x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;
}

/**
 * What sits under the point (x, y) in logical canvas coordinates, or null.
 * Kinds: 'hand', 'board', 'face', 'button-end', 'button-mute',
 * 'button-begin', 'button-again'.
 */
export function pickAt(game, screen, x, y) {
  if (screen === 'title') {
    if (inside(x, y, BUTTONS.begin)) return { kind: 'button-begin' };
    return null;
  }
  if (screen === 'over') {
    if (inside(x, y, BUTTONS.again)) return { kind: 'button-again' };
    return null;
  }
  if (inside(x, y, BUTTONS.endTurn)) return { kind: 'button-end' };
  if (inside(x, y, BUTTONS.mute)) return { kind: 'button-mute' };

  // Faces: the life totals double as targets for Ember Burst.
  if (inside(x, y, { x: 24, y: 8, width: 150, height: 44 })) return { kind: 'face', side: RIVAL };
  if (inside(x, y, { x: 24, y: 556, width: 150, height: 44 })) return { kind: 'face', side: PLAYER };

  // Boards, rival first so its row wins an overlap (there is none).
  for (const side of [RIVAL, PLAYER]) {
    const boardY = side === RIVAL ? LAYOUT.rivalBoardY : LAYOUT.playerBoardY;
    const positions = boardPositions(game.players[side].board.length, boardY, 104, 146);
    for (let index = 0; index < positions.length; index += 1) {
      if (inside(x, y, positions[index])) return { kind: 'board', side, index };
    }
  }

  // Player hand, topmost card wins (they never overlap, so order is moot).
  const hand = handPositions(game.players[PLAYER].hand.length);
  for (let index = 0; index < hand.length; index += 1) {
    if (inside(x, y, hand[index])) return { kind: 'hand', index };
  }
  return null;
}

/** Logical canvas coordinates of a pointer event on `canvas`. */
export function eventPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = 1280 / rect.width;
  const scaleY = 720 / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

/** Number keys 1–7 pick a hand card; returns the index or -1. */
export function handIndexFromKey(key) {
  if (/^[1-7]$/.test(key)) return Number(key) - 1;
  return -1;
}
