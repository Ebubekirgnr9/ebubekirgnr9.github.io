export const BOARD_SIZE = 8;

export type CellType = 'empty' | 'block' | 'ice' | 'stone';

export interface Cell {
  type: CellType;
  /** Renk paleti indeksi (0-5). Engellerde kullanılmaz. */
  color: number;
  /** Engel dayanıklılığı: buz=1, taş=2. */
  hp: number;
}

export type Board = Cell[][];

export interface Shape {
  id: string;
  /** [satır, sütun] hücreleri, (0,0) sol üst. */
  cells: ReadonlyArray<readonly [number, number]>;
  w: number;
  h: number;
  /** 0: kolay … 3: karmaşık */
  tier: number;
}

export interface Piece {
  uid: number;
  shapeId: string;
  color: number;
}

export type Hand = Array<Piece | null>;

export interface LineSet {
  rows: number[];
  cols: number[];
}

export interface ClearedCell {
  r: number;
  c: number;
  color: number;
  type: CellType;
}

export interface PlaceResult {
  board: Board;
  placed: Array<[number, number]>;
  lines: LineSet;
  lineCount: number;
  /** Tahtadan kalkan hücreler (parçacık efekti için). */
  cleared: ClearedCell[];
  /** Kırılan / çatlayan engeller. */
  brokenObstacles: Array<{ r: number; c: number; type: CellType; destroyed: boolean }>;
}

export interface MoveScore {
  gained: number;
  base: number;
  combo: number;
  comboMultiplier: number;
}
