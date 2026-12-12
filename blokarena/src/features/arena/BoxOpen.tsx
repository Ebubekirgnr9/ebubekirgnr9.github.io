import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import { BOXES, RARITY_COLOR, RARITY_LABEL, getItem, getSkill, type BoxTier, type Rarity } from '../../data/catalog';
import { Button3D } from '../../components/ui/Button3D';
import { PortalNode } from '../../components/ui/Portal';
import { CoinIcon, Icon } from '../../components/ui/Icon';
import { ItemThumb } from '../../components/character/ItemThumb';
import { haptic } from '../../hooks/haptics';
import { inventory, type BoxReward } from '../../services';
import { useTheme } from '../../theme/ThemeProvider';
import { Chest } from './Chest';
import Svg, { Circle as SvgCircle, Defs as SvgDefs, Path as SvgPath, RadialGradient, Stop as SvgStop } from 'react-native-svg';

function Rays({ color }: { color: string }) {
  return (
    <Svg width={320} height={320} viewBox="0 0 320 320">
      <SvgDefs>
        <RadialGradient id="rayG" cx="50%" cy="50%" r="50%">
          <SvgStop offset="0" stopColor={color} stopOpacity="0.95" />
          <SvgStop offset="0.55" stopColor={color} stopOpacity="0.35" />
          <SvgStop offset="1" stopColor={color} stopOpacity="0" />
        </RadialGradient>
      </SvgDefs>
      <SvgCircle cx="160" cy="160" r="160" fill="url(#rayG)" />
      {Array.from({ length: 12 }, (_, i) => {
        const a1 = (i * 30 - 6) * (Math.PI / 180);
        const a2 = (i * 30 + 6) * (Math.PI / 180);
        return <SvgPath key={i} d={`M160 160 L${160 + Math.cos(a1) * 160} ${160 + Math.sin(a1) * 160} L${160 + Math.cos(a2) * 160} ${160 + Math.sin(a2) * 160} Z`} fill={color} opacity={0.38} />;
      })}
    </Svg>
  );
}

type Stage = 'ready' | 'grow' | 'shake' | 'burst' | 'cards';

function rewardRarity(r: BoxReward): Rarity {
  if (r.kind === 'item') return getItem(r.itemId).rarity;
  if (r.kind === 'skillCard') return 'epic';
  return 'rare';
}

const RANK: Record<Rarity, number> = { common: 0, rare: 1, epic: 2, legendary: 3 };

function RewardCard({ reward, index, revealAt, flipAll }: { reward: BoxReward; index: number; revealAt: number; flipAll: boolean }) {
  const p = useTheme();
  const flip = useSharedValue(0);
  const appear = useSharedValue(0);
  const [flipped, setFlipped] = useState(false);
  const rarity = rewardRarity(reward);
  const rc = RARITY_COLOR[rarity];

  const doFlip = useCallback(() => {
    if (flipped) return;
    setFlipped(true);
    flip.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) });
    haptic(rarity === 'legendary' || rarity === 'epic' ? 'success' : 'medium');
  }, [flip, flipped, rarity]);

  useEffect(() => {
    appear.value = withDelay(index * 130, withSpring(1, { damping: 13 }));
    const t = setTimeout(doFlip, revealAt + index * 650);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (flipAll) doFlip();
  }, [flipAll, doFlip]);

  const container = useAnimatedStyle(() => ({
    opacity: appear.value,
    transform: [{ translateY: interpolate(appear.value, [0, 1], [40, 0]) }, { scale: interpolate(appear.value, [0, 1], [0.6, 1]) }],
  }));
  const front = useAnimatedStyle(() => ({
    transform: [{ perspective: 800 }, { rotateY: `${interpolate(flip.value, [0, 1], [180, 360])}deg` }],
    opacity: flip.value > 0.5 ? 1 : 0,
  }));
  const back = useAnimatedStyle(() => ({
    transform: [{ perspective: 800 }, { rotateY: `${interpolate(flip.value, [0, 1], [0, 180])}deg` }],
    opacity: flip.value > 0.5 ? 0 : 1,
  }));

  return (
    <Animated.View style={[{ width: 140, height: 190 }, container]}>
      <Pressable onPress={doFlip} style={{ flex: 1 }} testID={`reward-card-${index}`}>
        <Animated.View style={[StyleSheet.absoluteFill, back]}>
          <View style={[styles.card, { backgroundColor: '#17304F', borderColor: '#4B6F9B' }]}>
            <Text style={{ fontSize: 44, color: '#8CC2F2', fontWeight: '900' }}>?</Text>
            <Text style={{ color: '#8CC2F2', fontSize: 11, fontWeight: '800', marginTop: 6 }}>DOKUN</Text>
          </View>
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, front]}>
          <View style={[styles.card, { backgroundColor: p.card, borderColor: rc.main, boxShadow: `0 0 24px ${rc.glow}` }]}>
            <Text style={{ color: rc.dark, fontSize: 11, fontWeight: '900', letterSpacing: 1 }}>{RARITY_LABEL[rarity].toUpperCase()}</Text>
            <View style={{ height: 104, alignItems: 'center', justifyContent: 'center' }}>
              {reward.kind === 'gold' && <CoinIcon size={64} />}
              {reward.kind === 'item' && <ItemThumb itemId={reward.itemId} size={104} />}
              {reward.kind === 'skillCard' && (
                <View style={{ width: 70, height: 70, borderRadius: 35, backgroundColor: getSkill(reward.skillId).color, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 4, borderColor: 'rgba(0,0,0,0.25)' }}>
                  <Icon name={getSkill(reward.skillId).icon as never} size={36} color="#fff" />
                </View>
              )}
            </View>
            <Text style={{ color: p.text, fontSize: 13, fontWeight: '800', textAlign: 'center' }} numberOfLines={2}>
              {reward.kind === 'gold' && `+${reward.amount} Altın`}
              {reward.kind === 'item' && getItem(reward.itemId).name}
              {reward.kind === 'skillCard' && `${getSkill(reward.skillId).name} Kartı ×${reward.count}`}
            </Text>
            <Text style={{ color: p.textMuted, fontSize: 10.5, fontWeight: '700', marginTop: 2, textAlign: 'center' }} numberOfLines={2}>
              {reward.kind === 'item' && (reward.duplicate ? `Kopya! +${reward.compensation} altın` : 'Envantere eklendi')}
              {reward.kind === 'skillCard' && (reward.unlocked ? 'Yeni yetenek açıldı!' : 'Envantere eklendi')}
              {reward.kind === 'gold' && 'Bakiyene eklendi'}
            </Text>
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

