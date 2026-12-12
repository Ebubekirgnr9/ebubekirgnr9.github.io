import type { Shape } from './types';

type Raw = [string, number, string[]];

/** Şekil tanımları: ASCII ızgara ('#' dolu). tier = zorluk kademesi. */
const RAW: Raw[] = [
  // Kademe 0 — başlangıç
  ['dot', 0, ['#']],
  ['h2', 0, ['##']],
  ['v2', 0, ['#', '#']],
  ['h3', 0, ['###']],
  ['v3', 0, ['#', '#', '#']],
  ['sq2', 0, ['##', '##']],
  ['l3a', 0, ['#.', '##']],
  ['l3b', 0, ['.#', '##']],
  ['l3c', 0, ['##', '#.']],
  ['l3d', 0, ['##', '.#']],
  // Kademe 1
  ['h4', 1, ['####']],
  ['v4', 1, ['#', '#', '#', '#']],
  ['tT', 1, ['###', '.#.']],
  ['tB', 1, ['.#.', '###']],
  ['tL', 1, ['#.', '##', '#.']],
  ['tR', 1, ['.#', '##', '.#']],
  ['s1', 1, ['.##', '##.']],
  ['z1', 1, ['##.', '.##']],
  ['s2', 1, ['#.', '##', '.#']],
  ['z2', 1, ['.#', '##', '#.']],
  ['j1', 1, ['#.', '#.', '##']],
  ['j2', 1, ['.#', '.#', '##']],
  ['j3', 1, ['##', '#.', '#.']],
  ['j4', 1, ['##', '.#', '.#']],
  // Kademe 2
  ['h5', 2, ['#####']],
  ['v5', 2, ['#', '#', '#', '#', '#']],
  ['sq3', 2, ['###', '###', '###']],
  ['r23', 2, ['###', '###']],
  ['r32', 2, ['##', '##', '##']],
  ['bl1', 2, ['#..', '#..', '###']],
  ['bl2', 2, ['..#', '..#', '###']],
  ['bl3', 2, ['###', '#..', '#..']],
  ['bl4', 2, ['###', '..#', '..#']],
  ['plus', 2, ['.#.', '###', '.#.']],
  // Kademe 3 — karmaşık
  ['uU', 3, ['#.#', '###']],
  ['uD', 3, ['###', '#.#']],
  ['uL', 3, ['##', '#.', '##']],
  ['uR', 3, ['##', '.#', '##']],
  ['w1', 3, ['#..', '##.', '.##']],
  ['w2', 3, ['..#', '.##', '##.']],
  ['zz1', 3, ['##.', '.#.', '.##']],
  ['zz2', 3, ['.##', '.#.', '##.']],
  ['dg2a', 3, ['#.', '.#']],
  ['dg2b', 3, ['.#', '#.']],
  ['big', 3, ['####', '####']],
  ['bigv', 3, ['##', '##', '##', '##']],
];

function parse([id, tier, rows]: Raw): Shape {
  const cells: Array<readonly [number, number]> = [];
  rows.forEach((row, r) =>
    row.split('').forEach((ch, c) => {
      if (ch === '#') cells.push([r, c] as const);
    }),
  );
  return {
    id,
    tier,
    cells,
    h: rows.length,
    w: Math.max(...rows.map((r) => r.length)),
  };
}

export const SHAPES: readonly Shape[] = RAW.map(parse);
const BY_ID = new Map(SHAPES.map((s) => [s.id, s]));

export function getShape(id: string): Shape {
  const s = BY_ID.get(id);
  if (!s) throw new Error(`Bilinmeyen şekil: ${id}`);
  return s;
}

export const SHAPES_BY_TIER: readonly (readonly Shape[])[] = [0, 1, 2, 3].map((t) =>
  SHAPES.filter((s) => s.tier === t),
);

export const PIECE_COLOR_COUNT = 6;
