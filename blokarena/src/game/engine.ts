import { mulberry32, type Rng } from './rng';
import { getShape, SHAPES_BY_TIER, PIECE_COLOR_COUNT } from './shapes';
import {
  BOARD_SIZE,
  type Board,
  type Cell,
  type ClearedCell,
  type Hand,
  type LineSet,
  type MoveScore,
  type Piece,
  type PlaceResult,
  type Shape,
} from './types';

export const EMPTY_CELL: Cell = Object.freeze({ type: 'empty', color: 0, hp: 0 }) as Cell;

export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => EMPTY_CELL),
  );
}

export function cloneBoard(b: Board): Board {
  return b.map((row) => row.slice());
}

export const isFilled = (c: Cell) => c.type !== 'empty';
export const inBounds = (r: number, c: number) =>
  r >= 0 && c >= 0 && r < BOARD_SIZE && c < BOARD_SIZE;

export function countFilled(board: Board): number {
  let n = 0;
  for (const row of board) for (const c of row) if (isFilled(c)) n++;
  return n;
}

/** Parça (r,c) sol-üst köşesine yerleştirilebilir mi? */
export function canPlace(board: Board, shape: Shape, r: number, c: number): boolean {
  for (const [dr, dc] of shape.cells) {
    const rr = r + dr;
    const cc = c + dc;
    if (!inBounds(rr, cc)) return false;
    if (isFilled(board[rr]![cc]!)) return false;
  }
  return true;
}

export function canPlaceAnywhere(board: Board, shape: Shape): boolean {
  for (let r = 0; r <= BOARD_SIZE - shape.h; r++) {
    for (let c = 0; c <= BOARD_SIZE - shape.w; c++) {
      if (canPlace(board, shape, r, c)) return true;
    }
  }
  return false;
}

/** Eldeki parçalardan en az biri tahtaya sığıyor mu? (Hamle kalmama tespiti) */
export function hasAnyMove(board: Board, hand: Hand): boolean {
  return hand.some((p) => p !== null && canPlaceAnywhere(board, getShape(p.shapeId)));
}

/**
 * Dolu satır/sütunlar. Bir hat, tamamen doluysa ve en az bir normal blok
 * içeriyorsa temizlenir (yalnızca engellerden oluşan hatlar tekrar tekrar tetiklenmesin).
 */
export function findFullLines(board: Board): LineSet {
  const rows: number[] = [];
  const cols: number[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    let full = true;
    let hasBlock = false;
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = board[r]![c]!;
      if (!isFilled(cell)) {
        full = false;
        break;
      }
      if (cell.type === 'block') hasBlock = true;
    }
    if (full && hasBlock) rows.push(r);
  }
  for (let c = 0; c < BOARD_SIZE; c++) {
    let full = true;
    let hasBlock = false;
    for (let r = 0; r < BOARD_SIZE; r++) {
      const cell = board[r]![c]!;
      if (!isFilled(cell)) {
        full = false;
        break;
      }
      if (cell.type === 'block') hasBlock = true;
    }
    if (full && hasBlock) cols.push(c);
  }
  return { rows, cols };
}

/** Yerleştirme sonrası tamamlanacak hatları, tahtayı değiştirmeden döndürür (önizleme). */
export function previewClears(board: Board, shape: Shape, color: number, r: number, c: number): LineSet {
  if (!canPlace(board, shape, r, c)) return { rows: [], cols: [] };
  const tmp = cloneBoard(board);
  for (const [dr, dc] of shape.cells) {
    tmp[r + dr]![c + dc] = { type: 'block', color, hp: 0 };
  }
  return findFullLines(tmp);
}

function applyLineClears(board: Board, lines: LineSet) {
  const keys = new Set<number>();
  for (const r of lines.rows) for (let c = 0; c < BOARD_SIZE; c++) keys.add(r * BOARD_SIZE + c);
  for (const c of lines.cols) for (let r = 0; r < BOARD_SIZE; r++) keys.add(r * BOARD_SIZE + c);
  const cleared: ClearedCell[] = [];
  const brokenObstacles: PlaceResult['brokenObstacles'] = [];
  keys.forEach((k) => {
    const r = Math.floor(k / BOARD_SIZE);
    const c = k % BOARD_SIZE;
    const cell = board[r]![c]!;
    if (cell.type === 'block') {
      cleared.push({ r, c, color: cell.color, type: 'block' });
      board[r]![c] = EMPTY_CELL;
    } else if (cell.type === 'ice') {
      cleared.push({ r, c, color: 0, type: 'ice' });
      brokenObstacles.push({ r, c, type: 'ice', destroyed: true });
      board[r]![c] = EMPTY_CELL;
    } else if (cell.type === 'stone') {
      const hp = cell.hp - 1;
      if (hp <= 0) {
        cleared.push({ r, c, color: 0, type: 'stone' });
        brokenObstacles.push({ r, c, type: 'stone', destroyed: true });
        board[r]![c] = EMPTY_CELL;
      } else {
        brokenObstacles.push({ r, c, type: 'stone', destroyed: false });
        board[r]![c] = { type: 'stone', color: 0, hp };
      }
    }
  });
  return { cleared, brokenObstacles };
}

