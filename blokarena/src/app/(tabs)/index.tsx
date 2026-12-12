import { router } from 'expo-router';
import React, { useState } from 'react';
import { Image, Text, View, useWindowDimensions } from 'react-native';
import { art } from '../../art';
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

function TopBar({ onBell, onShop }: { onBell: () => void; onShop: () => void }) {
  const profile = useProfile();
  const notifs = useNotifications();
  const unread = notifs.filter((n) => !n.read).length;
  const lvl = levelFromXp(profile.xp);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingTop: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(220,236,252,0.85)', borderRadius: 22, padding: 4 }}>
        <RoundIconButton icon="gear" onPress={() => router.navigate('/settings')} testID="settings-btn" />
        <RoundIconButton icon="bell" badge={unread || undefined} onPress={onBell} testID="bell-btn" />
        <RoundIconButton icon="users" onPress={() => router.navigate('/arena')} testID="friends-btn" />
      </View>
      <View style={{ flex: 1, alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 22, paddingVertical: 5, paddingLeft: 6, paddingRight: 14, borderBottomWidth: 4, borderColor: '#9CC3E4', boxShadow: '0 8px 16px rgba(8,20,38,0.25)', width: 230 }}>
          <Avatar name={profile.name} color={profile.avatarColor} size={38} />
          <View style={{ flex: 1, gap: 3 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: '#0F2138', fontWeight: '900', fontSize: 15 }} numberOfLines={1} testID="player-name">{profile.name}</Text>
              <View style={{ backgroundColor: '#F5B731', borderRadius: 9, paddingHorizontal: 7, paddingVertical: 1 }}>
                <Text style={{ color: '#3A2704', fontWeight: '900', fontSize: 11.5 }}>Lv. {lvl}</Text>
              </View>
            </View>
            <ProgressBar value={(profile.xp - xpForLevel(lvl)) / (xpForLevel(lvl + 1) - xpForLevel(lvl))} height={8} />
          </View>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(220,236,252,0.85)', borderRadius: 22, padding: 4 }}>
        <CurrencyPill kind="gold" value={profile.gold} />
        <CurrencyPill kind="gems" value={profile.gems} />
        <RoundIconButton icon="plus" onPress={onShop} testID="bag-btn" />
      </View>
    </View>
  );
}

