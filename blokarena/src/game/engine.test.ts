import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyBomb, applySingle, bestLineToBlast, blastLine, canPlace, canPlaceAnywhere, createEmptyBoard,
  createSession, findFullLines, generateHand, hasAnyMove, isGameOver, lineScore, placePiece, playMove,
  previewClears, refreshHand, scoreMove, weightsForProgress, countFilled,
} from './engine';
import { buildLevelBoard, getLevelConfig, starsForScore, TOTAL_LEVELS, CHAPTER_COUNT, LEVELS_PER_CHAPTER } from './levels';
import { SHAPES, getShape } from './shapes';
import { mulberry32 } from './rng';
import { BOARD_SIZE, type Board } from './types';
import { computeDamage, roundWinner, simulateOpponentRound, ROUND_SECONDS, matchRewards } from './battle';

const block = (color = 1) => ({ type: 'block' as const, color, hp: 0 });

function fillRow(b: Board, r: number, skipCol = -1) {
  for (let c = 0; c < BOARD_SIZE; c++) if (c !== skipCol) b[r]![c] = block();
}

test('8x8 boş tahta', () => {
  const b = createEmptyBoard();
  assert.equal(b.length, 8);
  assert.ok(b.every((r) => r.length === 8));
  assert.equal(countFilled(b), 0);
});

test('parça yerleştirme: sınır ve çakışma kontrolü', () => {
  const b = createEmptyBoard();
  const h3 = getShape('h3');
  assert.ok(canPlace(b, h3, 0, 0));
  assert.ok(canPlace(b, h3, 7, 5));
  assert.ok(!canPlace(b, h3, 7, 6), 'sağ sınırı aşıyor');
  assert.ok(!canPlace(b, h3, -1, 0));
  const res = placePiece(b, h3, 2, 3, 3)!;
  assert.equal(countFilled(res.board), 3);
  assert.equal(countFilled(b), 0, 'orijinal tahta değişmemeli');
  assert.ok(!canPlace(res.board, getShape('dot'), 3, 4), 'dolu hücre');
  assert.equal(placePiece(res.board, h3, 0, 3, 3), null);
});

test('satır temizleme', () => {
  const b = createEmptyBoard();
  fillRow(b, 4, 2);
  const res = placePiece(b, getShape('dot'), 0, 4, 2)!;
  assert.deepEqual(res.lines.rows, [4]);
  assert.equal(res.lineCount, 1);
  assert.equal(countFilled(res.board), 0);
  assert.equal(res.cleared.length, 8);
});

test('sütun temizleme ve satır+sütun birlikte', () => {
  const b = createEmptyBoard();
  for (let r = 0; r < 8; r++) if (r !== 3) b[r]![5] = block();
  for (let c = 0; c < 8; c++) if (c !== 5) b[3]![c] = block();
  const res = placePiece(b, getShape('dot'), 0, 3, 5)!;
  assert.deepEqual(res.lines.rows, [3]);
  assert.deepEqual(res.lines.cols, [5]);
  assert.equal(res.lineCount, 2);
  assert.equal(countFilled(res.board), 0);
});

test('önizleme tahtayı değiştirmeden dolacak hatları verir', () => {
  const b = createEmptyBoard();
  fillRow(b, 0, 0);
  const p = previewClears(b, getShape('dot'), 0, 0, 0);
  assert.deepEqual(p.rows, [0]);
  assert.equal(countFilled(b), 7, 'tahta değişmemeli');
  assert.deepEqual(previewClears(b, getShape('dot'), 0, 3, 3), { rows: [], cols: [] });
  assert.deepEqual(previewClears(b, getShape('dot'), 0, 0, 1), { rows: [], cols: [] }, 'dolu hücreye yerleştirilemez');
});
function EMPTY() {
  return createEmptyBoard()[0]![0]!;
}

test('kombo çarpanı ve puan', () => {
  assert.equal(lineScore(1), 80);
  assert.equal(lineScore(2), 240);
  assert.equal(lineScore(3), 480);
  const a = scoreMove(3, 0, 0, 5);
  assert.equal(a.combo, 0);
  assert.equal(a.gained, 3);
  const c1 = scoreMove(1, 1, 0, 0);
  assert.equal(c1.combo, 1);
  assert.equal(c1.comboMultiplier, 1);
  assert.equal(c1.gained, 81);
  const c2 = scoreMove(1, 1, 0, 1);
  assert.equal(c2.combo, 2);
  assert.equal(c2.comboMultiplier, 1.5);
  assert.equal(c2.gained, Math.round(81 * 1.5));
  const dbl = scoreMove(1, 1, 0, 0, 2);
  assert.equal(dbl.gained, 162);
});

