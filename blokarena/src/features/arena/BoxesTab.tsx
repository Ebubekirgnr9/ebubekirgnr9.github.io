import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Button3D } from '../../components/ui/Button3D';
import { CoinIcon } from '../../components/ui/Icon';
import { Panel, T, useToast } from '../../components/ui/Primitives';
import { BOXES, BOX_TIERS, type BoxTier } from '../../data/catalog';
import { useInventory } from '../../hooks/useServices';
import { inventory } from '../../services';
import { useTheme } from '../../theme/ThemeProvider';
import { BoxOpenOverlay } from './BoxOpen';
import { Chest } from './Chest';

const DESC: Record<BoxTier, string> = {
  bronze: 'Çoğunlukla Sıradan ve Nadir eşyalar',
  silver: 'Nadir ve Epik eşya şansı yüksek',
  legendary: 'Epik ve Efsanevi eşyalar garantiye yakın',
};

export function BoxesTab() {
  const p = useTheme();
  const inv = useInventory();
  const [opening, setOpening] = useState<BoxTier | null>(null);
  const { toastNode, show } = useToast();

  return (
    <View style={{ gap: 14 }}>
      {toastNode}
      <T muted style={{ fontSize: 13, fontWeight: '600' }}>
        Kutular 1v1 zaferlerinden düşer veya altınla satın alınır. İçinden altın, karakter itemi ya da yetenek kartı çıkar.
      </T>
      {BOX_TIERS.map((tier) => {
        const def = BOXES[tier];
        const count = inv.boxes[tier];
        return (
          <Panel key={tier} style={{ borderColor: def.colors.main, borderWidth: 2 }}>
            <View testID={`box-${tier}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 118, alignItems: 'center' }}>
                <Chest tier={tier} size={112} />
                {count > 0 && (
                  <View style={{ position: 'absolute', top: -2, right: 2, minWidth: 28, height: 28, borderRadius: 14, backgroundColor: '#E04636', borderWidth: 2.5, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#fff', fontWeight: '900', fontSize: 13 }} testID={`box-count-${tier}`}>{count}</Text>
                  </View>
                )}
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <T style={{ fontSize: 18, fontWeight: '900' }}>{def.name}</T>
                <T muted style={{ fontSize: 12, fontWeight: '600' }}>{DESC[tier]}</T>
                <T muted style={{ fontSize: 11.5, fontWeight: '800' }}>{def.cards} ödül kartı</T>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                  <Button3D label="Aç" size="sm" variant={count > 0 ? 'gold' : 'slate'} disabled={count === 0} style={{ flex: 1 }} onPress={() => setOpening(tier)} testID={`open-${tier}`} />
                  <Button3D
                    label={`${def.price}`}
                    size="sm"
                    variant="emerald"
                    style={{ flex: 1.2 }}
                    testID={`buybox-${tier}`}
                    onPress={async () => {
                      const r = await inventory.buyBox(tier);
                      show(r.ok ? `${def.name} satın alındı` : r.reason ?? 'Satın alınamadı');
                    }}
                  />
                </View>
                <View style={{ position: 'absolute', right: 4, bottom: 9, pointerEvents: 'none', opacity: 0 }}>
                  <CoinIcon size={1} />
                </View>
              </View>
            </View>
          </Panel>
        );
      })}
      {opening && <BoxOpenOverlay tier={opening} onClose={() => setOpening(null)} />}
      <View style={{ height: 1, backgroundColor: p.border }} />
    </View>
  );
}
