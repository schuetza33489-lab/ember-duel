// The rules of Ember Duel: turns, ember, drawing, playing cards,
// creature combat on the element wheel, spells, fatigue, and the rival AI.
// The state here is plain data; render.js draws it and input.js drives it.
import {
  MAX_BOARD,
  MAX_EMBER,
  MAX_HAND,
  STARTING_HAND,
  STARTING_LIFE,
} from './config.js';
import { buildDeck, cardDefById, elementBonus, makeCardInstance } from './cards.js';
import { createRandom } from './random.js';

export const PLAYER = 0;
export const RIVAL = 1;

function newSide(random) {
  return {
    life: STARTING_LIFE,
    ember: 0,
    maxEmber: 0,
    deck: buildDeck(random),
    hand: [],
    board: [],
    fatigue: 0,
  };
}

/** A fresh game: both sides draw their opening hand, the player starts. */
export function createGame(seed) {
  const random = createRandom(seed);
  const game = {
    seed,
    random,
    nextUid: 1,
    players: [newSide(random), newSide(random)],
    active: PLAYER,
    turn: 1,
    phase: 'play',
    winner: null,
    log: ['The duel begins. Your move, keeper.'],
    damageDealt: [0, 0],
    cardsPlayed: [0, 0],
  };
  for (let index = 0; index < STARTING_HAND; index += 1) {
    drawCard(game, PLAYER);
    drawCard(game, RIVAL);
  }
  beginTurn(game, PLAYER);
  return game;
}

function sideName(side) {
  return side === PLAYER ? 'You' : 'Rook';
}

export function pushLog(game, line) {
  game.log.push(line);
  if (game.log.length > 40) game.log.splice(0, game.log.length - 40);
}

/** Draw one card for `side`; an empty deck bites back with fatigue. */
export function drawCard(game, side) {
  const player = game.players[side];
  if (player.hand.length >= MAX_HAND) {
    if (player.deck.length > 0) player.deck.pop();
    pushLog(game, `${sideName(side)} ${side === PLAYER ? 'have' : 'has'} a full hand; a card is lost.`);
    return null;
  }
  if (player.deck.length === 0) {
    player.fatigue += 1;
    damageLife(game, side, player.fatigue, 'fatigue');
    pushLog(game, `${sideName(side)} draw from an empty deck and take ${player.fatigue} fatigue damage.`);
    return null;
  }
  const def = cardDefById(player.deck.pop());
  const card = makeCardInstance(def, side, game.nextUid);
  game.nextUid += 1;
  player.hand.push(card);
  return card;
}

/** Begin `side`'s turn: more ember, a fresh draw, creatures ready to act. */
export function beginTurn(game, side) {
  const player = game.players[side];
  player.maxEmber = Math.min(MAX_EMBER, player.maxEmber + 1);
  player.ember = player.maxEmber;
  for (const creature of player.board) {
    creature.canAttack = true;
    creature.justPlayed = false;
  }
  drawCard(game, side);
  pushLog(game, side === PLAYER ? `Your turn — ${player.ember} ember.` : `Rook's turn — ${player.ember} ember.`);
}

/** Damage a life total, never below zero; returns the amount actually dealt. */
export function damageLife(game, side, amount, source) {
  const player = game.players[side];
  const dealt = Math.min(player.life, amount);
  player.life -= dealt;
  const other = side === PLAYER ? RIVAL : PLAYER;
  if (source !== 'fatigue') game.damageDealt[other] += dealt;
  if (player.life <= 0) {
    game.phase = 'over';
    game.winner = other;
    pushLog(game, side === PLAYER ? 'Your ember gutters out. Rook wins the duel.' : 'Rook’s ember gutters out. You win the duel!');
  }
  return dealt;
}

/** Damage a creature on `side`'s board; it falls when its health runs out. */
export function damageCreature(game, side, index, amount) {
  const board = game.players[side].board;
  const creature = board[index];
  if (!creature) return;
  creature.health -= amount;
  if (creature.health <= 0) {
    pushLog(game, `${creature.name} shatters.`);
    board.splice(index, 1);
  }
}

/** Every target a card or attack may aim at: both faces and both boards. */
export function allTargets(game) {
  const targets = [];
  for (const side of [PLAYER, RIVAL]) {
    targets.push({ kind: 'face', side });
    game.players[side].board.forEach((creature, index) => {
      targets.push({ kind: 'creature', side, index, name: creature.name });
    });
  }
  return targets;
}

function targetName(game, target) {
  if (!target) return 'nothing';
  if (target.kind === 'face') return sideName(target.side) === 'You' ? 'you' : 'Rook';
  const creature = game.players[target.side].board[target.index];
  return creature ? creature.name : 'a creature';
}