test('hamle kalmama tespiti', () => {
  const b = createEmptyBoard();
  // Dama gibi doldur: hiçbir hat dolmasın, hiçbir 2'li sığmasın
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 0) b[r]![c] = block();
  assert.ok(canPlaceAnywhere(b, getShape('dot')));
  assert.ok(!canPlaceAnywhere(b, getShape('h2')));
  assert.ok(hasAnyMove(b, [{ uid: 1, shapeId: 'dot', color: 0 }, null, null]));
  assert.ok(!hasAnyMove(b, [{ uid: 1, shapeId: 'h2', color: 0 }, { uid: 2, shapeId: 'sq2', color: 0 }, null]));
  assert.ok(!hasAnyMove(b, [null, null, null]));
});

test('buz 1, taş 2 kez temizlenince kırılır', () => {
  const b = createEmptyBoard();
  fillRow(b, 0, 7);
  b[0]![0] = { type: 'ice', color: 0, hp: 1 };
  b[0]![1] = { type: 'stone', color: 0, hp: 2 };
  let res = placePiece(b, getShape('dot'), 0, 0, 7)!;
  assert.deepEqual(res.lines.rows, [0]);
  assert.equal(res.board[0]![0]!.type, 'empty', 'buz kırıldı');
  assert.equal(res.board[0]![1]!.type, 'stone');
  assert.equal(res.board[0]![1]!.hp, 1, 'taş çatladı');
  assert.equal(res.brokenObstacles.length, 2);
  // 2. temizleme
  const b2 = res.board;
  for (let c = 0; c < 8; c++) if (c !== 7 && c !== 1) b2[0]![c] = block();
  res = placePiece(b2, getShape('dot'), 0, 0, 7)!;
  assert.deepEqual(res.lines.rows, [0]);
  assert.equal(res.board[0]![1]!.type, 'empty', 'taş kırıldı');
});

test('yalnızca engellerden oluşan hat tetiklenmez', () => {
  const b = createEmptyBoard();
  for (let c = 0; c < 8; c++) b[2]![c] = { type: 'stone', color: 0, hp: 2 };
  assert.deepEqual(findFullLines(b), { rows: [], cols: [] });
});

test('bomba 3x3, tek blok, satır patlatma', () => {
  const b = createEmptyBoard();
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) b[r]![c] = block();
  const bomb = applyBomb(b, 0, 0);
  assert.equal(bomb.cleared.length, 4, 'köşede 2x2');
  const bomb2 = applyBomb(b, 4, 4);
  assert.equal(bomb2.cleared.length, 9);
  assert.equal(applySingle(createEmptyBoard(), 1, 1), null);
  assert.equal(applySingle(b, 1, 1)!.cleared.length, 1);
  const b3 = createEmptyBoard();
  b3[5]![0] = block(); b3[5]![1] = block(); b3[5]![2] = block(); b3[1]![1] = block();
  const best = bestLineToBlast(b3)!;
  assert.equal(best.kind, 'row');
  assert.equal(best.index, 5);
  assert.equal(blastLine(b3, best.kind, best.index).cleared.length, 3);
});

test('parça üretimi deterministik ve mümkünse oynanabilir', () => {
  const b = createEmptyBoard();
  const w = weightsForProgress(0.5);
  const h1 = generateHand(b, mulberry32(42), w, 1);
  const h2 = generateHand(b, mulberry32(42), w, 1);
  assert.deepEqual(h1, h2);
  assert.equal(h1.length, 3);
  for (let s = 0; s < 200; s++) {
    assert.ok(hasAnyMove(b, generateHand(b, mulberry32(s), w, 1)));
  }
});

test('oturum: hamle, el yenileme, kombo, oyun sonu', () => {
  const w = weightsForProgress(0);
  let s = createSession(createEmptyBoard(), 123, w);
  assert.equal(s.hand.length, 3);
  const o = playMove(s, 0, 0, 0, w);
  assert.ok(o);
  s = o!.session;
  assert.equal(s.hand[0], null);
  assert.equal(playMove(s, 0, 4, 4, w), null, 'boş yuvaya oynanamaz');
  const r = refreshHand(s, w);
  assert.ok(r.hand.every((p) => p !== null));
  assert.ok(!isGameOver(createSession(createEmptyBoard(), 5, w)));
  const full = createEmptyBoard();
  for (let r2 = 0; r2 < 8; r2++) for (let c = 0; c < 8; c++) if (!(r2 === 0 && c === 0)) full[r2]![c] = block();
  const stuck = { ...s, board: full, hand: [{ uid: 1, shapeId: 'h2', color: 0 }, { uid: 2, shapeId: 'sq2', color: 1 }, null] };
  assert.ok(isGameOver(stuck), 'tek boşluğa 2li parça sığmaz');
  const alive = { ...stuck, hand: [{ uid: 1, shapeId: 'h2', color: 0 }, { uid: 3, shapeId: 'dot', color: 1 }, null] };
  assert.ok(!isGameOver(alive), 'tek blok sığar');
});

