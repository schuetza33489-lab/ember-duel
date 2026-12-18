// Ember Duel — every tunable number of the game in one place.
// The duel is a turn-based card battle: two ember-keepers, 20 life each,
// playing creature and spell cards onto a shared table with ember shards
// as the resource. Nothing here is read from the network or the disk.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export const STARTING_LIFE = 20;
export const STARTING_HAND = 3;
export const MAX_HAND = 7;
export const MAX_BOARD = 5;
export const MAX_EMBER = 10;
export const DECK_SIZE = 30;

export const CARD_WIDTH = 118;
export const CARD_HEIGHT = 164;
export const BOARD_CARD_WIDTH = 104;
export const BOARD_CARD_HEIGHT = 146;

// Table layout (logical 1280x720 canvas).
export const LAYOUT = {
  rivalHandY: 18,
  rivalBoardY: 132,
  playerBoardY: 322,
  playerHandY: 536,
  boardRowHeight: 170,
  logX: 1016,
  logY: 96,
  logWidth: 244,
  logHeight: 380,
};

export const COLORS = {
  felt: '#1d4d33',
  feltDark: '#143626',
  feltLight: '#2a6b47',
  gold: '#e8b64c',
  goldDark: '#a67c2e',
  parchment: '#f4e8c8',
  ink: '#241a12',
  rivalRed: '#c0392b',
  playerBlue: '#2e6fb0',
};

// One colour and one drawn shape per element, so suits are told apart by
// colour and shape, never by text alone.
export const ELEMENTS = {
  flame: { name: 'Flame', color: '#e2583e', dark: '#8f2a1a', light: '#ffb199', glyph: 'flame' },
  tide: { name: 'Tide', color: '#3e8fd6', dark: '#1d4e7d', light: '#a8d4f5', glyph: 'droplet' },
  leaf: { name: 'Leaf', color: '#58a83c', dark: '#2c5c1d', light: '#b5e39a', glyph: 'leaf' },
  stone: { name: 'Stone', color: '#c98f3d', dark: '#7a5518', light: '#f0d09a', glyph: 'gem' },
};

// The element wheel: flame scorches leaf, leaf drinks tide, tide douses
// flame. Stone stands outside the wheel and is beaten by nothing.
export const BEATS = { flame: 'leaf', leaf: 'tide', tide: 'flame', stone: null };

export const RIVAL_NAME = 'Rook the Rival';
export const PLAYER_NAME = 'You';