export function canPlayCard(game, side, handIndex, target) {
  const player = game.players[side];
  const card = player.hand[handIndex];
  if (!card || game.phase !== 'play' || game.active !== side) return false;
  if (card.cost > player.ember) return false;
  if (card.kind === 'creature' && player.board.length >= MAX_BOARD) return false;
  if (card.effect === 'burst') {
    if (!target) return false;
    if (target.kind === 'creature' && !game.players[target.side].board[target.index]) return false;
  }
  return true;
}

/** Play the card at `handIndex`; `target` only matters for Ember Burst. */
export function playCard(game, side, handIndex, target) {
  if (!canPlayCard(game, side, handIndex, target)) return false;
  const player = game.players[side];
  const card = player.hand[handIndex];
  player.hand.splice(handIndex, 1);
  player.ember -= card.cost;
  game.cardsPlayed[side] += 1;
  if (card.kind === 'creature') {
    player.board.push(card);
    pushLog(game, `${sideName(side)} play ${card.name} (${card.attack}/${card.health}).`);
    if (card.effect === 'herald') {
      const enemy = side === PLAYER ? RIVAL : PLAYER;
      for (let index = game.players[enemy].board.length - 1; index >= 0; index -= 1) {
        damageCreature(game, enemy, index, 1);
      }
      pushLog(game, 'The Storm Herald splashes 1 damage on every enemy creature.');
    }
  } else if (card.effect === 'burst') {
    pushLog(game, `${sideName(side)} hurl Ember Burst at ${targetName(game, target)}.`);
    if (target.kind === 'face') damageLife(game, target.side, 3, 'burst');
    else damageCreature(game, target.side, target.index, 3);
  } else if (card.effect === 'mend') {
    player.life = Math.min(STARTING_LIFE, player.life + 5);
    pushLog(game, `${sideName(side)} mend 5 life.`);
    drawCard(game, side);
  } else if (card.effect === 'growth') {
    pushLog(game, `${sideName(side)} call on Wild Growth.`);
    drawCard(game, side);
    drawCard(game, side);
  } else if (card.effect === 'stonefall') {
    const enemy = side === PLAYER ? RIVAL : PLAYER;
    pushLog(game, `${sideName(side)} bring down Stonefall.`);
    for (let index = game.players[enemy].board.length - 1; index >= 0; index -= 1) {
      damageCreature(game, enemy, index, 2);
    }
  }
  return true;
}

export function canAttack(game, side, boardIndex, target) {
  const player = game.players[side];
  const creature = player.board[boardIndex];
  if (!creature || !creature.canAttack || game.phase !== 'play' || game.active !== side) return false;
  if (!target) return false;
  if (target.kind === 'face') return target.side !== side;
  if (target.side === side) return false;
  return Boolean(game.players[target.side].board[target.index]);
}

/** One creature strikes another (both trade blows) or a face. */
export function attack(game, side, boardIndex, target) {
  if (!canAttack(game, side, boardIndex, target)) return false;
  const attacker = game.players[side].board[boardIndex];
  attacker.canAttack = false;
  if (target.kind === 'face') {
    pushLog(game, `${attacker.name} strikes ${target.side === PLAYER ? 'you' : 'Rook'} for ${attacker.attack}.`);
    damageLife(game, target.side, attacker.attack, 'attack');
    return true;
  }
  const defender = game.players[target.side].board[target.index];
  const dealt = attacker.attack + elementBonus(attacker.element, defender.element);
  const back = defender.attack + elementBonus(defender.element, attacker.element);
  pushLog(game, `${attacker.name} hits ${defender.name} for ${dealt}${elementBonus(attacker.element, defender.element) ? ' (element advantage!)' : ''}; ${defender.name} answers for ${back}.`);
  // Resolve the defender first so indices stay valid while both may fall.
  const attackerIndex = game.players[side].board.indexOf(attacker);
  damageCreature(game, target.side, target.index, dealt);
  if (attackerIndex >= 0 && game.players[side].board[attackerIndex] === attacker) {
    damageCreature(game, side, attackerIndex, back);
  }
  return true;
}

/** End the active side's turn and open the other's. */
export function endTurn(game) {
  if (game.phase !== 'play') return;
  const next = game.active === PLAYER ? RIVAL : PLAYER;
  if (next === PLAYER) game.turn += 1;
  game.active = next;
  beginTurn(game, next);
}

/** Apply one action object: {type:'play'|'attack'|'end', ...}. */
export function applyAction(game, action) {
  if (!action || game.phase !== 'play') return false;
  if (action.type === 'play') return playCard(game, action.side, action.hand, action.target ?? null);
  if (action.type === 'attack') return attack(game, action.side, action.from, action.target);
  if (action.type === 'end') {
    endTurn(game);
    return true;
  }
  return false;
}

