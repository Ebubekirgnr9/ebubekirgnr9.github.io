import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';
import { getItem, type EquippedMap } from '../../data/catalog';

const SKIN = '#F4C9A1';
const SKIN_D = '#D9A47C';

export type Pal = [string, string, string];
const DEF_PAL: Pal = ['#888888', '#cccccc', '#444444'];
export function pal(equipped: EquippedMap, slot: keyof EquippedMap): Pal {
  const id = equipped[slot];
  return (id && getItem(id).palette) || DEF_PAL;
}

const EyesTop = () => (
  <G>
    <Circle cx="52" cy="48" r="3" fill="#2A1A12" />
    <Circle cx="68" cy="48" r="3" fill="#2A1A12" />
    <Circle cx="53" cy="47" r="1" fill="#fff" />
    <Circle cx="69" cy="47" r="1" fill="#fff" />
  </G>
);

export function vis(equipped: EquippedMap, slot: keyof EquippedMap): string | null {
  const id = equipped[slot];
  return id ? getItem(id).visual : null;
}

export function Aura({ kind, pal: [A, B, C] }: { kind: string | null; pal: Pal }) {
  if (!kind) return null;
  if (kind === 'energyring') {
    return (
      <G>
        <Circle cx="60" cy="88" r="60" fill={A} opacity={0.16} />
        <Ellipse cx="60" cy="140" rx="46" ry="9" fill={A} opacity={0.4} />
        <Ellipse cx="60" cy="140" rx="34" ry="6" fill="none" stroke={B} strokeWidth="2.4" />
        <Path d="M60 30a58 58 0 1 1-52 34" stroke={B} strokeWidth="3.4" fill="none" strokeLinecap="round" opacity={0.8} />
        <Circle cx="12" cy="70" r="3.6" fill={C} />
      </G>
    );
  }
  if (kind === 'lightning') {
    return (
      <G>
        <Circle cx="60" cy="88" r="58" fill={A} opacity={0.12} />
        {[[14, 40, 0], [104, 60, 1], [20, 112, 1], [102, 124, 0]].map(([x, y, f], i) => (
          <Path key={i} d={`M${x} ${y}l${f ? -6 : 6} 12h${f ? 8 : -8}l${f ? -6 : 6} 14`} stroke={A} strokeWidth="3.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {[[14, 40], [104, 60], [20, 112], [102, 124]].map(([x, y], i) => <Circle key={i} cx={x} cy={y} r="2" fill={B} />)}
      </G>
    );
  }
  if (kind === 'flamesp') {
    return (
      <G>
        <Circle cx="60" cy="88" r="58" fill={A} opacity={0.1} />
        {[10, 26, 42, 78, 94, 108].map((x, i) => (
          <G key={i}>
            <Path d={`M${x} 142c-8-12-3-24 3-34c3 9 11 12 7 34z`} fill={A} opacity={0.92} />
            <Path d={`M${x + 1} 142c-4-7-1-13 2-18c2 5 6 7 3 18z`} fill={B} />
          </G>
        ))}
      </G>
    );
  }
  if (kind === 'cosmic') {
    return (
      <G>
        <Circle cx="60" cy="90" r="62" fill={A} opacity={0.2} />
        <Ellipse cx="60" cy="90" rx="56" ry="20" fill="none" stroke={C} strokeWidth="2.6" opacity={0.7} transform="rotate(-24 60 90)" />
        {[[16, 46], [104, 52], [26, 128], [98, 124], [60, 6], [8, 90], [112, 94]].map(([x, y], i) => (
          <Polygon key={i} points={`${x},${y - 6} ${x + 2},${y - 2} ${x + 6},${y} ${x + 2},${y + 2} ${x},${y + 6} ${x - 2},${y + 2} ${x - 6},${y} ${x - 2},${y - 2}`} fill={i % 2 ? B : C} />
        ))}
      </G>
    );
  }
  if (kind === 'orbs') {
    return (
      <G>
        <Circle cx="60" cy="88" r="58" fill={A} opacity={0.1} />
        {[[14, 60], [106, 70], [22, 122], [98, 128]].map(([x, y], i) => (
          <G key={i}>
            <Circle cx={x} cy={y} r="9" fill={A} opacity={0.85} stroke={C} strokeWidth="1.6" />
            <Circle cx={x - 3} cy={y - 3} r="3" fill={B} />
          </G>
        ))}
      </G>
    );
  }
  if (kind === 'petals') {
    return (
      <G>
        {[[12, 40, 20], [100, 34, -30], [20, 96, 50], [104, 100, -20], [30, 134, 10], [92, 138, 40], [60, 8, 0]].map(([x, y, r], i) => (
          <Path key={i} d={`M${x} ${y}c6-8 14-6 14 2c-6 8-13 6-14-2z`} fill={i % 2 ? A : B} stroke={C} strokeWidth="0.8" transform={`rotate(${r} ${x} ${y})`} />
        ))}
      </G>
    );
  }
  if (kind === 'wind') {
    return (
      <G>
        {[[10, 50], [92, 70], [14, 112], [86, 132]].map(([x, y], i) => (
          <Path key={i} d={`M${x} ${y}c14-8 24 4 14 8s-8-6 2-10`} stroke={i % 2 ? B : A} strokeWidth="3" fill="none" strokeLinecap="round" opacity={0.9} />
        ))}
        <Circle cx="60" cy="88" r="58" fill={A} opacity={0.1} />
      </G>
    );
  }
  if (kind === 'spark') {
    return (
      <G>
        <Circle cx="60" cy="88" r="58" fill="#F5B731" opacity={0.12} />
        {[[16, 40], [102, 54], [24, 120], [98, 128], [60, 8]].map(([x, y], i) => (
          <Polygon key={i} points={`${x},${y - 7} ${x + 2.4},${y - 2.4} ${x + 7},${y} ${x + 2.4},${y + 2.4} ${x},${y + 7} ${x - 2.4},${y + 2.4} ${x - 7},${y} ${x - 2.4},${y - 2.4}`} fill="#FFD25E" />
        ))}
      </G>
    );
  }
  if (kind === 'frost') {
    return (
      <G>
        <Circle cx="60" cy="88" r="60" fill="#8CC2F2" opacity={0.2} />
        <Circle cx="60" cy="88" r="50" fill="#BFE0FA" opacity={0.2} />
        {[[14, 60], [104, 90], [30, 132], [92, 30]].map(([x, y], i) => (
          <G key={i}>
            <Path d={`M${x} ${y - 7}V${y + 7}M${x - 6} ${y - 3.5}L${x + 6} ${y + 3.5}M${x - 6} ${y + 3.5}L${x + 6} ${y - 3.5}`} stroke="#E6F4FF" strokeWidth="2" strokeLinecap="round" />
          </G>
        ))}
      </G>
    );
  }
  if (kind === 'emerald') {
    return (
      <G>
        <Ellipse cx="60" cy="96" rx="52" ry="66" fill="#16A36E" opacity={0.18} />
        <Ellipse cx="60" cy="96" rx="42" ry="56" fill="none" stroke="#49D39B" strokeWidth="3" opacity={0.7} strokeDasharray="8 7" />
        {[[20, 50], [100, 70], [26, 124]].map(([x, y], i) => (
          <Path key={i} d={`M${x} ${y}c4-6 8-6 10 0c-2 6-8 8-10 0z`} fill="#A5F0CF" />
        ))}
      </G>
    );
  }
  if (kind === 'leaf') {
    return (
      <G>
        <Circle cx="60" cy="88" r="58" fill="#6CC04A" opacity={0.14} />
        {[[16, 46, -30], [100, 60, 40], [24, 118, 20], [98, 126, -20], [60, 10, 0]].map(([x, y, r], i) => (
          <Path key={i} d={`M${x} ${y}c7-9 15-7 15 1c-8 8-14 6-15-1z`} fill="#6CC04A" stroke="#3E8E2A" strokeWidth="1" transform={`rotate(${r} ${x} ${y})`} />
        ))}
      </G>
    );
  }
  if (kind === 'flamering') {
    return (
      <G>
        <Ellipse cx="60" cy="140" rx="46" ry="9" fill="#E04636" opacity={0.35} />
        {[22, 38, 54, 70, 86, 100].map((x, i) => (
          <Path key={i} d={`M${x} 142c-6-8-2-14 2-20c2 6 8 8 5 20z`} fill={i % 2 ? '#F0A91C' : '#E04636'} opacity={0.9} />
        ))}
        <Circle cx="60" cy="88" r="58" fill="#F0A91C" opacity={0.1} />
      </G>
    );
  }
  if (kind === 'violet') {
    return (
      <G>
        <Circle cx="60" cy="90" r="60" fill="#7B61C9" opacity={0.16} />
        <Path d="M60 30a58 58 0 1 1-50 30" stroke="#B6A4EE" strokeWidth="4" fill="none" strokeLinecap="round" opacity={0.8} />
        <Path d="M60 48a40 40 0 1 0 36 22" stroke="#D9CEFA" strokeWidth="3" fill="none" strokeLinecap="round" opacity={0.7} />
        <Circle cx="14" cy="90" r="4" fill="#E6DEFC" />
        <Circle cx="104" cy="52" r="3" fill="#E6DEFC" />
      </G>
    );
  }
  if (kind === 'rainbow') {
    const cols = ['#E04636', '#F5B731', '#16A36E', '#3D8BD9', '#7B61C9'];
    return (
      <G>
        {cols.map((c, i) => (
          <Path key={c} d={`M${6 + i * 5} 120A${54 - i * 5} ${54 - i * 5} 0 0 1 ${114 - i * 5} 120`} stroke={c} strokeWidth="4.5" fill="none" opacity={0.85} />
        ))}
      </G>
    );
  }
  // solar
  return (
    <G>
      <Circle cx="60" cy="88" r="62" fill="#FFD25E" opacity={0.2} />
      <Circle cx="60" cy="88" r="48" fill="#FFE08A" opacity={0.22} />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        return <Path key={i} d={`M${60 + Math.cos(a) * 52} ${88 + Math.sin(a) * 52}L${60 + Math.cos(a) * 66} ${88 + Math.sin(a) * 66}`} stroke="#FFD25E" strokeWidth="3.5" strokeLinecap="round" />;
      })}
    </G>
  );
}