/** Parçayı yerleştirir ve dolan hatları temizler. Geçersizse null. */
export function placePiece(
  board: Board,
  shape: Shape,
  color: number,
  r: number,
  c: number,
): PlaceResult | null {
  if (!canPlace(board, shape, r, c)) return null;
  const next = cloneBoard(board);
  const placed: Array<[number, number]> = [];
  for (const [dr, dc] of shape.cells) {
    next[r + dr]![c + dc] = { type: 'block', color, hp: 0 };
    placed.push([r + dr, c + dc]);
  }
  const lines = findFullLines(next);
  const { cleared, brokenObstacles } = applyLineClears(next, lines);
  return {
    board: next,
    placed,
    lines,
    lineCount: lines.rows.length + lines.cols.length,
    cleared,
    brokenObstacles,
  };
}

/** Çoklu hat puanı: 1→80, 2→240, 3→480, 4→800 … */
export function lineScore(lineCount: number): number {
  return (80 * lineCount * (lineCount + 1)) / 2;
}

/**
 * Hamle puanı ve kombo. Art arda hat temizleyen her hamle kombo sayacını artırır,
 * hat temizlemeyen hamle sıfırlar. Çarpan: 1 + 0.5 × (kombo − 1).
 */
export function scoreMove(
  cellsPlaced: number,
  lineCount: number,
  obstaclesBroken: number,
  prevCombo: number,
  extraMultiplier = 1,
): MoveScore {
  const base = cellsPlaced + lineScore(lineCount) + obstaclesBroken * 25;
  const combo = lineCount > 0 ? prevCombo + 1 : 0;
  const comboMultiplier = lineCount > 0 ? 1 + 0.5 * (combo - 1) : 1;
  return {
    base,
    combo,
    comboMultiplier,
    gained: Math.round(base * comboMultiplier * extraMultiplier),
  };
}

/** 3×3 alan temizler (Bomba). Engeller de yok edilir. */
export function applyBomb(board: Board, r: number, c: number) {
  const next = cloneBoard(board);
  const cleared: ClearedCell[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const rr = r + dr;
      const cc = c + dc;
      if (!inBounds(rr, cc)) continue;
      const cell = next[rr]![cc]!;
      if (isFilled(cell)) {
        cleared.push({ r: rr, c: cc, color: cell.color, type: cell.type });
        next[rr]![cc] = EMPTY_CELL;
      }
    }
  }
  return { board: next, cleared };
}

/** Tek hücreyi kırar (Tek Blok). */
export function applySingle(board: Board, r: number, c: number) {
  if (!inBounds(r, c) || !isFilled(board[r]![c]!)) return null;
  const next = cloneBoard(board);
  const cell = next[r]![c]!;
  const cleared: ClearedCell[] = [{ r, c, color: cell.color, type: cell.type }];
  next[r]![c] = EMPTY_CELL;
  return { board: next, cleared };
}

/** Satır Patlatma: en dolu (ama henüz tam dolu olmayan) satır/sütun. */
export function bestLineToBlast(board: Board): { kind: 'row' | 'col'; index: number; filled: number } | null {
  let best: { kind: 'row' | 'col'; index: number; filled: number } | null = null;
  for (let i = 0; i < BOARD_SIZE; i++) {
    let rf = 0;
    let cf = 0;
    for (let j = 0; j < BOARD_SIZE; j++) {
      if (isFilled(board[i]![j]!)) rf++;
      if (isFilled(board[j]![i]!)) cf++;
    }
    if (rf > 0 && (!best || rf > best.filled)) best = { kind: 'row', index: i, filled: rf };
    if (cf > 0 && (!best || cf > best.filled)) best = { kind: 'col', index: i, filled: cf };
  }
  return best;
}

