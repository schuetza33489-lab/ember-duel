// The card pool of Ember Duel. Every card is an original design: a
// creature has a cost, attack and health, or a spell has a cost and an
// effect written on it. Creatures fight on the table; spells act at once.
import { BEATS, DECK_SIZE } from './config.js';

/**
 * A card definition. `kind` is 'creature' or 'spell'; `effect` names the
 * spell's behaviour for rules.js (`burst`, `mend`, `growth`, `stonefall`,
 * `herald` is a creature's on-play effect).
 */
export const CARD_DEFS = [
  { id: 'cinder-imp', name: 'Cinder Imp', kind: 'creature', element: 'flame', cost: 1, attack: 2, health: 1, text: 'Quick little spark.' },
  { id: 'tide-sprite', name: 'Tide Sprite', kind: 'creature', element: 'tide', cost: 1, attack: 1, health: 2, text: 'Bobs where it pleases.' },
  { id: 'sproutling', name: 'Sproutling', kind: 'creature', element: 'leaf', cost: 1, attack: 1, health: 2, text: 'Grows on attention.' },
  { id: 'pebble-golem', name: 'Pebble Golem', kind: 'creature', element: 'stone', cost: 2, attack: 2, health: 3, text: 'Patient as a hill.' },
  { id: 'flame-whelp', name: 'Flame Whelp', kind: 'creature', element: 'flame', cost: 2, attack: 3, health: 2, text: 'Nips at heels.' },
  { id: 'tide-serpent', name: 'Tide Serpent', kind: 'creature', element: 'tide', cost: 3, attack: 3, health: 3, text: 'Slides between waves.' },
  { id: 'thorn-bramble', name: 'Thorn Bramble', kind: 'creature', element: 'leaf', cost: 3, attack: 2, health: 4, text: 'Holds the line.' },
  { id: 'ember-drake', name: 'Ember Drake', kind: 'creature', element: 'flame', cost: 4, attack: 4, health: 3, text: 'Its wings are cinders.' },
  { id: 'stone-colossus', name: 'Stone Colossus', kind: 'creature', element: 'stone', cost: 5, attack: 5, health: 6, text: 'The mountain walks.' },
  { id: 'storm-herald', name: 'Storm Herald', kind: 'creature', element: 'tide', cost: 5, attack: 5, health: 4, effect: 'herald', text: 'On play: splash 1 damage on every enemy creature.' },
  { id: 'ember-burst', name: 'Ember Burst', kind: 'spell', element: 'flame', cost: 2, effect: 'burst', text: 'Deal 3 damage to any target.' },
  { id: 'tide-mend', name: 'Tide Mend', kind: 'spell', element: 'tide', cost: 2, effect: 'mend', text: 'Restore 5 life. Draw a card.' },
  { id: 'wild-growth', name: 'Wild Growth', kind: 'spell', element: 'leaf', cost: 3, effect: 'growth', text: 'Draw 2 cards.' },
  { id: 'stonefall', name: 'Stonefall', kind: 'spell', element: 'stone', cost: 4, effect: 'stonefall', text: 'Deal 2 damage to every enemy creature.' },
];

export function cardDefById(id) {
  return CARD_DEFS.find((def) => def.id === id);
}

/** 1 when attacker's element beats defender's, else 0: the wheel's bonus. */
export function elementBonus(attackerElement, defenderElement) {
  return BEATS[attackerElement] === defenderElement ? 1 : 0;
}

/** A fresh copy of a card in play: its own health, readiness and identity. */
export function makeCardInstance(def, owner, uid) {
  return {
    uid,
    defId: def.id,
    name: def.name,
    kind: def.kind,
    element: def.element,
    cost: def.cost,
    attack: def.attack ?? 0,
    health: def.health ?? 0,
    maxHealth: def.health ?? 0,
    effect: def.effect ?? null,
    text: def.text,
    owner,
    canAttack: false,
    justPlayed: true,
  };
}

/** Build a 30-card deck from the pool: two of each card, plus two extra
 *  one-cost creatures, then shuffled with the game's seeded random. */
export function buildDeck(random) {
  const ids = [];
  for (const def of CARD_DEFS) {
    ids.push(def.id, def.id);
  }
  ids.push('cinder-imp', 'tide-sprite');
  const deck = ids.slice(0, DECK_SIZE);
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    const held = deck[index];
    deck[index] = deck[other];
    deck[other] = held;
  }
  return deck;
}
