import React, { useEffect, useMemo } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming,
} from 'react-native-reanimated';
import { BLOCK_COLORS } from '../../theme/theme';

export interface FloatFx {
  kind: 'float';
  id: number;
  text: string;
  x: number;
  y: number;
  color: string;
  big?: boolean;
}
export interface FlashFx {
  kind: 'flash';
  id: number;
  x: number;
  y: number;
  size: number;
  color: number;
}
export type Fx = FloatFx | FlashFx;

/** Havada süzülen puan / kombo yazısı. */
export function FloatingText({ fx }: { fx: FloatFx }) {
  const prog = useSharedValue(0);
  useEffect(() => {
    prog.value = withTiming(1, { duration: fx.big ? 1300 : 950, easing: Easing.out(Easing.cubic) });
  }, [prog, fx.big]);
  const a = useAnimatedStyle(() => ({
    opacity: interpolate(prog.value, [0, 0.12, 0.7, 1], [0, 1, 1, 0]),
    transform: [
      { translateY: -prog.value * (fx.big ? 54 : 44) },
      { scale: interpolate(prog.value, [0, 0.18, 0.4, 1], [0.5, 1.35, 1, 1]) },
    ],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', left: fx.x - 80, top: fx.y - 18, width: 160, alignItems: 'center', pointerEvents: 'none', zIndex: 20 }, a]}>
      <Text
        style={{
          fontSize: fx.big ? 24 : 19, fontWeight: '900', color: fx.color, letterSpacing: 0.5,
          textShadowColor: 'rgba(8,20,38,0.75)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3,
        }}
      >
        {fx.text}
      </Text>
    </Animated.View>
  );
}

/** Temizlenen hücre: genişleyip sönen parlama + parçacıklar. */
export function ClearFlash({ fx }: { fx: FlashFx }) {
  const prog = useSharedValue(0);
  useEffect(() => {
    prog.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.quad) });
  }, [prog]);
  const col = BLOCK_COLORS[fx.color % BLOCK_COLORS.length]!;
  const parts = useMemo(() => {
    const n = 3;
    return Array.from({ length: n }, (_, i) => {
      const ang = ((fx.id * 53 + i * 120 + (fx.x % 17) * 9) % 360) * (Math.PI / 180);
      const dist = fx.size * (0.7 + ((fx.id + i * 7) % 5) * 0.18);
      return { dx: Math.cos(ang) * dist, dy: Math.sin(ang) * dist - fx.size * 0.2, s: 4 + ((i + fx.id) % 3) * 2 };
    });
  }, [fx.id, fx.size, fx.x]);
  const glow = useAnimatedStyle(() => ({
    opacity: interpolate(prog.value, [0, 0.25, 1], [0.95, 0.75, 0]),
    transform: [{ scale: interpolate(prog.value, [0, 1], [0.8, 1.7]) }],
  }));
  return (
    <View style={{ position: 'absolute', left: fx.x, top: fx.y, width: fx.size, height: fx.size, pointerEvents: 'none', zIndex: 10 }}>
      <Animated.View style={[{ width: fx.size, height: fx.size, borderRadius: fx.size * 0.3, backgroundColor: col.glow, boxShadow: `0 0 14px ${col.main}` }, glow]} />
      {parts.map((pt, i) => (
        <Particle key={i} prog={prog} dx={pt.dx} dy={pt.dy} s={pt.s} color={i % 2 ? col.light : '#FFFFFF'} cx={fx.size / 2} />
      ))}
    </View>
  );
}

function Particle({ prog, dx, dy, s, color, cx }: { prog: { value: number }; dx: number; dy: number; s: number; color: string; cx: number }) {
  const a = useAnimatedStyle(() => ({
    opacity: interpolate(prog.value, [0, 0.7, 1], [1, 0.9, 0]),
    transform: [{ translateX: dx * prog.value }, { translateY: dy * prog.value + 18 * prog.value * prog.value }, { scale: interpolate(prog.value, [0, 1], [1, 0.3]) }],
  }));
  return <Animated.View style={[{ position: 'absolute', left: cx - s / 2, top: cx - s / 2, width: s, height: s, borderRadius: s / 2, backgroundColor: color }, a]} />;
}

/** Bir değer değişince kısa süre "pop" yapar. */
export function usePop(trigger: unknown) {
  const v = useSharedValue(1);
  useEffect(() => {
    v.value = withSequence(withTiming(1.18, { duration: 110 }), withDelay(20, withTiming(1, { duration: 180 })));
  }, [trigger, v]);
  return useAnimatedStyle(() => ({ transform: [{ scale: v.value }] }));
}
