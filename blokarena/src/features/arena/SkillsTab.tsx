import React from 'react';
import { Text, View } from 'react-native';
import { Button3D } from '../../components/ui/Button3D';
import { Icon } from '../../components/ui/Icon';
import { Panel, T, useToast } from '../../components/ui/Primitives';
import { MAX_SKILL_SLOTS, SKILLS, skillCooldown, upgradeCost, type SkillDef } from '../../data/catalog';
import { haptic } from '../../hooks/haptics';
import { useInventory, useProfile } from '../../hooks/useServices';
import { inventory } from '../../services';
import { useTheme } from '../../theme/ThemeProvider';
import { SkillDot } from './CharacterStage';

export function SkillsTab() {
  const p = useTheme();
  const inv = useInventory();
  const profile = useProfile();
  const { toastNode, show } = useToast();

  const toggleEquip = async (s: SkillDef) => {
    const has = inv.equippedSkills.includes(s.id);
    if (has) {
      await inventory.setEquippedSkills(inv.equippedSkills.filter((x) => x !== s.id));
    } else {
      if (inv.equippedSkills.length >= MAX_SKILL_SLOTS) return show(`En fazla ${MAX_SKILL_SLOTS} yetenek kuşanabilirsin`);
      await inventory.setEquippedSkills([...inv.equippedSkills, s.id]);
    }
    haptic('select');
  };

  return (
    <View style={{ gap: 14 }}>
      {toastNode}
      <Panel>
        <T style={{ fontWeight: '900', fontSize: 16 }}>Savaş Yuvaları</T>
        <T muted style={{ fontSize: 12.5, marginBottom: 10 }}>Maçta kullanacağın en fazla {MAX_SKILL_SLOTS} yetenek</T>
        <View style={{ flexDirection: 'row', gap: 12, justifyContent: 'center' }}>
          {Array.from({ length: MAX_SKILL_SLOTS }, (_, i) => {
            const id = inv.equippedSkills[i];
            return (
              <View key={i} testID={`slot-${i}`} style={{ width: 84, height: 84, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: p.inputBg, borderWidth: 2.5, borderStyle: id ? 'solid' : 'dashed', borderColor: id ? '#F5B731' : p.border, gap: 4 }}>
                {id ? (
                  <>
                    <SkillDot id={id} size={40} />
                    <T style={{ fontSize: 10.5, fontWeight: '800' }}>{SKILLS.find((s) => s.id === id)!.name}</T>
                  </>
                ) : (
                  <Icon name="plus" size={26} color={p.textMuted} />
                )}
              </View>
            );
          })}
        </View>
      </Panel>

      {SKILLS.map((s) => {
        const lvl = inv.skillLevels[s.id] ?? 0;
        const unlocked = lvl > 0;
        const cards = inv.skillCards[s.id] ?? 0;
        const equipped = inv.equippedSkills.includes(s.id);
        const cost = upgradeCost(lvl);
        const maxed = lvl >= s.maxLevel;
        return (
          <Panel key={s.id} style={{ opacity: unlocked ? 1 : 0.92 }}>
            <View testID={`skill-${s.id}`} style={{ flexDirection: 'row', gap: 12 }}>
              <View>
                <SkillDot id={s.id} size={54} />
                {!unlocked && (
                  <View style={{ position: 'absolute', left: 0, top: 0, width: 54, height: 54, borderRadius: 27, backgroundColor: 'rgba(15,33,56,0.55)', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="lock" size={22} color="#fff" />
                  </View>
                )}
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <T style={{ fontWeight: '900', fontSize: 16 }}>{s.name}</T>
                  <View style={{ flexDirection: 'row', gap: 3 }}>
                    {Array.from({ length: s.maxLevel }, (_, i) => (
                      <View key={i} style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: i < lvl ? s.color : p.border }} />
                    ))}
                  </View>
                </View>
                <T muted style={{ fontSize: 12.5, fontWeight: '600', lineHeight: 17 }}>{s.describe(Math.max(1, lvl))}</T>
                <T muted style={{ fontSize: 11.5, fontWeight: '800' }}>
                  Bekleme {skillCooldown(s.id, Math.max(1, lvl))} sn · Seviye {lvl}/{s.maxLevel} · {cards} kart
                </T>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              {!unlocked ? (
                <Button3D
                  label={cards > 0 ? 'Kartla Aç' : `Aç · ${s.unlockGold} altın`}
                  size="sm"
                  variant="gold"
                  style={{ flex: 1 }}
                  testID={`unlock-${s.id}`}
                  onPress={async () => {
                    const r = await inventory.unlockSkill(s.id);
                    show(r.ok ? `${s.name} açıldı!` : r.reason ?? 'Açılamadı');
                  }}
                />
              ) : (
                <>
                  <Button3D
                    label={maxed ? 'Maks. Seviye' : `Yükselt · ${cost.cards} kart + ${cost.gold}`}
                    size="sm"
                    variant={maxed ? 'slate' : 'emerald'}
                    disabled={maxed}
                    style={{ flex: 1.5 }}
                    testID={`upgrade-${s.id}`}
                    onPress={async () => {
                      const r = await inventory.upgradeSkill(s.id);
                      show(r.ok ? `${s.name} seviye atladı!` : r.reason ?? 'Yükseltilemedi');
                      if (r.ok) haptic('success');
                    }}
                  />
                  <Button3D label={equipped ? 'Çıkar' : 'Kuşan'} size="sm" variant={equipped ? 'sky' : 'navy'} style={{ flex: 1 }} testID={`equip-${s.id}`} onPress={() => void toggleEquip(s)} />
                </>
              )}
            </View>
          </Panel>
        );
      })}
      <Text style={{ color: p.textMuted, textAlign: 'center', fontSize: 12, fontWeight: '700' }}>Altın bakiyen: {profile.gold.toLocaleString('tr-TR')}</Text>
    </View>
  );
}
