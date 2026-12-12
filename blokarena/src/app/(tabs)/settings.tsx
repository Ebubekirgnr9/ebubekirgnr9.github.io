import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Button3D } from '../../components/ui/Button3D';
import { Icon } from '../../components/ui/Icon';
import { Overlay, Panel, T, useToast } from '../../components/ui/Primitives';
import { Screen, ScreenHeader } from '../../components/ui/Screen';
import { haptic } from '../../hooks/haptics';
import { useAuthUser, useProfile, useSettings } from '../../hooks/useServices';
import { auth, game } from '../../services';
import { useTheme } from '../../theme/ThemeProvider';

function Toggle({ value, onChange, testID }: { value: boolean; onChange: (v: boolean) => void; testID?: string }) {
  return (
    <Pressable testID={testID} onPress={() => { haptic('select'); onChange(!value); }}>
      <View style={{ width: 56, height: 32, borderRadius: 16, backgroundColor: value ? '#16A36E' : '#8795A8', padding: 3, borderBottomWidth: 3, borderColor: value ? '#0A6445' : '#5E6B7D' }}>
        <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff', marginLeft: value ? 24 : 0, boxShadow: '0 2px 4px rgba(0,0,0,0.3)' }} />
      </View>
    </Pressable>
  );
}

export default function SettingsScreen() {
  const p = useTheme();
  const settings = useSettings();
  const profile = useProfile();
  const user = useAuthUser();
  const [name, setName] = useState(profile.name);
  const [confirm, setConfirm] = useState(false);
  const { toastNode, show } = useToast();

  const ThemeOption = ({ mode, label, icon }: { mode: 'light' | 'dark'; label: string; icon: 'sun' | 'moon' }) => {
    const active = settings.theme === mode;
    return (
      <Pressable testID={`theme-${mode}`} style={{ flex: 1 }} onPress={() => { haptic('select'); void game.updateSettings({ theme: mode }); }}>
        <View
          style={{
            alignItems: 'center', gap: 6, paddingVertical: 14, borderRadius: 18, borderWidth: 2.5,
            borderColor: active ? '#F5B731' : p.border, borderBottomWidth: 5,
            backgroundColor: mode === 'dark' ? '#0F2138' : '#EBF5FF',
          }}
        >
          <Icon name={icon} size={26} color={mode === 'dark' ? '#F5B731' : '#E0A117'} />
          <Text style={{ fontWeight: '900', color: mode === 'dark' ? '#fff' : '#0F2138' }}>{label}</Text>
        </View>
      </Pressable>
    );
  };

  return (
    <Screen>
      {toastNode}
      <ScreenHeader title="Ayarlar" onBack={() => router.navigate('/')} subtitle="Görünüm, titreşim ve ilerleme" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        <Panel>
          <T style={{ fontWeight: '900', fontSize: 16, marginBottom: 10 }}>Tema</T>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <ThemeOption mode="light" label="Açık Tema" icon="sun" />
            <ThemeOption mode="dark" label="Koyu Tema" icon="moon" />
          </View>
        </Panel>

        <Panel>
          <T style={{ fontWeight: '900', fontSize: 16 }}>Hesap</T>
          <T muted style={{ fontSize: 12.5, marginTop: 2, marginBottom: 12 }} testID="account-info">
            {user ? `${user.name} · ${user.provider === 'google' ? 'Google' : user.provider === 'apple' ? 'Apple' : user.email ?? 'E-posta'} ile giriş yapıldı` : ''}
          </T>
          <Button3D label="Çıkış Yap" variant="navy" size="md" onPress={() => void auth.signOut()} testID="signout-btn" />
        </Panel>

        <Panel>
          <T style={{ fontWeight: '900', fontSize: 16, marginBottom: 10 }}>Oyuncu</T>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <TextInput
              testID="name-input"
              value={name}
              onChangeText={setName}
              maxLength={14}
              placeholder="Oyuncu adı"
              placeholderTextColor={p.textMuted}
              style={{ flex: 1, height: 46, borderRadius: 14, paddingHorizontal: 14, backgroundColor: p.inputBg, color: p.text, fontWeight: '800', fontSize: 16, borderWidth: 1.5, borderColor: p.border }}
            />
            <Button3D label="Kaydet" variant="emerald" size="md" onPress={async () => { await game.setPlayerName(name); show('Oyuncu adı güncellendi'); }} />
          </View>
        </Panel>

        <Panel>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <T style={{ fontWeight: '900', fontSize: 16 }}>Titreşim</T>
              <T muted style={{ fontSize: 12.5 }}>Yerleştirme ve kombo anlarında dokunsal geri bildirim</T>
            </View>
            <Toggle testID="haptics-toggle" value={settings.haptics} onChange={(v) => void game.updateSettings({ haptics: v })} />
          </View>
        </Panel>

        <Panel>
          <T style={{ fontWeight: '900', fontSize: 16 }}>İlerleme</T>
          <T muted style={{ fontSize: 12.5, marginTop: 2, marginBottom: 12 }}>
            Tüm seviye, envanter, karakter ve rekor verilerini örnek oyuncu profiline döndürür.
          </T>
          <Button3D label="İlerlemeyi Sıfırla" variant="coral" size="md" icon="trash" onPress={() => setConfirm(true)} testID="reset-btn" />
        </Panel>

        <T muted style={{ textAlign: 'center', fontSize: 12, fontWeight: '700' }}>Blok Arena · Sürüm 1.0.0</T>
      </ScrollView>

      <Overlay visible={confirm} onClose={() => setConfirm(false)}>
        <View style={{ backgroundColor: p.card, borderRadius: 24, padding: 20, gap: 12, borderBottomWidth: 5, borderColor: p.cardEdge }}>
          <T style={{ fontSize: 20, fontWeight: '900' }}>Emin misin?</T>
          <T muted>Tüm ilerlemen silinip örnek profil yeniden yüklenecek. Bu işlem geri alınamaz.</T>
          <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end' }}>
            <Button3D label="Vazgeç" variant="sky" onPress={() => setConfirm(false)} />
            <Button3D
              label="Evet, Sıfırla"
              variant="coral"
              testID="reset-confirm"
              onPress={async () => {
                await game.resetAll();
                setName('Oyuncu');
                setConfirm(false);
                show('İlerleme sıfırlandı');
              }}
            />
          </View>
        </View>
      </Overlay>
    </Screen>
  );
}
