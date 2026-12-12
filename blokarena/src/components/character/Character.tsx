import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';
import { getItem, type EquippedMap } from '../../data/catalog';

const SKIN = '#F4C9A1';
const SKIN_D = '#D9A47C';

function vis(equipped: EquippedMap, slot: keyof EquippedMap): string | null {
  const id = equipped[slot];
  return id ? getItem(id).visual : null;
}

function Aura({ kind }: { kind: string | null }) {
  if (!kind) return null;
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

function Weapon({ kind }: { kind: string | null }) {
  if (!kind) return null;
  const hand = <Circle cx="88" cy="100" r="6.2" fill={SKIN} stroke={SKIN_D} strokeWidth="1" />;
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

function Headgear({ kind }: { kind: string | null }) {
  if (!kind) {
    return <Path d="M40 40c0-14 9-22 20-22s20 8 20 22c-6-7-14-9-20-9s-14 2-20 9z" fill="#4A3426" />;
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

function Torso({ kind, tint }: { kind: string | null; tint: string }) {
  const base = <Rect x="42" y="68" width="36" height="44" rx="11" fill={tint} />;
  if (!kind) {
    return (
      <G>
        {base}
        <Rect x="42" y="68" width="36" height="9" rx="4" fill="#fff" opacity={0.2} />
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
  return (
    <Svg width={(size * 120) / 160} height={size} viewBox="0 0 120 160" style={flip ? { transform: [{ scaleX: -1 }] } : undefined}>
      <Defs>
        <LinearGradient id="legG" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#2C4A6E" />
          <Stop offset="1" stopColor="#17304F" />
        </LinearGradient>
      </Defs>
      <Aura kind={aura} />
      {armor === 'cape' && <Path d="M42 70c-14 18-16 48-12 76l30-8 30 8c4-28 2-58-12-76z" fill="#B3321F" stroke="#7D2113" strokeWidth="1.4" />}
      {/* bacaklar */}
      <Rect x="46" y="106" width="12" height="30" rx="5" fill="url(#legG)" />
      <Rect x="62" y="106" width="12" height="30" rx="5" fill="url(#legG)" />
      <Rect x="43" y="132" width="17" height="9" rx="4.5" fill="#3A2A20" />
      <Rect x="60" y="132" width="17" height="9" rx="4.5" fill="#3A2A20" />
      {/* arka kol */}
      <Rect x="32" y="72" width="12" height="32" rx="6" fill={armor === 'plate' ? '#6FB1F0' : tint} />
      <Circle cx="38" cy="104" r="6" fill={SKIN} />
      <Torso kind={armor} tint={tint} />
      {/* ön kol */}
      <Rect x="76" y="72" width="12" height="32" rx="6" fill={armor === 'plate' ? '#6FB1F0' : tint} />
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
      <Headgear kind={head} />
      <Weapon kind={weapon} />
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
