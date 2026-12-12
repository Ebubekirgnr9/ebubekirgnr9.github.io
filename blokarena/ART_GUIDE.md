# Görsel (art) rehberi

Görselleri `assets/art/` klasörüne koy, sonra `npm run art` çalıştır (ya da `npx expo start` öncesi bir kez).
Dosya yoksa uygulama eski vektör çizimi kullanır; yani istediğin kadarını, istediğin sırayla ekleyebilirsin.
Uzantı `.webp`, `.png` veya `.jpg` olabilir (ad aynı kalsın).

**Ortak stil (her prompt'un başına ekle):**
`glossy 3D cartoon mobile game art, bright saturated colors, soft thick outlines, rich shading and highlights, polished casual-game style, no text, no watermark`

Şeffaf arka plan gereken görselleri düz yeşil/beyaz zeminde üretip arka planı sil (remove.bg ya da Higgsfield `remove_background`) ve PNG kaydet.

## Arka planlar (şeffaf DEĞİL, yatay, ~2532×1170, 2.1:1 – 16:9 olur, kenarlar kırpılabilir)

| Dosya | Nerede | Prompt (stil önekiyle) |
|---|---|---|
| `stadium_bg` | Ana sayfa (+ giriş yedeği) | bright sunny stadium interior, blue sky, colorful bunting flags on top, white floodlights left and right, cheering crowd in stands, balloons and confetti, empty orange arena floor at bottom, wide landscape, center area clear and calm |
| `login_bg` | Giriş (yoksa `stadium_bg`) | same stadium, but left third darker and emptier for logo, right side calm, soft blur |
| `lobby_bg` | 1v1 lobisi + Mağaza | soft teal to purple gradient stage background, big spotlight cone from top-left, floating confetti and sparkles, subtle blurred stadium silhouette, very low detail on the right |
| `battle_bg` | Düello ekranı | split esports arena: left half deep blue with cyan lights, right half deep red-orange with fire lights, jagged lightning line down the exact center, blurred cheering crowd, spotlights, dark and calm in the middle of each half so game boards stay readable |

## Şeffaf görseller (PNG)

| Dosya | Boyut | Nerede | Prompt |
|---|---|---|---|
| `logo` | 900×330 | Giriş | game logo text "MADABLOX" in huge golden 3D block letters with blue outline, small banner below reading "BLOK PATLAT", tiny colorful puzzle blocks around, transparent background |
| `mascot` | 600×760 | Ana sayfa, giriş, lobi | full body cute kid, pink curly hair, round glasses, green t-shirt, dark pants, green sneakers, waving happily, front view, standing pose |
| `card_arena` | 640×520 | Ana sayfa 1VS1 kartı | two cartoon kids fighting, one pink hair and glasses, one blue cap and headphones, huge crossed silver swords in the middle with yellow lightning, golden trophy on each side |
| `card_solo` | 640×520 | Ana sayfa Tekli Mod kartı | colorful glossy puzzle blocks stack, a golden puzzle piece, tiny island map path with trees and a golden trophy, sparkles |
| `card_endless` | 640×520 | Ana sayfa Sonsuz Mod kartı | infinity symbol ring made of glossy rainbow blocks, golden stars with comet trails, red-gold medal ribbon, purple magic glow |

## Eşya ikonları

`items/<id>.png`, 512×512, şeffaf, karakter olmadan sadece eşya (kafa/kostüm/silah/aura).
Tam liste ve adlar: `assets/art/ITEMS.md` (134 eşya). Şu prompt kalıbını kullan:

`<stil öneki>, single game item icon, "<eşya adı>", <slot: head gear / outfit on invisible mannequin / handheld weapon / glowing aura ring>, <nadirlik: common=plain gray-blue, rare=blue glow, epic=purple glow, legendary=golden glow>, centered, transparent background`

İpucu: önce 34 klasik eşyayla başla; `hero_*` ve `anime_*` seri eşyaları (kahraman / anime tarzı, özgün) sonra gelir. Telifli karakter üretme.

## Sonra

```bash
npm run art      # src/art/registry.ts'i günceller
npx expo start
```
