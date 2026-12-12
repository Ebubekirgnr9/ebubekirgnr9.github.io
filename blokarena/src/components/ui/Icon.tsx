import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';

export type IconName =
  | 'back' | 'close' | 'check' | 'plus' | 'bell' | 'gear' | 'home' | 'swords' | 'chart' | 'lock'
  | 'play' | 'snow' | 'shield' | 'x2' | 'bolt' | 'heart' | 'bomb' | 'target' | 'refresh' | 'copy'
  | 'share' | 'users' | 'infinity' | 'star' | 'crown' | 'sun' | 'moon' | 'trash' | 'fast' | 'level' | 'door';

interface Props {
  name: IconName;
  size?: number;
  color?: string;
}

const STROKE: Partial<Record<IconName, string[]>> = {
  back: ['M15 5l-7 7 7 7'],
  close: ['M6 6l12 12M18 6L6 18'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  plus: ['M12 5v14M5 12h14'],
  bell: ['M6 16v-5a6 6 0 1112 0v5l1.5 2h-15L6 16z', 'M10 20.5a2 2 0 004 0'],
  gear: ['M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1'],
  home: ['M3 11.5l9-8 9 8', 'M5.5 10v10h4.5v-6h4v6h4.5V10'],
  swords: ['M5 4l13 13', 'M19 4L6 17', 'M3.5 19.5l3-3M20.5 19.5l-3-3', 'M4 8l4-4M20 8l-4-4'],
  chart: ['M5 20v-9M12 20V4M19 20v-6'],
  lock: ['M7 11V8a5 5 0 0110 0v3'],
  snow: ['M12 2.5v19', 'M3.8 7.2l16.4 9.6', 'M3.8 16.8L20.2 7.2'],
  shield: ['M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6l8-3z'],
  refresh: ['M20 11a8 8 0 10-2.3 5.7', 'M20 4v7h-7'],
  copy: ['M9 9h11v11H9z', 'M5 15V4.5h10.5'],
  share: ['M4 12v7.5h16V12', 'M12 15V3.5', 'M8 7.5l4-4 4 4'],
  users: ['M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6', 'M15.5 14.3c2.9.3 5.5 2.6 5.5 5.7'],
  infinity: ['M7.5 8a4 4 0 100 8c4 0 5-8 9-8a4 4 0 110 8c-4 0-5-8-9-8z'],
  sun: ['M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8'],
  trash: ['M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13'],
  fast: ['M5 6l7 6-7 6V6z', 'M13 6l7 6-7 6V6z'],
  door: ['M5 3h10v18H5z', 'M15 12h6M18 9l3 3-3 3'],
};

export function Icon({ name, size = 24, color = '#0F2138' }: Props) {
  if (name === 'x2') {
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color, fontWeight: '900', fontSize: size * 0.82, lineHeight: size, includeFontPadding: false }}>
          ×2
        </Text>
      </View>
    );
  }
  const sw = 2.2;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {(STROKE[name] ?? []).map((d, i) => (
        <Path key={i} d={d} stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      ))}
      {name === 'lock' && <Rect x="5" y="11" width="14" height="10" rx="2.5" fill={color} />}
      {name === 'gear' && <Circle cx="12" cy="12" r="4.6" stroke={color} strokeWidth={sw} fill="none" />}
      {name === 'users' && <Circle cx="9" cy="8" r="3.4" stroke={color} strokeWidth={sw} fill="none" />}
      {name === 'sun' && <Circle cx="12" cy="12" r="4.2" stroke={color} strokeWidth={sw} fill="none" />}
      {name === 'moon' && <Path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z" fill={color} />}
      {name === 'play' && <Path d="M7 4.5v15l12-7.5L7 4.5z" fill={color} />}
      {name === 'bolt' && <Path d="M13.5 2L4.5 13.5h6.5L10 22l9.5-12H13l.5-8z" fill={color} />}
      {name === 'heart' && (
        <Path d="M12 21s-7.5-4.6-9.6-9.4A5.3 5.3 0 0112 6.6a5.3 5.3 0 019.6 5C19.5 16.4 12 21 12 21z" fill={color} />
      )}
      {name === 'bomb' && (
        <>
          <Circle cx="11" cy="14" r="7" fill={color} />
          <Path d="M15.5 8.5l3-3M17.5 3.5l3 3" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </>
      )}
      {name === 'target' && (
        <>
          <Circle cx="12" cy="12" r="7" stroke={color} strokeWidth={sw} fill="none" />
          <Circle cx="12" cy="12" r="2.4" fill={color} />
          <Path d="M12 2v4M12 18v4M2 12h4M18 12h4" stroke={color} strokeWidth={sw} strokeLinecap="round" />
        </>
      )}
      {name === 'star' && (
        <Polygon points="12,2.5 14.9,8.8 21.7,9.6 16.6,14.2 18,21 12,17.6 6,21 7.4,14.2 2.3,9.6 9.1,8.8" fill={color} />
      )}
      {name === 'crown' && <Path d="M3 18l1.5-10 4.5 4.5L12 5l3 7.5L19.5 8 21 18H3z" fill={color} />}
      {name === 'level' && (
        <>
          <Rect x="3" y="3" width="8" height="8" rx="2" fill={color} />
          <Rect x="13" y="3" width="8" height="8" rx="2" fill={color} opacity={0.6} />
          <Rect x="3" y="13" width="8" height="8" rx="2" fill={color} opacity={0.6} />
          <Rect x="13" y="13" width="8" height="8" rx="2" fill={color} />
        </>
      )}
    </Svg>
  );
}

