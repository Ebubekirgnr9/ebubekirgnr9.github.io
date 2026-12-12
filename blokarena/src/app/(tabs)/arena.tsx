import { router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { CurrencyPill, Segmented } from '../../components/ui/Primitives';
import { Screen, ScreenHeader } from '../../components/ui/Screen';
import { ArenaTab } from '../../features/arena/ArenaTab';
import { BoxesTab } from '../../features/arena/BoxesTab';
import { ItemsTab } from '../../features/arena/ItemsTab';
import { SkillsTab } from '../../features/arena/SkillsTab';
import { useProfile } from '../../hooks/useServices';

type Tab = 'arena' | 'items' | 'skills' | 'boxes';

export default function ArenaScreen() {
  const [tab, setTab] = useState<Tab>('arena');
  const profile = useProfile();
  return (
    <Screen>
      <ScreenHeader
        title="1v1 VS Arena" onBack={() => router.navigate('/')}
        subtitle="Düello, karakter ve ödüller"
        right={
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <CurrencyPill kind="gold" value={profile.gold} />
            <CurrencyPill kind="gems" value={profile.gems} />
          </View>
        }
      />
      <View style={{ paddingHorizontal: 16, paddingBottom: 10 }}>
        <Segmented
          testIDPrefix="arena-tab"
          value={tab}
          onChange={setTab}
          items={[
            { key: 'arena', label: 'Arena' },
            { key: 'items', label: 'Karakter' },
            { key: 'skills', label: 'Yetenekler' },
            { key: 'boxes', label: 'Kutular' },
          ]}
        />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
        {tab === 'arena' && <ArenaTab />}
        {tab === 'items' && <ItemsTab />}
        {tab === 'skills' && <SkillsTab />}
        {tab === 'boxes' && <BoxesTab />}
      </ScrollView>
    </Screen>
  );
}
