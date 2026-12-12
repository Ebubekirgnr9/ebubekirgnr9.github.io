import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { haptic } from '../../hooks/haptics';

export interface Surface3DProps {
  /** Üst yüzey degradesi [üst, alt]. */
  colors: [string, string];
  /** Alt kenar (extrude/bevel) rengi. */
  edge: string;
  radius?: number;
  /** Kalınlık (px). */
  depth?: number;
  /** Üst kenar ışık çizgisi opaklığı. */
  highlight?: number;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  faceStyle?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  /** Yumuşak çok katmanlı gölge. */
  shadow?: boolean;
  hapticKind?: 'light' | 'medium' | 'select';
  testID?: string;
}

/**
 * 3D derinlikli yüzey: çok katmanlı gölge + alt kenar kalınlığı + üstte specular ışık çizgisi.
 * Basılınca aşağı çöker. Buton ve kartların temelidir.
 */
export function Surface3D({
  colors, edge, radius = 18, depth = 6, highlight = 0.55, onPress, disabled, style, faceStyle,
  children, shadow = true, hapticKind = 'light', testID,
}: Surface3DProps) {
  const press = useSharedValue(0);
  const faceAnim = useAnimatedStyle(() => ({ transform: [{ translateY: press.value * depth }] }));
  const shadowAnim = useAnimatedStyle(() => ({ opacity: 1 - press.value * 0.45 }));

  const body = (
    <View style={{ paddingBottom: depth }}>
      {shadow && (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { top: depth + 2, borderRadius: radius, pointerEvents: 'none' },
            { boxShadow: '0 10px 18px rgba(8,20,38,0.22), 0 3px 6px rgba(8,20,38,0.18)' },
            shadowAnim,
          ]}
        />
      )}
      {/* Alt kenar: kalınlık */}
      <View
        style={[
          StyleSheet.absoluteFill,
          { top: depth, borderRadius: radius, backgroundColor: edge, pointerEvents: 'none' },
        ]}
      />
      <Animated.View style={[{ borderRadius: radius, overflow: 'hidden' }, faceAnim]}>
        <LinearGradient colors={colors} style={[{ borderRadius: radius }, faceStyle]}>
          {children}
          {/* Specular ışık çizgisi */}
          <View
            style={{
              position: 'absolute', top: 1.5, left: radius * 0.55, right: radius * 0.55, height: 2,
              borderRadius: 2, backgroundColor: `rgba(255,255,255,${highlight})`, pointerEvents: 'none',
            }}
          />
          {/* İnce iç çerçeve */}
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: radius, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)',
                pointerEvents: 'none',
              },
            ]}
          />
        </LinearGradient>
      </Animated.View>
    </View>
  );

  if (!onPress) return <View style={style}>{body}</View>;
  return (
    <Pressable
      testID={testID}
      disabled={disabled}
      onPressIn={() => {
        press.value = withTiming(1, { duration: 70 });
      }}
      onPressOut={() => {
        press.value = withSpring(0, { damping: 12, stiffness: 320 });
      }}
      onPress={() => {
        haptic(hapticKind);
        onPress();
      }}
      style={[style, disabled && { opacity: 0.5 }]}
    >
      {body}
    </Pressable>
  );
}