/** Tam ekran kutu açma deneyimi: büyür → sallanır → ışık patlar → kartlar tek tek çevrilir. */
export function BoxOpenOverlay({ tier, onClose }: { tier: BoxTier; onClose: () => void }) {
  const [stage, setStage] = useState<Stage>('ready');
  const [rewards, setRewards] = useState<BoxReward[]>([]);
  const [flipAll, setFlipAll] = useState(false);
  const busy = useRef(false);
  const def = BOXES[tier];

  const scale = useSharedValue(1);
  const rot = useSharedValue(0);
  const flash = useSharedValue(0);
  const rays = useSharedValue(0);
  const chestFade = useSharedValue(1);

  const start = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    const res = await inventory.openBox(tier);
    if (!res) {
      onClose();
      return;
    }
    setRewards(res);
    setStage('grow');
    haptic('medium');
    scale.value = withTiming(1.4, { duration: 600, easing: Easing.out(Easing.back(1.6)) });
    setTimeout(() => {
      setStage('shake');
      rot.value = withRepeat(withSequence(withTiming(9, { duration: 70 }), withTiming(-9, { duration: 70 })), 10, true);
      haptic('heavy');
    }, 650);
    setTimeout(() => {
      rot.value = withTiming(0, { duration: 60 });
      setStage('burst');
      flash.value = withSequence(withTiming(1, { duration: 140 }), withTiming(0, { duration: 650 }));
      rays.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) });
      scale.value = withSequence(withTiming(1.7, { duration: 120 }), withTiming(1.3, { duration: 200 }));
      haptic('success');
    }, 1400);
    setTimeout(() => {
      chestFade.value = withTiming(0, { duration: 350 });
      setStage('cards');
    }, 2250);
  }, [chestFade, flash, onClose, rays, rot, scale, tier]);

  const best = rewards.reduce<Rarity>((acc, r) => (RANK[rewardRarity(r)] > RANK[acc] ? rewardRarity(r) : acc), 'common');
  const glow = RARITY_COLOR[best].glow;

  const chestStyle = useAnimatedStyle(() => ({
    opacity: chestFade.value,
    transform: [{ scale: scale.value }, { rotate: `${rot.value}deg` }],
  }));
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
  const raysStyle = useAnimatedStyle(() => ({
    opacity: interpolate(rays.value, [0, 0.2, 1], [0, 1, 0.3]),
    transform: [{ scale: interpolate(rays.value, [0, 1], [0.4, 2.2]) }, { rotate: `${rays.value * 60}deg` }],
  }));

  return (
    <PortalNode>
    <View style={[StyleSheet.absoluteFill, { zIndex: 300, backgroundColor: 'rgba(6,14,26,0.94)', alignItems: 'center', justifyContent: 'center' }]} testID="box-overlay">
      {stage !== 'cards' && (
        <Text style={{ color: '#fff', fontSize: 22, fontWeight: '900', position: 'absolute', top: 90 }}>{def.name}</Text>
      )}
      <Animated.View style={[{ position: 'absolute', width: 320, height: 320, pointerEvents: 'none' }, raysStyle]}>
        <Rays color={glow} />
      </Animated.View>
      <Animated.View style={[{ alignItems: 'center' }, chestStyle]}>
        <Chest tier={tier} size={170} open={stage === 'burst' || stage === 'cards'} />
      </Animated.View>

      {stage === 'ready' && (
        <View style={{ position: 'absolute', bottom: 110, gap: 12, alignItems: 'center' }}>
          <Button3D label="Kutuyu Aç" variant="gold" size="lg" icon="star" onPress={start} testID="box-open-btn" />
          <Pressable onPress={onClose} hitSlop={12}>
            <Text style={{ color: '#93A8C0', fontWeight: '700', fontSize: 14 }}>Vazgeç</Text>
          </Pressable>
        </View>
      )}

      {stage === 'cards' && (
        <View style={{ position: 'absolute', top: 70, bottom: 40, left: 0, right: 0, alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: '#fff', fontSize: 22, fontWeight: '900' }}>{def.name} açıldı!</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center', paddingHorizontal: 14 }}>
            {rewards.map((r, i) => (
              <RewardCard key={i} reward={r} index={i} revealAt={500} flipAll={flipAll} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Button3D label="Hepsini Çevir" variant="sky" size="md" onPress={() => setFlipAll(true)} />
            <Button3D label="Topla" variant="emerald" size="md" icon="check" onPress={onClose} testID="box-collect-btn" />
          </View>
        </View>
      )}

      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF', pointerEvents: 'none' }, flashStyle]} />
    </View>
    </PortalNode>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1, borderRadius: 18, borderWidth: 3, alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12,
    paddingHorizontal: 8, backfaceVisibility: 'hidden',
  },
});
