import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { art } from '../../art';
import Svg, { Circle, Defs, G, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';

const FLAGS = ['#E04636', '#F5B731', '#16A36E', '#3D8BD9', '#7B61C9'];
const CROWD = ['#F29A86', '#FFD25E', '#8CC2F2', '#A5F0CF', '#CFC2F5', '#FFB88A'];
const W = 844;
const H = 390;

/** Yatay stadyum sahnesi: gökyüzü, projektörler, bayrak girlandı, balonlar, tribün ve saha. */
export function StadiumBackground({ name = 'stadium_bg' }: { name?: string }) {
  const src = art(name) ?? (name !== 'stadium_bg' ? art('stadium_bg') : null);
  if (src) return <Image source={src} resizeMode="cover" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#3FA3EE" />
            <Stop offset="0.6" stopColor="#8CCBF7" />
            <Stop offset="1" stopColor="#CDE6FA" />
          </LinearGradient>
          <LinearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#E9774A" />
            <Stop offset="1" stopColor="#B8512B" />
          </LinearGradient>
        </Defs>
        <Rect width={W} height={H} fill="url(#sky)" />
        <Path d={`M0 150 Q${W / 2} 95 ${W} 150 V310 H0 Z`} fill="#3A5E92" />
        <Path d={`M0 190 Q${W / 2} 140 ${W} 190 V310 H0 Z`} fill="#2C4A78" />
        {Array.from({ length: 260 }, (_, i) => {
          const x = (i * 37) % W;
          const y = 175 + ((i * 53) % 130);
          return <Circle key={i} cx={x} cy={y} r={3.2} fill={CROWD[i % CROWD.length]} opacity={0.7} />;
        })}
        <Rect y="310" width={W} height={H - 310} fill="url(#floor)" />
        <Path d={`M0 310 H${W}`} stroke="#fff" strokeWidth="3" opacity={0.5} />
        {[[8, 52], [W - 78, 52]].map(([x, y], i) => (
          <G key={i}>
            <Rect x={x} y={y} width="70" height="44" rx="6" fill="#DCE6F2" />
            {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <Circle key={`${r}${c}`} cx={x + 12 + c * 15} cy={y + 10 + r * 12} r={4.5} fill="#fff" />))}
          </G>
        ))}
        <Path d={`M-10 12 Q${W / 2} 62 ${W + 10} 12`} stroke="#0F2138" strokeWidth="2" fill="none" opacity={0.5} />
        {Array.from({ length: 26 }, (_, i) => {
          const t = i / 25;
          const x = -10 + t * (W + 20);
          const y = 12 + Math.sin(t * Math.PI) * 38;
          return <Polygon key={i} points={`${x - 10},${y} ${x + 10},${y} ${x},${y + 22}`} fill={FLAGS[i % FLAGS.length]} />;
        })}
        <Circle cx="150" cy="130" r="14" fill="#F5B731" />
        <Circle cx={W - 160} cy="120" r="13" fill="#B58CF0" />
        {Array.from({ length: 40 }, (_, i) => (
          <Rect key={i} x={(i * 71) % W} y={(i * 97) % 200 + 40} width="7" height="4" rx="1" fill={FLAGS[i % FLAGS.length]} opacity={0.8} transform={`rotate(${i * 40} ${(i * 71) % W} ${(i * 97) % 200 + 40})`} />
        ))}
      </Svg>
    </View>
  );
}
