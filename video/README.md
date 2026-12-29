# Tanıtım Videosu Stüdyosu

Sunucu ve API anahtarı gerektirmeyen, tarayıcıda çalışan tanıtım videosu üreticisi.

Yerelde çalıştırmak: depo kökünde `python3 -m http.server` → http://localhost:8000/video/
(dosyayı çift tıklayarak açmak çalışmaz).

- Video, logo ve müzik dosyaları bilgisayardan çıkmaz. Seçilen konum ve adres araması OpenStreetMap servislerine gider.
- Video gerçek zamanlı kaydedilir: 1 dakikalık video yaklaşık 1 dakika sürer ve sekme önde kalmalıdır.
- Tarayıcı destekliyorsa MP4, desteklemiyorsa WebM üretir.
- Yer araması çalışmazsa yerler "Haritadan seç" ile elle eklenebilir.
- Yazı tipleri (OFL) ve ikonlar (Lucide, ISC) `vendor/` altında.
- Mesafeler kuş uçuşudur, yürüme süresi tahmindir.
- OpenStreetMap'in ücretsiz servisleri yoğun kullanım için değildir: https://operations.osmfoundation.org/policies/tiles/
