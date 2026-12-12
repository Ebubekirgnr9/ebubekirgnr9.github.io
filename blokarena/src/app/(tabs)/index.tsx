import { router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Character } from '../../components/character/Character';
import { CoinIcon, GemIcon, TrophyIcon, Icon } from '../../components/ui/Icon';
import { InfinityBadge, MiniBoard } from '../../components/ui/Previews';
import { Avatar, CurrencyPill, Overlay, RoundIconButton, T } from '../../components/ui/Primitives';
import { Screen } from '../../components/ui/Screen';
import { StadiumBackground } from '../../components/ui/StadiumBackground';
import { ProgressBar, useToast } from '../../components/ui/Primitives';
import { Surface3D } from '../../components/ui/Surface3D';
import { Button3D } from '../../components/ui/Button3D';
import { levelFromXp, xpForLevel } from '../../data/catalog';
import { useEndless, useInventory, useNotifications, useProfile, useSolo } from '../../hooks/useServices';
import { game } from '../../services';
import { useTheme } from '../../theme/ThemeProvider';
import { starsTotal } from '../../utils/format';

function NotificationSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const p = useTheme();
  const list = useNotifications();
  return (
    <Overlay visible={visible} onClose={onClose}>
      <View style={{ backgroundColor: p.card, borderRadius: 24, padding: 18, gap: 10, borderBottomWidth: 5, borderColor: p.cardEdge }}>
        <T style={{ fontSize: 20, fontWeight: '900' }}>Bildirimler</T>
        {list.map((n) => (
          <View key={n.id} style={{ flexDirection: 'row', gap: 10, padding: 10, borderRadius: 14, backgroundColor: n.read ? 'transparent' : p.isDark ? '#1F4170' : '#E6F2FD' }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, marginTop: 6, backgroundColor: n.read ? 'transparent' : '#E04636' }} />
            <View style={{ flex: 1 }}>
              <T style={{ fontWeight: '800' }}>{n.title}</T>
              <T muted style={{ fontSize: 13 }}>{n.body}</T>
            </View>
          </View>
        ))}
        <Button3D label="Kapat" variant="sky" size="md" onPress={onClose} />
      </View>
    </Overlay>
  );
}


const shadowText = { textShadowColor: 'rgba(0,0,0,0.35)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3 } as const;

function TopBar({ onBell }: { onBell: () => void }) {
  const profile = useProfile();
  const notifs = useNotifications();
  const unread = notifs.filter((n) => !n.read).length;
  const lvl = levelFromXp(profile.xp);
  return (
    <View style={{ paddingHorizontal: 14, paddingTop: 8, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <RoundIconButton icon="gear" onPress={() => router.navigate('/settings')} testID="settings-btn" />
        <RoundIconButton icon="bell" badge={unread || undefined} onPress={onBell} testID="bell-btn" />
        <RoundIconButton icon="users" onPress={() => router.navigate('/arena')} testID="friends-btn" />
        <View style={{ flex: 1 }} />
        <CurrencyPill kind="gold" value={profile.gold} />
        <CurrencyPill kind="gems" value={profile.gems} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'center', backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 22, paddingVertical: 7, paddingLeft: 8, paddingRight: 16, borderBottomWidth: 4, borderColor: '#9CC3E4', boxShadow: '0 8px 16px rgba(8,20,38,0.25)', minWidth: 230 }}>
        <Avatar name={profile.name} color={profile.avatarColor} size={44} />
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: '#0F2138', fontWeight: '900', fontSize: 16 }} numberOfLines={1} testID="player-name">{profile.name}</Text>
            <View style={{ backgroundColor: '#F5B731', borderRadius: 9, paddingHorizontal: 7, paddingVertical: 1 }}>
              <Text style={{ color: '#3A2704', fontWeight: '900', fontSize: 11.5 }}>Lv. {lvl}</Text>
            </View>
          </View>
          <ProgressBar value={(profile.xp - xpForLevel(lvl)) / (xpForLevel(lvl + 1) - xpForLevel(lvl))} height={9} />
        </View>
      </View>
    </View>
  );
}

