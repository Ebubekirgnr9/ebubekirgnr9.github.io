import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'react-native';
import { art } from '../../art';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Pedestal } from '../../components/character/Character';
import { PhotoCharacter } from '../../components/character/PhotoCharacter';
import { PHOTO_CHARS } from '../../components/character/photoChars';
import { ItemThumb } from '../../components/character/ItemThumb';
import { CoinIcon, GemIcon, Icon, TrophyIcon } from '../../components/ui/Icon';
import { CurrencyPill, ProgressBar, RoundIconButton, useToast } from '../../components/ui/Primitives';
import {
  ITEMS, RARITY_COLOR, RARITY_LABEL, SLOTS, computeStats, levelFromXp, xpForLevel, type EquippedMap, type ItemDef, type Slot,
} from '../../data/catalog';
import { useInventory, useProfile } from '../../hooks/useServices';
import { inventory } from '../../services';
import { BoxesTab } from './BoxesTab';
import { SkillsTab } from './SkillsTab';

export type StoreTab = 'costume' | 'extra' | 'skills' | 'boxes';

const TABS: Array<{ key: StoreTab; label: string }> = [
  { key: 'costume', label: 'Kostüm' },
  { key: 'extra', label: 'Ekstra Parça' },
  { key: 'skills', label: 'Yetenek' },
  { key: 'boxes', label: 'Kutular' },
];
const SLOTS_OF: Record<'costume' | 'extra', Slot[]> = { costume: ['armor'], extra: ['head', 'weapon', 'aura'] };

function bonusText(it: ItemDef): string {
  const parts: string[] = [];
  if (it.bonuses.attackPct) parts.push(`+%${it.bonuses.attackPct} Saldırı`);
  if (it.bonuses.maxHp) parts.push(`+${it.bonuses.maxHp} Can`);
  if (it.bonuses.scorePct) parts.push(`+%${it.bonuses.scorePct} Skor`);
  return parts.join(' · ');
}

