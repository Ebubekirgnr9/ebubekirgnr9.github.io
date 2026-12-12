import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Share, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'react-native';
import { art } from '../../art';
import { StyleSheet } from 'react-native';
import { Character, Pedestal } from '../../components/character/Character';
import { CoinIcon, Icon, TrophyIcon } from '../../components/ui/Icon';
import { Surface3D } from '../../components/ui/Surface3D';
import { CurrencyPill, ProgressBar, RoundIconButton } from '../../components/ui/Primitives';
import { Button3D } from '../../components/ui/Button3D';
import { Avatar, Overlay, Panel, T, useToast } from '../../components/ui/Primitives';
import { computeStats, levelFromXp, xpForLevel } from '../../data/catalog';
import { useProfile } from '../../hooks/useServices';
import { useInventory } from '../../hooks/useServices';
import { matchmaking, type Friend, type Opponent } from '../../services';
import { setCurrentOpponent } from '../../state/match';
import { useTheme } from '../../theme/ThemeProvider';
import { CharacterStage } from './CharacterStage';

type Flow =
  | { kind: 'none' }
  | { kind: 'searching'; title: string; subtitle: string }
  | { kind: 'room'; code: string }
  | { kind: 'join' }
  | { kind: 'friends' }
  | { kind: 'found'; opponent: Opponent; countdown: number };

export type ArenaTabKey = 'arena' | 'items' | 'skills' | 'boxes';

