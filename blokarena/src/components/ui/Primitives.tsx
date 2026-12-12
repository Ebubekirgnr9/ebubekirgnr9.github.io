import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, {
  Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming,
} from 'react-native-reanimated';
import { haptic } from '../../hooks/haptics';
import { useTheme } from '../../theme/ThemeProvider';
import { RADIUS } from '../../theme/theme';
import { CoinIcon, GemIcon, Icon, type IconName } from './Icon';
import { PortalNode } from './Portal';

/** Tema renkli Text. */
export function T({ style, muted, ...rest }: React.ComponentProps<typeof Text> & { muted?: boolean }) {
  const p = useTheme();
  return <Text {...rest} style={[{ color: muted ? p.textMuted : p.text, fontSize: 15 }, style]} />;
}

/** Beyaz/koyu kart: çok katmanlı yumuşak gölge + alt kenar kalınlığı. */
export function Panel({ children, style, pad = 14 }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; pad?: number }) {
  const p = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: p.card, borderRadius: RADIUS.lg, padding: pad, borderBottomWidth: 4,
          borderColor: p.cardEdge, borderWidth: 1,
          boxShadow: p.isDark ? '0 8px 16px rgba(0,0,0,0.35)' : '0 8px 16px rgba(15,33,56,0.10), 0 2px 4px rgba(15,33,56,0.08)',
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Pill({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const p = useTheme();
  return (
    <View
      style={[
        {
          flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: p.card, borderRadius: 20,
          paddingVertical: 5, paddingHorizontal: 10, borderWidth: 1, borderColor: p.border, borderBottomWidth: 3,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function CurrencyPill({ kind, value, onPress }: { kind: 'gold' | 'gems'; value: number; onPress?: () => void }) {
  return (
    <Pill>
      {kind === 'gold' ? <CoinIcon size={20} /> : <GemIcon size={20} />}
      <T style={{ fontWeight: '800', fontSize: 14 }} testID={`cur-${kind}`}>{value.toLocaleString('tr-TR')}</T>
      {onPress && <View />}
    </Pill>
  );
}

export function RoundIconButton({ icon, onPress, badge, testID, size = 40 }: { icon: IconName; onPress: () => void; badge?: number; testID?: string; size?: number }) {
  const p = useTheme();
  const press = useSharedValue(0);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: 1 - press.value * 0.1 }, { translateY: press.value * 2 }] }));
  return (
    <Pressable
      testID={testID}
      onPressIn={() => (press.value = withTiming(1, { duration: 60 }))}
      onPressOut={() => (press.value = withSpring(0))}
      onPress={() => {
        haptic('light');
        onPress();
      }}
    >
      <Animated.View
        style={[
          {
            width: size, height: size, borderRadius: size / 2, backgroundColor: p.card, alignItems: 'center',
            justifyContent: 'center', borderWidth: 1, borderColor: p.border, borderBottomWidth: 3,
            boxShadow: '0 4px 8px rgba(15,33,56,0.14)',
          },
          a,
        ]}
      >
        <Icon name={icon} size={size * 0.52} color={p.text} />
        {!!badge && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

export function Avatar({ name, color, size = 44 }: { name: string; color: string; size?: number }) {
  return (
    <View
      style={{
        width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: 'center',
        justifyContent: 'center', borderWidth: 2.5, borderColor: 'rgba(255,255,255,0.9)', borderBottomWidth: 4,
        boxShadow: '0 4px 8px rgba(15,33,56,0.22)',
      }}
    >
      <LinearGradient colors={['rgba(255,255,255,0.35)', 'rgba(255,255,255,0)']} style={[StyleSheet.absoluteFill, { borderRadius: size / 2 }]} />
      <Text style={{ color: '#fff', fontWeight: '900', fontSize: size * 0.42 }}>{name.slice(0, 1).toUpperCase()}</Text>
    </View>
  );
}

/** Animasyonlu ilerleme/HP barı. */
export function ProgressBar({
  value, height = 12, colors = ['#2BBF86', '#12936A'], style, trackColor,
}: { value: number; height?: number; colors?: [string, string]; style?: StyleProp<ViewStyle>; trackColor?: string }) {
  const p = useTheme();
  const v = useSharedValue(value);
  useEffect(() => {
    v.value = withTiming(Math.max(0, Math.min(1, value)), { duration: 700, easing: Easing.out(Easing.cubic) });
  }, [value, v]);
  const fill = useAnimatedStyle(() => ({ width: `${v.value * 100}%` }));
  return (
    <View
      style={[
        { height, borderRadius: height / 2, backgroundColor: trackColor ?? (p.isDark ? '#0A1830' : '#C9DDEE'), overflow: 'hidden', borderWidth: 1, borderColor: p.border },
        style,
      ]}
    >
      <Animated.View style={[{ height: '100%', borderRadius: height / 2, overflow: 'hidden' }, fill]}>
        <LinearGradient colors={colors} style={StyleSheet.absoluteFill} />
        <View style={{ position: 'absolute', top: 1.5, left: 4, right: 4, height: 2, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.5)' }} />
      </Animated.View>
    </View>
  );
}

/** Segment (sekme) kontrolü. */
export function Segmented<K extends string>({
  items, value, onChange, testIDPrefix,
}: { items: Array<{ key: K; label: string }>; value: K; onChange: (k: K) => void; testIDPrefix?: string }) {
  const p = useTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: p.isDark ? '#0A1830' : '#D7E8F7', borderRadius: 16, padding: 4, gap: 4 }}>
      {items.map((it) => {
        const active = it.key === value;
        return (
          <Pressable
            key={it.key}
            testID={testIDPrefix ? `${testIDPrefix}-${it.key}` : undefined}
            onPress={() => {
              haptic('select');
              onChange(it.key);
            }}
            style={{ flex: 1 }}
          >
            <View
              style={{
                paddingVertical: 8, borderRadius: 12, alignItems: 'center',
                backgroundColor: active ? p.card : 'transparent',
                borderBottomWidth: active ? 3 : 0, borderColor: p.cardEdge,
                boxShadow: active ? '0 3px 6px rgba(15,33,56,0.15)' : undefined,
              }}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: active ? p.text : p.textMuted }} numberOfLines={1}>
                {it.label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Ekran içi modal (uygulama çerçevesinin içinde kalır). */
export function Overlay({ visible, children, onClose, dismissable = true }: { visible: boolean; children: React.ReactNode; onClose?: () => void; dismissable?: boolean }) {
  const p = useTheme();
  const prog = useSharedValue(0);
  const [mounted, setMounted] = React.useState(visible);
  useEffect(() => {
    if (visible) {
      setMounted(true);
      prog.value = withTiming(1, { duration: 200 });
    } else {
      prog.value = withTiming(0, { duration: 160 });
      const t = setTimeout(() => setMounted(false), 170);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [visible, prog]);
  const scrim = useAnimatedStyle(() => ({ opacity: prog.value }));
  const card = useAnimatedStyle(() => ({
    opacity: prog.value,
    transform: [{ translateY: interpolate(prog.value, [0, 1], [30, 0]) }, { scale: interpolate(prog.value, [0, 1], [0.94, 1]) }],
  }));
  if (!mounted) return null;
  return (
    <PortalNode>
      <View style={[StyleSheet.absoluteFill, { zIndex: 100, justifyContent: 'center', padding: 22 }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: p.scrim }, scrim]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={dismissable ? onClose : undefined} />
        </Animated.View>
        <Animated.View style={card}>{children}</Animated.View>
      </View>
    </PortalNode>
  );
}

/** Yukarıdan süzülen kısa bildirim (toast). */
export function Toast({ message }: { message: string | null }) {
  const p = useTheme();
  const prog = useSharedValue(0);
  const [text, setText] = React.useState('');
  useEffect(() => {
    if (message) {
      setText(message);
      prog.value = withTiming(1, { duration: 180 });
      prog.value = withDelay(1700, withTiming(0, { duration: 220 }));
    }
  }, [message, prog]);
  const a = useAnimatedStyle(() => ({ opacity: prog.value, transform: [{ translateY: interpolate(prog.value, [0, 1], [-14, 0]) }] }));
  return (
    <PortalNode>
      <Animated.View style={[{ position: 'absolute', top: 12, left: 20, right: 20, zIndex: 400, alignItems: 'center', pointerEvents: 'none' }, a]}>
        <View style={{ backgroundColor: p.isDark ? '#EAF3FC' : '#0F2138', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 10, boxShadow: '0 8px 16px rgba(0,0,0,0.3)' }}>
          <Text style={{ color: p.isDark ? '#0F2138' : '#fff', fontWeight: '700', fontSize: 14 }}>{text}</Text>
        </View>
      </Animated.View>
    </PortalNode>
  );
}

export function useToast() {
  const [msg, setMsg] = React.useState<string | null>(null);
  const show = React.useCallback((m: string) => {
    setMsg(null);
    setTimeout(() => setMsg(m + '​'), 0);
  }, []);
  return { toastNode: <Toast message={msg} />, show };
}

export const textStyles: Record<string, TextStyle> = {
  h1: { fontSize: 26, fontWeight: '900', letterSpacing: 0.2 },
  h2: { fontSize: 20, fontWeight: '800' },
  label: { fontSize: 12, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase' },
};

const styles = StyleSheet.create({
  badge: {
    position: 'absolute', top: -3, right: -3, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#E04636',
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 2, borderColor: '#fff',
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '900' },
});
