import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';

const FLAGS = ['#E04636', '#F5B731', '#16A36E', '#3D8BD9', '#7B61C9'];
const CROWD = ['#F29A86', '#FFD25E', '#8CC2F2', '#A5F0CF', '#CFC2F5', '#FFB88A'];

/** Stadyum sahnesi: gökyüzü, projektörler, bayrak girlandı, balonlar, tribün ve saha. */
export function StadiumBackground() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#3FA3EE" />
            <Stop offset="0.55" stopColor="#8CCBF7" />
            <Stop offset="1" stopColor="#CDE6FA" />
          </LinearGradient>
          <LinearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#E9774A" />
            <Stop offset="1" stopColor="#B8512B" />
          </LinearGradient>
        </Defs>
        <Rect width="390" height="844" fill="url(#sky)" />
        {/* tribün */}
        <Path d="M0 330 Q195 270 390 330 V640 H0 Z" fill="#3A5E92" />
        <Path d="M0 380 Q195 330 390 380 V640 H0 Z" fill="#2C4A78" />
        {Array.from({ length: 150 }, (_, i) => {
          const x = (i * 37) % 390;
          const y = 360 + ((i * 53) % 260);
          return <Circle key={i} cx={x} cy={y} r={4.5} fill={CROWD[i % CROWD.length]} opacity={0.75} />;
        })}
        <Rect y="640" width="390" height="204" fill="url(#floor)" />
        <Path d="M0 640 H390" stroke="#fff" strokeWidth="3" opacity={0.5} />
        <Path d="M195 640 L150 844 M195 640 L240 844" stroke="#fff" strokeWidth="3" opacity={0.28} />
        {/* projektörler */}
        {[[-8, 120], [330, 120]].map(([x, y], i) => (
          <G key={i}>
            <Rect x={x} y={y} width="70" height="44" rx="6" fill="#DCE6F2" />
            {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <Circle key={`${r}${c}`} cx={x + 12 + c * 15} cy={y + 10 + r * 12} r={4.5} fill="#fff" />))}
          </G>
        ))}
        {/* bayrak girlandı */}
        <Path d="M-10 30 Q195 90 400 30" stroke="#0F2138" strokeWidth="2" fill="none" opacity={0.5} />
        {Array.from({ length: 14 }, (_, i) => {
          const t = i / 13;
          const x = -10 + t * 410;
          const y = 30 + Math.sin(t * Math.PI) * 48;
          return <Polygon key={i} points={`${x - 11},${y} ${x + 11},${y} ${x},${y + 24}`} fill={FLAGS[i % FLAGS.length]} />;
        })}
        {/* balonlar */}
        <G>
          <Circle cx="70" cy="250" r="16" fill="#F5B731" />
          <Circle cx="330" cy="240" r="14" fill="#B58CF0" />
        </G>
        {Array.from({ length: 26 }, (_, i) => (
          <Rect key={i} x={(i * 71) % 380} y={(i * 97) % 300 + 60} width="7" height="4" rx="1" fill={FLAGS[i % FLAGS.length]} opacity={0.8} transform={`rotate(${i * 40} ${(i * 71) % 380} ${(i * 97) % 300 + 60})`} />
        ))}
      </Svg>
    </View>
  );
}
