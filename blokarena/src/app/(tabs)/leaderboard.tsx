import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { Avatar, Panel, Segmented, T } from '../../components/ui/Primitives';
import { Screen, ScreenHeader } from '../../components/ui/Screen';
import { useEndless, useProfile, useSolo } from '../../hooks/useServices';
import { leaderboard, type LeaderboardEntry, type LeaderboardKind } from '../../services';
import { useTheme } from '../../theme/ThemeProvider';
import { fmt } from '../../utils/format';

const MEDALS = ['#F5B731', '#A9B4C2', '#C77B3A'];
const UNIT: Record<LeaderboardKind, string> = { trophies: 'kupa', endless: 'puan', levels: 'seviye' };

export default function LeaderboardScreen() {
  const p = useTheme();
  const [kind, setKind] = useState<LeaderboardKind>('trophies');
  const [rows, setRows] = useState<LeaderboardEntry[] | null>(null);
  const profile = useProfile();
  const endless = useEndless();
  const solo = useSolo();

  useEffect(() => {
    let alive = true;
    setRows(null);
    leaderboard.getBoard(kind).then((r) => alive && setRows(r));
    return () => {
      alive = false;
    };
  }, [kind, profile.trophies, profile.name, endless.allTimeBest, solo.unlocked]);

  const me = rows?.find((r) => r.isMe);

  return (
    <Screen>
      <ScreenHeader title="Liderlik" onBack={() => router.navigate('/')} subtitle="Dünyanın en iyi oyuncuları" />
      <View style={{ paddingHorizontal: 16, paddingBottom: 10 }}>
        <Segmented
          testIDPrefix="lb"
          value={kind}
          onChange={setKind}
          items={[
            { key: 'trophies', label: '1v1 Kupa' },
            { key: 'endless', label: 'Sonsuz Mod' },
            { key: 'levels', label: 'Seviye' },
          ]}
        />
      </View>
      {me && (
        <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
          <Panel pad={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderColor: '#F5B731', borderWidth: 2 }}>
            <T style={{ fontWeight: '900', fontSize: 20, width: 44, textAlign: 'center' }}>#{me.rank}</T>
            <Avatar name={me.name} color={me.avatarColor} size={38} />
            <T style={{ flex: 1, fontWeight: '900' }}>Senin sıran</T>
            <T style={{ fontWeight: '900' }}>{fmt(me.score)} {UNIT[kind]}</T>
          </Panel>
        </View>
      )}
      {!rows ? (
        <ActivityIndicator style={{ marginTop: 40 }} color="#F5B731" />
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 8 }}>
          {rows.map((r) => (
            <View
              key={r.id}
              style={{
                flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 18,
                backgroundColor: r.isMe ? (p.isDark ? '#27456A' : '#FFF3CF') : p.card, borderWidth: 1.5,
                borderColor: r.isMe ? '#F5B731' : p.border, borderBottomWidth: 4,
              }}
            >
              <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: r.rank <= 3 ? MEDALS[r.rank - 1] : 'transparent' }}>
                <Text style={{ fontWeight: '900', color: r.rank <= 3 ? '#fff' : p.textMuted, fontSize: 15 }}>{r.rank}</Text>
              </View>
              <Avatar name={r.name} color={r.avatarColor} size={36} />
              <T style={{ flex: 1, fontWeight: '800' }} numberOfLines={1}>{r.isMe ? `${r.name} (Sen)` : r.name}</T>
              <T style={{ fontWeight: '900' }}>{fmt(r.score)}</T>
            </View>
          ))}
        </ScrollView>
      )}
    </Screen>
  );
}
