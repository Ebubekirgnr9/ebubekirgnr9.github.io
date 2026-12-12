import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming,
} from 'react-native-reanimated';
import { Icon } from '../../components/ui/Icon';
import { ProgressBar } from '../../components/ui/Primitives';

export function hpColors(pct: number): [string, string] {
  if (pct > 0.5) return ['#2BBF86', '#12936A'];
  if (pct > 0.25) return ['#FFD25E', '#F0A91C'];
  return ['#EE6A59', '#C92F20'];
}

/** Animasyonlu can barı (yumuşak düşer) + HP yazısı. */
export function HpBar({ name, hp, max, align, testID, children }: { name: string; hp: number; max: number; align: 'left' | 'right'; testID?: string; children?: React.ReactNode }) {
  const pct = Math.max(0, hp / max);
  return (
    <View style={{ flex: 1, gap: 3 }}>
      <View style={{ flexDirection: align === 'left' ? 'row' : 'row-reverse', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={{ color: '#fff', fontWeight: '900', fontSize: 13, flexShrink: 1, marginHorizontal: 4 }} numberOfLines={1}>{name}</Text>
        <Text style={{ color: '#CFE2F5', fontWeight: '900', fontSize: 11.5 }} numberOfLines={1} testID={testID}>{Math.max(0, Math.round(hp))}/{max} HP</Text>
      </View>
      <ProgressBar value={pct} height={16} colors={hpColors(pct)} trackColor="#0A1830" />
      <View style={{ flexDirection: align === 'left' ? 'row' : 'row-reverse', gap: 4, minHeight: 20 }}>{children}</View>
    </View>
  );
}

export function StatusChip({ icon, text, color }: { icon: 'shield' | 'snow' | 'x2'; text: string; color: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: color, borderRadius: 9, paddingHorizontal: 6, paddingVertical: 2 }}>
      <Icon name={icon} size={11} color="#fff" />
      <Text style={{ color: '#fff', fontSize: 10, fontWeight: '900' }}>{text}</Text>
    </View>
  );
}

/** Tur sonu saldırısında karakterler arası uçan enerji topu. */
export function Projectile({ fromX, toX, y, color, runKey }: { fromX: number; toX: number; y: number; color: string; runKey: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (!runKey) return;
    t.value = 0;
    t.value = withTiming(1, { duration: 420, easing: Easing.in(Easing.quad) });
  }, [runKey, t]);
  const a = useAnimatedStyle(() => ({
    opacity: t.value > 0 && t.value < 1 ? 1 : 0,
    transform: [{ translateX: fromX + (toX - fromX) * t.value }, { scale: interpolate(t.value, [0, 0.5, 1], [0.6, 1.3, 1]) }],
  }));
  const trail = useAnimatedStyle(() => ({
    opacity: t.value > 0.05 && t.value < 1 ? 0.55 : 0,
    transform: [{ translateX: fromX + (toX - fromX) * Math.max(0, t.value - 0.12) }, { scale: 0.7 }],
  }));
  return (
    <>
      <Animated.View style={[{ position: 'absolute', top: y - 15, left: -15, width: 30, height: 30, borderRadius: 15, backgroundColor: color, pointerEvents: 'none', zIndex: 5 }, trail]} />
      <Animated.View
        style={[
          { position: 'absolute', top: y - 17, left: -17, width: 34, height: 34, borderRadius: 17, backgroundColor: '#fff', borderWidth: 6, borderColor: color, boxShadow: `0 0 22px 6px ${color}`, pointerEvents: 'none', zIndex: 6 },
          a,
        ]}
      />
    </>
  );
}

/** Kalkan aktifken hasar anında beliren kalkan efekti. */
export function ShieldBubble({ x, y, runKey }: { x: number; y: number; runKey: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (!runKey) return;
    t.value = withSequence(withTiming(1, { duration: 180 }), withDelay(500, withTiming(0, { duration: 300 })));
  }, [runKey, t]);
  const a = useAnimatedStyle(() => ({ opacity: t.value, transform: [{ scale: interpolate(t.value, [0, 1], [0.5, 1]) }] }));
  return (
    <Animated.View
      style={[
        { position: 'absolute', left: x - 46, top: y - 56, width: 92, height: 116, borderRadius: 50, borderWidth: 4, borderColor: '#8CC2F2', backgroundColor: 'rgba(111,177,240,0.3)', boxShadow: '0 0 24px #6FB1F0', pointerEvents: 'none', zIndex: 4 },
        a,
      ]}
    />
  );
}

export function SkillButtonFace({ cooldownPct, children }: { cooldownPct: number; children: React.ReactNode }) {
  return (
    <View style={{ width: 70, height: 58, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: 18 }}>
      {children}
      {cooldownPct > 0 && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${cooldownPct * 100}%`, backgroundColor: 'rgba(8,20,38,0.62)', pointerEvents: 'none' }} />
      )}
    </View>
  );
}

export { Text };