export function ArenaTab({ onTab }: { onTab: (t: ArenaTabKey) => void }) {
  const p = useTheme();
  const profile = useProfile();
  const inv = useInventory();
  const [flow, setFlow] = useState<Flow>({ kind: 'none' });
  const [friends, setFriends] = useState<Friend[]>([]);
  const [code, setCode] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const { toastNode, show } = useToast();

  useEffect(() => {
    matchmaking.getFriends().then(setFriends);
  }, []);

  const found = useCallback((opponent: Opponent) => {
    setFlow({ kind: 'found', opponent, countdown: 3 });
  }, []);

  // Geri sayım → savaş
  useEffect(() => {
    if (flow.kind !== 'found') return;
    if (flow.countdown <= 0) {
      setCurrentOpponent(flow.opponent);
      setFlow({ kind: 'none' });
      router.push('/battle');
      return;
    }
    const t = setTimeout(() => setFlow({ ...flow, countdown: flow.countdown - 1 }), 900);
    return () => clearTimeout(t);
  }, [flow]);

  const cancel = () => {
    abort.current?.abort();
    abort.current = null;
    setFlow({ kind: 'none' });
  };

  const quick = async () => {
    setFlow({ kind: 'searching', title: 'Rakip aranıyor…', subtitle: 'Seviyene yakın bir rakip bulunuyor' });
    found(await matchmaking.findQuickMatch());
  };

  const createRoom = async () => {
    const room = await matchmaking.createRoom();
    setFlow({ kind: 'room', code: room.code });
    abort.current = new AbortController();
    try {
      const opp = await matchmaking.waitForGuest(room.code, abort.current.signal);
      found(opp);
    } catch {
      /* iptal edildi */
    }
  };

  const joinRoom = async () => {
    setJoinError(null);
    const res = await matchmaking.joinRoom(code);
    if (res.ok) {
      setCode('');
      found(res.opponent);
    } else setJoinError(res.reason);
  };

  const invite = async (f: Friend) => {
    setFlow({ kind: 'searching', title: `${f.name} davet ediliyor…`, subtitle: 'Davet gönderildi, yanıt bekleniyor' });
    const res = await matchmaking.invite(f.id);
    if (res.ok) found(res.opponent);
    else {
      setFlow({ kind: 'none' });
      show(res.reason);
    }
  };

  const copy = async (c: string) => {
    await Clipboard.setStringAsync(c);
    show('Oda kodu kopyalandı');
  };

  const share = async (c: string) => {
    const msg = `Blok Arena'da seninle düello yapmak istiyorum! Oda kodu: ${c}`;
    try {
      if (Platform.OS === 'web') {
        const nav = (globalThis as { navigator?: { share?: (d: { text: string }) => Promise<void> } }).navigator;
        if (nav?.share) await nav.share({ text: msg });
        else {
          await Clipboard.setStringAsync(msg);
          show('Davet metni kopyalandı');
        }
      } else await Share.share({ message: msg });
    } catch {
      /* kullanıcı vazgeçti */
    }
  };

  const power = computeStats(inv.equipped, inv.skillLevels).power;

  const lvl = levelFromXp(profile.xp);
  const sh = { textShadowColor: 'rgba(15,33,56,0.85)', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 4 } as const;
  const friendsOnline = friends.filter((f) => f.online).length;

  return (
    <View style={{ flex: 1 }}>
      {art('lobby_bg') ? <Image source={art('lobby_bg')!} resizeMode="cover" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} /> : <LinearGradient colors={['#3FB6C4', '#4A8FD9', '#6A5FD0']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />}
      {toastNode}
      {/* Üst bar */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingTop: 6 }}>
        <RoundIconButton icon="gear" onPress={() => router.navigate('/settings')} testID="arena-settings" />
        <RoundIconButton icon="back" onPress={() => router.navigate('/')} testID="back-btn" />
        <RoundIconButton icon="users" badge={friendsOnline || undefined} onPress={() => setFlow({ kind: 'friends' })} testID="friends-open" />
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

      <View style={{ flex: 1, flexDirection: 'row', gap: 22, paddingHorizontal: 22, paddingTop: 8, paddingBottom: 12 }}>
        {/* Sol: karakter kartı */}
        <View style={{ width: 300, justifyContent: 'center' }}>
          <View style={{ flex: 1, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.22)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.45)', alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' }}>
            <LinearGradient colors={['rgba(255,255,255,0.45)', 'rgba(255,255,255,0)']} style={{ position: 'absolute', top: 0, left: 60, right: 60, height: '75%' }} />
            <View style={{ position: 'absolute', top: 10, right: 10, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: 12, paddingHorizontal: 9, paddingVertical: 3 }}>
              <TrophyIcon size={16} />
              <Text style={{ color: '#0F2138', fontWeight: '900', fontSize: 14 }}>{profile.trophies.toLocaleString('tr-TR')}</Text>
            </View>
            <View style={{ position: 'absolute', bottom: 34 }}><Pedestal width={190} /></View>
            <View style={{ marginBottom: 54 }} testID="character-stage">{art('mascot') ? <Image source={art('mascot')!} resizeMode="contain" style={{ width: 150, height: 190 }} /> : <Character equipped={inv.equipped} size={190} tint={profile.avatarColor} />}</View>
            <View style={{ position: 'absolute', bottom: 8, left: 14, right: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 5, borderBottomWidth: 3, borderColor: '#9CC3E4' }}>
              <View>
                <Text style={{ color: '#0F2138', fontWeight: '900', fontSize: 14 }}>BEN</Text>
                <Text style={{ color: '#5B6B7F', fontWeight: '700', fontSize: 11 }} numberOfLines={1}>{profile.name} · Güç {power}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <TrophyIcon size={18} />
                <Text style={{ color: '#0F2138', fontWeight: '900', fontSize: 18 }}>{profile.trophies.toLocaleString('tr-TR')}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Sağ: başlık + aksiyonlar */}
        <View style={{ flex: 1, justifyContent: 'center', gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ fontSize: 42, fontWeight: '900', color: '#F5B731', letterSpacing: 0.5, ...sh }}>1v1 <Text style={{ color: '#fff' }}>ARENA</Text></Text>
            <TrophyIcon size={38} />
          </View>
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13.5, marginTop: -6, ...sh }}>Random eşleş, oda kur veya koda katıl — rakibini sistemde bul.</Text>

          <Surface3D testID="quick-match" colors={['#FFC83D', '#F29A12']} edge="#B56B05" radius={22} depth={7} onPress={quick} hapticKind="medium" faceStyle={{ height: 70, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
            <Icon name="swords" size={36} color="#7A4A00" />
            <Text style={{ fontSize: 30, fontWeight: '900', color: '#fff', letterSpacing: 0.5, textShadowColor: 'rgba(122,74,0,0.8)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 2 }}>HEMEN OYNA</Text>
            <View style={{ position: 'absolute', top: 6, right: 12, backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: 9, paddingHorizontal: 8, paddingVertical: 1 }}>
              <Text style={{ fontSize: 10.5, fontWeight: '900', color: '#7A4A00' }}>MATCH</Text>
            </View>
          </Surface3D>

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Surface3D testID="create-room" colors={['#3D95EE', '#1B63BD']} edge="#0F3C78" radius={20} depth={6} onPress={createRoom} faceStyle={{ height: 68, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 }}>
                <Icon name="swords" size={30} color="#fff" />
                <View>
                  <Text style={{ color: '#fff', fontWeight: '900', fontSize: 15, lineHeight: 17 }}>DÜELLO{'\n'}OLUŞTUR</Text>
                  <Text style={{ color: '#CFE4FA', fontWeight: '700', fontSize: 11.5 }}>Oda Kur</Text>
                </View>
                <View style={{ position: 'absolute', top: 5, right: 8, backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: 8, paddingHorizontal: 6 }}><Text style={{ fontSize: 9.5, fontWeight: '900', color: '#1B63BD' }}>CREATE</Text></View>
              </Surface3D>
            </View>
            <View style={{ flex: 1 }}>
              <Surface3D testID="join-room" colors={['#F0584A', '#C4291C']} edge="#7A150C" radius={20} depth={6} onPress={() => { setJoinError(null); setFlow({ kind: 'join' }); }} faceStyle={{ height: 68, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 }}>
                <Icon name="door" size={30} color="#fff" />
                <View>
                  <Text style={{ color: '#fff', fontWeight: '900', fontSize: 15, lineHeight: 17 }}>DÜELLOYA{'\n'}KATIL</Text>
                  <Text style={{ color: '#FFD9D4', fontWeight: '700', fontSize: 11.5 }}>Koda Katıl</Text>
                </View>
                <View style={{ position: 'absolute', top: 5, right: 8, backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: 8, paddingHorizontal: 6 }}><Text style={{ fontSize: 9.5, fontWeight: '900', color: '#C4291C' }}>JOIN</Text></View>
              </Surface3D>
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 18, padding: 8, borderBottomWidth: 4, borderColor: '#C4DBEE' }}>
            <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: '#FBE0DC', alignItems: 'center', justifyContent: 'center' }}><CoinIcon size={26} /></View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#0F2138', fontWeight: '900', fontSize: 15 }}>MAĞAZA</Text>
              <Text style={{ color: '#5B6B7F', fontWeight: '700', fontSize: 11.5 }} numberOfLines={1}>Kostüm · Ekstra Parça · Yetenek</Text>
            </View>
            {([['items', 'Karakter'], ['skills', 'Yetenekler'], ['boxes', 'Kutular']] as const).map(([k, label]) => (
              <Surface3D key={k} testID={`open-${k}`} colors={['#EAF4FD', '#D3E6F7']} edge="#A9C6DF" radius={12} depth={4} onPress={() => onTab(k)} faceStyle={{ paddingHorizontal: 12, paddingVertical: 8 }}>
                <Text style={{ color: '#0F2138', fontWeight: '900', fontSize: 12 }}>{label}</Text>
              </Surface3D>
            ))}
          </View>
        </View>
      </View>

      {/* Aramalar / oda / katıl / bulundu */}
      <Overlay visible={flow.kind !== 'none'} dismissable={false}>
        <View style={{ backgroundColor: p.card, borderRadius: 28, padding: 22, gap: 14, alignItems: 'center', borderBottomWidth: 6, borderColor: p.cardEdge }} testID="flow-modal">
          {flow.kind === 'searching' && (
            <>
              <ActivityIndicator size="large" color="#E04636" />
              <T style={{ fontSize: 20, fontWeight: '900' }}>{flow.title}</T>
              <T muted style={{ textAlign: 'center' }}>{flow.subtitle}</T>
              <Button3D label="İptal" variant="sky" onPress={cancel} />
            </>
          )}
          {flow.kind === 'room' && (
            <>
              <T style={{ fontSize: 20, fontWeight: '900' }}>Oda Kuruldu</T>
              <T muted style={{ textAlign: 'center' }}>Bu kodu arkadaşınla paylaş</T>
              <View style={{ flexDirection: 'row', gap: 6 }} testID="room-code">
                {flow.code.split('').map((d, i) => (
                  <View key={i} style={{ width: 40, height: 52, borderRadius: 12, backgroundColor: p.inputBg, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: p.border, borderBottomWidth: 4 }}>
                    <T style={{ fontSize: 26, fontWeight: '900' }}>{d}</T>
                  </View>
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button3D label="Kopyala" icon="copy" variant="sky" onPress={() => void copy(flow.code)} testID="copy-code" />
                <Button3D label="Paylaş" icon="share" variant="gold" onPress={() => void share(flow.code)} testID="share-code" />
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <ActivityIndicator color="#16A36E" />
                <T muted style={{ fontWeight: '700' }}>Rakip bekleniyor…</T>
              </View>
              <Button3D label="Odayı Kapat" variant="slate" size="sm" onPress={cancel} />
            </>
          )}
          {flow.kind === 'join' && (
            <>
              <T style={{ fontSize: 20, fontWeight: '900' }}>Odaya Katıl</T>
              <T muted>6 haneli oda kodunu gir</T>
              <TextInput
                testID="join-input"
                value={code}
                onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                maxLength={6}
                placeholder="000000"
                placeholderTextColor={p.textMuted}
                style={{ alignSelf: 'stretch', textAlign: 'center', fontSize: 30, fontWeight: '900', letterSpacing: 8, height: 60, borderRadius: 16, backgroundColor: p.inputBg, color: p.text, borderWidth: 2, borderColor: joinError ? '#E04636' : p.border }}
              />
              {!!joinError && <Text style={{ color: '#E04636', fontWeight: '800' }}>{joinError}</Text>}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button3D label="Vazgeç" variant="sky" onPress={cancel} />
                <Button3D label="Katıl" variant="emerald" disabled={code.length !== 6} onPress={() => void joinRoom()} testID="join-confirm" />
              </View>
            </>
          )}
          {flow.kind === 'friends' && (
            <View style={{ alignSelf: 'stretch', gap: 4, minWidth: 360 }}>
              <T style={{ fontSize: 20, fontWeight: '900' }}>Arkadaşlar <T muted style={{ fontSize: 12, fontWeight: '800' }}>· {friendsOnline} çevrimiçi</T></T>
              {friends.map((f, i) => (
                <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, borderTopWidth: i === 0 ? 0 : 1, borderColor: p.border }} testID={`friend-${f.id}`}>
                  <View>
                    <Avatar name={f.name} color={['#3D8BD9', '#16A36E', '#7B61C9', '#F5B731', '#1FA3A8'][i % 5]!} size={34} />
                    <View style={{ position: 'absolute', right: -2, bottom: -2, width: 12, height: 12, borderRadius: 6, backgroundColor: f.online ? '#16A36E' : '#8795A8', borderWidth: 2, borderColor: p.card }} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <T style={{ fontWeight: '800' }}>{f.name}</T>
                    <T muted style={{ fontSize: 11.5, fontWeight: '700' }}>Sv. {f.level} · {f.trophies} kupa · {f.lastSeen}</T>
                  </View>
                  <Button3D label="Davet Et" size="sm" variant={f.online ? 'gold' : 'slate'} disabled={!f.online} onPress={() => void invite(f)} testID={`invite-${f.id}`} />
                </View>
              ))}
              <Button3D label="Kapat" variant="sky" size="sm" onPress={cancel} />
            </View>
          )}
          {flow.kind === 'found' && <FoundView opponent={flow.opponent} countdown={flow.countdown} myPower={power} />}
        </View>
      </Overlay>
    </View>
  );
}

