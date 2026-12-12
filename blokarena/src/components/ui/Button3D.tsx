import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Surface3D } from './Surface3D';

export type ButtonVariant = 'coral' | 'emerald' | 'gold' | 'navy' | 'sky' | 'white' | 'slate';

export const BUTTON_COLORS: Record<ButtonVariant, { colors: [string, string]; edge: string; text: string }> = {
  coral: { colors: ['#EE6A59', '#D63B2B'], edge: '#9C2418', text: '#FFFFFF' },
  emerald: { colors: ['#2BBF86', '#12936A'], edge: '#0A6445', text: '#FFFFFF' },
  gold: { colors: ['#FFD25E', '#F0A91C'], edge: '#B67A06', text: '#3A2704' },
  navy: { colors: ['#2C4A6E', '#17304F'], edge: '#091628', text: '#FFFFFF' },
  sky: { colors: ['#E3F1FD', '#BBDAF4'], edge: '#86B2D6', text: '#0F2138' },
  white: { colors: ['#FFFFFF', '#E9F2FA'], edge: '#B3CCE2', text: '#0F2138' },
  slate: { colors: ['#7A8CA1', '#5B6B7F'], edge: '#3A4757', text: '#FFFFFF' },
};

interface Props {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  fullWidth?: boolean;
}

const SIZES = {
  sm: { h: 38, font: 13, px: 14, depth: 4, radius: 12, icon: 16 },
  md: { h: 48, font: 16, px: 20, depth: 5, radius: 15, icon: 20 },
  lg: { h: 58, font: 19, px: 26, depth: 7, radius: 18, icon: 24 },
};

export function Button3D({ label, onPress, variant = 'coral', size = 'md', icon, disabled, style, testID, fullWidth }: Props) {
  const c = BUTTON_COLORS[variant];
  const s = SIZES[size];
  return (
    <Surface3D
      testID={testID}
      colors={c.colors}
      edge={c.edge}
      radius={s.radius}
      depth={s.depth}
      onPress={onPress}
      disabled={disabled}
      hapticKind="medium"
      style={[fullWidth && { alignSelf: 'stretch' }, style]}
      faceStyle={{ height: s.h, paddingHorizontal: s.px, alignItems: 'center', justifyContent: 'center' }}
    >
      <View style={styles.row}>
        {icon && <Icon name={icon} size={s.icon} color={c.text} />}
        <Text style={{ color: c.text, fontSize: s.font, fontWeight: '800', letterSpacing: 0.3 }} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </Surface3D>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 8 } });