/** Altın para ikonu (3D, degrade). */
export function CoinIcon({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <LinearGradient id="coinG" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFE08A" />
          <Stop offset="1" stopColor="#E7A413" />
        </LinearGradient>
      </Defs>
      <Circle cx="12" cy="12.8" r="10" fill="#B57F0A" />
      <Circle cx="12" cy="11.6" r="10" fill="url(#coinG)" />
      <Circle cx="12" cy="11.6" r="6.6" fill="none" stroke="#C98A0A" strokeWidth="1.6" />
      <Path d="M8 6.5c1.2-1 2.6-1.4 4-1.3" stroke="#FFF6D0" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </Svg>
  );
}

export function GemIcon({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <LinearGradient id="gemG" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#8FD3FF" />
          <Stop offset="1" stopColor="#2F7FD0" />
        </LinearGradient>
      </Defs>
      <Path d="M6 3h12l4 6-10 13L2 9l4-6z" fill="url(#gemG)" stroke="#1E5FA6" strokeWidth="1" strokeLinejoin="round" />
      <Path d="M2 9h20M9 3l-2 6 5 13M15 3l2 6-5 13" stroke="#E5F5FF" strokeWidth="1" opacity={0.75} fill="none" />
    </Svg>
  );
}

export function TrophyIcon({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <LinearGradient id="trG" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFE08A" />
          <Stop offset="1" stopColor="#E0A117" />
        </LinearGradient>
      </Defs>
      <Path d="M7 3h10v6a5 5 0 01-10 0V3z" fill="url(#trG)" stroke="#B57F0A" strokeWidth="1.2" />
      <Path d="M7 5H3.5c0 3 1.5 4.5 3.7 4.8M17 5h3.5c0 3-1.5 4.5-3.7 4.8" stroke="#C98A0A" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <Path d="M12 14v4M8 21h8M9.5 18h5" stroke="#B57F0A" strokeWidth="2" strokeLinecap="round" />
    </Svg>
  );
}

export function FlameIcon({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <LinearGradient id="flG" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFB547" />
          <Stop offset="1" stopColor="#E04636" />
        </LinearGradient>
      </Defs>
      <Path d="M12 2c.5 4-3.5 5.5-3.5 10a3.5 3.5 0 007 0c0-1.5-.8-2.5-1.5-3.5 3 1 5.5 3.7 5.5 7A7.5 7.5 0 0112 22a7.5 7.5 0 01-7.5-7.5C4.5 8 11 6.5 12 2z" fill="url(#flG)" />
      <Path d="M12 22a3.4 3.4 0 01-3.4-3.4c0-2 2-3 3.4-5 1.4 2 3.4 3 3.4 5A3.4 3.4 0 0112 22z" fill="#FFE08A" opacity={0.9} />
    </Svg>
  );
}

export function StarShape({ size = 22, filled = true }: { size?: number; filled?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <LinearGradient id="stG" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFE08A" />
          <Stop offset="1" stopColor="#F2A81A" />
        </LinearGradient>
      </Defs>
      <Polygon
        points="12,2 14.9,8.6 22,9.3 16.6,14 18.2,21 12,17.3 5.8,21 7.4,14 2,9.3 9.1,8.6"
        fill={filled ? 'url(#stG)' : 'rgba(120,140,165,0.28)'}
        stroke={filled ? '#C98A0A' : 'rgba(120,140,165,0.5)'}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
