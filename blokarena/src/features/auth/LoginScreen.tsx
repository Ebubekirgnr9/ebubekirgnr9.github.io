import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Button3D } from '../../components/ui/Button3D';
import { StadiumBackground } from '../../components/ui/StadiumBackground';
import { Image } from 'react-native';
import { art } from '../../art';
import { Character } from '../../components/character/Character';
import { Surface3D } from '../../components/ui/Surface3D';
import { useInventory } from '../../hooks/useServices';
import { auth, game } from '../../services';

function GoogleG() {
  return (
    <Svg width={22} height={22} viewBox="0 0 48 48">
      <Path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <Path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" />
      <Path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 010-9.4l-7.9-6.1a24 24 0 000 21.6l7.9-6.1z" />
      <Path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </Svg>
  );
}

function AppleMark() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path fill="#fff" d="M16.4 12.7c0-2.5 2-3.6 2.1-3.7-1.2-1.7-3-1.9-3.6-1.9-1.5-.2-3 .9-3.7.9s-1.9-.9-3.200-.9c-1.600 0-3.200 1-4 2.400-1.700 3-.4 7.400 1.200 9.800.8 1.200 1.800 2.500 3 2.500 1.200 0 1.700-.8 3.100-.8s1.900.8 3.200.8c1.300 0 2.200-1.200 3-2.400.9-1.400 1.300-2.700 1.300-2.800 0 0-2.600-1-2.600-3.900zM14 5.400c.7-.8 1.100-1.900 1-3-1 0-2.100.7-2.800 1.500-.6.700-1.100 1.800-1 2.900 1.100.1 2.100-.6 2.800-1.400z" />
    </Svg>
  );
}

function Glyph({ kind, color = '#5B6B7F' }: { kind: 'mail' | 'lock' | 'eye' | 'eyeoff' | 'user' | 'key'; color?: string }) {
  const sw = { stroke: color, strokeWidth: 2, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      {kind === 'mail' && (<><Path {...sw} d="M3 6h18v12H3z" /><Path {...sw} d="M3 7l9 6 9-6" /></>)}
      {kind === 'lock' && (<><Path {...sw} d="M5 11h14v9H5z" /><Path {...sw} d="M8 11V8a4 4 0 018 0v3" /></>)}
      {kind === 'user' && (<><Path {...sw} d="M12 12a4 4 0 100-8 4 4 0 000 8z" /><Path {...sw} d="M4 21c0-4 3.5-6 8-6s8 2 8 6" /></>)}
      {kind === 'key' && (<><Path {...sw} d="M14 10a4 4 0 11-1.2-2.8L21 15l-2 2-2-1-1 1-1.5-1.5L14 14z" /></>)}
      {(kind === 'eye' || kind === 'eyeoff') && (<><Path {...sw} d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><Path {...sw} d="M12 15a3 3 0 100-6 3 3 0 000 6z" />{kind === 'eyeoff' && <Path {...sw} d="M4 4l16 16" />}</>)}
    </Svg>
  );
}

function Field({ icon, right, ...input }: { icon: 'mail' | 'lock' | 'user'; right?: React.ReactNode } & React.ComponentProps<typeof TextInput>) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 44, borderRadius: 14, paddingHorizontal: 12, backgroundColor: '#fff', borderWidth: 2, borderColor: '#B9D3EA' }}>
      <Glyph kind={icon} />
      <TextInput {...input} placeholderTextColor="#8795A8" style={[{ flex: 1, color: '#0F2138', fontWeight: '700', fontSize: 15, height: 42 }, { outlineStyle: 'none' } as object]} />
      {right}
    </View>
  );
}

const outlined = { textShadowColor: '#0F2138', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 6 } as const;

