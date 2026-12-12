import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Share, Text, TextInput, View } from 'react-native';
import { Character } from '../../components/character/Character';
import { Button3D } from '../../components/ui/Button3D';
import { Avatar, Overlay, Panel, T, useToast } from '../../components/ui/Primitives';
import { computeStats } from '../../data/catalog';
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
  | { kind: 'found'; opponent: Opponent; countdown: number };

export function ArenaTab() {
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

  return (
    <View style={{ gap: 14 }}>
      {toastNode}
      <CharacterStage />

      <Button3D label="Hızlı 1v1 Maç" variant="coral" size="lg" icon="swords" fullWidth onPress={quick} testID="quick-match" />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Button3D label="Oda Kur" variant="emerald" icon="plus" style={{ flex: 1 }} onPress={createRoom} testID="create-room" />
        <Button3D label="Odaya Katıl" variant="navy" icon="door" style={{ flex: 1 }} onPress={() => { setJoinError(null); setFlow({ kind: 'join' }); }} testID="join-room" />
      </View>

      <Panel>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <T style={{ fontWeight: '900', fontSize: 17 }}>Arkadaşlar</T>
          <T muted style={{ fontSize: 12, fontWeight: '800' }}>{friends.filter((f) => f.online).length} çevrimiçi</T>
        </View>
        {friends.map((f, i) => (
          <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderTopWidth: i === 0 ? 0 : 1, borderColor: p.border }} testID={`friend-${f.id}`}>
            <View>
              <Avatar name={f.name} color={['#3D8BD9', '#16A36E', '#7B61C9', '#F5B731', '#1FA3A8'][i % 5]!} size={38} />
              <View style={{ position: 'absolute', right: -2, bottom: -2, width: 13, height: 13, borderRadius: 7, backgroundColor: f.online ? '#16A36E' : '#8795A8', borderWidth: 2, borderColor: p.card }} />
            </View>
            <View style={{ flex: 1 }}>
              <T style={{ fontWeight: '800' }}>{f.name}</T>
              <T muted style={{ fontSize: 11.5, fontWeight: '700' }}>Sv. {f.level} · {f.trophies} kupa · {f.lastSeen}</T>
            </View>
            <Button3D label="Düelloya Davet Et" size="sm" variant={f.online ? 'gold' : 'slate'} disabled={!f.online} onPress={() => void invite(f)} testID={`invite-${f.id}`} />
          </View>
        ))}
      </Panel>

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
