import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { ItemThumb } from '../../components/character/ItemThumb';
import { Button3D } from '../../components/ui/Button3D';
import { CoinIcon, GemIcon } from '../../components/ui/Icon';
import { Panel, Segmented, T, useToast } from '../../components/ui/Primitives';
import { Surface3D } from '../../components/ui/Surface3D';
import {
  ITEMS, RARITY_COLOR, RARITY_LABEL, SLOTS, SLOT_LABEL, computeStats, type EquippedMap, type ItemDef, type Slot,
} from '../../data/catalog';
import { useInventory } from '../../hooks/useServices';
import { inventory } from '../../services';
import { useTheme } from '../../theme/ThemeProvider';
import { CharacterStage } from './CharacterStage';

function bonusText(it: ItemDef): string {
  const parts: string[] = [];
  if (it.bonuses.attackPct) parts.push(`+%${it.bonuses.attackPct} Saldırı`);
  if (it.bonuses.maxHp) parts.push(`+${it.bonuses.maxHp} Can`);
  if (it.bonuses.scorePct) parts.push(`+%${it.bonuses.scorePct} Skor`);
  return parts.join(' · ');
}

export function ItemsTab() {
  const p = useTheme();
  const inv = useInventory();
  const [slot, setSlot] = useState<Slot>('head');
  const [preview, setPreview] = useState<Record<Slot, string | null>>({ head: null, armor: null, weapon: null, aura: null });
  const { toastNode, show } = useToast();

  const shown: EquippedMap = useMemo(() => {
    const m = { ...inv.equipped };
    for (const s of SLOTS) if (preview[s]) m[s] = preview[s];
    return m;
  }, [inv.equipped, preview]);

  const previewing = SLOTS.some((s) => preview[s] && preview[s] !== inv.equipped[s]);
  const stats = computeStats(inv.equipped, inv.skillLevels);
  const items = ITEMS.filter((i) => i.slot === slot);

  const act = async (it: ItemDef) => {
    const owned = inv.ownedItems.includes(it.id);
    if (!owned) {
      const r = await inventory.buyItem(it.id);
      if (!r.ok) return show(r.reason ?? 'Satın alınamadı');
      await inventory.equip(it.id);
      setPreview((pv) => ({ ...pv, [it.slot]: null }));
      show(`${it.name} satın alındı ve kuşanıldı`);
      return;
    }
    if (inv.equipped[it.slot] === it.id) {
      await inventory.unequip(it.slot);
      show(`${it.name} çıkarıldı`);
    } else {
      await inventory.equip(it.id);
      setPreview((pv) => ({ ...pv, [it.slot]: null }));
      show(`${it.name} kuşanıldı`);
    }
  };

  return (
    <View style={{ gap: 14 }}>
      {toastNode}
      <T style={{ fontWeight: '900', fontSize: 18 }}>Karakter & İtemler</T>
      <CharacterStage equippedOverride={shown} previewLabel={previewing ? 'ÖNİZLEME' : undefined} compact />

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Stat label="Maks. Can" value={`${stats.maxHp}`} bonus={stats.bonuses.maxHp ? `+${stats.bonuses.maxHp}` : undefined} />
        <Stat label="Saldırı" value={`×${stats.attackMult.toFixed(2)}`} bonus={stats.bonuses.attackPct ? `+%${stats.bonuses.attackPct}` : undefined} />
        <Stat label="Skor" value={`×${stats.scoreMult.toFixed(2)}`} bonus={stats.bonuses.scorePct ? `+%${stats.bonuses.scorePct}` : undefined} />
      </View>

      <Segmented testIDPrefix="slot" value={slot} onChange={setSlot} items={SLOTS.map((s) => ({ key: s, label: SLOT_LABEL[s] }))} />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {items.map((it) => {
          const rc = RARITY_COLOR[it.rarity];
          const owned = inv.ownedItems.includes(it.id);
          const equipped = inv.equipped[it.slot] === it.id;
          const isPreview = preview[it.slot] === it.id;
          return (
            <View key={it.id} style={{ width: '47.8%' }}>
              <Surface3D
                testID={`item-${it.id}`}
                colors={p.isDark ? [rc.dark, '#17304F'] : ['#FFFFFF', '#EAF3FB']}
                edge={rc.dark}
                radius={20}
                depth={7}
                onPress={() => setPreview((pv) => ({ ...pv, [it.slot]: pv[it.slot] === it.id ? null : it.id }))}
                faceStyle={{ padding: 10, alignItems: 'center', gap: 4, borderWidth: isPreview || equipped ? 2.5 : 0, borderColor: equipped ? '#16A36E' : '#F5B731', borderRadius: 20 }}
              >
                <View style={{ alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between' }}>
                  <View style={{ backgroundColor: rc.main, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 }}>
                    <Text style={{ color: '#fff', fontSize: 10, fontWeight: '900' }}>{RARITY_LABEL[it.rarity].toUpperCase()}</Text>
                  </View>
                  {equipped && <Text style={{ color: '#16A36E', fontSize: 10.5, fontWeight: '900' }}>KUŞANILDI</Text>}
                </View>
                <View style={{ height: 92, width: 100, alignItems: 'center', justifyContent: 'center', backgroundColor: rc.glow + '40', borderRadius: 14 }}>
                  <ItemThumb itemId={it.id} size={92} />
                </View>
                <T style={{ fontWeight: '900', fontSize: 13.5, textAlign: 'center' }} numberOfLines={1}>{it.name}</T>
                <T muted style={{ fontSize: 11, fontWeight: '700', textAlign: 'center', minHeight: 28 }}>{bonusText(it)}</T>
              </Surface3D>
              <View style={{ marginTop: 4 }}>
                {owned ? (
                  <Button3D label={equipped ? 'Çıkar' : 'Kuşan'} size="sm" variant={equipped ? 'sky' : 'emerald'} fullWidth onPress={() => void act(it)} testID={`act-${it.id}`} />
                ) : (
                  <Button3D
                    label={`${it.price.amount}`}
                    size="sm"
                    variant="gold"
                    fullWidth
                    onPress={() => void act(it)}
                    testID={`buy-${it.id}`}
                    icon={undefined}
                  />
                )}
                {!owned && (
                  <View style={{ position: 'absolute', left: 14, top: 9, pointerEvents: 'none' }}>
                    {it.price.currency === 'gold' ? <CoinIcon size={18} /> : <GemIcon size={18} />}
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function Stat({ label, value, bonus }: { label: string; value: string; bonus?: string }) {
  return (
    <Panel pad={8} style={{ flex: 1, alignItems: 'center' }}>
      <T muted style={{ fontSize: 10.5, fontWeight: '800' }}>{label}</T>
      <T style={{ fontSize: 18, fontWeight: '900' }}>{value}</T>
      <T style={{ fontSize: 11, fontWeight: '800', color: '#16A36E', minHeight: 14 }}>{bonus ?? ' '}</T>
    </Panel>
  );
}