export function Weapon({ kind, pal: [A, B, C] }: { kind: string | null; pal: Pal }) {
  if (!kind) return null;
  const hand = <Circle cx="88" cy="100" r="6.2" fill={SKIN} stroke={SKIN_D} strokeWidth="1" />;
  if (kind === 'roundshield') {
    return (
      <G>
        <Circle cx="96" cy="98" r="19" fill={A} stroke={C} strokeWidth="2" />
        <Circle cx="96" cy="98" r="13" fill={B} />
        <Circle cx="96" cy="98" r="8" fill={A} />
        <Polygon points="96,91 98,96 103,96.5 99,100 100.4,105 96,102 91.6,105 93,100 89,96.5 94,96" fill="#fff" />
        <Circle cx="88" cy="100" r="6.2" fill={SKIN} stroke={SKIN_D} strokeWidth="1" />
      </G>
    );
  }
  if (kind === 'blaster') {
    return (
      <G>
        <Rect x="84" y="86" width="30" height="12" rx="4" fill={A} stroke={C} strokeWidth="1.2" />
        <Rect x="108" y="88" width="12" height="8" rx="2" fill={B} />
        <Rect x="86" y="96" width="8" height="12" rx="3" fill={C} />
        <Circle cx="98" cy="92" r="2.6" fill={B} />
        {hand}
      </G>
    );
  }
  if (kind === 'staffp') {
    return (
      <G transform="rotate(10 88 100)">
        <Rect x="86" y="34" width="4" height="70" rx="2" fill={C} />
        <Circle cx="88" cy="26" r="13" fill={B} opacity={0.3} />
        <Circle cx="88" cy="26" r="8" fill={A} stroke={C} strokeWidth="1.4" />
        <Circle cx="85.5" cy="23.5" r="2.4" fill="#fff" />
        <Path d="M78 36l10-6 10 6" stroke={B} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        {hand}
      </G>
    );
  }
  if (kind === 'warhammer') {
    return (
      <G transform="rotate(14 88 100)">
        <Rect x="86" y="36" width="4" height="68" rx="2" fill="#8A5A28" />
        <Rect x="70" y="20" width="36" height="22" rx="4" fill={A} stroke={C} strokeWidth="1.4" />
        <Rect x="70" y="20" width="36" height="6" rx="3" fill="#fff" opacity={0.3} />
        <Rect x="68" y="26" width="5" height="10" rx="2" fill={B} />
        <Rect x="103" y="26" width="5" height="10" rx="2" fill={B} />
        {hand}
      </G>
    );
  }
  if (kind === 'spear') {
    return (
      <G transform="rotate(8 88 100)">
        <Rect x="86.5" y="22" width="3.4" height="84" rx="1.7" fill={C} />
        <Polygon points="88,2 95,24 81,24" fill={A} stroke={C} strokeWidth="1.2" />
        <Rect x="84" y="24" width="8" height="3" fill={B} />
        {hand}
      </G>
    );
  }
  if (kind === 'bigsword') {
    return (
      <G transform="rotate(16 88 100)">
        <Path d="M83 20l5-8 5 8v72h-10z" fill={B} stroke={C} strokeWidth="1.2" />
        <Path d="M88 14v76" stroke="#fff" strokeWidth="1.8" opacity={0.8} />
        <Rect x="74" y="92" width="28" height="6" rx="3" fill={A} stroke={C} strokeWidth="1" />
        <Rect x="86" y="98" width="4" height="10" rx="2" fill={C} />
        {hand}
      </G>
    );
  }
  if (kind === 'katana') {
    return (
      <G transform="rotate(18 88 100)">
        <Path d="M88 8c3 10 4 50 2 84h-4c-2-34-1-74 2-84z" fill={B} stroke="#8795A8" strokeWidth="0.8" />
        <Path d="M89 12c1 14 1 44 0 78" stroke="#fff" strokeWidth="1.2" opacity={0.85} />
        <Ellipse cx="88" cy="93" rx="8" ry="3" fill={C} />
        <Rect x="85.5" y="94" width="5" height="16" rx="2.4" fill={A} />
        {[97, 101, 105].map((y) => <Path key={y} d={`M85.5 ${y}l5 3`} stroke={C} strokeWidth="1" />)}
        {hand}
      </G>
    );
  }
  if (kind === 'scythe') {
    return (
      <G transform="rotate(10 88 100)">
        <Rect x="86" y="14" width="4" height="92" rx="2" fill={A} />
        <Path d="M90 14c18-2 30 6 34 20c-10-8-20-10-34-8z" fill={B} stroke={C} strokeWidth="1.2" />
        <Path d="M92 18c12-1 20 3 26 10" stroke="#fff" strokeWidth="1.3" fill="none" opacity={0.7} />
        <Circle cx="88" cy="22" r="3.4" fill={C} />
        {hand}
      </G>
    );
  }
  if (kind === 'wand') {
    return (
      <G transform="rotate(20 88 100)">
        <Rect x="86.5" y="46" width="3.4" height="58" rx="1.7" fill={C} />
        <Circle cx="88" cy="36" r="14" fill={B} opacity={0.3} />
        <Polygon points="88,22 92,32 102,33 94.5,40 97,50 88,44.5 79,50 81.5,40 74,33 84,32" fill={B} stroke={A} strokeWidth="1.4" strokeLinejoin="round" />
        <Rect x="85" y="92" width="6" height="5" rx="2" fill={A} />
        {hand}
      </G>
    );
  }
  if (kind === 'bowp') {
    return (
      <G>
        <Path d="M96 56c22 14 22 56 0 72" stroke={A} strokeWidth="4.4" fill="none" strokeLinecap="round" />
        <Path d="M96 56c22 14 22 56 0 72" stroke={B} strokeWidth="1.2" fill="none" opacity={0.7} />
        <Path d="M96 56l-8 36 8 36" stroke={C} strokeWidth="1.2" fill="none" />
        <Circle cx="88" cy="92" r="0.1" />
        <Circle cx="96" cy="92" r="6" fill={SKIN} stroke={SKIN_D} strokeWidth="1" />
      </G>
    );
  }
  if (kind === 'wood') {
    return (
      <G transform="rotate(16 88 100)">
        <Rect x="85.5" y="38" width="5" height="58" rx="2.5" fill="#B88B52" />
        <Rect x="85.5" y="38" width="2" height="58" rx="1" fill="#D9B27A" />
        <Rect x="80" y="94" width="16" height="4" rx="2" fill="#7B4F28" />
        {hand}
      </G>
    );
  }
  if (kind === 'steel') {
    return (
      <G transform="rotate(16 88 100)">
        <Path d="M88 24l4 10v60h-8V34z" fill="#C9D4E0" stroke="#8795A8" strokeWidth="1" />
        <Path d="M88 26v68" stroke="#F4F8FC" strokeWidth="1.6" />
        <Rect x="78" y="94" width="20" height="5" rx="2.5" fill="#3D8BD9" />
        <Rect x="86" y="99" width="4" height="9" rx="2" fill="#5B6B7F" />
        {hand}
      </G>
    );
  }
  if (kind === 'flame') {
    return (
      <G transform="rotate(16 88 100)">
        <Path d="M88 22l4.5 11v61h-9V33z" fill="#F0A91C" stroke="#B9810A" strokeWidth="1" />
        <Path d="M88 24v66" stroke="#FFF1B8" strokeWidth="1.6" />
        <Path d="M88 8c4 6 7 9 4 15-1-3-3-4-4-4s-3 1-4 4c-3-6 0-9 4-15z" fill="#E04636" />
        <Path d="M88 14c2 3 3 5 1.5 8-.7-1-1-1.2-1.5-1.2s-.8.2-1.5 1.2C85 19 86 17 88 14z" fill="#FFD25E" />
        <Rect x="78" y="94" width="20" height="5" rx="2.5" fill="#E04636" />
        <Rect x="86" y="99" width="4" height="9" rx="2" fill="#7D3A12" />
        {hand}
      </G>
    );
  }
  if (kind === 'bat') {
    return (
      <G transform="rotate(16 88 100)">
        <Path d="M86 30c4 0 6 4 6 8l-1 56h-6l-1-56c0-4 0-8 2-8z" fill="#C98A4A" stroke="#8A5A28" strokeWidth="1" />
        <Rect x="86.5" y="30" width="2" height="60" rx="1" fill="#E9B676" />
        <Rect x="85" y="96" width="6" height="8" rx="2" fill="#5B3A1A" />
        {hand}
      </G>
    );
  }
  if (kind === 'axe') {
    return (
      <G transform="rotate(16 88 100)">
        <Rect x="86" y="34" width="4" height="68" rx="2" fill="#8A5A28" />
        <Path d="M90 34c14-2 20 8 18 18c-4 4-10 6-18 6z" fill="#C9D4E0" stroke="#667689" strokeWidth="1.2" />
        <Path d="M92 38c8-1 12 4 12 9" stroke="#F4F8FC" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        {hand}
      </G>
    );
  }
  if (kind === 'hammer') {
    return (
      <G transform="rotate(14 88 100)">
        <Rect x="86" y="40" width="4" height="64" rx="2" fill="#8A5A28" />
        <Rect x="72" y="22" width="32" height="22" rx="5" fill="#7B61C9" stroke="#523E98" strokeWidth="1.4" />
        <Rect x="72" y="22" width="32" height="6" rx="3" fill="#B6A4EE" />
        <Path d="M84 26l-3 14 6-5 5 5-3-14" fill="#FFD25E" />
        {hand}
      </G>
    );
  }
  if (kind === 'trident') {
    return (
      <G transform="rotate(10 88 100)">
        <Rect x="86" y="30" width="4" height="74" rx="2" fill="#1FA3A8" />
        <Path d="M74 14v16c0 6 6 8 14 8s14-2 14-8V14" stroke="#49D3D8" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M88 8v30" stroke="#49D3D8" strokeWidth="3.4" strokeLinecap="round" />
        <Polygon points="88,3 92,11 84,11" fill="#BFF3F5" />
        <Polygon points="74,9 78,17 70,17" fill="#BFF3F5" />
        <Polygon points="102,9 106,17 98,17" fill="#BFF3F5" />
        {hand}
      </G>
    );
  }
  // star asa
  return (
    <G transform="rotate(12 88 100)">
      <Rect x="86" y="40" width="4" height="64" rx="2" fill="#F5B731" />
      <Rect x="86" y="40" width="1.6" height="64" rx="1" fill="#FFE9A8" />
      <Circle cx="88" cy="30" r="16" fill="#FFE08A" opacity={0.35} />
      <Polygon points="88,16 92,25.5 102,26.5 94.5,33 96.8,43 88,37.8 79.2,43 81.5,33 74,26.5 84,25.5" fill="#FFD25E" stroke="#C98A0A" strokeWidth="1.3" strokeLinejoin="round" />
      <Circle cx="88" cy="104" r="3" fill="#7B61C9" />
      {hand}
    </G>
  );
}