function ModeCard({
  testID, colors, edge, tag, title, subtitle, cta, ctaColor, onPress, art, extra,
}: {
  testID: string; colors: [string, string]; edge: string; tag: string; title: string; subtitle: string; cta: string; ctaColor: string;
  onPress: () => void; art: React.ReactNode; extra?: React.ReactNode;
}) {
  return (
    <Surface3D testID={testID} colors={colors} edge={edge} radius={26} depth={9} onPress={onPress} hapticKind="medium" faceStyle={{ padding: 12, minHeight: 112, flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ color: '#fff', fontSize: 25, fontWeight: '900', letterSpacing: 0.4, ...shadowText }}>{title}</Text>
        <Text style={{ color: 'rgba(255,255,255,0.92)', fontSize: 13.5, fontWeight: '800' }}>{subtitle}</Text>
        {extra}
        <View style={{ marginTop: 8, alignSelf: 'flex-start', backgroundColor: ctaColor, borderRadius: 14, paddingHorizontal: 22, paddingVertical: 8, borderBottomWidth: 4, borderColor: 'rgba(0,0,0,0.3)' }}>
          <Text style={{ color: ctaColor === '#F5B731' ? '#3A2704' : '#fff', fontWeight: '900', fontSize: 15, letterSpacing: 0.6 }}>{cta}</Text>
        </View>
      </View>
      <View style={{ width: 128, alignItems: 'center', justifyContent: 'center' }}>{art}</View>
      <View style={{ position: 'absolute', top: 10, right: 12, backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 9, paddingHorizontal: 8, paddingVertical: 2 }}>
        <Text style={{ color: '#fff', fontSize: 10.5, fontWeight: '900', letterSpacing: 0.8 }}>{tag}</Text>
      </View>
    </Surface3D>
  );
}

function BottomBtn({ label, colors, edge, onPress, testID, icon }: { label: string; colors: [string, string]; edge: string; onPress: () => void; testID: string; icon: React.ReactNode }) {
  return (
    <View style={{ flex: 1 }}>
      <Surface3D testID={testID} colors={colors} edge={edge} radius={16} depth={5} onPress={onPress} faceStyle={{ paddingVertical: 9, alignItems: 'center', gap: 3 }}>
        {icon}
        <Text style={{ color: '#fff', fontWeight: '900', fontSize: 10.5, letterSpacing: 0.3, ...shadowText }} numberOfLines={1}>{label}</Text>
      </Surface3D>
    </View>
  );
}

