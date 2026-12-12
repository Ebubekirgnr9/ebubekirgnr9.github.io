import React, { useEffect } from 'react';
import { Image, View } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { G, Path } from 'react-native-svg';
import { art } from '../../art';
import { type EquippedMap } from '../../data/catalog';
import { useInventory } from '../../hooks/useServices';
import { Aura, Character, Headgear, Weapon, pal, vis } from './Character';
import { getPhotoChar } from './photoChars';

const CAPES = ['cape', 'hero', 'suitcape', 'coat'];

/** Görselli karakter + üzerine giyilen eşyalar (kafa, kostüm, silah, aura). */
export function PhotoCharacter({ charId, equipped, size = 160, flip = false, idle = true }: { charId?: string; equipped: EquippedMap; size?: number; flip?: boolean; idle?: boolean }) {
  const c = getPhotoChar(charId);
  const src = art(c.art);
  const breathe = useSharedValue(0);
  useEffect(() => {
    if (!idle) return;
    breathe.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(breathe);
  }, [idle, breathe]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: -breathe.value * 2.5 }, { scaleY: 1 + breathe.value * 0.02 }] }));

  if (!src) return <Character equipped={equipped} size={size} flip={flip} idle={idle} />;

  const W = (size * 120) / 160;
  const H = size;
  let ph = H;
  let pw = ph * c.ar;
  if (pw > W) { pw = W; ph = pw / c.ar; }
  const left = (W - pw) / 2;
  const top = H - ph;

  const head = vis(equipped, 'head');
  const armor = vis(equipped, 'armor');
  const weapon = vis(equipped, 'weapon');
  const aura = vis(equipped, 'aura');
  // Başlangıç kıyafeti = karakterin kendi kıyafeti (üstüne çizim yapma).
  const showTorso = !!armor && equipped.armor !== 'armor_tunic';
  const armPal = pal(equipped, 'armor');
  const imgOf = (slot: 'head' | 'armor' | 'weapon' | 'aura') => (equipped[slot] ? art(`items/${equipped[slot]}`) : null);
  const headImg = imgOf('head');
  const armorImg = imgOf('armor');
  const weaponImg = imgOf('weapon');
  const auraImg = imgOf('aura');

  const hx = left + c.head[0] * pw;
  const hy = top + c.head[1] * ph - c.head[2] * pw * 0.2;
  const s = (c.head[2] * pw * 0.82) / 44;
  const wx = left + c.hand[0] * pw;
  const wy = top + c.hand[1] * ph;
  const sw = s * 0.9;
  const tx = left + c.torso[0] * pw;
  const ty = top + c.torso[1] * ph;
  const tw = c.torso[2] * pw;
  const th = c.torso[3] * ph;
  const k = tw / 40;
  const hd = c.head[2] * pw * 0.95;

  return (
    <Animated.View style={[{ width: W, height: H }, a, flip ? { transform: [{ scaleX: -1 }] } : null]}>
      {/* arka katman: aura + pelerin */}
      <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', left: 0, top: 0 }}>
        <G transform={`scale(${W / 120} ${H / 160})`}>
          {!auraImg && <Aura kind={aura} pal={pal(equipped, 'aura')} />}
        </G>
        {showTorso && armor && CAPES.includes(armor) && (
          <G transform={`translate(${tx} ${ty}) scale(${k * 1.05}) translate(-40 -66)`}>
            <Path d="M42 70c-14 18-16 48-12 76l30-8 30 8c4-28 2-58-12-76z" fill={armor === 'hero' ? '#2F7BD0' : armor === 'suitcape' || armor === 'coat' ? armPal[1] : '#B3321F'} stroke={armor === 'hero' ? '#1B5499' : armor === 'suitcape' || armor === 'coat' ? armPal[2] : '#7D2113'} strokeWidth="1.4" />
          </G>
        )}
      </Svg>
      {auraImg && <Image source={auraImg} resizeMode="contain" style={{ position: 'absolute', left: W / 2 - W * 0.62, top: top + ph * 0.5 - W * 0.62, width: W * 1.24, height: W * 1.24 }} />}
      <Image source={src} resizeMode="contain" style={{ position: 'absolute', left, top, width: pw, height: ph }} />
      {showTorso && armorImg && <Image source={armorImg} resizeMode="contain" style={{ position: 'absolute', left: tx + tw / 2 - tw * 0.72, top: ty + th / 2 - tw * 0.72, width: tw * 1.44, height: tw * 1.44 }} />}
      {/* ön katman: kostüm, kafa, silah */}
      <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
                {head && !headImg && (
          <G transform={`translate(${hx} ${hy}) scale(${s}) translate(-60 -46)`}>
            <Headgear kind={head} pal={pal(equipped, 'head')} />
          </G>
        )}
        {weapon && !weaponImg && (
          <G transform={`translate(${wx} ${wy}) scale(${sw}) translate(-88 -100)`}>
            <Weapon kind={weapon} pal={pal(equipped, 'weapon')} />
          </G>
        )}
      </Svg>
      {headImg && <Image source={headImg} resizeMode="contain" style={{ position: 'absolute', left: hx - hd * 0.5, top: hy - hd * 0.68, width: hd, height: hd }} />}
      {weaponImg && <Image source={weaponImg} resizeMode="contain" style={{ position: 'absolute', left: wx - ph * 0.22, top: wy - ph * 0.28, width: ph * 0.44, height: ph * 0.44 }} />}
    </Animated.View>
  );
}

/** Oyuncunun seçtiği karakter ve kuşandığı eşyalarla. */
export function MyCharacter({ equipped, size, flip, idle }: { equipped?: EquippedMap; size?: number; flip?: boolean; idle?: boolean }) {
  const inv = useInventory();
  return <PhotoCharacter charId={inv.character} equipped={equipped ?? inv.equipped} size={size} flip={flip} idle={idle} />;
}