test('1000 seviye: 20 bölüm × 50 ve artan zorluk', () => {
  assert.equal(TOTAL_LEVELS, CHAPTER_COUNT * LEVELS_PER_CHAPTER);
  let prevTarget = 0;
  for (let n = 1; n <= TOTAL_LEVELS; n++) {
    const cfg = getLevelConfig(n);
    assert.ok(cfg.target >= prevTarget, `hedef azalmamalı (${n})`);
    assert.ok(cfg.stars[0] < cfg.stars[1] && cfg.stars[1] < cfg.stars[2]);
    assert.equal(cfg.chapter, Math.floor((n - 1) / 50) + 1);
    prevTarget = cfg.target;
  }
  assert.equal(getLevelConfig(1).iceCount, 0);
  assert.equal(getLevelConfig(1).stoneCount, 0);
  assert.ok(getLevelConfig(300).iceCount > 0);
  assert.ok(getLevelConfig(300).stoneCount > 0);
  assert.ok(getLevelConfig(1000).target > getLevelConfig(10).target * 5);
  assert.throws(() => getLevelConfig(0));
  assert.throws(() => getLevelConfig(1001));
});

test('seviye tahtası deterministik ve engel sayısı doğru', () => {
  const cfg = getLevelConfig(500);
  const a = buildLevelBoard(cfg);
  const b = buildLevelBoard(cfg);
  assert.deepEqual(a, b);
  let ice = 0, stone = 0;
  for (const row of a) for (const c of row) { if (c.type === 'ice') ice++; if (c.type === 'stone') stone++; }
  assert.equal(ice, cfg.iceCount);
  assert.equal(stone, cfg.stoneCount);
  assert.equal(countFilled(buildLevelBoard(getLevelConfig(5))), 0);
  assert.equal(starsForScore(cfg, cfg.stars[0] - 1), 0);
  assert.equal(starsForScore(cfg, cfg.stars[0]), 1);
  assert.equal(starsForScore(cfg, cfg.stars[1]), 2);
  assert.equal(starsForScore(cfg, cfg.stars[2]), 3);
});

test('şekil kataloğu bütünlüğü', () => {
  const ids = new Set(SHAPES.map((s) => s.id));
  assert.equal(ids.size, SHAPES.length);
  for (const s of SHAPES) {
    assert.ok(s.cells.length >= 1);
    for (const [r, c] of s.cells) assert.ok(r < s.h && c < s.w);
  }
});

test('1v1 hasar: skor farkı, kritik, kalkan, beraberlik', () => {
  const normal = computeDamage({ winnerScore: 700, loserScore: 450, attackMultiplier: 1, bonusDamage: 0, shielded: false });
  assert.ok(normal.damage >= 25 && normal.damage <= 45, `normal ${normal.damage}`);
  assert.ok(!normal.critical);
  const crit = computeDamage({ winnerScore: 900, loserScore: 300, attackMultiplier: 1, bonusDamage: 0, shielded: false });
  assert.ok(crit.critical);
  assert.ok(crit.damage > normal.damage);
  const shielded = computeDamage({ winnerScore: 900, loserScore: 300, attackMultiplier: 1, bonusDamage: 0, shielded: true });
  assert.equal(shielded.damage, Math.round(crit.damage * 0.65));
  assert.ok(shielded.shieldReduced > 0);
  const bonus = computeDamage({ winnerScore: 700, loserScore: 450, attackMultiplier: 1, bonusDamage: 10, shielded: false });
  assert.equal(bonus.damage, normal.damage + 10);
  assert.equal(roundWinner(500, 500), 'tie');
  assert.equal(roundWinner(700, 400), 'player');
  assert.equal(roundWinner(300, 400), 'opponent');
  assert.equal(roundWinner(0, 0), 'tie');
});

test('rakip simülasyonu: deterministik, monoton, 60 sn', () => {
  const a = simulateOpponentRound(1, 99);
  const b = simulateOpponentRound(1, 99);
  assert.deepEqual(a, b);
  assert.equal(a.scores.length, ROUND_SECONDS + 1);
  for (let i = 1; i < a.scores.length; i++) assert.ok(a.scores[i]! >= a.scores[i - 1]!);
  assert.ok(a.finalScore > 100);
  assert.ok(simulateOpponentRound(1.5, 99).finalScore > simulateOpponentRound(0.7, 99).finalScore);
});

test('maç ödülleri', () => {
  const w = matchRewards(true, 3, 0.8, mulberry32(1));
  assert.ok(w.trophies > 0 && w.gold > 0 && w.boxTier);
  const l = matchRewards(false, 3, 0, mulberry32(1));
  assert.ok(l.trophies < 0 && l.boxTier === null);
});