function ModeCard({
  testID, colors, edge, tag, title, subtitle, cta, ctaColor, onPress, art, extra, height,
}: {
  testID: string; colors: [string, string]; edge: string; tag: string; title: string; subtitle: string; cta: string; ctaColor: string;
  onPress: () => void; art: React.ReactNode; extra?: React.ReactNode; height: number;
}) {
  return (
    <Surface3D testID={testID} colors={colors} edge={edge} radius={24} depth={9} onPress={onPress} hapticKind="medium" style={{ flex: 1 }} faceStyle={{ height, padding: 12, alignItems: 'center' }}>
      <View style={{ backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 9, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-end', position: 'absolute', top: 8, right: 8 }}>
        <Text style={{ color: '#fff', fontSize: 9.5, fontWeight: '900', letterSpacing: 0.6 }}>{tag}</Text>
      </View>
      <Text style={{ color: '#fff', fontSize: 22, fontWeight: '900', letterSpacing: 0.4, marginTop: 14, ...shadowText }}>{title}</Text>
      <Text style={{ color: 'rgba(255,255,255,0.92)', fontSize: 13, fontWeight: '800' }}>{subtitle}</Text>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch' }}>{art}</View>
      {extra}
      <View style={{ marginTop: 6, backgroundColor: ctaColor, borderRadius: 14, paddingHorizontal: 26, paddingVertical: 7, borderBottomWidth: 4, borderColor: 'rgba(0,0,0,0.3)' }}>
        <Text style={{ color: ctaColor === '#F5B731' ? '#3A2704' : '#fff', fontWeight: '900', fontSize: 15, letterSpacing: 0.6 }}>{cta}</Text>
      </View>
    </Surface3D>
  );
}

function BottomBtn({ label, colors, edge, onPress, testID, icon }: { label: string; colors: [string, string]; edge: string; onPress: () => void; testID: string; icon: React.ReactNode }) {
  return (
    <View style={{ flex: 1 }}>
      <Surface3D testID={testID} colors={colors} edge={edge} radius={14} depth={5} onPress={onPress} faceStyle={{ paddingVertical: 7, alignItems: 'center', gap: 2, flexDirection: 'row', justifyContent: 'center' }}>
        {icon}
        <Text style={{ color: '#fff', fontWeight: '900', fontSize: 12, letterSpacing: 0.3, ...shadowText }} numberOfLines={1}>{label}</Text>
      </Surface3D>
    </View>
  );
}

export default function HomeScreen() {
  const inv = useInventory();
  const solo = useSolo();
  const endless = useEndless();
  const profile = useProfile();
  const { height } = useWindowDimensions();
  const [bell, setBell] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const cardH = Math.max(150, Math.min(260, height - 175));

  return (
    <Screen>
      <StadiumBackground />
      <TopBar onBell={() => setBell(true)} onShop={() => router.navigate('/arena')} />
      <View style={{ flex: 1, paddingHorizontal: 14, paddingTop: 6, paddingBottom: 6, justifyContent: 'center', gap: 6 }}>
        <Text style={{ alignSelf: 'center', color: '#fff', fontWeight: '900', fontSize: 24, letterSpacing: 0.5, textShadowColor: '#0F2138', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 5 }}>OYUN MODLARI</Text>

        <View style={{ flexDirection: 'row', gap: 14, alignSelf: 'center', width: '100%', maxWidth: 700 }}>
          <ModeCard
            height={cardH} testID="mode-arena" colors={['#F0584A', '#B8231A']} edge="#6E120C" tag="ÇEVRİMİÇİ" title="1 VS 1 ARENA" subtitle="Düello Modu" cta="OYNA" ctaColor="#F5B731"
            onPress={() => router.navigate('/arena')}
            extra={<Text style={{ color: '#FFE3DE', fontSize: 11, fontWeight: '800' }}>{inv.boxes.bronze + inv.boxes.silver + inv.boxes.legendary} kutu hazır · Hemen oyna</Text>}
            art={
              art('card_arena') ? <Image source={art('card_arena')!} resizeMode="contain" style={{ width: '100%', height: '100%' }} /> :
              <View style={{ width: 150, height: 90 }}>
                <View style={{ position: 'absolute', left: -4, top: 0 }}><Character equipped={inv.equipped} size={84} tint="#FFB4A8" idle /></View>
                <View style={{ position: 'absolute', right: -4, top: 0 }}><Character equipped={{ head: 'head_helmet', armor: 'armor_chain', weapon: 'weapon_steel', aura: null }} size={84} flip tint="#9CC8F5" idle /></View>
                <View style={{ position: 'absolute', left: 58, top: 28 }}><Icon name="swords" size={34} color="#FFE9A8" /></View>
              </View>
            }
          />
          <ModeCard
            height={cardH} testID="mode-solo" colors={['#4BA6F2', '#1B63BD']} edge="#0F3C78" tag="BULMACA & GÖREVLER" title="TEKLİ MOD" subtitle="Seviyeler · Bölümler" cta="BAŞLA" ctaColor="#2F8CE8"
            onPress={() => router.push('/levels')}
            extra={<Text style={{ color: '#DDEEFF', fontSize: 11, fontWeight: '800' }}>Seviye {solo.unlocked} · ★ {starsTotal(solo.stars)} / 3000</Text>}
            art={art('card_solo') ? <Image source={art('card_solo')!} resizeMode="contain" style={{ width: '100%', height: '100%' }} /> : <MiniBoard size={Math.min(96, cardH - 130)} />}
          />
          <ModeCard
            height={cardH} testID="mode-endless" colors={['#A678EA', '#6234B8']} edge="#3B1C7C" tag="REKOR KIR!" title="SONSUZ MOD" subtitle="Rekorunu Kır!" cta="REKOR KIR" ctaColor="#8A55DD"
            onPress={() => router.push('/endless')}
            extra={<Text style={{ color: '#F1E6FF', fontSize: 12, fontWeight: '900' }}>REKOR: {endless.allTimeBest.toLocaleString('tr-TR')}</Text>}
            art={art('card_endless') ? <Image source={art('card_endless')!} resizeMode="contain" style={{ width: '100%', height: '100%' }} /> : <InfinityBadge size={Math.min(100, cardH - 120)} best={endless.allTimeBest} />}
          />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4, alignSelf: 'center', width: '100%', maxWidth: 700, paddingLeft: 150 }}>
          <BottomBtn testID="btn-shop" label="MAĞAZA" colors={['#F0584A', '#C4291C']} edge="#6E120C" icon={<CoinIcon size={20} />} onPress={() => router.navigate('/arena')} />
          <BottomBtn testID="btn-leaderboard" label="LİDERLİK" colors={['#4BA6F2', '#1B63BD']} edge="#0F3C78" icon={<Icon name="chart" size={20} color="#fff" />} onPress={() => router.navigate('/leaderboard')} />
          <BottomBtn testID="btn-quests" label="GÖREVLER" colors={['#4BA6F2', '#1B63BD']} edge="#0F3C78" icon={<Icon name="target" size={20} color="#fff" />} onPress={() => setInfo('Günlük görevler çok yakında! Şimdilik Tekli Mod\'da yıldız topla.')} />
          <BottomBtn testID="btn-events" label="ETKİNLİK" colors={['#4BA6F2', '#1B63BD']} edge="#0F3C78" icon={<Icon name="star" size={20} color="#FFE9A8" />} onPress={() => setInfo('Yeni etkinlikler yakında burada olacak.')} />
        </View>
      </View>
      <View style={{ position: 'absolute', left: 8, bottom: 0, width: 150, height: 120, pointerEvents: 'none' }}>
        <View style={{ position: 'absolute', left: 8, bottom: 0, width: 100, height: 26, borderRadius: 50, backgroundColor: '#C98A3E', borderBottomWidth: 5, borderColor: '#8A5A1E' }} />
        <View style={{ position: 'absolute', left: 14, bottom: 14, width: 88, height: 100, alignItems: 'center' }}>
          {art('mascot') ? <Image source={art('mascot')!} resizeMode="contain" style={{ width: 100, height: 120 }} /> : <Character equipped={inv.equipped} size={100} tint="#E04636" idle />}
        </View>
        <View style={{ position: 'absolute', left: 64, bottom: 4, backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3, borderBottomWidth: 3, borderColor: '#9CC3E4', flexDirection: 'row', gap: 5, alignItems: 'center' }}>
          <Text style={{ color: '#0F2138', fontWeight: '900', fontSize: 12 }}>BEN</Text>
          <TrophyIcon size={14} />
          <Text style={{ color: '#0F2138', fontWeight: '900', fontSize: 12.5 }}>{profile.trophies.toLocaleString('tr-TR')}</Text>
        </View>
      </View>
      <NotificationSheet visible={bell} onClose={() => { setBell(false); void game.markNotificationsRead(); }} />
      <Overlay visible={info !== null} onClose={() => setInfo(null)}>
        <View style={{ backgroundColor: '#fff', borderRadius: 24, padding: 20, gap: 12, borderBottomWidth: 5, borderColor: '#9CC3E4' }}>
          <Text style={{ color: '#0F2138', fontWeight: '800', fontSize: 16, textAlign: 'center' }}>{info}</Text>
          <Button3D label="Tamam" variant="sky" size="md" onPress={() => setInfo(null)} />
        </View>
      </Overlay>
    </Screen>
  );
}

export { CoinIcon, GemIcon };