export default function HomeScreen() {
  const inv = useInventory();
  const solo = useSolo();
  const endless = useEndless();
  const profile = useProfile();
  const [bell, setBell] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const { toastNode, show } = useToast();

  return (
    <Screen>
      <StadiumBackground />
      <TopBar onBell={() => setBell(true)} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 11, paddingBottom: 16 }} showsVerticalScrollIndicator={false}>
        <View style={{ alignSelf: 'center', backgroundColor: '#0F2138', borderRadius: 16, paddingHorizontal: 22, paddingVertical: 3, borderBottomWidth: 4, borderColor: '#050D18' }}>
          <Text style={{ color: '#fff', fontWeight: '900', fontSize: 15, letterSpacing: 1.4 }}>OYUN MODLARI</Text>
        </View>

        <ModeCard
          testID="mode-arena" colors={['#F0584A', '#B8231A']} edge="#6E120C" tag="ÇEVRİMİÇİ" title="1 VS 1 ARENA" subtitle="Düello Modu" cta="OYNA" ctaColor="#F5B731"
          onPress={() => router.navigate('/arena')}
          extra={<Text style={{ color: '#FFE3DE', fontSize: 11.5, fontWeight: '800' }}>{inv.boxes.bronze + inv.boxes.silver + inv.boxes.legendary} kutu hazır · Hemen oyna</Text>}
          art={
            <View style={{ width: 128, height: 88 }}>
              <View style={{ position: 'absolute', left: -10, top: 14 }}><Character equipped={inv.equipped} size={76} tint="#FFB4A8" idle /></View>
              <View style={{ position: 'absolute', right: -10, top: 14 }}><Character equipped={{ head: 'head_helmet', armor: 'armor_chain', weapon: 'weapon_steel', aura: null }} size={76} flip tint="#9CC8F5" idle /></View>
              <View style={{ position: 'absolute', left: 46, top: 30 }}><Icon name="swords" size={32} color="#FFE9A8" /></View>
            </View>
          }
        />
        <ModeCard
          testID="mode-solo" colors={['#4BA6F2', '#1B63BD']} edge="#0F3C78" tag="BULMACA & GÖREVLER" title="TEKLİ MOD" subtitle="Seviyeler · Bölümler" cta="BAŞLA" ctaColor="#2F8CE8"
          onPress={() => router.push('/levels')}
          extra={<Text style={{ color: '#DDEEFF', fontSize: 11.5, fontWeight: '800' }}>Seviye {solo.unlocked} · ★ {starsTotal(solo.stars)} / 3000</Text>}
          art={<MiniBoard size={78} />}
        />
        <ModeCard
          testID="mode-endless" colors={['#A678EA', '#6234B8']} edge="#3B1C7C" tag="REKOR KIR!" title="SONSUZ MOD" subtitle="Rekorunu Kır!" cta="REKOR KIR" ctaColor="#8A55DD"
          onPress={() => router.push('/endless')}
          extra={<Text style={{ color: '#F1E6FF', fontSize: 12, fontWeight: '900' }}>REKOR: {endless.allTimeBest.toLocaleString('tr-TR')}</Text>}
          art={<InfinityBadge size={84} best={endless.allTimeBest} />}
        />

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 2 }}>
          <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Character equipped={inv.equipped} size={44} tint="#E04636" idle />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(15,33,56,0.85)', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 }}>
            <Text style={{ color: '#fff', fontWeight: '900', fontSize: 13 }}>BEN</Text>
            <TrophyIcon size={18} />
            <Text style={{ color: '#F5B731', fontWeight: '900', fontSize: 14 }}>{profile.trophies.toLocaleString('tr-TR')}</Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <BottomBtn testID="btn-shop" label="MAĞAZA" colors={['#F0584A', '#C4291C']} edge="#6E120C" icon={<CoinIcon size={22} />} onPress={() => router.navigate('/arena')} />
          <BottomBtn testID="btn-leaderboard" label="LİDERLİK" colors={['#4BA6F2', '#1B63BD']} edge="#0F3C78" icon={<Icon name="chart" size={22} color="#fff" />} onPress={() => router.navigate('/leaderboard')} />
          <BottomBtn testID="btn-quests" label="GÖREVLER" colors={['#2BBF86', '#12936A']} edge="#0A5C42" icon={<Icon name="target" size={22} color="#fff" />} onPress={() => setInfo('Günlük görevler çok yakında! Şimdilik Tekli Mod\'da yıldız topla.')} />
          <BottomBtn testID="btn-events" label="ETKİNLİK" colors={['#A678EA', '#6234B8']} edge="#3B1C7C" icon={<Icon name="star" size={22} color="#FFE9A8" />} onPress={() => setInfo('Yeni etkinlikler yakında burada olacak.')} />
        </View>
      </ScrollView>
      <NotificationSheet visible={bell} onClose={() => { setBell(false); void game.markNotificationsRead(); }} />
      <Overlay visible={info !== null} onClose={() => setInfo(null)}>
        <View style={{ backgroundColor: '#fff', borderRadius: 24, padding: 20, gap: 12, borderBottomWidth: 5, borderColor: '#9CC3E4' }}>
          <Text style={{ color: '#0F2138', fontWeight: '800', fontSize: 16, textAlign: 'center' }}>{info}</Text>
          <Button3D label="Tamam" variant="sky" size="md" onPress={() => setInfo(null)} />
        </View>
      </Overlay>
      {toastNode}
    </Screen>
  );
}

export { CoinIcon, GemIcon };
