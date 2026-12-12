import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LoginScreen } from '../features/auth/LoginScreen';
import { useAuthUser } from '../hooks/useServices';
import { initServices } from '../services';
import { ThemeProvider, useTheme } from '../theme/ThemeProvider';

function Frame({ children }: { children: React.ReactNode }) {
  const p = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: p.isDark ? '#050D18' : '#B7D4EC', alignItems: 'center' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 480, overflow: 'hidden', backgroundColor: p.bg }}>
        <StatusBar style={p.isDark ? 'light' : 'dark'} />
        {children}
      </View>
    </View>
  );
}

function Gate() {
  const user = useAuthUser();
  if (!user) return <LoginScreen />;
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="levels" />
      <Stack.Screen name="play" options={{ gestureEnabled: false }} />
      <Stack.Screen name="endless" options={{ gestureEnabled: false }} />
      <Stack.Screen name="battle" options={{ gestureEnabled: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    initServices().then(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0F2138', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
        <Text style={{ color: '#fff', fontSize: 28, fontWeight: '900' }}>Blok Arena</Text>
        <ActivityIndicator color="#F5B731" />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <Frame>
            <Gate />
          </Frame>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
