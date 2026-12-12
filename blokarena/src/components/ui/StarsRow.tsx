import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { StarShape } from './Icon';

export function Stars({ count, size = 14, gap = 1 }: { count: number; size?: number; gap?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap }}>
      {[1, 2, 3].map((i) => (
        <StarShape key={i} size={size} filled={i <= count} />
      ))}
    </View>
  );
}

function PopStar({ filled, delay, size }: { filled: boolean; delay: number; size: number }) {
  const s = useSharedValue(0);
  useEffect(() => {
    s.value = withDelay(delay, withSequence(withTiming(1.35, { duration: 220 }), withSpring(1, { damping: 8 })));
  }, [delay, s]);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }, { rotate: `${(1 - Math.min(1, s.value)) * -40}deg` }], opacity: Math.min(1, s.value * 2) }));
  return (
    <Animated.View style={a}>
      <StarShape size={size} filled={filled} />
    </Animated.View>
  );
}

/** Seviye bitiş modalındaki animasyonlu yıldızlar. */
export function AnimatedStars({ count, size = 56 }: { count: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
      <View style={{ marginBottom: 0 }}><PopStar filled={count >= 1} delay={250} size={size} /></View>
      <View style={{ marginBottom: 14 }}><PopStar filled={count >= 2} delay={650} size={size * 1.25} /></View>
      <View style={{ marginBottom: 0 }}><PopStar filled={count >= 3} delay={1050} size={size} /></View>
    </View>
  );
}
