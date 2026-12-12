import React from 'react';
import { View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { BLOCK_COLORS } from '../../theme/theme';

const PATTERN = [
  '........',
  '........',
  '..1.....',
  '..11.22.',
  '.0111.2.',
  '.0.3322.',
  '5003344.',
  '50033445',
];

/** Mini 8×8 blok tahtası (Tekli Oyuncu kartı). */
export function MiniBoard({ size = 92 }: { size?: number }) {
  const cell = size / 8;
  return (
    <Svg width={size + 10} height={size + 10} viewBox={`-5 -5 ${size + 10} ${size + 10}`}>
      <Defs>
        <LinearGradient id="mbF" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#2C4A6E" />
          <Stop offset="1" stopColor="#17304F" />
        </LinearGradient>
      </Defs>
      <Rect x="-5" y="-5" width={size + 10} height={size + 10} rx="12" fill="url(#mbF)" />
      {PATTERN.map((row, r) =>
        row.split('').map((ch, c) => {
          const x = c * cell + 1;
          const y = r * cell + 1;
          if (ch === '.') return <Rect key={`${r}${c}`} x={x} y={y} width={cell - 2} height={cell - 2} rx="3" fill="#1F3B5E" />;
          const col = BLOCK_COLORS[Number(ch)]!;
          return (
            <G key={`${r}${c}`}>
              <Rect x={x} y={y + 1} width={cell - 2} height={cell - 2} rx="3" fill={col.dark} />
              <Rect x={x} y={y} width={cell - 2} height={cell - 3} rx="3" fill={col.main} />
              <Rect x={x + 2} y={y + 1} width={cell - 6} height={1.6} rx="1" fill="#fff" opacity={0.55} />
            </G>
          );
        }),
      )}
    </Svg>
  );
}

/** Sonsuzluk + rekor rozeti (Sonsuz Mod kartı). */
export function InfinityBadge({ size = 96, best }: { size?: number; best: number }) {
  return (
    <View>
      <Svg width={size} height={size * 0.78} viewBox="0 0 120 94">
        <Defs>
          <LinearGradient id="infG" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#3D8BD9" />
            <Stop offset="0.5" stopColor="#7B61C9" />
            <Stop offset="1" stopColor="#E04636" />
          </LinearGradient>
        </Defs>
        <Path d="M30 30a20 20 0 100 34c18 0 28-34 46-34a20 20 0 110 34c-18 0-28-34-46-34z" transform="translate(4 6)" fill="none" stroke="#0F2138" strokeOpacity={0.18} strokeWidth="13" strokeLinecap="round" />
        <Path d="M30 30a20 20 0 100 34c18 0 28-34 46-34a20 20 0 110 34c-18 0-28-34-46-34z" transform="translate(4 2)" fill="none" stroke="url(#infG)" strokeWidth="12" strokeLinecap="round" />
        <Path d="M20 24c6-6 14-8 22-4" stroke="#fff" strokeOpacity={0.6} strokeWidth="3" strokeLinecap="round" fill="none" />
        <G transform="translate(70 62)">
          <Rect width="48" height="26" rx="13" fill="#B57F0A" y="2" />
          <Rect width="48" height="26" rx="13" fill="#F5B731" />
          <SvgText x="24" y="18" fontSize="13" fontWeight="900" fill="#3A2704" textAnchor="middle">{best.toLocaleString('tr-TR')}</SvgText>
        </G>
      </Svg>
    </View>
  );
}