export function StoreScreen({ initial, onBack }: { initial: StoreTab; onBack: () => void }) {
  const inv = useInventory();
  const profile = useProfile();
  const [tab, setTab] = useState<StoreTab>(initial);
  const [series, setSeries] = useState<'all' | 'classic' | 'hero' | 'anime'>('all');
  const [preview, setPreview] = useState<Record<Slot, string | null>>({ head: null, armor: null, weapon: null, aura: null });
  const { toastNode, show } = useToast();
  const lvl = levelFromXp(profile.xp);

  const shown: EquippedMap = useMemo(() => {
    const m = { ...inv.equipped };
    for (const s of SLOTS) if (preview[s]) m[s] = preview[s];
    return m;
  }, [inv.equipped, preview]);
  const previewing = SLOTS.some((s) => preview[s] && preview[s] !== inv.equipped[s]);
  const power = computeStats(shown, inv.skillLevels).power;

  const act = async (it: ItemDef) => {
    const owned = inv.ownedItems.includes(it.id);
    if (!owned) {
      const r = await inventory.buyItem(it.id);
      if (!r.ok) return show(r.reason ?? 'Satın alınamadı');
      await inventory.equip(it.id);
      setPreview((pv) => ({ ...pv, [it.slot]: null }));
      return show(`${it.name} satın alındı ve kuşanıldı`);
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

  const items = tab === 'costume' || tab === 'extra'
    ? ITEMS.filter((i) => SLOTS_OF[tab].includes(i.slot) && (series === 'all' || (series === 'classic' ? !i.series : i.series === series)))
    : [];

  return (
    <View style={{ flex: 1 }}>
      {art('lobby_bg') ? <Image source={art('lobby_bg')!} resizeMode="cover" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} /> : <LinearGradient colors={['#3FB6C4', '#4A8FD9', '#6A5FD0']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />}
      {toastNode}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingTop: 6 }}>
        <RoundIconButton icon="gear" onPress={() => router.navigate('/settings')} testID="store-settings" />
        <RoundIconButton icon="back" onPress={onBack} testID="back-btn" />
        <Text style={{ fontSize: 26, fontWeight: '900', color: '#F5B731', lineHeight: 26, marginLeft: 6, textShadowColor: '#5A3200', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 3 }}>
          CHINA{'\n'}STORE
        </Text>
        <View style={{ flex: 1 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(220,236,252,0.85)', borderRadius: 22, padding: 4, paddingRight: 12 }}>
          <CurrencyPill kind="gold" value={profile.gold} />
          <CurrencyPill kind="gems" value={profile.gems} />
          <View style={{ width: 1.5, height: 28, backgroundColor: '#9CB8D4' }} />
          <View style={{ backgroundColor: '#3D8BD9', borderRadius: 10, paddingHorizontal: 7, paddingVertical: 3, borderBottomWidth: 3, borderColor: '#1B63BD' }}>
            <Text style={{ color: '#fff', fontWeight: '900', fontSize: 12 }}>Lv. {lvl}</Text>
          </View>
          <View style={{ width: 90, gap: 3 }}>
            <Text style={{ color: '#0F2138', fontWeight: '900', fontSize: 13 }} numberOfLines={1}>{profile.name}</Text>
            <ProgressBar value={(profile.xp - xpForLevel(lvl)) / (xpForLevel(lvl + 1) - xpForLevel(lvl))} height={7} />
          </View>
        </View>
      </View>

      <View style={{ flex: 1, flexDirection: 'row', gap: 20, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 }}>
        {/* Önizleme */}
        <View style={{ width: 250 }}>
          <View style={{ flex: 1, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.22)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.45)', alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' }}>
            <LinearGradient colors={['rgba(255,255,255,0.45)', 'rgba(255,255,255,0)']} style={{ position: 'absolute', top: 0, left: 50, right: 50, height: '75%' }} />
            {previewing && (
              <View style={{ position: 'absolute', top: 10, left: 10, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.88)', borderRadius: 12, paddingHorizontal: 9, paddingVertical: 3 }}>
                <Icon name="target" size={14} color="#0F2138" />
                <Text style={{ color: '#0F2138', fontWeight: '900', fontSize: 11.5 }}>ÖNİZLEME</Text>
              </View>
            )}
            <View style={{ position: 'absolute', bottom: 30 }}><Pedestal width={160} /></View>
            <View style={{ marginBottom: 46 }} testID="character-stage"><PhotoCharacter charId={inv.character} equipped={shown} size={172} /></View>
            <View style={{ position: 'absolute', top: 8, right: 8, gap: 5 }}>
              {PHOTO_CHARS.map((c) => {
                const on = (inv.character ?? 'mascot') === c.id;
                const src = art(c.art);
                const w = 84;
                const h = w / c.ar;
                return (
                  <Pressable key={c.id} testID={`char-${c.id}`} onPress={() => inventory.setCharacter(c.id)} style={{ width: 36, height: 36, borderRadius: 18, overflow: 'hidden', borderWidth: 3, borderColor: on ? '#F5B731' : 'rgba(255,255,255,0.7)', backgroundColor: '#DDE7F5' }}>
                    {src && <Image source={src} resizeMode="stretch" style={{ position: 'absolute', width: w, height: h, left: 15 - c.head[0] * w, top: 15 - c.head[1] * h }} />}
                  </Pressable>
                );
              })}
            </View>
            <View style={{ position: 'absolute', bottom: 6, left: 10, right: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4, borderBottomWidth: 3, borderColor: '#9CC3E4' }}>
              <View>
                <Text style={{ color: '#0F2138', fontWeight: '900', fontSize: 13 }}>BEN</Text>
                <Text style={{ color: '#5B6B7F', fontWeight: '700', fontSize: 10.5 }}>Güç {power}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <TrophyIcon size={16} />
                <Text style={{ color: '#0F2138', fontWeight: '900', fontSize: 16 }}>{profile.trophies.toLocaleString('tr-TR')}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Mağaza paneli */}
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {TABS.map((t) => {
              const on = tab === t.key;
              return (
                <Pressable key={t.key} testID={`store-tab-${t.key}`} style={{ flex: 1 }} onPress={() => setTab(t.key)}>
                  <View style={{ paddingVertical: 9, alignItems: 'center', borderTopLeftRadius: 16, borderTopRightRadius: 16, backgroundColor: on ? '#FFB92E' : 'rgba(235,245,255,0.85)', borderBottomWidth: on ? 0 : 2, borderColor: '#C4DBEE' }}>
                    <Text style={{ fontWeight: '900', fontSize: 14, color: on ? '#5A3200' : '#0F2138' }}>{t.label}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
          <View style={{ flex: 1, backgroundColor: 'rgba(235,245,255,0.78)', borderBottomLeftRadius: 20, borderBottomRightRadius: 20, overflow: 'hidden' }}>
            <ScrollView key={tab} contentContainerStyle={{ padding: 12 }} showsVerticalScrollIndicator={false}>
              {(tab === 'costume' || tab === 'extra') && (
                <View style={{ flexDirection: 'row', gap: 6, marginBottom: 10 }}>
                  {([['all', 'Tümü'], ['classic', 'Klasik'], ['hero', 'Kahraman Serisi'], ['anime', 'Anime Serisi']] as const).map(([k, label]) => (
                    <Pressable key={k} testID={`series-${k}`} onPress={() => setSeries(k)} style={{ paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12, backgroundColor: series === k ? '#0F2138' : '#fff', borderWidth: 1.5, borderColor: '#B9D3EA' }}>
                      <Text style={{ fontWeight: '900', fontSize: 12, color: series === k ? '#fff' : '#0F2138' }}>{label}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
              {(tab === 'costume' || tab === 'extra') && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  {items.map((it) => {
                    const rc = RARITY_COLOR[it.rarity];
                    const owned = inv.ownedItems.includes(it.id);
                    const equipped = inv.equipped[it.slot] === it.id;
                    const isPreview = preview[it.slot] === it.id;
                    return (
                      <View key={it.id} style={{ width: '31.5%', borderRadius: 18, overflow: 'hidden', borderWidth: 3, borderColor: equipped ? '#16A36E' : isPreview ? '#FFD25E' : rc.dark, backgroundColor: rc.main }}>
                        <Pressable testID={`item-${it.id}`} onPress={() => setPreview((pv) => ({ ...pv, [it.slot]: pv[it.slot] === it.id ? null : it.id }))} style={{ alignItems: 'center', paddingTop: 6 }}>
                          <Text style={{ color: '#fff', fontWeight: '900', fontSize: 13, textShadowColor: 'rgba(0,0,0,0.35)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 }} numberOfLines={1}>{it.name}</Text>
                          <View style={{ height: 74, alignItems: 'center', justifyContent: 'center' }}>
                            <ItemThumb itemId={it.id} size={72} />
                          </View>
                          <View style={{ backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 1, borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)' }}>
                            <Text style={{ color: '#fff', fontSize: 10.5, fontWeight: '900' }}>{RARITY_LABEL[it.rarity]}</Text>
                          </View>
                          <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 10.5, fontWeight: '700', marginTop: 2 }} numberOfLines={1}>{bonusText(it)}</Text>
                        </Pressable>
                        <View style={{ padding: 6 }}>
                          {owned ? (
                            <Pressable testID={`act-${it.id}`} onPress={() => void act(it)} style={{ height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: equipped ? '#E3EFFA' : '#16A36E', borderBottomWidth: 3, borderColor: equipped ? '#A9C6DF' : '#0A6B48' }}>
                              <Text style={{ fontWeight: '900', fontSize: 14, color: equipped ? '#0F2138' : '#fff' }}>{equipped ? 'Çıkar' : 'Kuşan'}</Text>
                            </Pressable>
                          ) : (
                            <Pressable testID={`buy-${it.id}`} onPress={() => void act(it)} style={{ height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6, backgroundColor: '#FFB92E', borderBottomWidth: 3, borderColor: '#B56B05' }}>
                              {it.price.currency === 'gold' ? <CoinIcon size={18} /> : <GemIcon size={18} />}
                              <Text style={{ fontWeight: '900', fontSize: 16, color: '#5A3200' }}>{it.price.amount.toLocaleString('tr-TR')}</Text>
                            </Pressable>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
              {tab === 'skills' && <SkillsTab />}
              {tab === 'boxes' && <BoxesTab />}
            </ScrollView>
          </View>
        </View>
      </View>
    </View>
  );
}
