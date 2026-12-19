# Yedek Firebase projesi kurulumu (bir kez, ~10 dakika)

Uygulamadaki **Yedek Al** sayfası yedeği, dosyaya kaydetmenin yanında ayrı bir
Firebase projesine de yazabilir. Bu projeye uygulama yalnızca **ekleme**
yapabilir: yazılan yedekleri okuyamaz, değiştiremez, silemez.

## 1. Projeyi oluşturun

1. https://console.firebase.google.com → **Proje ekle**
   - Ad: `risk360-yedek`
   - Google Analytics: kapalı
2. Sol menü → **Firestore Database → Veritabanı oluştur**
   - Konum: canlı projeyle aynı bölge (canlı projede Firestore → Ayarlar'da yazar)
   - **Üretim modu**
3. Sol menü → **Authentication → Başlayın → Oturum açma yöntemi → Anonim → Etkinleştir → Kaydet**

## 2. Kuralları yapıştırın

**Firestore Database → Kurallar** sekmesindeki her şeyi silin. Yerine
`altyapi/kurallar/yedek-projesi.rules` dosyasının içeriğini yapıştırıp
**Yayınla**'ya basın.

> Bu kuralları **canlı projeye değil**, yalnızca yedek projesine yapıştırın.

## 3. Uygulamaya bağlayın

1. **Proje ayarları** (sol üstteki dişli) → **Genel** → aşağıda **Uygulamalarınız** → **`</>`** (Web)
   - Takma ad: `risk360`, Hosting işaretlemeyin → **Uygulamayı kaydet**
2. Ekranda çıkan `const firebaseConfig = { ... };` bloğunu kopyalayın.
3. Risk360'ta admin olarak **Kontrol Paneli → 💾 Yedek Al** sayfasına gidin.
   "Yedek Firebase projesi" kutusuna yapıştırıp **Kaydet**'e basın.

Bu ayar tarayıcıya kaydedilir. Yedeği başka bir bilgisayardan alacaksanız
3. adımı orada da yapın.

## Bilinmesi gerekenler

- **Kapasite:** Ücretsiz planda 1 GB alan var. Her yedek, uygulamadaki veri
  kadar yer kaplar (sayfadaki sonuçta boyutu yazar). Uygulama eski yedekleri
  silemez. Alan dolmaya yaklaşınca Console'da Firestore → `yedekler`
  altından eski yedekleri elle silin.
- **Yarım yedek:** Her yedeğin özet belgesi en son yazılır. Bağlantı
  koparsa özet oluşmaz ve o yedek listede hiç görünmez.
- **Yedeği geri almak:** Console'da yedekleri görebilirsiniz. Bilgisayara
  indirmek için `betikler/firestore-yedeginden-indir.mjs` kullanılır.
  Bunun için yedek projesinde salt-okunur bir servis hesabı gerekir
  (`Cloud Datastore Viewer` rolü). İhtiyaç olduğunda birlikte yaparız.
- Yedek projesine erişimi olan Google hesaplarını az tutun. Yedekte tüm
  firmaların kişisel ve sağlık bilgileri var.
