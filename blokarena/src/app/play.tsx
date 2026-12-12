import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import Animated from 'react-native-reanimated';
import { Text, View } from 'react-native';
import { BlockGame, type BlockGameHandle, type MoveInfo, type TargetMode } from '../components/game/BlockGame';
import { usePop } from '../components/game/Effects';
import { Button3D } from '../components/ui/Button3D';
import { CoinIcon, Icon, StarShape } from '../components/ui/Icon';
import { Overlay, Panel, ProgressBar, RoundIconButton, T, useToast } from '../components/ui/Primitives';
import { Screen } from '../components/ui/Screen';
import { AnimatedStars } from '../components/ui/StarsRow';
import { Surface3D } from '../components/ui/Surface3D';
import { POWERUPS, type PowerupId } from '../data/catalog';
import { TOTAL_LEVELS, buildLevelBoard, getLevelConfig, starsForScore } from '../game/levels';
import { haptic } from '../hooks/haptics';
import { useCellSize } from '../hooks/useCellSize';
import { useInventory } from '../hooks/useServices';
import { game, type LevelResult } from '../services';
import { useTheme } from '../theme/ThemeProvider';
import { fmt } from '../utils/format';

export default function PlayRoute() {
  const { level: param } = useLocalSearchParams<{ level?: string }>();
  const level = Math.min(TOTAL_LEVELS, Math.max(1, parseInt(param ?? '1', 10) || 1));
  const [attempt, setAttempt] = useState(0);
  return <PlayScreen key={`${level}:${attempt}`} level={level} onRetry={() => setAttempt((a) => a + 1)} />;
}

function PowerupButton({ id, icon, count, active, onPress }: { id: PowerupId; icon: 'bomb' | 'target' | 'refresh'; count: number; active: boolean; onPress: () => void }) {
  const def = POWERUPS.find((x) => x.id === id)!;
  const p = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 4, width: 76 }}>
      <Surface3D
        testID={`pu-${id}`}
        colors={active ? ['#EE6A59', '#D63B2B'] : p.isDark ? ['#2C4F7C', '#20406A'] : ['#FFFFFF', '#E3EFFA']}
        edge={active ? '#9C2418' : p.isDark ? '#0A1830' : '#A9C6DF'}
        radius={18}
        depth={5}
        onPress={onPress}
        faceStyle={{ width: 62, height: 56, alignItems: 'center', justifyContent: 'center' }}
      >
        <Icon name={icon} size={28} color={active ? '#fff' : p.text} />
        <View style={{ position: 'absolute', top: -4, right: -4, minWidth: 22, height: 22, borderRadius: 11, backgroundColor: count > 0 ? '#16A36E' : '#F5B731', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff', paddingHorizontal: 3 }}>
          {count > 0 ? <Text style={{ color: '#fff', fontWeight: '900', fontSize: 11 }}>{count}</Text> : <Icon name="plus" size={12} color="#3A2704" />}
        </View>
      </Surface3D>
      <T style={{ fontSize: 11.5, fontWeight: '800' }}>{def.name}</T>
    </View>
  );
}

