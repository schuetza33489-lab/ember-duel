// Ember Duel — boot, game loop, and the click/keyboard state machine.
// The rules live in rules.js, the pixels in render.js, the sounds in
// sound.js; this file only wires them together and drives the rival.
import { VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { eventPoint, handIndexFromKey, pickAt } from './input.js';
import { drawFrame, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import {
  PLAYER,
  RIVAL,
  aiChooseAction,
  applyAction,
  canAttack,
  canPlayCard,
  createGame,
  endTurn,
} from './rules.js';
import { stageShot } from './shots.js';
import { createSound } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const sound = createSound();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 11) || 11;

const ui = {
  selected: null,
  hover: null,
  mouse: null,
  effects: [],
  now: 0,
  aiRunning: false,
  get muted() {
    return sound.muted;
  },
};

let screen;
let game;

function setStatus(line) {
  status.textContent = line;
}

function addFloater(x, y, text, color) {
  ui.effects.push({ kind: 'float', x, y, text, color, born: ui.now, life: 900 });
  if (ui.effects.length > 12) ui.effects.splice(0, ui.effects.length - 12);
}

function lifeBox(side) {
  return side === RIVAL ? { x: 99, y: 30 } : { x: 99, y: 578 };
}

/** Apply an action and show what it did: sounds and floating numbers. */
function doAction(action) {
  const before = [game.players[PLAYER].life, game.players[RIVAL].life];
  const ok = applyAction(game, action);
  if (!ok) return false;
  if (action.type === 'play') {
    sound.playCard();
    const card = game.players[action.side].hand[action.hand];
    void card;
  } else if (action.type === 'attack') {
    sound.attack();
  }
  for (const side of [PLAYER, RIVAL]) {
    const after = game.players[side].life;
    if (after < before[side]) {
      const box = lifeBox(side);
      addFloater(box.x, box.y, `-${before[side] - after}`, '#ff6b5a');
      sound.hurt();
    } else if (after > before[side]) {
      const box = lifeBox(side);
      addFloater(box.x, box.y, `+${after - before[side]}`, '#7ddb7d');
      sound.heal();
    }
  }
  if (game.phase === 'over') {
    if (game.winner === PLAYER) sound.win();
    else sound.lose();
    screen = SCREEN_OVER;
    setStatus(game.winner === PLAYER ? 'Victory! Rook is beaten.' : 'Defeat. Rook wins the duel.');
  }
  return true;
}

function beginDuel() {
  screen = SCREEN_PLAY;
  ui.selected = null;
  sound.unlock();
  sound.turn();
  setStatus('Your turn. Play a card or attack with a creature.');
}

function restartDuel() {
  game = createGame((Date.now() % 100000) + 1);
  screen = SCREEN_PLAY;
  ui.selected = null;
  ui.effects = [];
  setStatus('A fresh duel. Your turn.');
}

// ---- The rival's turn, one action at a time so the player can watch. ----
function driveRival() {
  if (ui.aiRunning || screen !== SCREEN_PLAY || game.phase !== 'play' || game.active !== RIVAL) return;
  ui.aiRunning = true;
  const step = () => {
    if (screen !== SCREEN_PLAY || game.phase !== 'play' || game.active !== RIVAL) {
      ui.aiRunning = false;
      return;
    }
    const action = aiChooseAction(game, RIVAL, 'smart');
    doAction(action);
    if (action.type === 'end' || game.phase !== 'play' || game.active !== RIVAL) {
      ui.aiRunning = false;
      if (game.phase === 'play' && game.active === PLAYER) {
        sound.turn();
        setStatus('Your turn. Play a card or attack with a creature.');
      }
      return;
    }
    window.setTimeout(step, 700);
  };
  window.setTimeout(step, 650);
}

// ---- Player input -------------------------------------------------------

function selectHand(index) {
  if (index < 0 || index >= game.players[PLAYER].hand.length) return;
  if (ui.selected && ui.selected.kind === 'hand' && ui.selected.index === index) {
    // Second click on the same card plays it, when it needs no target.
    const card = game.players[PLAYER].hand[index];
    if (card.kind === 'creature' || card.effect !== 'burst') {
      if (doAction({ type: 'play', side: PLAYER, hand: index, target: null })) {
        ui.selected = null;
      }
      return;
    }
    return;
  }
  ui.selected = { kind: 'hand', index };
  sound.select();
}

function selectAttacker(index) {
  const creature = game.players[PLAYER].board[index];
  if (!creature || !creature.canAttack || game.active !== PLAYER) return;
  ui.selected = { kind: 'board', index };
  sound.select();
}

function handleClick(point) {
  sound.unlock();
  const pick = pickAt(game, screen, point.x, point.y);
  if (screen === SCREEN_TITLE) {
    beginDuel();
    return;
  }
  if (screen === SCREEN_OVER) {
    if (pick && pick.kind === 'button-again') restartDuel();
    return;
  }
  if (!pick) {
    ui.selected = null;
    return;
  }
  if (pick.kind === 'button-mute') {
    sound.toggleMute();
    sound.click();
    return;
  }
  if (pick.kind === 'button-end') {
    if (game.active === PLAYER && game.phase === 'play') {
      ui.selected = null;
      endTurn(game);
      sound.turn();
      setStatus('Rook takes the turn.');
    }
    return;
  }
  if (game.active !== PLAYER || game.phase !== 'play') return;

  if (pick.kind === 'hand') {
    selectHand(pick.index);
    return;
  }

  // A selected card or attacker, aimed at a board creature or a face.
  const selected = ui.selected;
  if (selected && selected.kind === 'hand') {
    const card = game.players[PLAYER].hand[selected.index];
    if (!card) {
      ui.selected = null;
      return;
    }
    if (card.effect === 'burst') {
      const target = pick.kind === 'board'
        ? { kind: 'creature', side: pick.side, index: pick.index }
        : pick.kind === 'face'
          ? { kind: 'face', side: pick.side }
          : null;
      if (target && canPlayCard(game, PLAYER, selected.index, target)) {
        doAction({ type: 'play', side: PLAYER, hand: selected.index, target });
        ui.selected = null;
      }
      return;
    }
    return;
  }
  if (selected && selected.kind === 'board') {
    if (pick.kind === 'board' && pick.side === PLAYER) {
      selectAttacker(pick.index);
      return;
    }
    const target = pick.kind === 'board'
      ? { kind: 'creature', side: pick.side, index: pick.index }
      : pick.kind === 'face'
        ? { kind: 'face', side: pick.side }
        : null;
    if (target && canAttack(game, PLAYER, selected.index, target)) {
      doAction({ type: 'attack', side: PLAYER, from: selected.index, target });
      ui.selected = null;
    }
    return;
  }
  if (pick.kind === 'board' && pick.side === PLAYER) {
    selectAttacker(pick.index);
  }
}

function handleKey(event) {
  const key = event.key;
  if (key === 'm' || key === 'M') {
    sound.toggleMute();
    return;
  }
  if (screen === SCREEN_TITLE) {
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      beginDuel();
    }
    return;
  }
  if (screen === SCREEN_OVER) {
    if (key === 'r' || key === 'R' || key === 'Enter') restartDuel();
    return;
  }
  if (key === 'Escape') {
    ui.selected = null;
    return;
  }
  if (key === ' ' || key === 'Enter') {
    event.preventDefault();
    if (game.active === PLAYER && game.phase === 'play') {
      ui.selected = null;
      endTurn(game);
      sound.turn();
    }
    return;
  }
  const handIndex = handIndexFromKey(key);
  if (handIndex >= 0 && game.active === PLAYER) {
    selectHand(handIndex);
    return;
  }
  if (key === 'ArrowRight' || key === 'ArrowLeft') {
    const count = game.players[PLAYER].hand.length;
    if (count === 0) return;
    const current = ui.selected && ui.selected.kind === 'hand' ? ui.selected.index : -1;
    const next = key === 'ArrowRight'
      ? (current + 1) % count
      : (current - 1 + count) % count;
    selectHand(next);
  }
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_WIDTH, window.innerHeight / VIEW_HEIGHT);
  const width = Math.floor(VIEW_WIDTH * scale);
  const height = Math.floor(VIEW_HEIGHT * scale);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(VIEW_WIDTH * dpr);
  canvas.height = Math.floor(VIEW_HEIGHT * dpr);
  ctx.setTransform(canvas.width / VIEW_WIDTH, 0, 0, canvas.height / VIEW_HEIGHT, 0, 0);
}

