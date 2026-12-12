import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Text, View } from 'react-native';
import { Character, Pedestal } from '../../components/character/Character';
import { Icon, TrophyIcon } from '../../components/ui/Icon';
import { SKILLS, computeStats, getSkill, levelFromXp, type EquippedMap, type SkillId } from '../../data/catalog';
import { useInventory, useProfile } from '../../hooks/useServices';

export function SkillDot({ id, size = 30 }: { id: SkillId; size?: number }) {
  const s = getSkill(id);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: s.color, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderColor: 'rgba(0,0,0,0.25)' }}>
      <Icon name={s.icon as never} size={size * 0.56} color="#fff" />
    </View>
  );
}

/** 3D kaide üstünde nefes alan karakter + seviye / güç / kupa bilgisi. */
export function CharacterStage({ equippedOverride, previewLabel, compact }: { equippedOverride?: EquippedMap; previewLabel?: string; compact?: boolean }) {
  const inv = useInventory();
  const profile = useProfile();
  const eq = equippedOverride ?? inv.equipped;
  const stats = computeStats(eq, inv.skillLevels);
  const size = compact ? 150 : 188;
  return (
    <View style={{ borderRadius: 26, overflow: 'hidden', borderBottomWidth: 6, borderColor: '#07111F', boxShadow: '0 12px 22px rgba(8,20,38,0.3)' }}>
      <LinearGradient colors={['#2F5384', '#142B47']} style={{ alignItems: 'center', paddingTop: 14, paddingBottom: 12 }}>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 120, backgroundColor: 'rgba(255,255,255,0.06)' }} />
        <View style={{ flexDirection: 'row', gap: 8, alignSelf: 'stretch', paddingHorizontal: 14, justifyContent: 'space-between' }}>
          <Chip icon={<TrophyIcon size={16} />} text={`${profile.trophies}`} />
          <Chip text={`Seviye ${levelFromXp(profile.xp)}`} />
          <Chip text={`Güç ${stats.power}`} accent />
        </View>
        <View style={{ height: size + 10, marginTop: 2, alignItems: 'center', justifyContent: 'flex-end' }}>
          <View style={{ position: 'absolute', bottom: -8 }}>
            <Pedestal width={size * 1.15} />
          </View>
          <View style={{ marginBottom: 14 }} testID="character-stage">
            <Character equipped={eq} size={size} tint={profile.avatarColor} />
          </View>
        </View>
        {previewLabel && (
          <View style={{ position: 'absolute', top: 52, right: 14, backgroundColor: '#F5B731', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 }}>
            <Text style={{ fontWeight: '900', fontSize: 11, color: '#3A2704' }}>{previewLabel}</Text>
          </View>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
          <Text style={{ color: '#9DB7D5', fontSize: 11, fontWeight: '800', letterSpacing: 1 }}>YETENEKLER</Text>
          {inv.equippedSkills.length === 0 && <Text style={{ color: '#6F8BAA', fontSize: 12, fontWeight: '700' }}>Yok</Text>}
          {inv.equippedSkills.map((id) => (
            <SkillDot key={id} id={id} size={28} />
          ))}
        </View>
      </LinearGradient>
    </View>
  );
}

function Chip({ text, icon, accent }: { text: string; icon?: React.ReactNode; accent?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: accent ? '#F5B731' : 'rgba(255,255,255,0.14)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 }}>
      {icon}
      <Text style={{ color: accent ? '#3A2704' : '#fff', fontWeight: '900', fontSize: 12.5 }}>{text}</Text>
    </View>
  );
}

export { SKILLS };
