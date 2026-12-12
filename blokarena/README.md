# Madablox – Blok Patlat

Görsel eklemek için `ART_GUIDE.md` dosyasına bak (prompt listesi dahil).

Oyun **yatay (landscape)** çalışır; alt menü yoktur, gezinme ana sayfadaki butonlarla yapılır.

Expo (React Native + TypeScript + Expo Router) ile yapılmış 3 modlu blok bulmaca oyunu: **1v1 VS Arena**, **Tekli Mod** (1000 seviye) ve **Sonsuz Mod**. Arayüz tamamen Türkçe; iOS, Android ve Expo Web'de çalışır.

## Kurulum

```bash
npm install && npx expo start
```

Web için `w`, telefon için Expo Go ile QR kodu kullan. Kontroller:

```bash
npx tsc --noEmit        # tip denetimi
npm run test:engine     # oyun motoru birim testleri
npm run export:web && node scripts/smoke.cjs   # 390×844 web duman testi (Playwright)
```

## Giriş / Kayıt

Uygulama açılışta giriş ekranı gösterir: **Google ile giriş**, **Apple ile giriş** ve e-posta ile kayıt/giriş.
Şu an bunlar **sahte (mock) servistir** — gerçek OAuth penceresi açılmaz, oturum AsyncStorage'da tutulur.
Gerçek sağlayıcı bağlamak için yalnızca `AuthService` implementasyonunu (`src/services/authService.ts`) değiştir:
Google için `expo-auth-session`, Apple için `expo-apple-authentication` ile alınan token'ı Supabase `signInWithIdToken`
veya Firebase `signInWithCredential` çağrısına ver. Çıkış, Ayarlar > Hesap bölümündedir.

## Mimari

- `src/game/` — saf oyun motoru (tahta, yerleştirme, satır temizleme, kombo, hamle bitti, 1000 seviye üretici, düello hasar hesabı). React'e bağımlı değil.
- `src/services/` — ekranlar yalnızca bu arayüzlerle konuşur: `gameService`, `matchmakingService`, `inventoryService`, `leaderboardService`, `authService`.
- `src/features/`, `src/components/`, `src/app/` — arayüz ve Expo Router ekranları.

## Supabase / Firebase'e geçiş

Sadece şu iki dosyayı değiştirmen yeterli:

1. `src/services/types.ts` — servis arayüzleri (gerekirse alanları genişlet).
2. `src/services/index.ts` — burada dışa aktarılan `game, inventory, matchmaking, leaderboard, auth` nesnelerini kendi Supabase/Firebase implementasyonlarınla değiştir. Mevcut yerel implementasyonlar (`src/services/*.ts`, `src/services/local/`) referans olarak kalır.

## Notlar

- Örnek oyuncu profili önceden yüklüdür; **Ayarlar > İlerlemeyi Sıfırla** ile başa dönülür.
- Test yardımcısı: `/battle?zayif=1` zayıf rakiple hızlı zafer ekranını açar.
- Maç eşleştirme ve rakipler şu an simüle edilir (bot).
