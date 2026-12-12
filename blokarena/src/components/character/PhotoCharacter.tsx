import React, { useEffect } from 'react';
import { Image } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { G } from 'react-native-svg';
import { art } from '../../art';
import type { EquippedMap } from '../../data/catalog';
import { useInventory } from '../../hooks/useServices';
import { Aura, Character, pal, vis } from './Character';
import { getPhotoChar } from './photoChars';

/**
 * Karakterin tam boy görselini seçer. Üstüne hiçbir şey yapıştırılmaz.
 * Sırayla aranır (assets/art/looks/ altında):
 *   <karakter>/<kafa>+<kostüm>+<silah>   (tam kombinasyon)
 *   <karakter>/<kostüm>                  (kostüm giymiş tam boy karakter)
 * Bulunamazsa karakterin kendi (çıplak) görseli kullanılır.
 */
export function lookFor(charId: string, equipped: EquippedMap) {
  const { head, armor, weapon } = equipped;
  const tries: string[] = [];
  if (head && armor && weapon) tries.push(`looks/${charId}/${head}+${armor}+${weapon}`);
  if (armor) tries.push(`looks/${charId}/${armor}`);
  for (const k of tries) {
    const src = art(k);
    if (src) return src;
  }
  return null;
}

export function PhotoCharacter({ charId, equipped, size = 160, flip = false, idle = true }: { charId?: string; equipped: EquippedMap; size?: number; flip?: boolean; idle?: boolean }) {
  const c = getPhotoChar(charId);
  const base = art(c.art);
  const breathe = useSharedValue(0);
  useEffect(() => {
    if (!idle) return;
    breathe.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(breathe);
  }, [idle, breathe]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: -breathe.value * 2.5 }, { scaleY: 1 + breathe.value * 0.02 }] }));

  if (!base) return <Character equipped={equipped} size={size} flip={flip} idle={idle} />;

  const W = (size * 120) / 160;
  const H = size;
  const look = lookFor(c.id, equipped);
  let ph = H;
  let pw = ph * c.ar;
  if (pw > W) { pw = W; ph = pw / c.ar; }
  const aura = vis(equipped, 'aura');
  const auraImg = equipped.aura ? art(`items/${equipped.aura}`) : null;

  return (
    <Animated.View style={[{ width: W, height: H }, a, flip ? { transform: [{ scaleX: -1 }] } : null]}>
      {/* aura: karakterin arkasında parlayan efekt */}
      {auraImg ? (
        <Image source={auraImg} resizeMode="contain" style={{ position: 'absolute', left: -W * 0.12, top: H * 0.5 - W * 0.62, width: W * 1.24, height: W * 1.24 }} />
      ) : aura ? (
        <Svg width={W} height={H} viewBox="0 0 120 160" style={{ position: 'absolute', left: 0, top: 0 }}>
          <G><Aura kind={aura} pal={pal(equipped, 'aura')} /></G>
        </Svg>
      ) : null}
      {look ? (
        <Image source={look} resizeMode="contain" style={{ position: 'absolute', left: 0, top: 0, width: W, height: H }} />
      ) : (
        <Image source={base} resizeMode="contain" style={{ position: 'absolute', left: (W - pw) / 2, top: H - ph, width: pw, height: ph }} />
      )}
    </Animated.View>
  );
}

/** Oyuncunun seçtiği karakter ve kuşandığı eşyalarla. */
export function MyCharacter({ equipped, size, flip, idle }: { equipped?: EquippedMap; size?: number; flip?: boolean; idle?: boolean }) {
  const inv = useInventory();
  return <PhotoCharacter charId={inv.character} equipped={equipped ?? inv.equipped} size={size} flip={flip} idle={idle} />;
}