function FoundView({ opponent, countdown, myPower }: { opponent: Opponent; countdown: number; myPower: number }) {
  const profile = useProfile();
  const inv = useInventory();
  const oppPower = computeStats(opponent.loadout.equipped, opponent.loadout.skillLevels).power;
  return (
    <>
      <T style={{ fontSize: 13, fontWeight: '900', letterSpacing: 1.2, color: '#16A36E' }}>RAKİP BULUNDU</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ alignItems: 'center' }}>
          <Character equipped={inv.equipped} size={112} tint={profile.avatarColor} />
          <T style={{ fontWeight: '900' }}>{profile.name}</T>
          <T muted style={{ fontSize: 12, fontWeight: '800' }}>Güç {myPower}</T>
        </View>
        <View style={{ backgroundColor: '#F5B731', borderRadius: 16, paddingHorizontal: 10, paddingVertical: 4, borderBottomWidth: 3, borderColor: '#B57F0A' }}>
          <Text style={{ fontWeight: '900', color: '#3A2704', fontSize: 18 }}>VS</Text>
        </View>
        <View style={{ alignItems: 'center' }}>
          <Character equipped={opponent.loadout.equipped} size={112} flip tint="#3D8BD9" />
          <T style={{ fontWeight: '900' }} numberOfLines={1}>{opponent.name}</T>
          <T muted style={{ fontSize: 12, fontWeight: '800' }}>Güç {oppPower}</T>
        </View>
      </View>
      <T style={{ fontSize: 40, fontWeight: '900', color: '#E04636' }} testID="countdown">{countdown > 0 ? countdown : 'BAŞLA!'}</T>
    </>
  );
}