function frame(now) {
  ui.now = now;
  ui.effects = ui.effects.filter((effect) => now - effect.born < effect.life);
  driveRival();
  drawFrame(ctx, game, screen, ui);
  window.requestAnimationFrame(frame);
}

// ---- Boot ---------------------------------------------------------------
if (shotName) {
  // Deterministic screenshot mode: stage the scene and draw one frame.
  const staged = stageShot(shotName, seed);
  game = staged.game;
  screen = staged.screen;
  ui.now = 0;
  fitCanvas();
  drawFrame(ctx, game, screen, ui);
  document.title = `Ember Duel — shot ${shotName}`;
} else {
  game = createGame(seed);
  screen = SCREEN_TITLE;
  setStatus('Ember Duel. Press Enter or click to begin.');
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  canvas.addEventListener('click', (event) => {
    handleClick(eventPoint(canvas, event));
  });
  canvas.addEventListener('mousemove', (event) => {
    const point = eventPoint(canvas, event);
    ui.mouse = point;
    ui.hover = pickAt(game, screen, point.x, point.y);
  });
  canvas.addEventListener('mouseleave', () => {
    ui.mouse = null;
    ui.hover = null;
  });
  window.addEventListener('keydown', handleKey);
  window.requestAnimationFrame(frame);
}
