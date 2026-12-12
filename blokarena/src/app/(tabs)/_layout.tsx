import { Tabs } from 'expo-router';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../../components/ui/Icon';
import { haptic } from '../../hooks/haptics';
import { useTheme } from '../../theme/ThemeProvider';

const TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Ana Sayfa', icon: 'home' },
  arena: { label: '1v1 Arena', icon: 'swords' },
  leaderboard: { label: 'Liderlik', icon: 'chart' },
  settings: { label: 'Ayarlar', icon: 'gear' },
};

function TabBar({ state, navigateToTab }: { state: { index: number; routes: Array<{ key: string; name: string }> }; navigateToTab: (routeKey: string) => void }) {
  const p = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        width: 84 + insets.left, backgroundColor: p.tabBar, paddingLeft: insets.left, paddingVertical: 8, paddingHorizontal: 6, justifyContent: 'center', gap: 6,
        borderRightWidth: 1, borderColor: p.border, boxShadow: '6px 0 16px rgba(15,33,56,0.10)',
      }}
    >
      {state.routes.map((route, i) => {
        const meta = TABS[route.name];
        if (!meta) return null;
        const focused = state.index === i;
        return (
          <Pressable
            key={route.key}
            testID={`tab-${route.name}`}
            onPress={() => {
              if (!focused) {
                haptic('select');
                navigateToTab(route.key);
              }
            }}
          >
            <View
              style={{
                paddingVertical: 7, borderRadius: 16, alignItems: 'center', gap: 2,
                backgroundColor: focused ? (p.isDark ? '#1F4170' : '#DCEEFC') : 'transparent',
                borderBottomWidth: focused ? 3 : 0, borderColor: focused ? (p.isDark ? '#0A1830' : '#9CC3E4') : 'transparent',
              }}
            >
              <Icon name={meta.icon} size={22} color={focused ? (p.isDark ? '#FFFFFF' : '#0F2138') : p.textMuted} />
              <Text style={{ fontSize: 10.5, fontWeight: '800', color: focused ? p.text : p.textMuted }} numberOfLines={1}>{meta.label}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={() => null}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="arena" />
      <Tabs.Screen name="leaderboard" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
