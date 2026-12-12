import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { View } from 'react-native';
import { getShape } from '../../game/shapes';
import type { Cell, Piece } from '../../game/types';
import { useTheme } from '../../theme/ThemeProvider';
import { BLOCK_COLORS } from '../../theme/theme';

/** 3D kabartmalı blok yüzü: üst ışık, alt gölge, iç parlaklık. */
export const BlockFace = React.memo(function BlockFace({ color, size, opacity = 1 }: { color: number; size: number; opacity?: number }) {
  const c = BLOCK_COLORS[color % BLOCK_COLORS.length]!;
  const inner = size - 3;
  const r = Math.max(4, inner * 0.2);
  const bevel = Math.max(3, inner * 0.11);
  return (
    <View style={{ width: size, height: size, padding: 1.5, opacity }}>
      <View style={{ width: inner, height: inner, borderRadius: r, backgroundColor: c.dark }}>
        <LinearGradient
          colors={[c.light, c.main]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={{ width: inner, height: inner - bevel, borderRadius: r, overflow: 'hidden' }}
        >
          <View style={{ position: 'absolute', top: 1.5, left: r * 0.6, right: r * 0.6, height: Math.max(2, inner * 0.07), borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.6)' }} />
          <View style={{ position: 'absolute', top: inner * 0.2, left: inner * 0.16, width: inner * 0.2, height: inner * 0.2, borderRadius: inner * 0.1, backgroundColor: 'rgba(255,255,255,0.22)' }} />
          <View style={{ position: 'absolute', left: inner * 0.2, right: inner * 0.2, bottom: 2, height: inner * 0.1, borderRadius: 3, backgroundColor: 'rgba(0,0,0,0.12)' }} />
        </LinearGradient>
      </View>
    </View>
  );
});

function IceFace({ size }: { size: number }) {
  const inner = size - 3;
  const r = Math.max(4, inner * 0.2);
  return (
    <View style={{ width: size, height: size, padding: 1.5 }}>
      <View style={{ width: inner, height: inner, borderRadius: r, backgroundColor: '#6FAAD4', overflow: 'hidden' }}>
        <LinearGradient colors={['#F2FAFF', '#A7D6F5']} style={{ width: inner, height: inner - 3, borderRadius: r, overflow: 'hidden', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.9)' }}>
          <View style={{ position: 'absolute', top: -inner * 0.1, left: inner * 0.25, width: inner * 0.14, height: inner * 1.3, backgroundColor: 'rgba(255,255,255,0.7)', transform: [{ rotate: '35deg' }] }} />
          <View style={{ position: 'absolute', top: -inner * 0.1, left: inner * 0.55, width: inner * 0.07, height: inner * 1.3, backgroundColor: 'rgba(255,255,255,0.5)', transform: [{ rotate: '35deg' }] }} />
        </LinearGradient>
      </View>
    </View>
  );
}

function StoneFace({ size, hp }: { size: number; hp: number }) {
  const inner = size - 3;
  const r = Math.max(4, inner * 0.2);
  return (
    <View style={{ width: size, height: size, padding: 1.5 }}>
      <View style={{ width: inner, height: inner, borderRadius: r, backgroundColor: '#4A5666' }}>
        <LinearGradient colors={['#A9B4C2', '#707D8E']} style={{ width: inner, height: inner - 4, borderRadius: r, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', top: 1.5, left: r * 0.6, right: r * 0.6, height: 2, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.45)' }} />
          <View style={{ position: 'absolute', top: inner * 0.3, left: inner * 0.2, width: inner * 0.18, height: inner * 0.12, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.18)' }} />
          {hp < 2 && (
            <>
              <View style={{ position: 'absolute', top: inner * 0.1, left: inner * 0.45, width: 2.5, height: inner * 0.55, backgroundColor: '#3C4756', transform: [{ rotate: '24deg' }] }} />
              <View style={{ position: 'absolute', top: inner * 0.4, left: inner * 0.25, width: 2.5, height: inner * 0.4, backgroundColor: '#3C4756', transform: [{ rotate: '-38deg' }] }} />
            </>
          )}
          {hp >= 2 && <View style={{ position: 'absolute', bottom: inner * 0.2, right: inner * 0.2, width: 5, height: 5, borderRadius: 3, backgroundColor: 'rgba(0,0,0,0.18)' }} />}
        </LinearGradient>
      </View>
    </View>
  );
}

export const CellView = React.memo(function CellView({ cell, size }: { cell: Cell; size: number }) {
  const p = useTheme();
  if (cell.type === 'block') return <BlockFace color={cell.color} size={size} />;
  if (cell.type === 'ice') return <IceFace size={size} />;
  if (cell.type === 'stone') return <StoneFace size={size} hp={cell.hp} />;
  const inner = size - 3;
  return (
    <View style={{ width: size, height: size, padding: 1.5 }}>
      <View
        style={{
          width: inner, height: inner, borderRadius: Math.max(4, inner * 0.2), backgroundColor: p.cellEmpty,
          borderTopWidth: 2.5, borderTopColor: p.cellEmptyDark, borderBottomWidth: 1.5, borderBottomColor: p.cellEmptyLight,
          borderLeftWidth: 1, borderLeftColor: p.cellEmptyDark, borderRightWidth: 1, borderRightColor: p.cellEmptyLight,
        }}
      />
    </View>
  );
});

/** Bir parçanın (şeklin) çizimi. */
export const PieceView = React.memo(function PieceView({ piece, size, opacity = 1 }: { piece: Piece; size: number; opacity?: number }) {
  const shape = getShape(piece.shapeId);
  return (
    <View style={{ width: shape.w * size, height: shape.h * size }}>
      {shape.cells.map(([r, c]) => (
        <View key={`${r}-${c}`} style={{ position: 'absolute', left: c * size, top: r * size }}>
          <BlockFace color={piece.color} size={size} opacity={opacity} />
        </View>
      ))}
    </View>
  );
});