export function blastLine(board: Board, kind: 'row' | 'col', index: number) {
  const next = cloneBoard(board);
  const cleared: ClearedCell[] = [];
  for (let k = 0; k < BOARD_SIZE; k++) {
    const r = kind === 'row' ? index : k;
    const c = kind === 'row' ? k : index;
    const cell = next[r]![c]!;
    if (isFilled(cell)) {
      cleared.push({ r, c, color: cell.color, type: cell.type });
      next[r]![c] = EMPTY_CELL;
    }
  }
  return { board: next, cleared };
}

// ---------------------------------------------------------------- parça üretimi

export type TierWeights = readonly [number, number, number, number];

function pickTier(rng: Rng, weights: TierWeights): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let x = rng() * total;
  for (let i = 0; i < weights.length; i++) {
    x -= weights[i]!;
    if (x <= 0) return i;
  }
  return 0;
}

/** Zorluğa göre ağırlıklar. t: 0..1 */
export function weightsForProgress(t: number): TierWeights {
  const p = Math.max(0, Math.min(1, t));
  return [1 - 0.7 * p, 0.25 + 0.5 * p, Math.max(0, p - 0.1) * 1.2, Math.max(0, p - 0.35) * 1.4];
}

/**
 * 3 parçalık el üretir. Adil olması için, mümkünse en az bir parçanın
 * tahtaya sığacağı garanti edilir. Tamamen deterministiktir.
 */
export function generateHand(
  board: Board,
  rng: Rng,
  weights: TierWeights,
  uidStart: number,
  size = 3,
): Hand {
  let best: Hand = [];
  for (let attempt = 0; attempt < 24; attempt++) {
    const hand: Hand = [];
    for (let i = 0; i < size; i++) {
      const tier = pickTier(rng, weights);
      const pool = SHAPES_BY_TIER[tier]!;
      const shape = pool[Math.floor(rng() * pool.length)]!;
      hand.push({
        uid: uidStart + i,
        shapeId: shape.id,
        color: Math.floor(rng() * PIECE_COLOR_COUNT),
      } satisfies Piece);
    }
    best = hand;
    if (hasAnyMove(board, hand)) return hand;
  }
  // Yer yoksa garanti verilemez; son denenen el döner (oyun biter).
  return best;
}

// ---------------------------------------------------------------- oturum

export interface Session {
  board: Board;
  hand: Hand;
  combo: number;
  /** El üretim sayacı (deterministik tohum için). */
  counter: number;
  uidNext: number;
  seed: number;
}

export interface MoveOutcome {
  session: Session;
  result: PlaceResult;
  score: MoveScore;
  shape: Shape;
  refilled: boolean;
}

export function createSession(board: Board, seed: number, weights: TierWeights): Session {
  const rng = mulberry32(seed);
  return {
    board,
    hand: generateHand(board, rng, weights, 1),
    combo: 0,
    counter: 1,
    uidNext: 4,
    seed,
  };
}

function nextHand(session: Session, board: Board, weights: TierWeights) {
  const rng = mulberry32((session.seed ^ Math.imul(session.counter + 1, 0x9e3779b1)) >>> 0);
  return {
    hand: generateHand(board, rng, weights, session.uidNext),
    counter: session.counter + 1,
    uidNext: session.uidNext + 3,
  };
}

export function playMove(
  session: Session,
  handIndex: number,
  r: number,
  c: number,
  weights: TierWeights,
  extraMultiplier = 1,
): MoveOutcome | null {
  const piece = session.hand[handIndex];
  if (!piece) return null;
  const shape = getShape(piece.shapeId);
  const result = placePiece(session.board, shape, piece.color, r, c);
  if (!result) return null;
  const score = scoreMove(
    shape.cells.length,
    result.lineCount,
    result.brokenObstacles.length,
    session.combo,
    extraMultiplier,
  );
  let hand: Hand = session.hand.map((p, i) => (i === handIndex ? null : p));
  let { counter, uidNext } = session;
  let refilled = false;
  if (hand.every((p) => p === null)) {
    const n = nextHand(session, result.board, weights);
    hand = n.hand;
    counter = n.counter;
    uidNext = n.uidNext;
    refilled = true;
  }
  return {
    session: { ...session, board: result.board, hand, combo: score.combo, counter, uidNext },
    result,
    score,
    shape,
    refilled,
  };
}

/** Parçaları Yenile: eldeki tüm parçaları yeni bir el ile değiştirir. */
export function refreshHand(session: Session, weights: TierWeights): Session {
  const n = nextHand(session, session.board, weights);
  return { ...session, hand: n.hand, counter: n.counter, uidNext: n.uidNext };
}

export function isGameOver(session: Session): boolean {
  return !hasAnyMove(session.board, session.hand);
}