function PlayScreen({ level, onRetry }: { level: number; onRetry: () => void }) {
  const p = useTheme();
  const cfg = useMemo(() => getLevelConfig(level), [level]);
  const initialBoard = useMemo(() => buildLevelBoard(cfg), [cfg]);
  const inv = useInventory();
  const cs = useCellSize(16, 300);
  const gameRef = useRef<BlockGameHandle>(null);
  const { toastNode, show } = useToast();

  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const starsRef = useRef(0);
  const goldRef = useRef(0);
  const [stars, setStars] = useState(0);
  const [modal, setModal] = useState<'none' | 'complete' | 'fail'>('none');
  const [lastResult, setLastResult] = useState<LevelResult | null>(null);
  const [mode, setMode] = useState<TargetMode>('none');
  const [totalGold, setTotalGold] = useState(0);
  const scorePop = usePop(score);
  const getWeights = useCallback(() => cfg.weights, [cfg]);

  const addScore = useCallback((g: number) => {
    const ns = scoreRef.current + g;
    scoreRef.current = ns;
    setScore(ns);
    const st = starsForScore(cfg, ns);
    if (st > starsRef.current) {
      starsRef.current = st;
      setStars(st);
      void game.completeLevel(level, st, ns).then((res) => {
        goldRef.current += res.goldEarned;
        setTotalGold(goldRef.current);
        setLastResult(res);
        if (st === 1 || st === 3) {
          haptic('success');
          setModal('complete');
        } else {
          show('★★ Harika! Üçüncü yıldız için devam et');
        }
      });
    }
  }, [cfg, level, show]);

  const onMove = useCallback((m: MoveInfo) => addScore(m.gained), [addScore]);

  const onNoMoves = useCallback(() => {
    if (starsRef.current > 0) {
      setModal('complete');
    } else {
      haptic('error');
      setModal('fail');
    }
  }, []);

  const usePu = useCallback(async (id: PowerupId) => {
    if (modal !== 'none') return;
    const count = inv.powerups[id];
    if (count <= 0) {
      const price = POWERUPS.find((x) => x.id === id)!.price;
      const ok = await game.buyPowerup(id);
      show(ok ? `${POWERUPS.find((x) => x.id === id)!.name} satın alındı (-${price} altın)` : 'Yeterli altının yok');
      return;
    }
    if (id === 'refresh') {
      if (await game.usePowerup('refresh')) {
        gameRef.current?.refreshHand();
        show('Parçalar yenilendi');
      }
      return;
    }
    setMode((m) => (m === id ? 'none' : id));
  }, [inv.powerups, modal, show]);

  const onTargetResult = useCallback(async (m: 'bomb' | 'single', ok: boolean) => {
    if (ok) {
      await game.usePowerup(m);
      setMode('none');
    } else {
      show(m === 'single' ? 'Boş hücre seçilemez' : 'Burada patlatacak bir şey yok');
    }
  }, [show]);

  const nextLevel = () => {
    setModal('none');
    if (level >= TOTAL_LEVELS) router.back();
    else router.replace({ pathname: '/play', params: { level: String(level + 1) } });
  };

  const progress = Math.min(1, score / cfg.stars[2]);

  return (
    <Screen>
      {toastNode}
      <View style={{ flex: 1, flexDirection: 'row' }}>
      <View style={{ width: 250, justifyContent: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 8 }}>
        <RoundIconButton icon="back" onPress={() => router.back()} testID="back-btn" />
        <View style={{ flex: 1 }}>
          <T style={{ fontSize: 20, fontWeight: '900' }} testID="level-title">Seviye {level}</T>
          <T muted style={{ fontSize: 12, fontWeight: '700' }}>{cfg.difficulty} · Hedef {fmt(cfg.target)}</T>
        </View>
        <RoundIconButton icon="refresh" onPress={onRetry} testID="restart-btn" />
      </View>

      <View style={{ paddingHorizontal: 14, paddingBottom: 10 }}>
        <Panel pad={12}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <View>
              <T muted style={{ fontSize: 11, fontWeight: '800', letterSpacing: 1 }}>SKOR</T>
              <Animated.View style={scorePop}>
                <T style={{ fontSize: 30, fontWeight: '900', lineHeight: 34 }} testID="score">{fmt(score)}</T>
              </Animated.View>
            </View>
            <View style={{ flexDirection: 'row', gap: 2 }}>
              {[1, 2, 3].map((i) => <StarShape key={i} size={26} filled={stars >= i} />)}
            </View>
          </View>
          <View style={{ marginTop: 10 }}>
            <ProgressBar value={progress} height={14} colors={['#FFD25E', '#F0A91C']} />
            {[0, 1].map((i) => (
              <View key={i} style={{ position: 'absolute', top: 0, bottom: 0, left: `${(cfg.stars[i]! / cfg.stars[2]) * 100}%`, width: 3, backgroundColor: p.isDark ? '#0F2138' : '#fff', marginLeft: -1.5 }} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
            <T muted style={{ fontSize: 11, fontWeight: '800' }}>★ {fmt(cfg.stars[0])}</T>
            <T muted style={{ fontSize: 11, fontWeight: '800' }}>★★ {fmt(cfg.stars[1])}</T>
            <T muted style={{ fontSize: 11, fontWeight: '800' }}>★★★ {fmt(cfg.stars[2])}</T>
          </View>
        </Panel>
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 0, marginTop: 4 }}>
        <PowerupButton id="bomb" icon="bomb" count={inv.powerups.bomb} active={mode === 'bomb'} onPress={() => void usePu('bomb')} />
        <PowerupButton id="single" icon="target" count={inv.powerups.single} active={mode === 'single'} onPress={() => void usePu('single')} />
        <PowerupButton id="refresh" icon="refresh" count={inv.powerups.refresh} active={false} onPress={() => void usePu('refresh')} />
      </View>

      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <BlockGame
        ref={gameRef}
        initialBoard={initialBoard}
        seed={cfg.seed}
        getWeights={getWeights}
        cs={cs}
        targetMode={mode}
        disabled={modal !== 'none'}
        onMove={onMove}
        onBonusScore={addScore}
        onTargetResult={onTargetResult}
        onNoMoves={onNoMoves}
      />

      </View>
      </View>

      <Overlay visible={modal === 'complete'} dismissable={false}>
        <View style={{ backgroundColor: p.card, borderRadius: 28, padding: 22, gap: 12, alignItems: 'center', borderBottomWidth: 6, borderColor: p.cardEdge }} testID="level-complete">
          <T style={{ fontSize: 26, fontWeight: '900', color: '#16A36E' }}>Seviye Tamamlandı!</T>
          <AnimatedStars count={stars} />
          <T muted style={{ fontWeight: '700' }}>Skor: <T style={{ fontWeight: '900' }}>{fmt(score)}</T></T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: p.inputBg, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 16 }}>
            <CoinIcon size={26} />
            <T style={{ fontSize: 20, fontWeight: '900' }}>+{totalGold || lastResult?.goldEarned || 0}</T>
          </View>
          <Button3D label={level >= TOTAL_LEVELS ? 'Haritaya Dön' : 'Sonraki Seviye'} variant="coral" size="lg" fullWidth icon="play" onPress={nextLevel} testID="next-level" />
          <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
            {stars < 3 && <Button3D label="Devam Et" variant="sky" style={{ flex: 1 }} onPress={() => { setModal('none'); }} testID="continue-play" />}
            <Button3D label="Harita" variant="sky" style={{ flex: 1 }} onPress={() => router.back()} />
          </View>
        </View>
      </Overlay>

      <Overlay visible={modal === 'fail'} dismissable={false}>
        <View style={{ backgroundColor: p.card, borderRadius: 28, padding: 22, gap: 12, alignItems: 'center', borderBottomWidth: 6, borderColor: p.cardEdge }} testID="level-fail">
          <T style={{ fontSize: 24, fontWeight: '900', color: '#E04636' }}>Hamle Kalmadı</T>
          <T muted style={{ textAlign: 'center' }}>Parçalar tahtaya sığmıyor. Hedefe {fmt(Math.max(0, cfg.target - score))} puan kaldı.</T>
          <Button3D label="Tekrar Dene" variant="coral" size="lg" fullWidth icon="refresh" onPress={onRetry} testID="retry-btn" />
          <Button3D label="Haritaya Dön" variant="sky" fullWidth onPress={() => router.back()} />
        </View>
      </Overlay>
    </Screen>
  );
}