export function Headgear({ kind, pal: [A, B, C] }: { kind: string | null; pal: Pal }) {
  if (!kind) {
    return <Path d="M40 40c0-14 9-22 20-22s20 8 20 22c-6-7-14-9-20-9s-14 2-20 9z" fill="#4A3426" />;
  }
  const hair = <Path d="M40 40c0-14 9-22 20-22s20 8 20 22c-6-7-14-9-20-9s-14 2-20 9z" fill="#4A3426" />;
  if (kind === 'mask') {
    return (
      <G>
        {hair}
        <Path d="M38 43c8-5 14-3 22-3s14-2 22 3v10c-7 4-13 1-16-2s-9-3-12 0-9 6-16 2z" fill={A} stroke={C} strokeWidth="1.2" />
        <Path d="M42 44c6-2 10 0 18 0" stroke={B} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <Ellipse cx="52" cy="48.4" rx="4.4" ry="3.4" fill="#fff" />
        <Ellipse cx="68" cy="48.4" rx="4.4" ry="3.4" fill="#fff" />
        <Circle cx="52.6" cy="48.4" r="2" fill="#2A1A12" />
        <Circle cx="68.6" cy="48.4" r="2" fill="#2A1A12" />
      </G>
    );
  }
  if (kind === 'cowl') {
    return (
      <G>
        <Polygon points="40,30 43,6 54,22" fill={A} stroke={C} strokeWidth="1.2" strokeLinejoin="round" />
        <Polygon points="80,30 77,6 66,22" fill={A} stroke={C} strokeWidth="1.2" strokeLinejoin="round" />
        <Path d="M38 56c-3-22 6-39 22-39s25 17 22 39c-3-6-6-9-10-9v-3c-6-3-18-3-24 0v3c-4 0-7 3-10 9z" fill={A} stroke={C} strokeWidth="1.2" />
        <Path d="M42 42c6-3 12-3 18-3s12 0 18 3" stroke={B} strokeWidth="1.6" fill="none" />
        <Ellipse cx="52" cy="48.4" rx="4.2" ry="2.6" fill="#fff" />
        <Ellipse cx="68" cy="48.4" rx="4.2" ry="2.6" fill="#fff" />
        <Circle cx="52.6" cy="48.4" r="1.9" fill="#2A1A12" />
        <Circle cx="68.6" cy="48.4" r="1.9" fill="#2A1A12" />
      </G>
    );
  }
  if (kind === 'helmet2') {
    return (
      <G>
        <Path d="M37 58c-3-26 7-42 23-42s26 16 23 42l-8 2v-8H45v8z" fill={A} stroke={C} strokeWidth="1.4" />
        <Path d="M43 40h34v13c-6 2-12 2-17 0s-11-2-17 0z" fill={B} opacity={0.95} />
        <Path d="M60 17v22" stroke={C} strokeWidth="2.4" />
        <Path d="M44 26c4-5 9-7 14-8" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity={0.7} />
        <Circle cx="52" cy="48" r="3" fill="#2A1A12" />
        <Circle cx="68" cy="48" r="3" fill="#2A1A12" />
      </G>
    );
  }
  if (kind === 'wingedhelm') {
    return (
      <G>
        <Path d="M36 40C22 34 12 24 12 10c10 4 18 4 26 14z" fill={B} stroke={C} strokeWidth="1" />
        <Path d="M84 40c14-6 24-16 24-30-10 4-18 4-26 14z" fill={B} stroke={C} strokeWidth="1" />
        <Path d="M38 48c-1-18 8-30 22-30s23 12 22 30H38z" fill={A} stroke={C} strokeWidth="1.4" />
        <Rect x="38" y="40" width="44" height="6" rx="3" fill={C} />
        <Path d="M56 14l4-8 4 8v26h-8z" fill={B} stroke={C} strokeWidth="0.8" />
        <Path d="M44 28c3-5 8-8 14-8" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity={0.6} />
      </G>
    );
  }
  if (kind === 'crownp') {
    return (
      <G>
        {hair}
        <Path d="M38 40l-4-26 14 12 12-18 12 18 14-12-4 26z" fill={A} stroke={C} strokeWidth="1.5" strokeLinejoin="round" />
        <Rect x="38" y="35" width="44" height="7" rx="2" fill={C} />
        <Circle cx="60" cy="38.5" r="3" fill={B} />
        <Circle cx="48" cy="38.5" r="2" fill={B} />
        <Circle cx="72" cy="38.5" r="2" fill={B} />
      </G>
    );
  }
  if (kind === 'spiky') {
    return (
      <G>
        <Polygon points="36,42 26,22 42,28 40,6 54,24 60,0 66,24 80,6 78,28 94,22 84,42" fill={A} stroke={C} strokeWidth="1.2" strokeLinejoin="round" />
        <Path d="M38 44c-1-14 8-22 22-22s23 8 22 22c-4-6-12-9-22-9s-18 3-22 9z" fill={A} stroke={C} strokeWidth="1.2" />
        <Polygon points="48,34 52,46 44,40" fill={A} stroke={C} strokeWidth="0.8" />
        <Polygon points="72,34 68,46 76,40" fill={A} stroke={C} strokeWidth="0.8" />
        <Path d="M50 24c3-3 8-4 12-3" stroke={B} strokeWidth="2.4" strokeLinecap="round" fill="none" />
      </G>
    );
  }
  if (kind === 'twintail') {
    return (
      <G>
        <Path d="M36 44c-8 14-6 30-12 50 8-2 14-8 14-22z" fill={A} stroke={C} strokeWidth="1" />
        <Path d="M84 44c8 14 6 30 12 50-8-2-14-8-14-22z" fill={A} stroke={C} strokeWidth="1" />
        <Path d="M38 46c-2-18 7-30 22-30s24 12 22 30c-4-7-10-10-22-10s-18 3-22 10z" fill={A} stroke={C} strokeWidth="1.2" />
        <Path d="M46 28c3-5 8-8 14-9" stroke={B} strokeWidth="2.6" strokeLinecap="round" fill="none" opacity={0.9} />
        <Circle cx="35" cy="46" r="4.4" fill={B} stroke={C} strokeWidth="1" />
        <Circle cx="85" cy="46" r="4.4" fill={B} stroke={C} strokeWidth="1" />
      </G>
    );
  }
  if (kind === 'forehead') {
    return (
      <G>
        {hair}
        <Path d="M38 38c14-5 30-5 44 0v8c-14-5-30-5-44 0z" fill={A} stroke={C} strokeWidth="1" />
        <Rect x="51" y="37.5" width="18" height="8" rx="2" fill={B} stroke={C} strokeWidth="1" />
        <Path d="M55 41.5h10M57 39.5l6 4M57 43.5l6-4" stroke={C} strokeWidth="0.9" />
        <Path d="M82 42l8 7M82 44l9 1" stroke={A} strokeWidth="3" strokeLinecap="round" />
      </G>
    );
  }
  if (kind === 'catears') {
    return (
      <G>
        {hair}
        <Polygon points="40,30 42,6 58,22" fill={A} stroke={C} strokeWidth="1.2" strokeLinejoin="round" />
        <Polygon points="80,30 78,6 62,22" fill={A} stroke={C} strokeWidth="1.2" strokeLinejoin="round" />
        <Polygon points="44,26 45,13 54,22" fill={B} />
        <Polygon points="76,26 75,13 66,22" fill={B} />
        <Path d="M39 36c14-6 28-6 42 0" stroke={C} strokeWidth="3" fill="none" strokeLinecap="round" />
      </G>
    );
  }
  if (kind === 'bunny') {
    return (
      <G>
        {hair}
        <Path d="M44 30c-8-6-10-24-4-30 8 4 12 18 10 30z" fill={A} stroke={C} strokeWidth="1.2" />
        <Path d="M76 30c8-6 10-24 4-30-8 4-12 18-10 30z" fill={A} stroke={C} strokeWidth="1.2" />
        <Path d="M44 26c-4-4-5-14-3-19 5 3 7 11 6 19z" fill={B} />
        <Path d="M76 26c4-4 5-14 3-19-5 3-7 11-6 19z" fill={B} />
        <Path d="M39 38c14-6 28-6 42 0" stroke={B} strokeWidth="3.4" fill="none" strokeLinecap="round" />
      </G>
    );
  }
  if (kind === 'cap') {
    return (
      <G>
        <Path d="M39 42c0-16 9-24 21-24s21 8 21 24c-8-5-14-6-21-6s-13 1-21 6z" fill="#9A6A3C" stroke="#6E4824" strokeWidth="1.2" />
        <Path d="M36 43c10-5 18-6 24-6s16 1 24 6" stroke="#6E4824" strokeWidth="3.4" strokeLinecap="round" fill="none" />
        <Path d="M46 24c4-3 9-4 14-4" stroke="#C99A62" strokeWidth="2" strokeLinecap="round" fill="none" />
      </G>
    );
  }
  if (kind === 'helmet') {
    return (
      <G>
        <Path d="M38 48c-1-18 8-30 22-30s23 12 22 30H38z" fill="#B7C3D1" stroke="#7D8DA1" strokeWidth="1.4" />
        <Rect x="38" y="40" width="44" height="6" rx="3" fill="#8795A8" />
        <Rect x="56" y="18" width="8" height="26" rx="3" fill="#D6DFEA" />
        <Path d="M44 28c3-5 8-8 14-8" stroke="#F4F8FC" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <Rect x="52" y="45" width="16" height="3" fill="#3D8BD9" opacity={0.0} />
      </G>
    );
  }
  if (kind === 'horns') {
    return (
      <G>
        <Path d="M36 44C20 40 14 26 18 10c8 8 16 14 24 18z" fill="#F3EBD9" stroke="#B8AE96" strokeWidth="1.2" />
        <Path d="M84 44c16-4 22-18 18-34-8 8-16 14-24 18z" fill="#F3EBD9" stroke="#B8AE96" strokeWidth="1.2" />
        <Path d="M38 48c-1-18 8-30 22-30s23 12 22 30H38z" fill="#7B61C9" stroke="#523E98" strokeWidth="1.4" />
        <Rect x="38" y="40" width="44" height="6" rx="3" fill="#523E98" />
        <Path d="M46 28c3-5 8-8 14-8" stroke="#CFC2F5" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      </G>
    );
  }
  if (kind === 'beanie') {
    return (
      <G>
        <Path d="M38 44c-1-18 8-28 22-28s23 10 22 28z" fill="#E04636" stroke="#A92B1D" strokeWidth="1.2" />
        <Rect x="37" y="38" width="46" height="9" rx="4" fill="#F7F0E4" stroke="#CFC4AE" strokeWidth="1" />
        {[44, 52, 60, 68, 76].map((x) => <Path key={x} d={`M${x} 40v5`} stroke="#CFC4AE" strokeWidth="1.2" />)}
        <Circle cx="60" cy="14" r="7" fill="#F7F0E4" stroke="#CFC4AE" strokeWidth="1" />
      </G>
    );
  }
  if (kind === 'pirate') {
    return (
      <G>
        <Path d="M30 40c6-12 16-20 30-20s24 8 30 20c-8 4-14-2-30-2s-22 6-30 2z" fill="#2A2A34" stroke="#111" strokeWidth="1.2" />
        <Path d="M36 42c10-4 16-5 24-5s14 1 24 5" stroke="#F5B731" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <Circle cx="60" cy="30" r="5" fill="#F4F8FC" />
        <Rect x="57" y="33" width="6" height="3" fill="#F4F8FC" />
        <Circle cx="58.2" cy="29.5" r="1.2" fill="#2A2A34" />
        <Circle cx="62" cy="29.5" r="1.2" fill="#2A2A34" />
      </G>
    );
  }
  if (kind === 'wizard') {
    return (
      <G>
        <Path d="M60 -4L36 38h48z" fill="#523E98" stroke="#3A2A78" strokeWidth="1.2" strokeLinejoin="round" />
        <Path d="M28 42c10-6 20-7 32-7s22 1 32 7c-10 5-20 4-32 4s-22 1-32-4z" fill="#7B61C9" stroke="#3A2A78" strokeWidth="1.2" />
        <Polygon points="60,12 63,19 70,20 65,25 66,32 60,28 54,32 55,25 50,20 57,19" fill="#FFD25E" />
      </G>
    );
  }
  if (kind === 'halo') {
    return (
      <G>
        <Path d="M40 40c0-14 9-22 20-22s20 8 20 22c-6-7-14-9-20-9s-14 2-20 9z" fill="#4A3426" />
        <Ellipse cx="60" cy="10" rx="20" ry="6" fill="none" stroke="#FFD25E" strokeWidth="4.5" />
        <Ellipse cx="60" cy="10" rx="20" ry="6" fill="none" stroke="#FFF1B8" strokeWidth="1.4" opacity={0.8} />
      </G>
    );
  }
  // crown
  return (
    <G>
      <Path d="M38 42c-1-12 6-18 22-18s23 6 22 18z" fill="#4A3426" />
      <Path d="M38 40l-3-26 14 12 11-18 11 18 14-12-3 26z" fill="#FFD25E" stroke="#B9810A" strokeWidth="1.5" strokeLinejoin="round" />
      <Rect x="38" y="36" width="44" height="7" rx="2" fill="#F0A91C" stroke="#B9810A" strokeWidth="1.2" />
      <Circle cx="60" cy="40" r="3" fill="#E04636" />
      <Circle cx="46" cy="40" r="2" fill="#3D8BD9" />
      <Circle cx="74" cy="40" r="2" fill="#16A36E" />
    </G>
  );
}

