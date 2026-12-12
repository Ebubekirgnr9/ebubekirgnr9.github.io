import { router } from 'expo-router';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { BlockGame, type BlockGameHandle, type MoveInfo } from '../components/game/BlockGame';
import { usePop } from '../components/game/Effects';
import { Button3D } from '../components/ui/Button3D';
import { Icon, TrophyIcon } from '../components/ui/Icon';
import { Overlay, Panel, RoundIconButton, T } from '../components/ui/Primitives';
import { Screen } from '../components/ui/Screen';
import { createEmptyBoard, weightsForProgress } from '../game/engine';
import { haptic } from '../hooks/haptics';
import { useCellSize } from '../hooks/useCellSize';
import { useEndless } from '../hooks/useServices';
import { game, type EndlessResult } from '../services';
import { todayStr } from '../services/local/store';
import { useTheme } from '../theme/ThemeProvider';
import { fmt } from '../utils/format';

function RecordBadge({ label }: { label: string }) {
  const s = useSharedValue(0);
  React.useEffect(() => {
    s.value = withSequence(withSpring(1.15, { damping: 6 }), withSpring(1));
  }, [s]);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }, { rotate: `${(1 - Math.min(1, s.value)) * -20 - 3}deg` }] }));
  return (
    <Animated.View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F5B731', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 18, borderBottomWidth: 4, borderColor: '#B57F0A' }, a]}>
      <TrophyIcon size={26} />
      <Text style={{ fontWeight: '900', color: '#3A2704', fontSize: 15 }}>{label}</Text>
    </Animated.View>
  );
}

export default function EndlessScreen() {
  const p = useTheme();
  const records = useEndless();
  const cs = useCellSize(16, 300);
  const gameRef = useRef<BlockGameHandle>(null);
  const seed = useMemo(() => (Date.now() & 0x7fffffff) >>> 0, []);
  const startBest = useRef(records.allTimeBest).current;
  const startDaily = useRef(records.dailyDate === todayStr() ? records.dailyBest : 0).current;
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const [over, setOver] = useState<EndlessResult | null>(null);
  const [beatLive, setBeatLive] = useState(false);
  const board = useMemo(() => createEmptyBoard(), []);
  const pop = usePop(score);
  const getWeights = useCallback(() => weightsForProgress(Math.min(0.6, scoreRef.current / 9000)), []);

  const add = useCallback((g: number) => {
    scoreRef.current += g;
    setScore(scoreRef.current);
    if (scoreRef.current > startBest && startBest > 0) setBeatLive((b) => (b ? b : (haptic('success'), true)));
  }, [startBest]);

  const onMove = useCallback((m: MoveInfo) => add(m.gained), [add]);
  const onNoMoves = useCallback(() => {
    haptic('error');
    void game.submitEndlessScore(scoreRef.current).then(setOver);
  }, []);

  const restart = () => {
    scoreRef.current = 0;
    setScore(0);
    setOver(null);
    setBeatLive(false);
    setRound((r) => r + 1);
  };

  const dailyShown = Math.max(startDaily, score);
  const bestShown = Math.max(startBest, score);

  return (
    <Screen>
      <View style={{ flex: 1, flexDirection: 'row' }}>
      <View style={{ width: 250, justifyContent: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 8 }}>
        <RoundIconButton icon="back" onPress={() => router.back()} testID="back-btn" />
        <View style={{ flex: 1 }}>
          <T style={{ fontSize: 20, fontWeight: '900' }}>Sonsuz Mod</T>
          <T muted style={{ fontSize: 12, fontWeight: '700' }}>Süre yok · tahta tıkanınca biter</T>
        </View>
        <Icon name="infinity" size={28} color={p.text} />
      </View>

      <View style={{ paddingHorizontal: 14, paddingBottom: 10 }}>
        <Panel pad={12}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View>
              <T muted style={{ fontSize: 11, fontWeight: '800', letterSpacing: 1 }}>SKOR</T>
              <Animated.View style={pop}>
                <T style={{ fontSize: 34, fontWeight: '900', lineHeight: 38 }} testID="score">{fmt(score)}</T>
              </Animated.View>
            </View>
            {beatLive && <RecordBadge label="YENİ REKOR!" />}
          </View>
          <View style={{ gap: 8, marginTop: 8 }}>
            <View style={{ backgroundColor: p.inputBg, borderRadius: 14, padding: 8 }}>
              <T muted style={{ fontSize: 10.5, fontWeight: '800' }}>BUGÜNÜN EN İYİSİ</T>
              <T style={{ fontWeight: '900', fontSize: 17 }} testID="daily-best">{fmt(dailyShown)}</T>
            </View>
            <View style={{ backgroundColor: p.inputBg, borderRadius: 14, padding: 8 }}>
              <T muted style={{ fontSize: 10.5, fontWeight: '800' }}>TÜM ZAMANLAR REKORU</T>
              <T style={{ fontWeight: '900', fontSize: 17 }} testID="all-time-best">{fmt(bestShown)}</T>
            </View>
          </View>
        </Panel>
      </View>

      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <BlockGame
        key={round}
        ref={gameRef}
        initialBoard={board}
        seed={seed + round}
        getWeights={getWeights}
        cs={cs}
        disabled={!!over}
        onMove={onMove}
        onBonusScore={add}
        onNoMoves={onNoMoves}
      />

      </View>
      </View>

      <Overlay visible={!!over} dismissable={false}>
        <View style={{ backgroundColor: p.card, borderRadius: 28, padding: 22, gap: 12, alignItems: 'center', borderBottomWidth: 6, borderColor: p.cardEdge }} testID="endless-over">
          <T style={{ fontSize: 13, fontWeight: '900', letterSpacing: 1.2, color: '#E04636' }}>HAMLE KALMADI · OYUN BİTTİ</T>
          <T muted style={{ fontWeight: '700' }}>Final skoru</T>
          <T style={{ fontSize: 46, fontWeight: '900', lineHeight: 50 }} testID="final-score">{fmt(score)}</T>
          {over?.newAllTimeBest ? (
            <RecordBadge label="Tüm Zamanların Rekoru!" />
          ) : over?.newDailyBest ? (
            <RecordBadge label="Bugünün En İyisi!" />
          ) : (
            <T muted style={{ fontWeight: '700' }}>Rekorun: {fmt(Math.max(startBest, score))}</T>
          )}
          <Button3D label="Tekrar Oyna" variant="coral" size="lg" fullWidth icon="refresh" onPress={restart} testID="replay-btn" />
          <Button3D label="Ana Sayfa" variant="sky" fullWidth onPress={() => router.back()} />
        </View>
      </Overlay>
    </Screen>
  );
}