// ---- The rival AI -------------------------------------------------------

function creatureValue(card) {
  return card.attack + card.health;
}

/** The rival's next move, or {type:'end'} when it is done. `style` is
 *  'smart' for a real game, 'reckless' to throw everything at the face,
 *  and 'passive' to do nothing at all (the ?shot= scenes use the last two). */
export function aiChooseAction(game, side, style = 'smart') {
  if (game.phase !== 'play' || game.active !== side) return { type: 'end', side };
  if (style === 'passive') return { type: 'end', side };
  const player = game.players[side];
  const enemy = side === PLAYER ? RIVAL : PLAYER;
  const foe = game.players[enemy];

  if (style === 'reckless') {
    for (let index = 0; index < player.hand.length; index += 1) {
      const card = player.hand[index];
      if (card.cost > player.ember) continue;
      if (card.kind === 'creature' && player.board.length >= MAX_BOARD) continue;
      if (card.effect === 'burst') return { type: 'play', side, hand: index, target: { kind: 'face', side: enemy } };
      if (card.effect === 'mend' || card.effect === 'growth' || card.effect === 'stonefall') {
        return { type: 'play', side, hand: index, target: null };
      }
      return { type: 'play', side, hand: index, target: null };
    }
    for (let index = 0; index < player.board.length; index += 1) {
      if (player.board[index].canAttack) {
        return { type: 'attack', side, from: index, target: { kind: 'face', side: enemy } };
      }
    }
    return { type: 'end', side };
  }

  // Smart: spend ember on the best-value card it can afford, spells first
  // when the moment is right.
  for (let index = 0; index < player.hand.length; index += 1) {
    const card = player.hand[index];
    if (card.cost > player.ember) continue;
    if (card.effect === 'burst') {
      if (foe.life <= 3) return { type: 'play', side, hand: index, target: { kind: 'face', side: enemy } };
      const killable = foe.board.findIndex((c) => c.health <= 3);
      if (killable >= 0) return { type: 'play', side, hand: index, target: { kind: 'creature', side: enemy, index: killable } };
      if (foe.life <= 8 && player.board.length > 0) return { type: 'play', side, hand: index, target: { kind: 'face', side: enemy } };
      continue;
    }
    if (card.effect === 'mend' && player.life <= 10) return { type: 'play', side, hand: index, target: null };
    if (card.effect === 'growth' && player.hand.length <= 3) return { type: 'play', side, hand: index, target: null };
    if (card.effect === 'stonefall') {
      const soft = foe.board.filter((c) => c.health <= 2).length;
      const threat = foe.board.reduce((sum, c) => sum + c.attack, 0);
      if (soft >= 2 || threat >= 6) return { type: 'play', side, hand: index, target: null };
      continue;
    }
  }
  let bestIndex = -1;
  let bestScore = -1;
  for (let index = 0; index < player.hand.length; index += 1) {
    const card = player.hand[index];
    if (card.kind !== 'creature' || card.cost > player.ember) continue;
    if (player.board.length >= MAX_BOARD) continue;
    // Prefer a creature whose element beats what the enemy fields most.
    const counts = {};
    for (const c of foe.board) counts[c.element] = (counts[c.element] ?? 0) + 1;
    const topElement = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
    const wheel = topElement && { flame: 'tide', tide: 'leaf', leaf: 'flame' }[topElement];
    const score = creatureValue(card) / card.cost + (wheel && card.element === wheel ? 0.6 : 0);
    if (score > bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  }
  if (bestIndex >= 0) return { type: 'play', side, hand: bestIndex, target: null };

  // Attack: take a kill it can win, trading up where it can; else go face.
  for (let index = 0; index < player.board.length; index += 1) {
    const attacker = player.board[index];
    if (!attacker.canAttack) continue;
    let victim = -1;
    let victimScore = -1;
    foe.board.forEach((defender, defenderIndex) => {
      const dealt = attacker.attack + elementBonus(attacker.element, defender.element);
      const back = defender.attack + elementBonus(defender.element, attacker.element);
      if (dealt >= defender.health) {
        const score = creatureValue(defender) - (back >= attacker.health ? creatureValue(attacker) : 0);
        if (score > victimScore) {
          victimScore = score;
          victim = defenderIndex;
        }
      }
    });
    if (victim >= 0) return { type: 'attack', side, from: index, target: { kind: 'creature', side: enemy, index: victim } };
    return { type: 'attack', side, from: index, target: { kind: 'face', side: enemy } };
  }
  return { type: 'end', side };
}