export function Torso({ kind, tint, pal: [A, B, C] }: { kind: string | null; tint: string; pal: Pal }) {
  const base = <Rect x="42" y="68" width="36" height="44" rx="11" fill={tint} />;
  if (!kind) {
    return (
      <G>
        {base}
        <Rect x="42" y="68" width="36" height="9" rx="4" fill="#fff" opacity={0.2} />
      </G>
    );
  }
  const SUIT = (emblem: React.ReactNode) => (
    <G>
      <Rect x="40" y="66" width="40" height="48" rx="11" fill={A} stroke={C} strokeWidth="1.2" />
      <Rect x="40" y="66" width="40" height="9" rx="4" fill="#fff" opacity={0.18} />
      <Rect x="40" y="100" width="40" height="6" fill={B} />
      <Rect x="55.5" y="99" width="9" height="8" rx="2" fill={C} stroke={B} strokeWidth="1" />
      {emblem}
    </G>
  );
  if (kind === 'suit') return SUIT(<Circle cx="60" cy="84" r="7" fill={B} stroke={C} strokeWidth="1.2" />);
  if (kind === 'suitbolt') return SUIT(<Path d="M60 73l-8 12h6l-4 12 12-14h-7l5-10z" fill={B} stroke={C} strokeWidth="1" strokeLinejoin="round" />);
  if (kind === 'suitstar' || kind === 'suitcape') return SUIT(<Polygon points="60,74 63.5,82 72,83 65.8,88.8 67.5,97 60,92.8 52.5,97 54.2,88.8 48,83 56.5,82" fill={B} stroke={C} strokeWidth="1" strokeLinejoin="round" />);
  if (kind === 'armorh') {
    return (
      <G>
        <Rect x="37" y="64" width="46" height="52" rx="12" fill={A} stroke={C} strokeWidth="1.4" />
        <Path d="M37 80h46" stroke={B} strokeWidth="2.6" opacity={0.8} />
        <Circle cx="60" cy="88" r="8" fill={C} stroke={B} strokeWidth="1.6" />
        <Circle cx="60" cy="88" r="4.4" fill="#BFF3F5" />
        <Rect x="30" y="64" width="15" height="13" rx="6.5" fill={B} stroke={C} strokeWidth="1.2" />
        <Rect x="75" y="64" width="15" height="13" rx="6.5" fill={B} stroke={C} strokeWidth="1.2" />
        <Rect x="37" y="104" width="46" height="6" fill={B} />
      </G>
    );
  }
  if (kind === 'uniform') {
    return (
      <G>
        <Rect x="40" y="66" width="40" height="48" rx="11" fill={A} stroke="#17304F" strokeWidth="1.2" />
        <Path d="M50 66l10 14 10-14z" fill={B} stroke="#CFC4AE" strokeWidth="0.8" />
        <Path d="M58 74h4l1.6 22-3.6 4-3.6-4z" fill={C} />
        {[88, 96, 104].map((y) => <Circle key={y} cx="73" cy={y} r="1.5" fill={B} />)}
      </G>
    );
  }
  if (kind === 'sailor') {
    return (
      <G>
        <Rect x="40" y="66" width="40" height="48" rx="11" fill={A} stroke="#CFC4AE" strokeWidth="1.2" />
        <Path d="M42 68l18 26 18-26-8-2-10 12-10-12z" fill={B} stroke="#17304F" strokeWidth="0.8" />
        <Path d="M46 70l14 20M74 70L60 90" stroke="#fff" strokeWidth="1.4" />
        <Path d="M54 90h12l-6 8z" fill={C} />
        <Rect x="40" y="104" width="40" height="9" fill={B} />
      </G>
    );
  }
  if (kind === 'kimono') {
    return (
      <G>
        <Rect x="39" y="66" width="42" height="49" rx="11" fill={A} stroke={C} strokeWidth="1.2" />
        <Path d="M50 66l16 22 4 26M70 66L58 80" stroke={B} strokeWidth="3" fill="none" strokeLinejoin="round" />
        <Rect x="39" y="92" width="42" height="9" fill={C} stroke={B} strokeWidth="1" />
        <Circle cx="50" cy="106" r="2.4" fill={B} />
        <Circle cx="70" cy="76" r="2.4" fill={B} />
      </G>
    );
  }
  if (kind === 'coat') {
    return (
      <G>
        <Rect x="38" y="65" width="44" height="52" rx="10" fill={A} stroke={C} strokeWidth="1.2" />
        <Path d="M50 65l10 16 10-16" fill={B} stroke={C} strokeWidth="1" />
        <Path d="M60 81v36" stroke={C} strokeWidth="1.6" />
        {[88, 98, 108].map((y) => <Circle key={y} cx="55" cy={y} r="1.6" fill={C} />)}
        <Path d="M38 108h44" stroke={C} strokeWidth="2" />
      </G>
    );
  }
  if (kind === 'robe') {
    return (
      <G>
        <Path d="M38 66h44l6 52H32z" fill={A} stroke={C} strokeWidth="1.2" />
        <Path d="M52 66l8 20 8-20" fill={B} stroke={C} strokeWidth="1" />
        <Rect x="38" y="92" width="44" height="6" fill={B} />
        <Path d="M32 118h56" stroke={B} strokeWidth="3" />
        <Polygon points="60,100 62.2,105 67,105.4 63.4,108.4 64.6,113 60,110.4 55.4,113 56.6,108.4 53,105.4 57.8,105" fill={C} />
      </G>
    );
  }
  if (kind === 'tunic') {
    return (
      <G>
        <Rect x="41" y="67" width="38" height="46" rx="11" fill="#D9C6A0" stroke="#A58E63" strokeWidth="1.2" />
        <Rect x="41" y="94" width="38" height="5" fill="#8B6B3E" />
        <Path d="M54 67l6 10 6-10" fill="#B8A074" />
        <Rect x="41" y="67" width="38" height="8" rx="4" fill="#fff" opacity={0.25} />
      </G>
    );
  }
  if (kind === 'chain') {
    return (
      <G>
        <Rect x="40" y="66" width="40" height="48" rx="12" fill="#9AA9BB" stroke="#667689" strokeWidth="1.2" />
        {Array.from({ length: 5 }, (_, r) =>
          Array.from({ length: 4 }, (_, c) => (
            <Circle key={`${r}-${c}`} cx={47 + c * 9 + (r % 2) * 4} cy={74 + r * 8} r="3" fill="none" stroke="#D3DCE6" strokeWidth="1.2" />
          )),
        )}
        <Rect x="40" y="98" width="40" height="5" fill="#4A5666" />
      </G>
    );
  }
  if (kind === 'plate') {
    return (
      <G>
        <Rect x="38" y="65" width="44" height="50" rx="13" fill="#3D8BD9" stroke="#1E5FA6" strokeWidth="1.6" />
        <Path d="M60 67v46M46 78h28" stroke="#8CC2F2" strokeWidth="2" />
        <Circle cx="60" cy="88" r="6.5" fill="#FFD25E" stroke="#B9810A" strokeWidth="1.3" />
        <Rect x="31" y="66" width="14" height="12" rx="6" fill="#6FB1F0" stroke="#1E5FA6" strokeWidth="1.2" />
        <Rect x="75" y="66" width="14" height="12" rx="6" fill="#6FB1F0" stroke="#1E5FA6" strokeWidth="1.2" />
      </G>
    );
  }
  if (kind === 'redstar') {
    return (
      <G>
        <Rect x="41" y="67" width="38" height="46" rx="11" fill="#E04636" stroke="#A92B1D" strokeWidth="1.2" />
        <Polygon points="60,76 63.5,84 72,84.8 65.5,90.5 67.6,99 60,94.5 52.4,99 54.5,90.5 48,84.8 56.5,84" fill="#FFD25E" />
        <Rect x="41" y="102" width="38" height="11" rx="4" fill="#2C4A6E" />
      </G>
    );
  }
  if (kind === 'safari') {
    return (
      <G>
        <Rect x="40" y="66" width="40" height="48" rx="11" fill="#6E8B4A" stroke="#4A6330" strokeWidth="1.2" />
        <Rect x="55" y="66" width="10" height="48" fill="#E9E1C4" />
        <Rect x="44" y="82" width="10" height="9" rx="2" fill="#587238" stroke="#4A6330" strokeWidth="1" />
        <Rect x="66" y="82" width="10" height="9" rx="2" fill="#587238" stroke="#4A6330" strokeWidth="1" />
        <Rect x="40" y="100" width="40" height="5" fill="#8B6B3E" />
      </G>
    );
  }
  if (kind === 'sport') {
    return (
      <G>
        <Rect x="40" y="66" width="40" height="48" rx="11" fill="#2F7BD0" stroke="#1B5499" strokeWidth="1.2" />
        <Path d="M60 66v48" stroke="#9CC8F5" strokeWidth="2.4" />
        <Path d="M40 80h40" stroke="#F4F8FC" strokeWidth="3" />
        <Path d="M40 86h40" stroke="#F4F8FC" strokeWidth="1.4" />
        <Path d="M52 66l8 8 8-8" fill="#1B5499" />
      </G>
    );
  }
  if (kind === 'ninja') {
    return (
      <G>
        <Rect x="40" y="66" width="40" height="48" rx="11" fill="#2A2F3A" stroke="#11141B" strokeWidth="1.2" />
        <Path d="M48 66l12 22 12-22" fill="#434B5C" />
        <Rect x="40" y="94" width="40" height="7" fill="#E04636" />
        <Path d="M66 94l8 14M64 94l5 16" stroke="#E04636" strokeWidth="3" strokeLinecap="round" />
      </G>
    );
  }
  if (kind === 'hero') {
    return (
      <G>
        <Rect x="40" y="66" width="40" height="48" rx="11" fill="#D63B2B" stroke="#962016" strokeWidth="1.2" />
        <Path d="M60 74l-8 12h6l-4 12 12-14h-7l5-10z" fill="#FFD25E" stroke="#B9810A" strokeWidth="1" strokeLinejoin="round" />
        <Rect x="40" y="102" width="40" height="12" rx="4" fill="#2F7BD0" />
        <Rect x="40" y="99" width="40" height="4" fill="#FFD25E" />
      </G>
    );
  }
  if (kind === 'king') {
    return (
      <G>
        <Rect x="38" y="65" width="44" height="50" rx="12" fill="#B3321F" stroke="#7D2113" strokeWidth="1.4" />
        <Rect x="38" y="65" width="44" height="12" rx="6" fill="#F3EBD9" />
        {[44, 52, 60, 68, 76].map((x) => <Circle key={x} cx={x} cy="71" r="2" fill="#2A1A12" />)}
        <Rect x="38" y="96" width="44" height="6" fill="#FFD25E" stroke="#B9810A" strokeWidth="1" />
        <Circle cx="60" cy="86" r="4" fill="#FFD25E" stroke="#B9810A" strokeWidth="1" />
      </G>
    );
  }
  return (
    <G>
      <Rect x="40" y="66" width="40" height="48" rx="12" fill="#7B61C9" stroke="#523E98" strokeWidth="1.4" />
      <Path d="M48 66l12 18 12-18" fill="#FFD25E" stroke="#B9810A" strokeWidth="1.2" strokeLinejoin="round" />
      <Rect x="40" y="100" width="40" height="5" fill="#FFD25E" />
      <Circle cx="60" cy="86" r="3.4" fill="#E04636" />
    </G>
  );
}

