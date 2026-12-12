import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeProvider';
import { PortalHost } from './Portal';
import { RoundIconButton } from './Primitives';

/** Tema arka planlı, güvenli alanlı ekran kabı. */
export function Screen({ children, style, bottomInset = false }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; bottomInset?: boolean }) {
  const p = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <PortalHost>
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <LinearGradient
        colors={p.isDark ? ['#0F2138', '#0B1A2D'] : ['#F5FAFF', '#DCEEFC']}
        style={StyleSheet.absoluteFill}
      />
      <View style={[{ flex: 1, paddingTop: insets.top, paddingBottom: bottomInset ? insets.bottom : 0 }, style]}>{children}</View>
    </View>
    </PortalHost>
  );
}

/** Başlıklı üst bar (geri butonlu). */
export function ScreenHeader({ title, right, onBack, subtitle }: { title: string; right?: React.ReactNode; onBack?: () => void; subtitle?: string }) {
  const p = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, gap: 12 }}>
      {onBack && <RoundIconButton icon="back" onPress={onBack} testID="back-btn" />}
      <View style={{ flex: 1 }}>
        <Text style={{ color: p.text, fontSize: 21, fontWeight: '900' }} numberOfLines={1}>{title}</Text>
        {!!subtitle && <Text style={{ color: p.textMuted, fontSize: 12.5, fontWeight: '700' }} numberOfLines={1}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}
