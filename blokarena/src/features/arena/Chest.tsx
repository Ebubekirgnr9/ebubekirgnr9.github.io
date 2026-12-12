import React from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { BOXES, type BoxTier } from '../../data/catalog';

/** 3D görünümlü sandık. `open` true ise kapak aralanır. */
export function Chest({ tier, size = 130, open = false }: { tier: BoxTier; size?: number; open?: boolean }) {
  const c = BOXES[tier].colors;
  return (
    <Svg width={size} height={size * 0.9} viewBox="0 0 140 126">
      <Defs>
        <LinearGradient id={`cb-${tier}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={c.light} />
          <Stop offset="0.45" stopColor={c.main} />
          <Stop offset="1" stopColor={c.dark} />
        </LinearGradient>
        <LinearGradient id={`cl-${tier}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={c.light} />
          <Stop offset="1" stopColor={c.main} />
        </LinearGradient>
      </Defs>
      <Path d="M10 118c0-5 25-9 60-9s60 4 60 9-25 7-60 7-60-2-60-7z" fill="#000" opacity={0.25} />
      {open && <Rect x="22" y="52" width="96" height="20" rx="6" fill={c.glow} opacity={0.95} />}
      {/* gövde */}
      <Rect x="14" y="60" width="112" height="52" rx="10" fill={c.dark} />
      <Rect x="14" y="58" width="112" height="48" rx="10" fill={`url(#cb-${tier})`} stroke={c.dark} strokeWidth="2" />
      <Rect x="14" y="82" width="112" height="6" fill={c.dark} opacity={0.35} />
      {[34, 70, 106].map((x) => (
        <Rect key={x} x={x - 3} y="58" width="6" height="48" fill={c.dark} opacity={0.4} />
      ))}
      <Rect x="26" y="64" width="40" height="4" rx="2" fill="#fff" opacity={0.35} />
      {/* kapak */}
      <G transform={open ? 'rotate(-28 14 60) translate(0 -6)' : undefined}>
        <Path d="M14 60V42c0-18 25-30 56-30s56 12 56 30v18z" fill={c.dark} />
        <Path d="M14 58V42c0-16 25-28 56-28s56 12 56 28v16z" fill={`url(#cl-${tier})`} stroke={c.dark} strokeWidth="2" />
        <Path d="M30 30c10-8 26-12 40-12" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity={0.5} fill="none" />
        {[34, 106].map((x) => (
          <Rect key={x} x={x - 3} y="16" width="6" height="42" fill={c.dark} opacity={0.4} />
        ))}
      </G>
      {/* kilit */}
      <Rect x="60" y="54" width="20" height="24" rx="5" fill="#FFD25E" stroke="#B9810A" strokeWidth="2" />
      <Circle cx="70" cy="64" r="3.4" fill="#7A4E00" />
      <Rect x="68.6" y="64" width="2.8" height="8" rx="1.4" fill="#7A4E00" />
    </Svg>
  );
}
