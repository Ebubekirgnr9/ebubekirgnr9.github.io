import React, { useState } from 'react';
import { Screen } from '../../components/ui/Screen';
import { ArenaTab, type ArenaTabKey } from '../../features/arena/ArenaTab';
import { StoreScreen, type StoreTab } from '../../features/arena/StoreScreen';

const MAP: Record<Exclude<ArenaTabKey, 'arena'>, StoreTab> = { items: 'costume', skills: 'skills', boxes: 'boxes' };

export default function ArenaScreen() {
  const [tab, setTab] = useState<ArenaTabKey>('arena');
  return (
    <Screen>
      {tab === 'arena' ? <ArenaTab onTab={setTab} /> : <StoreScreen initial={MAP[tab]} onBack={() => setTab('arena')} />}
    </Screen>
  );
}