export function LoginScreen() {
  const inv = useInventory();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const finish = async (displayName: string) => {
    if (game.getProfile().name === 'Oyuncu') await game.setPlayerName(displayName);
  };

  const social = async (p: 'google' | 'apple') => {
    setError(null);
    setNotice(null);
    setBusy(p);
    const u = await auth.signInWithProvider(p);
    await finish(u.name);
    setBusy(null);
  };

  const submit = async () => {
    setError(null);
    setNotice(null);
    setBusy('email');
    const res = mode === 'login' ? await auth.signInWithEmail(email, password) : await auth.register(name, email, password);
    setBusy(null);
    if (!res.ok) setError(res.reason);
    else await finish(res.user.name);
  };

  const switchMode = (m: 'login' | 'register') => { setMode(m); setError(null); setNotice(null); };
  const verb = mode === 'login' ? 'Giriş Yap' : 'Kayıt Ol';

  return (
    <View style={{ flex: 1 }}>
      <StadiumBackground name="login_bg" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 16, gap: 18 }} keyboardShouldPersistTaps="handled">
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, maxWidth: 420 }}>
          {/* Logo */}
          <View style={{ alignItems: 'center' }}>
            {art('logo') ? (
              <Image source={art('logo')!} resizeMode="contain" style={{ width: 300, height: 110 }} />
            ) : (
              <>
                <Text style={{ fontSize: 50, fontWeight: '900', color: '#F5B731', letterSpacing: 1, ...outlined }}>MADABLOX</Text>
                <View style={{ backgroundColor: '#0F2138', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 2, marginTop: -2, transform: [{ rotate: '-2deg' }] }}>
                  <Text style={{ color: '#fff', fontWeight: '900', fontSize: 17, letterSpacing: 2 }}>BLOK PATLAT</Text>
                </View>
              </>
            )}
          </View>

          {/* Karşılama */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <View style={{ width: 96, height: 118 }}>
              {art('mascot') ? <Image source={art('mascot')!} resizeMode="contain" style={{ width: 130, height: 150, marginLeft: -20 }} /> : <Character equipped={inv.equipped} size={112} tint="#E04636" idle />}
            </View>
            <View style={{ flex: 1, maxWidth: 220 }}>
              <Text style={{ color: '#fff', fontWeight: '900', fontSize: 25, ...outlined }}>HOŞ GELDİN!</Text>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13.5, lineHeight: 18, textShadowColor: 'rgba(15,33,56,0.85)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 }}>
                Rakiplerini bul, blokları patlat ve zirveye tırman!
              </Text>
            </View>
          </View>

          </View>
          {/* Panel */}
          <View style={{ width: 400, backgroundColor: 'rgba(240,247,255,0.97)', borderRadius: 28, padding: 12, gap: 8, borderBottomWidth: 6, borderColor: '#9CC3E4', boxShadow: '0 16px 30px rgba(8,20,38,0.3)' }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['login', 'register'] as const).map((m) => {
                const on = mode === m;
                return (
                  <Pressable key={m} testID={`auth-mode-${m}`} style={{ flex: 1 }} onPress={() => switchMode(m)}>
                    <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center', alignItems: 'center', paddingVertical: 7, borderRadius: 14, backgroundColor: on ? '#2F8CE8' : '#fff', borderBottomWidth: 4, borderColor: on ? '#1B63BD' : '#C4DBEE' }}>
                      <Glyph kind={m === 'login' ? 'key' : 'user'} color={on ? '#fff' : '#0F2138'} />
                      <Text style={{ fontWeight: '900', color: on ? '#fff' : '#0F2138', letterSpacing: 0.3 }}>{m === 'login' ? 'GİRİŞ YAP' : 'KAYIT OL'}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {mode === 'register' && <Field icon="user" testID="auth-name" value={name} onChangeText={setName} placeholder="Oyuncu adı" maxLength={14} />}
            <Field icon="mail" testID="auth-email" value={email} onChangeText={setEmail} placeholder={mode === 'login' ? 'E-posta veya Kullanıcı Adı' : 'E-posta'} autoCapitalize="none" keyboardType="email-address" />
            <Field
              icon="lock" testID="auth-password" value={password} onChangeText={setPassword} placeholder="Şifre" secureTextEntry={!showPw}
              right={<Pressable testID="auth-eye" onPress={() => setShowPw((v) => !v)} hitSlop={8}><Glyph kind={showPw ? 'eyeoff' : 'eye'} color="#0F2138" /></Pressable>}
            />
            {mode === 'login' && (
              <Pressable testID="auth-forgot" onPress={() => setNotice(email.trim() ? `Şifre sıfırlama bağlantısı ${email.trim()} adresine gönderildi.` : 'Önce e-posta adresini yaz.')} style={{ alignSelf: 'flex-end' }}>
                <Text style={{ color: '#3F5873', fontWeight: '700', fontSize: 13, textDecorationLine: 'underline' }}>Şifremi Unuttum?</Text>
              </Pressable>
            )}
            {!!error && <Text testID="auth-error" style={{ color: '#E04636', fontWeight: '800', textAlign: 'center' }}>{error}</Text>}
            {!!notice && <Text testID="auth-notice" style={{ color: '#12936A', fontWeight: '800', textAlign: 'center' }}>{notice}</Text>}

            <Button3D testID="auth-submit" label={busy === 'email' ? 'Lütfen bekle…' : mode === 'login' ? 'GİRİŞ YAP' : 'HESAP OLUŞTUR'} variant="gold" size="md" fullWidth onPress={() => void submit()} disabled={busy !== null} />

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1, height: 1.5, backgroundColor: '#C4DBEE' }} />
              <Text style={{ color: '#5B6B7F', fontWeight: '700', fontSize: 12.5 }}>veya şununla devam et</Text>
              <View style={{ flex: 1, height: 1.5, backgroundColor: '#C4DBEE' }} />
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Surface3D testID="google-btn" colors={['#FFFFFF', '#F1F5F9']} edge="#B3CCE2" radius={14} depth={5} onPress={() => void social('google')} faceStyle={{ height: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
                  {busy === 'google' ? <ActivityIndicator color="#4285F4" /> : <GoogleG />}
                  <Text style={{ fontWeight: '900', fontSize: 13, color: '#0F2138' }}>Google ile {verb}</Text>
                </Surface3D>
              </View>
              <View style={{ flex: 1 }}>
                <Surface3D testID="apple-btn" colors={['#2A2A2E', '#000000']} edge="#000000" radius={14} depth={5} onPress={() => void social('apple')} faceStyle={{ height: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
                  {busy === 'apple' ? <ActivityIndicator color="#fff" /> : <AppleMark />}
                  <Text style={{ fontWeight: '900', fontSize: 13, color: '#fff' }}>Apple ile {verb}</Text>
                </Surface3D>
              </View>
            </View>

            <Pressable testID="auth-switch" onPress={() => switchMode(mode === 'login' ? 'register' : 'login')}>
              <Text style={{ textAlign: 'center', color: '#0F2138', fontWeight: '700', fontSize: 14 }}>
                {mode === 'login' ? 'Hesabın yok mu? ' : 'Zaten hesabın var mı? '}
                <Text style={{ color: '#1B63BD', textDecorationLine: 'underline', fontWeight: '900' }}>{mode === 'login' ? 'Kayıt Ol' : 'Giriş Yap'}</Text>
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
