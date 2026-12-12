import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { View } from 'react-native';
import { BOARD_SIZE, type Board as BoardT, type LineSet } from '../../game/types';
import { useTheme } from '../../theme/ThemeProvider';
import { BlockFace, CellView } from './Cells';

export const BOARD_PAD = 7;

export interface Ghost {
  cells: Array<[number, number]>;
  color: number;
}

interface Props {
  board: BoardT;
  cs: number;
  ghost?: Ghost | null;
  lines?: LineSet | null;
  /** Hedefleme (bomba / tek blok) modunda vurgulanacak hücreler. */
  targetCells?: Array<[number, number]> | null;
  children?: React.ReactNode;
  gridRef?: React.Ref<React.ComponentRef<typeof View>>;
  onGridLayout?: () => void;
}

/** Çukur hücreli, çerçeveli 8×8 tahta. Efekt katmanları children olarak grid üstüne biner. */
export function BoardView({ board, cs, ghost, lines, targetCells, children, gridRef, onGridLayout }: Props) {
  const p = useTheme();
  const size = cs * BOARD_SIZE;
  return (
    <View
      style={{
        width: size + BOARD_PAD * 2, borderRadius: 22, boxShadow: '0 14px 24px rgba(8,20,38,0.32), 0 4px 8px rgba(8,20,38,0.2)',
      }}
    >
      <View style={{ borderRadius: 22, backgroundColor: p.boardFrameEdge, paddingBottom: 5 }}>
        <LinearGradient colors={p.boardFrame} style={{ borderRadius: 22, padding: BOARD_PAD, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.14)' }}>
          <View style={{ position: 'absolute', top: 2, left: 24, right: 24, height: 2, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.25)' }} />
          <View
            ref={gridRef}
            testID="board-grid"
            onLayout={onGridLayout}
            style={{ width: size, height: size, borderRadius: 12, overflow: 'hidden', backgroundColor: p.cellEmptyDark }}
          >
            {board.map((row, r) => (
              <View key={r} style={{ flexDirection: 'row' }}>
                {row.map((cell, c) => (
                  <CellView key={c} cell={cell} size={cs} />
                ))}
              </View>
            ))}

            {lines?.rows.map((r) => (
              <View key={`lr${r}`} style={{ position: 'absolute', left: 0, top: r * cs, width: size, height: cs, backgroundColor: 'rgba(245,183,49,0.38)', borderWidth: 2, borderColor: 'rgba(255,225,140,0.95)', borderRadius: 8, pointerEvents: 'none' }} />
            ))}
            {lines?.cols.map((c) => (
              <View key={`lc${c}`} style={{ position: 'absolute', top: 0, left: c * cs, height: size, width: cs, backgroundColor: 'rgba(245,183,49,0.38)', borderWidth: 2, borderColor: 'rgba(255,225,140,0.95)', borderRadius: 8, pointerEvents: 'none' }} />
            ))}
            {ghost?.cells.map(([r, c]) => (
              <View key={`g${r}-${c}`} style={{ position: 'absolute', left: c * cs, top: r * cs, pointerEvents: 'none' }}>
                <BlockFace color={ghost.color} size={cs} opacity={0.62} />
              </View>
            ))}
            {targetCells?.map(([r, c]) => (
              <View key={`t${r}-${c}`} style={{ position: 'absolute', left: c * cs + 1.5, top: r * cs + 1.5, width: cs - 3, height: cs - 3, borderRadius: 7, borderWidth: 3, borderColor: '#E04636', backgroundColor: 'rgba(224,70,54,0.28)', pointerEvents: 'none' }} />
            ))}
            {children}
          </View>
        </LinearGradient>
      </View>
    </View>
  );
}
