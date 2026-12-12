import React from 'react';
import { View } from 'react-native';
import { getItem, type EquippedMap } from '../../data/catalog';
import { CharacterSvg } from './Character';

/** Tek bir itemin, karakter üzerinde nasıl durduğunu gösteren küçük önizleme. */
export function ItemThumb({ itemId, size = 84 }: { itemId: string; size?: number }) {
  const it = getItem(itemId);
  const eq: EquippedMap = { head: null, armor: null, weapon: null, aura: null };
  eq[it.slot] = itemId;
  // Başlık: kafaya, silah: eline odaklanmak için hafif yakınlaştır.
  const scale = it.slot === 'head' ? 1.45 : it.slot === 'weapon' ? 1.2 : it.slot === 'armor' ? 1.4 : 1.05;
  const ty = it.slot === 'head' ? size * 0.34 : it.slot === 'weapon' ? size * 0.05 : it.slot === 'armor' ? -size * 0.14 : 0;
  return (
    <View style={{ width: size * 0.75, height: size, overflow: 'hidden', alignItems: 'center' }}>
      <View style={{ transform: [{ translateY: ty }, { scale }] }}>
        <CharacterSvg equipped={eq} size={size} tint="#7A8CA1" />
      </View>
    </View>
  );
}