export function CharacterSvg({ equipped, tint = '#E04636', flip = false, size = 160 }: { equipped: EquippedMap; tint?: string; flip?: boolean; size?: number }) {
  const head = vis(equipped, 'head');
  const armor = vis(equipped, 'armor');
  const weapon = vis(equipped, 'weapon');
  const aura = vis(equipped, 'aura');
  const armPal = equipped.armor ? getItem(equipped.armor).palette : undefined;
  const armColor = armPal ? armPal[0] : armor === 'plate' ? '#6FB1F0' : tint;
  return (
    <Svg width={(size * 120) / 160} height={size} viewBox="0 0 120 160" style={flip ? { transform: [{ scaleX: -1 }] } : undefined}>
      <Defs>
        <LinearGradient id="legG" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#2C4A6E" />
          <Stop offset="1" stopColor="#17304F" />
        </LinearGradient>
      </Defs>
      <Aura kind={aura} pal={pal(equipped, 'aura')} />
      {(armor === 'cape' || armor === 'hero' || armor === 'suitcape' || armor === 'coat') && <Path d="M42 70c-14 18-16 48-12 76l30-8 30 8c4-28 2-58-12-76z" fill={armor === 'hero' ? '#2F7BD0' : armor === 'suitcape' || armor === 'coat' ? pal(equipped, 'armor')[1] : '#B3321F'} stroke={armor === 'hero' ? '#1B5499' : armor === 'suitcape' || armor === 'coat' ? pal(equipped, 'armor')[2] : '#7D2113'} strokeWidth="1.4" />}
      {/* bacaklar */}
      <Rect x="46" y="106" width="12" height="30" rx="5" fill="url(#legG)" />
      <Rect x="62" y="106" width="12" height="30" rx="5" fill="url(#legG)" />
      <Rect x="43" y="132" width="17" height="9" rx="4.5" fill="#3A2A20" />
      <Rect x="60" y="132" width="17" height="9" rx="4.5" fill="#3A2A20" />
      {/* arka kol */}
      <Rect x="32" y="72" width="12" height="32" rx="6" fill={armColor} />
      <Circle cx="38" cy="104" r="6" fill={SKIN} />
      <Torso kind={armor} tint={tint} pal={pal(equipped, 'armor')} />
      {/* ön kol */}
      <Rect x="76" y="72" width="12" height="32" rx="6" fill={armColor} />
      {/* kafa */}
      <Rect x="55" y="62" width="10" height="8" fill={SKIN_D} />
      <Circle cx="60" cy="46" r="21" fill={SKIN} stroke={SKIN_D} strokeWidth="1.2" />
      <Circle cx="52" cy="48" r="3" fill="#2A1A12" />
      <Circle cx="68" cy="48" r="3" fill="#2A1A12" />
      <Circle cx="53" cy="47" r="1" fill="#fff" />
      <Circle cx="69" cy="47" r="1" fill="#fff" />
      <Path d="M54 57c3 3 9 3 12 0" stroke="#A55B3E" strokeWidth="2" strokeLinecap="round" fill="none" />
      <Circle cx="47" cy="54" r="3" fill="#F29A86" opacity={0.5} />
      <Circle cx="73" cy="54" r="3" fill="#F29A86" opacity={0.5} />
      <Headgear kind={head} pal={pal(equipped, 'head')} />
      <Weapon kind={weapon} pal={pal(equipped, 'weapon')} />
      {!weapon && <Circle cx="88" cy="102" r="6" fill={SKIN} />}
    </Svg>
  );
}

