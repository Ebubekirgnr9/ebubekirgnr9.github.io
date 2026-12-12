import { router } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Button3D } from '../components/ui/Button3D';
import { Icon } from '../components/ui/Icon';
import { Overlay, Panel, ProgressBar, T } from '../components/ui/Primitives';
import { Screen, ScreenHeader } from '../components/ui/Screen';
import { Stars } from '../components/ui/StarsRow';
import { Surface3D } from '../components/ui/Surface3D';
import {
  CHAPTER_COUNT, CHAPTER_NAMES, LEVELS_PER_CHAPTER, chapterOf, getLevelConfig,
} from '../game/levels';
import { useSolo } from '../hooks/useServices';
import { useTheme } from '../theme/ThemeProvider';
import { fmt } from '../utils/format';

function CurrentPulse({ children }: { children: React.ReactNode }) {
  const s = useSharedValue(1);
  useEffect(() => {
    s.value = withRepeat(withTiming(1.07, { duration: 800, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [s]);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return <Animated.View style={a}>{children}</Animated.View>;
}

export default function LevelsScreen() {
  const p = useTheme();
  const solo = useSolo();
  const [chapter, setChapter] = useState(chapterOf(solo.unlocked));
  const [picked, setPicked] = useState<number | null>(null);
  const chipScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    setTimeout(() => chipScroll.current?.scrollTo({ x: Math.max(0, (chapter - 2) * 92), animated: false }), 50);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const first = (chapter - 1) * LEVELS_PER_CHAPTER + 1;
  const levels = useMemo(() => Array.from({ length: LEVELS_PER_CHAPTER }, (_, i) => first + i), [first]);
  const earned = levels.reduce((a, l) => a + (solo.stars[l] ?? 0), 0);
  const done = levels.filter((l) => (solo.stars[l] ?? 0) > 0).length;
  const cfg = picked ? getLevelConfig(picked) : null;

  return (
    <Screen>
      <ScreenHeader title="Seviye Haritası" subtitle={`${Object.keys(solo.stars).length} / 1.000 seviye tamamlandı`} onBack={() => router.back()} />
      <View>
        <ScrollView ref={chipScroll} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 6 }}>
          {Array.from({ length: CHAPTER_COUNT }, (_, i) => i + 1).map((c) => {
            const active = c === chapter;
            const locked = (c - 1) * LEVELS_PER_CHAPTER + 1 > solo.unlocked;
            return (
              <Pressable key={c} testID={`chapter-${c}`} onPress={() => setChapter(c)}>
                <View
                  style={{
                    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, backgroundColor: active ? '#F5B731' : p.card,
                    borderWidth: 1.5, borderColor: active ? '#B57F0A' : p.border, borderBottomWidth: 4, opacity: locked ? 0.55 : 1,
                    flexDirection: 'row', gap: 5, alignItems: 'center',
                  }}
                >
                  {locked && <Icon name="lock" size={12} color={p.textMuted} />}
                  <Text style={{ fontWeight: '900', color: active ? '#3A2704' : p.text, fontSize: 13 }}>Bölüm {c}</Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 30 }}>
        <Panel>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <T muted style={{ fontSize: 11, fontWeight: '800', letterSpacing: 1 }}>BÖLÜM {chapter}</T>
              <T style={{ fontSize: 20, fontWeight: '900' }} testID="chapter-title">{CHAPTER_NAMES[chapter - 1]}</T>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Icon name="star" size={20} color="#F5B731" />
              <T style={{ fontWeight: '900' }}>{earned} / {LEVELS_PER_CHAPTER * 3}</T>
            </View>
          </View>
          <ProgressBar value={done / LEVELS_PER_CHAPTER} height={12} colors={['#FFD25E', '#F0A91C']} style={{ marginTop: 10 }} />
          <T muted style={{ fontSize: 12, marginTop: 6, fontWeight: '700' }}>{done} / {LEVELS_PER_CHAPTER} seviye tamamlandı</T>
        </Panel>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
          {levels.map((l) => {
            const stars = solo.stars[l] ?? 0;
            const locked = l > solo.unlocked;
            const current = l === solo.unlocked;
            const tile = (
              <Surface3D
                testID={`level-${l}`}
                colors={locked ? (p.isDark ? ['#223B5B', '#182F4D'] : ['#DCE6F0', '#C5D3E1']) : current ? ['#EE6A59', '#D63B2B'] : p.isDark ? ['#2C4F7C', '#20406A'] : ['#FFFFFF', '#E6F1FB']}
                edge={locked ? (p.isDark ? '#0A1830' : '#A3B4C6') : current ? '#9C2418' : p.isDark ? '#0A1830' : '#A9C6DF'}
                radius={16}
                depth={5}
                onPress={locked ? undefined : () => setPicked(l)}
                faceStyle={{ width: 58, height: 62, alignItems: 'center', justifyContent: 'center', gap: 2 }}
              >
                {locked ? (
                  <Icon name="lock" size={20} color={p.textMuted} />
                ) : (
                  <>
                    <Text style={{ fontSize: 19, fontWeight: '900', color: current ? '#fff' : p.text }}>{l}</Text>
                    {stars > 0 ? <Stars count={stars} size={13} gap={0} /> : <Text style={{ fontSize: 9.5, fontWeight: '900', color: current ? '#fff' : p.textMuted }}>OYNA</Text>}
                  </>
                )}
              </Surface3D>
            );
            return <View key={l}>{current ? <CurrentPulse>{tile}</CurrentPulse> : tile}</View>;
          })}
        </View>
      </ScrollView>

      <Overlay visible={!!cfg} onClose={() => setPicked(null)}>
        {cfg && (
          <View style={{ backgroundColor: p.card, borderRadius: 26, padding: 20, gap: 12, borderBottomWidth: 6, borderColor: p.cardEdge, alignItems: 'center' }}>
            <T muted style={{ fontSize: 12, fontWeight: '800', letterSpacing: 1 }}>BÖLÜM {cfg.chapter} · {CHAPTER_NAMES[cfg.chapter - 1]}</T>
            <T style={{ fontSize: 32, fontWeight: '900' }} testID="level-sheet-title">Seviye {cfg.level}</T>
            <Stars count={solo.stars[cfg.level] ?? 0} size={34} gap={4} />
            <View style={{ alignSelf: 'stretch', gap: 8, backgroundColor: p.inputBg, borderRadius: 16, padding: 12 }}>
              <Row label="Zorluk" value={cfg.difficulty} />
              <Row label="Hedef skor" value={fmt(cfg.target)} />
              <Row label="2★ / 3★" value={`${fmt(cfg.stars[1])} / ${fmt(cfg.stars[2])}`} />
              <Row label="Engeller" value={cfg.iceCount + cfg.stoneCount === 0 ? 'Yok' : `${cfg.iceCount} buz · ${cfg.stoneCount} taş`} />
              <Row label="Ödül" value={`${cfg.goldReward}+ altın`} />
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button3D label="Kapat" variant="sky" onPress={() => setPicked(null)} />
              <Button3D
                label="Başla"
                variant="coral"
                icon="play"
                testID="level-start"
                onPress={() => {
                  const lv = cfg.level;
                  setPicked(null);
                  router.push({ pathname: '/play', params: { level: String(lv) } });
                }}
              />
            </View>
          </View>
        )}
      </Overlay>
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <T muted style={{ fontWeight: '700' }}>{label}</T>
      <T style={{ fontWeight: '900' }}>{value}</T>
    </View>
  );
}
