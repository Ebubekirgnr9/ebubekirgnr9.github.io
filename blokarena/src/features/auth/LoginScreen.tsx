import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Button3D } from '../../components/ui/Button3D';
import { StadiumBackground } from '../../components/ui/StadiumBackground';
import { Surface3D } from '../../components/ui/Surface3D';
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

export function LoginScreen() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const finish = async (displayName: string) => {
    if (game.getProfile().name === 'Oyuncu') await game.setPlayerName(displayName);
  };

  const social = async (p: 'google' | 'apple') => {
    setError(null);
    setBusy(p);
    const u = await auth.signInWithProvider(p);
    await finish(u.name);
    setBusy(null);
  };

  const submit = async () => {
    setError(null);
    setBusy('email');
    const res = mode === 'login' ? await auth.signInWithEmail(email, password) : await auth.register(name, email, password);
    setBusy(null);
    if (!res.ok) setError(res.reason);
    else await finish(res.user.name);
  };

  const inputStyle = {
    height: 50, borderRadius: 14, paddingHorizontal: 14, backgroundColor: '#fff', color: '#0F2138', fontWeight: '700' as const,
    fontSize: 16, borderWidth: 2, borderColor: '#B9D3EA',
  };

  return (
    <View style={{ flex: 1 }}>
      <StadiumBackground />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 22, gap: 14 }} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center', marginBottom: 6 }}>
            <Text style={{ fontSize: 42, fontWeight: '900', color: '#fff', textShadowColor: '#0F2138', textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 8 }}>Blok Arena</Text>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15, textShadowColor: 'rgba(15,33,56,0.7)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4 }}>Bulmaca · Düello · Rekor</Text>
          </View>

          <View style={{ backgroundColor: 'rgba(255,255,255,0.96)', borderRadius: 28, padding: 18, gap: 12, borderBottomWidth: 6, borderColor: '#9CC3E4', boxShadow: '0 16px 30px rgba(8,20,38,0.3)' }}>
            <View style={{ flexDirection: 'row', backgroundColor: '#D7E8F7', borderRadius: 16, padding: 4 }}>
              {(['login', 'register'] as const).map((m) => (
                <Pressable key={m} testID={`auth-mode-${m}`} style={{ flex: 1 }} onPress={() => { setMode(m); setError(null); }}>
                  <View style={{ paddingVertical: 9, borderRadius: 12, alignItems: 'center', backgroundColor: mode === m ? '#fff' : 'transparent' }}>
                    <Text style={{ fontWeight: '900', color: mode === m ? '#0F2138' : '#5B6B7F' }}>{m === 'login' ? 'Giriş Yap' : 'Kayıt Ol'}</Text>
                  </View>
                </Pressable>
              ))}
            </View>

            <Surface3D testID="google-btn" colors={['#FFFFFF', '#F1F5F9']} edge="#B3CCE2" radius={16} depth={5} onPress={() => void social('google')} faceStyle={{ height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              {busy === 'google' ? <ActivityIndicator color="#4285F4" /> : <GoogleG />}
              <Text style={{ fontWeight: '900', fontSize: 16, color: '#0F2138' }}>Google ile {mode === 'login' ? 'Giriş Yap' : 'Kayıt Ol'}</Text>
            </Surface3D>
            <Surface3D testID="apple-btn" colors={['#2A2A2E', '#000000']} edge="#000000" radius={16} depth={5} onPress={() => void social('apple')} faceStyle={{ height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              {busy === 'apple' ? <ActivityIndicator color="#fff" /> : <AppleMark />}
              <Text style={{ fontWeight: '900', fontSize: 16, color: '#fff' }}>Apple ile {mode === 'login' ? 'Giriş Yap' : 'Kayıt Ol'}</Text>
            </Surface3D>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1, height: 1.5, backgroundColor: '#C4DBEE' }} />
              <Text style={{ color: '#5B6B7F', fontWeight: '800', fontSize: 12 }}>veya e-posta ile</Text>
              <View style={{ flex: 1, height: 1.5, backgroundColor: '#C4DBEE' }} />
            </View>

            {mode === 'register' && <TextInput testID="auth-name" value={name} onChangeText={setName} placeholder="Oyuncu adı" placeholderTextColor="#8795A8" maxLength={14} style={inputStyle} />}
            <TextInput testID="auth-email" value={email} onChangeText={setEmail} placeholder="E-posta" placeholderTextColor="#8795A8" autoCapitalize="none" keyboardType="email-address" style={inputStyle} />
            <TextInput testID="auth-password" value={password} onChangeText={setPassword} placeholder="Şifre (en az 6 karakter)" placeholderTextColor="#8795A8" secureTextEntry style={inputStyle} />
            {!!error && <Text testID="auth-error" style={{ color: '#E04636', fontWeight: '800', textAlign: 'center' }}>{error}</Text>}
            <Button3D testID="auth-submit" label={busy === 'email' ? 'Lütfen bekle…' : mode === 'login' ? 'Giriş Yap' : 'Hesap Oluştur'} variant="coral" size="lg" fullWidth onPress={() => void submit()} disabled={busy !== null} />
          </View>

          <Text style={{ color: '#fff', textAlign: 'center', fontSize: 11.5, fontWeight: '700', textShadowColor: 'rgba(15,33,56,0.8)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 }}>
            Devam ederek Kullanım Koşulları ve Gizlilik Politikası'nı kabul etmiş olursun.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
      <LinearGradient colors={['transparent', 'transparent']} style={{ height: 0 }} />
    </View>
  );
}