export type CharAnim = { type: 'attack' | 'hit' | 'win' | 'lose' | 'cast' | null; key: number };

interface Props {
  equipped: EquippedMap;
  tint?: string;
  size?: number;
  /** Sola bakan karakter (rakip). */
  flip?: boolean;
  anim?: CharAnim;
  /** Saldırı ileri atılma mesafesi (px). */
  lungeDistance?: number;
  idle?: boolean;
}

/** Nefes alma animasyonlu, saldırı / hasar / zafer tepkili karakter. */
export function Character({ equipped, tint, size = 150, flip, anim, lungeDistance = 90, idle = true }: Props) {
  const breathe = useSharedValue(0);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const rot = useSharedValue(0);
  const flash = useSharedValue(0);
  const dir = flip ? -1 : 1;

  useEffect(() => {
    if (!idle) return;
    breathe.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(breathe);
  }, [idle, breathe]);

  useEffect(() => {
    if (!anim || !anim.type) return;
    cancelAnimation(x);
    cancelAnimation(y);
    cancelAnimation(rot);
    if (anim.type === 'attack') {
      x.value = withSequence(
        withTiming(-12 * dir, { duration: 160 }),
        withTiming(lungeDistance * dir, { duration: 170, easing: Easing.in(Easing.quad) }),
        withDelay(160, withTiming(0, { duration: 380, easing: Easing.out(Easing.cubic) })),
      );
      rot.value = withSequence(withTiming(-6 * dir, { duration: 160 }), withTiming(10 * dir, { duration: 170 }), withDelay(160, withTiming(0, { duration: 300 })));
    } else if (anim.type === 'cast') {
      y.value = withSequence(withTiming(-16, { duration: 220 }), withTiming(0, { duration: 260 }));
    } else if (anim.type === 'hit') {
      x.value = withSequence(
        withTiming(-14 * dir, { duration: 60 }), withTiming(12 * dir, { duration: 70 }), withTiming(-9 * dir, { duration: 70 }),
        withTiming(6 * dir, { duration: 70 }), withTiming(0, { duration: 80 }),
      );
      flash.value = withSequence(withTiming(1, { duration: 70 }), withDelay(120, withTiming(0, { duration: 420 })));
    } else if (anim.type === 'win') {
      y.value = withRepeat(withSequence(withTiming(-22, { duration: 260, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 260, easing: Easing.in(Easing.quad) })), 6);
    } else if (anim.type === 'lose') {
      rot.value = withTiming(-70 * dir, { duration: 600, easing: Easing.out(Easing.cubic) });
      y.value = withTiming(40, { duration: 600 });
    }
  }, [anim?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  const a = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value - breathe.value * 3 },
      { rotate: `${rot.value}deg` },
      { scaleY: 1 + breathe.value * 0.025 },
    ],
  }));
  const redStyle = useAnimatedStyle(() => ({ opacity: flash.value * 0.55 }));

  return (
    <Animated.View style={[{ width: (size * 120) / 160, height: size }, a]}>
      <CharacterSvg equipped={equipped} tint={tint} flip={flip} size={size} />
      <Animated.View
        style={[
          { position: 'absolute', left: '22%', right: '22%', top: '12%', bottom: '8%', borderRadius: 40, backgroundColor: '#FF2A1A', pointerEvents: 'none' },
          redStyle,
        ]}
      />
    </Animated.View>
  );
}

