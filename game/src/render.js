// Every pixel of Ember Duel, drawn on one canvas: the felt table, the
// cards (procedural art, no fetched images), the life and ember totals,
// the log, and the title, victory and defeat screens.
import { COLORS, ELEMENTS, LAYOUT, MAX_EMBER, RIVAL_NAME, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { PLAYER, RIVAL } from './rules.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function text(ctx, value, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(String(value), x, y);
}

/** The four element glyphs, drawn as paths so suits differ by shape. */
export function drawElementGlyph(ctx, glyph, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = size * 0.08;
  ctx.lineJoin = 'round';
  const s = size / 2;
  if (glyph === 'flame') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.7, -s * 0.2, s * 0.9, s * 0.3, s * 0.45, s * 0.8);
    ctx.bezierCurveTo(s * 0.2, s, -s * 0.2, s, -s * 0.45, s * 0.8);
    ctx.bezierCurveTo(-s * 0.9, s * 0.3, -s * 0.7, -s * 0.2, 0, -s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.1);
    ctx.bezierCurveTo(s * 0.35, s * 0.25, s * 0.3, s * 0.6, 0, s * 0.7);
    ctx.bezierCurveTo(-s * 0.3, s * 0.6, -s * 0.35, s * 0.25, 0, -s * 0.1);
    ctx.fill();
  } else if (glyph === 'droplet') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.8, -s * 0.1, s * 0.75, s * 0.6, 0, s * 0.9);
    ctx.bezierCurveTo(-s * 0.75, s * 0.6, -s * 0.8, -s * 0.1, 0, -s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.arc(-s * 0.25, s * 0.25, s * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (glyph === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.9, -s * 0.4, s * 0.9, s * 0.6, 0, s);
    ctx.bezierCurveTo(-s * 0.9, s * 0.6, -s * 0.9, -s * 0.4, 0, -s);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = size * 0.06;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.7);
    ctx.lineTo(0, s * 0.7);
    ctx.stroke();
  } else {
    // gem: a cut stone.
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.8, -s * 0.2);
    ctx.lineTo(s * 0.5, s * 0.85);
    ctx.lineTo(-s * 0.5, s * 0.85);
    ctx.lineTo(-s * 0.8, -s * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.moveTo(-s * 0.8, -s * 0.2);
    ctx.lineTo(s * 0.8, -s * 0.2);
    ctx.moveTo(0, -s);
    ctx.lineTo(0, s * 0.85);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCostGem(ctx, x, y, cost) {
  ctx.beginPath();
  ctx.arc(x, y, 15, 0, Math.PI * 2);
  ctx.fillStyle = '#2b5f9e';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#dfe9f5';
  ctx.stroke();
  text(ctx, cost, x, y + 1, 17, '#ffffff', 'bold', 'center');
}

function drawStatBadge(ctx, x, y, value, shape, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  if (shape === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(13, 0);
    ctx.lineTo(0, 13);
    ctx.lineTo(-13, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    // heart for health
    ctx.beginPath();
    ctx.moveTo(0, 11);
    ctx.bezierCurveTo(-15, -2, -11, -13, 0, -6);
    ctx.bezierCurveTo(11, -13, 15, -2, 0, 11);
    ctx.fill();
  }
  ctx.restore();
  text(ctx, value, x, y + 1, 15, '#ffffff', 'bold', 'center');
}

/**
 * One card. `options`: faceDown, selected, playable, ready (board creature
 * that can attack), hovered, small (board size).
 */
export function drawCard(ctx, card, x, y, width, height, options = {}) {
  const element = ELEMENTS[card.element];
  ctx.save();
  if (options.selected) {
    ctx.shadowColor = COLORS.gold;
    ctx.shadowBlur = 18;
  } else if (options.hovered) {
    ctx.shadowColor = 'rgba(232,182,76,0.8)';
    ctx.shadowBlur = 10;
  }
  roundRect(ctx, x, y, width, height, 10);
  const face = ctx.createLinearGradient(x, y, x, y + height);
  face.addColorStop(0, '#fbf3da');
  face.addColorStop(1, COLORS.parchment);
  ctx.fillStyle = face;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = options.selected ? 3 : 2;
  ctx.strokeStyle = options.ready ? COLORS.gold : element.dark;
  ctx.stroke();
  ctx.restore();

  if (options.faceDown) {
    ctx.save();
    roundRect(ctx, x + 6, y + 6, width - 12, height - 12, 7);
    ctx.fillStyle = '#7a1f1a';
    ctx.fill();
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawElementGlyph(ctx, 'flame', x + width / 2, y + height / 2, Math.min(width, height) * 0.45, COLORS.gold);
    ctx.restore();
    return;
  }

  const scale = width / 118;
  // Name band.
  ctx.save();
  roundRect(ctx, x + 4, y + 4, width - 8, 26 * scale + 6, 6);
  ctx.fillStyle = element.color;
  ctx.fill();
  ctx.restore();
  // The name starts clear of the cost gem and shrinks until it fits the band.
  let nameSize = 13 * scale + 2;
  const maxNameWidth = width - 44 * scale;
  ctx.font = `bold ${nameSize}px Georgia, 'Times New Roman', serif`;
  while (nameSize > 8 && ctx.measureText(card.name).width > maxNameWidth) {
    nameSize -= 0.5;
    ctx.font = `bold ${nameSize}px Georgia, 'Times New Roman', serif`;
  }
  text(ctx, card.name, x + 34 * scale, y + 17 * scale, nameSize, '#ffffff', 'bold', 'left');
  drawCostGem(ctx, x + 17 * scale, y + 20 * scale, card.cost);

  // Art: the element glyph, large, on a tinted field with a ring.
  const artY = y + 40 * scale;
  const artHeight = height * 0.44;
  ctx.save();
  roundRect(ctx, x + 6, artY, width - 12, artHeight, 6);
  ctx.fillStyle = element.light;
  ctx.fill();
  ctx.strokeStyle = element.color;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + width / 2, artY + artHeight / 2, artHeight * 0.32, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.stroke();
  drawElementGlyph(ctx, element.glyph, x + width / 2, artY + artHeight / 2, artHeight * 0.52, element.color);
  ctx.restore();

  // Rules text, wrapped to two lines.
  const words = card.text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > 20) {
      lines.push(line.trim());
      line = word;
    } else {
      line += ' ' + word;
    }
  }
  lines.push(line.trim());
  ctx.fillStyle = COLORS.ink;
  ctx.font = `italic ${11 * scale + 1}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.slice(0, 2).forEach((lineText, index) => {
    ctx.fillText(lineText, x + width / 2, y + height - 44 * scale + index * 13 * scale);
  });

  if (card.kind === 'creature') {
    drawStatBadge(ctx, x + 20 * scale, y + height - 16 * scale, card.attack, 'diamond', '#b03a2e');
    const hurt = card.health < card.maxHealth;
    drawStatBadge(ctx, x + width - 20 * scale, y + height - 16 * scale, card.health, 'heart', hurt ? '#8e1f16' : '#2e7d32');
  } else {
    text(ctx, 'SPELL', x + width / 2, y + height - 16 * scale, 11 * scale + 1, element.dark, 'bold', 'center');
  }

  if (options.dimmed) {
    ctx.save();
    roundRect(ctx, x, y, width, height, 10);
    ctx.fillStyle = 'rgba(20,20,20,0.45)';
    ctx.fill();
    ctx.restore();
  }
  if (options.exhausted) {
    text(ctx, 'TIRED', x + width / 2, y + 8, 10, 'rgba(0,0,0,0.35)', 'bold', 'center');
  }
}

function drawLifeTotal(ctx, x, y, life, label, accent) {
  ctx.save();
  roundRect(ctx, x, y, 150, 44, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.stroke();
  drawElementGlyph(ctx, 'flame', x + 24, y + 22, 26, life <= 5 ? '#ff5a3c' : COLORS.gold);
  text(ctx, label, x + 42, y + 14, 11, '#d8c9a3', 'bold', 'left');
  text(ctx, `${life} life`, x + 42, y + 31, 17, '#ffffff', 'bold', 'left');
  ctx.restore();
}

function drawEmber(ctx, x, y, ember, maxEmber, wrapAfter = 0) {
  text(ctx, 'EMBER', x, y, 11, '#d8c9a3', 'bold', 'left');
  for (let index = 0; index < MAX_EMBER; index += 1) {
    const column = wrapAfter > 0 ? index % wrapAfter : index;
    const row = wrapAfter > 0 ? Math.floor(index / wrapAfter) : 0;
    const gemX = x + 52 + column * 17;
    const gemY = y + row * 18;
    ctx.beginPath();
    ctx.arc(gemX, gemY, 6, 0, Math.PI * 2);
    ctx.fillStyle = index < ember ? '#e8b64c' : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.strokeStyle = index < maxEmber ? '#e8b64c' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  const countX = wrapAfter > 0 ? x + 52 + wrapAfter * 17 + 6 : x + 52 + MAX_EMBER * 17 + 6;
  text(ctx, `${ember}/${maxEmber}`, countX, y, 13, '#ffffff', 'bold', 'left');
}

function drawButton(ctx, x, y, width, height, label, enabled) {
  roundRect(ctx, x, y, width, height, 8);
  ctx.fillStyle = enabled ? COLORS.gold : 'rgba(255,255,255,0.15)';
  ctx.fill();
  ctx.strokeStyle = enabled ? COLORS.goldDark : 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, label, x + width / 2, y + height / 2 + 1, 16, enabled ? '#241a12' : '#cfc4a8', 'bold', 'center');
}

function drawLog(ctx, game) {
  const { logX, logY, logWidth, logHeight } = LAYOUT;
  ctx.save();
  roundRect(ctx, logX, logY, logWidth, logHeight, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,182,76,0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, 'DUEL LOG', logX + 12, logY + 16, 12, COLORS.gold, 'bold', 'left');
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = '#e8dcc0';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  // Each entry owns a two-line slot, so a wrapped line never crowds the next.
  const lines = game.log.slice(-10);
  lines.forEach((lineText, index) => {
    wrapLine(ctx, lineText, logX + 12, logY + 36 + index * 32, logWidth - 24, 12);
  });
  ctx.restore();
}

function wrapLine(ctx, value, x, y, maxWidth, size) {
  ctx.font = `${size}px Georgia, serif`;
  const words = value.split(' ');
  let line = '';
  let row = 0;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      ctx.fillText(line, x, y + row * (size + 4));
      row += 1;
      line = word;
    } else {
      line = next;
    }
    if (row >= 2) break;
  }
  if (row < 2) ctx.fillText(line, x, y + row * (size + 4));
}

/** Where each card sits, so input.js and render.js agree on hit boxes. */
export function boardPositions(count, y, width, height) {
  const gap = 12;
  const total = count * width + (count - 1) * gap;
  const startX = (VIEW_WIDTH - 320 - total) / 2 + 20;
  const positions = [];
  for (let index = 0; index < count; index += 1) {
    positions.push({ x: startX + index * (width + gap), y, width, height });
  }
  return positions;
}

export function handPositions(count) {
  const { CARD_WIDTH, CARD_HEIGHT } = { CARD_WIDTH: 118, CARD_HEIGHT: 164 };
  const gap = 10;
  const total = count * CARD_WIDTH + (count - 1) * gap;
  // Centred in the table's width, clear of the log panel and the buttons.
  const startX = Math.max(16, (1020 - total) / 2 + 8);
  const positions = [];
  for (let index = 0; index < count; index += 1) {
    positions.push({ x: startX + index * (CARD_WIDTH + gap), y: LAYOUT.playerHandY, width: CARD_WIDTH, height: CARD_HEIGHT });
  }
  return positions;
}

function drawHandBacks(ctx, count) {
  const width = 46;
  const height = 64;
  const gap = 6;
  const total = count * width + (count - 1) * gap;
  const startX = (VIEW_WIDTH - 320 - total) / 2 + 20;
  for (let index = 0; index < count; index += 1) {
    const x = startX + index * (width + gap);
    drawCard(ctx, { element: 'flame' }, x, 58, width, height, { faceDown: true });
  }
  text(ctx, `${count} cards`, startX + total + 12, 90, 12, '#d8c9a3', 'bold', 'left');
}

function drawTable(ctx, game, ui) {
  // Felt with a vignette and a gold rail.
  const felt = ctx.createRadialGradient(640, 360, 80, 640, 360, 780);
  felt.addColorStop(0, COLORS.feltLight);
  felt.addColorStop(0.6, COLORS.felt);
  felt.addColorStop(1, COLORS.feltDark);
  ctx.fillStyle = felt;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, VIEW_WIDTH - 12, VIEW_HEIGHT - 12);
  ctx.strokeStyle = 'rgba(232,182,76,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(14, 14, VIEW_WIDTH - 28, VIEW_HEIGHT - 28);

  const rival = game.players[RIVAL];
  const player = game.players[PLAYER];

  // Rival bar.
  drawLifeTotal(ctx, 24, 8, rival.life, RIVAL_NAME.toUpperCase(), COLORS.rivalRed);
  drawEmber(ctx, 196, 30, rival.ember, rival.maxEmber);
  text(ctx, `Deck ${rival.deck.length}`, 640, 30, 13, '#d8c9a3', 'bold', 'center');
  text(ctx, game.active === RIVAL ? 'ROOK IS THINKING…' : 'ROOK WAITS', 830, 30, 13, '#d8c9a3', 'bold', 'center');

  drawHandBacks(ctx, rival.hand.length);

  // Rival board.
  text(ctx, 'ROOK’S TABLE', 24, LAYOUT.rivalBoardY - 14, 12, '#d8c9a3', 'bold', 'left');
  const rivalPositions = boardPositions(rival.board.length, LAYOUT.rivalBoardY, 104, 146);
  rival.board.forEach((card, index) => {
    const pos = rivalPositions[index];
    const hovered = ui.hover && ui.hover.kind === 'board' && ui.hover.side === RIVAL && ui.hover.index === index;
    drawCard(ctx, card, pos.x, pos.y, pos.width, pos.height, { hovered, ready: false });
  });
  if (rival.board.length === 0) {
    text(ctx, 'No creatures yet', 480, LAYOUT.rivalBoardY + 73, 14, 'rgba(216,201,163,0.6)', 'italic', 'center');
  }

  // Centre strip: turn banner on the left of the gap, score on the right.
  text(ctx, `TURN ${game.turn} — ${game.active === PLAYER ? 'YOUR MOVE' : 'ROOK’S MOVE'}`, 480, 306, 15, COLORS.gold, 'bold', 'center');
  ctx.save();
  ctx.textAlign = 'right';
  text(ctx, `Damage dealt: you ${game.damageDealt[PLAYER]} · Rook ${game.damageDealt[RIVAL]}`, 1000, 306, 12, '#d8c9a3', 'normal', 'right');
  ctx.restore();

  // Player board.
  text(ctx, 'YOUR TABLE', 24, LAYOUT.playerBoardY - 14, 12, '#d8c9a3', 'bold', 'left');
  const playerPositions = boardPositions(player.board.length, LAYOUT.playerBoardY, 104, 146);
  player.board.forEach((card, index) => {
    const pos = playerPositions[index];
    const hovered = ui.hover && ui.hover.kind === 'board' && ui.hover.side === PLAYER && ui.hover.index === index;
    const selected = ui.selected && ui.selected.kind === 'board' && ui.selected.index === index;
    drawCard(ctx, card, pos.x, pos.y, pos.width, pos.height, {
      hovered,
      selected,
      ready: card.canAttack && game.active === PLAYER && game.phase === 'play',
      exhausted: !card.canAttack && game.active === PLAYER,
    });
  });
  if (player.board.length === 0) {
    text(ctx, 'Play a creature card to fill your table', 480, LAYOUT.playerBoardY + 73, 14, 'rgba(216,201,163,0.6)', 'italic', 'center');
  }

  // Player hand.
  const positions = handPositions(player.hand.length);
  player.hand.forEach((card, index) => {
    const pos = positions[index];
    const hovered = ui.hover && ui.hover.kind === 'hand' && ui.hover.index === index;
    const selected = ui.selected && ui.selected.kind === 'hand' && ui.selected.index === index;
    const playable = game.active === PLAYER && game.phase === 'play' && card.cost <= player.ember
      && (card.kind !== 'creature' || player.board.length < 5);
    drawCard(ctx, card, pos.x, pos.y - (selected ? 18 : 0), pos.width, pos.height, {
      hovered, selected, dimmed: !playable,
    });
  });

  // Player panel, in the free column left of the hand: life, ember (two
  // rows of five gems) and deck/hand counts, clear of every card.
  drawLifeTotal(ctx, 24, 556, player.life, 'YOUR LIFE', COLORS.playerBlue);
  drawEmber(ctx, 24, 626, player.ember, player.maxEmber, 5);
  text(ctx, `Deck ${player.deck.length} · Hand ${player.hand.length}`, 24, 692, 13, '#d8c9a3', 'bold', 'left');

  // Targeting line from the selected card to the mouse.
  if (ui.selected && ui.mouse) {
    const from = selectedOrigin(game, ui.selected);
    if (from) {
      ctx.save();
      ctx.strokeStyle = 'rgba(232,182,76,0.9)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(ui.mouse.x, ui.mouse.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawLog(ctx, game);
  drawButton(ctx, 1040, 668, 200, 40, game.active === PLAYER && game.phase === 'play' ? 'END TURN  (Space)' : 'ROOK’S TURN…', game.active === PLAYER && game.phase === 'play');
  drawButton(ctx, 1040, 500, 200, 34, ui.muted ? 'SOUND: OFF  (M)' : 'SOUND: ON  (M)', true);

  // Floating damage numbers and fly animations.
  for (const effect of ui.effects) {
    if (effect.kind === 'float') {
      const age = (ui.now - effect.born) / effect.life;
      if (age >= 1) continue;
      ctx.save();
      ctx.globalAlpha = 1 - age;
      text(ctx, effect.text, effect.x, effect.y - age * 34, 22, effect.color, 'bold', 'center');
      ctx.restore();
    }
  }
}

function selectedOrigin(game, selected) {
  if (selected.kind === 'hand') {
    const positions = handPositions(game.players[PLAYER].hand.length);
    const pos = positions[selected.index];
    if (!pos) return null;
    return { x: pos.x + pos.width / 2, y: pos.y };
  }
  const positions = boardPositions(game.players[PLAYER].board.length, LAYOUT.playerBoardY, 104, 146);
  const pos = positions[selected.index];
  if (!pos) return null;
  return { x: pos.x + pos.width / 2, y: pos.y };
}

function drawTitle(ctx, game, ui) {
  const felt = ctx.createRadialGradient(640, 360, 80, 640, 360, 780);
  felt.addColorStop(0, COLORS.feltLight);
  felt.addColorStop(0.6, COLORS.felt);
  felt.addColorStop(1, COLORS.feltDark);
  ctx.fillStyle = felt;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, VIEW_WIDTH - 12, VIEW_HEIGHT - 12);

  // Four element glyphs in a wheel above the title.
  const wheel = [
    { element: 'flame', x: 560, y: 128 },
    { element: 'tide', x: 720, y: 128 },
    { element: 'leaf', x: 560, y: 196 },
    { element: 'stone', x: 720, y: 196 },
  ];
  for (const spot of wheel) {
    const element = ELEMENTS[spot.element];
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, 30, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fill();
    ctx.strokeStyle = element.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawElementGlyph(ctx, element.glyph, spot.x, spot.y, 34, element.color);
  }
  text(ctx, 'FLAME beats LEAF · LEAF beats TIDE · TIDE beats FLAME', 640, 248, 14, '#d8c9a3', 'bold', 'center');

  text(ctx, 'EMBER DUEL', 640, 330, 84, COLORS.gold, 'bold', 'center');
  text(ctx, 'A duel of ember-keepers. Spend ember, play creatures and spells,', 640, 392, 19, '#f4e8c8', 'normal', 'center');
  text(ctx, 'outwit Rook, and burn the rival’s 20 life to zero.', 640, 420, 19, '#f4e8c8', 'normal', 'center');
  text(ctx, 'Click a card, then a target · 1–7 select a card · Space ends your turn', 640, 462, 15, '#d8c9a3', 'normal', 'center');

  const pulse = 0.65 + 0.35 * Math.sin(ui.now / 350);
  ctx.save();
  ctx.globalAlpha = pulse;
  drawButton(ctx, 490, 500, 300, 52, 'BEGIN THE DUEL', true);
  ctx.restore();
  text(ctx, 'or press Enter', 640, 578, 14, '#d8c9a3', 'italic', 'center');
  text(ctx, 'An original card game · no two duels alike', 640, 660, 13, 'rgba(216,201,163,0.7)', 'italic', 'center');
}

function drawEnd(ctx, game, ui) {
  drawTable(ctx, game, ui);
  ctx.save();
  ctx.fillStyle = 'rgba(10,10,10,0.62)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  const won = game.winner === PLAYER;
  roundRect(ctx, 340, 170, 600, 380, 16);
  ctx.fillStyle = won ? '#2c1e08' : '#2a0f0d';
  ctx.fill();
  ctx.strokeStyle = won ? COLORS.gold : '#c0392b';
  ctx.lineWidth = 3;
  ctx.stroke();
  drawElementGlyph(ctx, 'flame', 640, 240, 64, won ? COLORS.gold : '#c0392b');
  text(ctx, won ? 'VICTORY!' : 'DEFEAT', 640, 310, 64, won ? COLORS.gold : '#e74c3c', 'bold', 'center');
  text(ctx, won ? 'Rook’s ember is yours. The table is quiet.' : 'Your ember gutters out. Rook keeps the table.', 640, 366, 17, '#f4e8c8', 'normal', 'center');
  text(ctx, `Duel lasted ${game.turn} turn${game.turn === 1 ? '' : 's'} · Damage dealt ${game.damageDealt[PLAYER]} · Cards played ${game.cardsPlayed[PLAYER]}`, 640, 408, 15, '#d8c9a3', 'normal', 'center');
  text(ctx, `Final life — you ${game.players[PLAYER].life} · Rook ${game.players[RIVAL].life}`, 640, 436, 15, '#d8c9a3', 'normal', 'center');
  const pulse = 0.65 + 0.35 * Math.sin(ui.now / 350);
  ctx.globalAlpha = pulse;
  drawButton(ctx, 490, 470, 300, 48, 'PLAY AGAIN  (R)', true);
  ctx.restore();
}

/** Draw the whole frame for `screen` ('title' | 'play' | 'over'). */
export function drawFrame(ctx, game, screen, ui) {
  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  if (screen === SCREEN_TITLE) drawTitle(ctx, game, ui);
  else if (screen === SCREEN_OVER) drawEnd(ctx, game, ui);
  else drawTable(ctx, game, ui);
}