/** 3D görünümlü kaide. */
export function Pedestal({ width = 190 }: { width?: number }) {
  const h = width * 0.3;
  return (
    <View style={{ width, height: h, alignItems: 'center' }}>
      <Svg width={width} height={h} viewBox="0 0 190 57">
        <Defs>
          <LinearGradient id="pedTop" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#3B5F8A" />
            <Stop offset="1" stopColor="#274468" />
          </LinearGradient>
          <LinearGradient id="pedSide" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#1B3350" />
            <Stop offset="1" stopColor="#0C1B2E" />
          </LinearGradient>
        </Defs>
        <Ellipse cx="95" cy="46" rx="92" ry="10" fill="#000" opacity={0.25} />
        <Path d="M6 26v12c0 7 40 12 89 12s89-5 89-12V26z" fill="url(#pedSide)" />
        <Ellipse cx="95" cy="26" rx="89" ry="19" fill="url(#pedTop)" stroke="#6FA0D2" strokeWidth="1.5" />
        <Ellipse cx="95" cy="26" rx="62" ry="12" fill="none" stroke="#8CC2F2" strokeWidth="1.5" opacity={0.5} />
        <Path d="M20 22c20-9 60-12 90-10" stroke="#fff" strokeWidth="1.5" opacity={0.4} strokeLinecap="round" fill="none" />
      </Svg>
    </View>
  );
}
