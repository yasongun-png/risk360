# Test ortamı kurulumu

Amaç: canlı verinin bir kopyasıyla, canlıdan tamamen ayrı bir Firebase
projesi. Faz 0 değişiklikleri (yeni giriş sistemi, yeni kurallar) önce burada
denenir. Canlı sistem bu süreçte hiç değişmez.

## 1. Test projesini oluşturmak (bir kez)

[Firebase Console](https://console.firebase.google.com) → **Proje ekle**.
Ad örneği: `risk360-test`. Proje kimliğinde `test` geçmesi karışıklığı önler.

1. **Firestore Database → Veritabanı oluştur**
   - Konum: canlı proje ile **aynı bölge**. Canlı projede Firestore → Ayarlar'da görünür.
   - Başlangıç: üretim modu
2. **Storage → Başlayın**. Aynı bölgeyi seçin.
3. **Authentication → Başlayın → Oturum açma yöntemi → Anonim → Etkinleştir.**
   Uygulama bugün anonim oturumla çalışıyor.
4. **Proje ayarları → Genel → Uygulamalarınız → Web uygulaması ekle (`</>`)**.
   Gösterilen `firebaseConfig` değerini bir kenara kopyalayın.
5. Kuralları **canlıdakiyle aynı** yapın. Console'da Firestore → Kurallar,
   ardından Storage → Kurallar sekmesinde, deponun kökündeki `firestore.rules`
   ve `storage.rules` içeriğini yapıştırıp **Yayınla**'ya basın.
   (Yeni Faz 0 kuralları ilk adımda değil, bölüm 5'te kullanılır.)

## 2. Test projesi için yazma yetkili servis hesabı

Google Cloud Console'da, **test** projesinde (sağ üstteki proje seçicisini kontrol edin):

1. **IAM → Hizmet hesapları → Oluştur**. Ad: `risk360-test-yukleme`
2. Roller:
   - `Cloud Datastore User`
   - `Storage Object Admin`
3. JSON anahtarını depo dışına kaydedin. Örnek: `C:\risk360-gizli\test-yukleme.json`

> Bu hesabı **asla** canlı projede oluşturmayın. Canlı projede yalnız
> salt-okunur yedek hesabı bulunur (bkz. YEDEKLEME.md).

## 3. Canlı verinin kopyasını yüklemek

Önce YEDEKLEME.md'deki adımlarla güncel bir yedek alıp doğrulayın. Sonra:

```powershell
cd altyapi
node betikler/geri-yukle.mjs `
  --yedek "C:\Users\<siz>\risk360-yedekler\<klasör>" `
  --hedef risk360-test --onay risk360-test `
  --anahtar C:\risk360-gizli\test-yukleme.json `
  --storage --bucket risk360-test.firebasestorage.app
```

Betiğin korumaları:

- Yedeğin alındığı (canlı) projeye yüklemeyi **reddeder**.
- `--onay` ile hedef proje adının ikinci kez yazılması gerekir.
- Önce yedeği doğrular. Bozuksa hiçbir şey yüklemez.
- Hedef boş değilse durur. Yeniden yüklemek için test veritabanını
  Console'dan temizleyin ya da `--uzerine-yaz` ekleyin.
- Test projesinde **e-posta bildirimlerini kapatır**. Aksi halde testte
  yapılan işlemler gerçek kişilere e-posta gönderirdi.

Bucket adı Console → Storage sayfasının üstünde yazar.
Eski projelerde `<proje>.appspot.com` biçimindedir.

## 4. Uygulamayı test projesine bağlamak

Uygulama hangi projeye bağlanacağını tarayıcıdaki bir ayardan okur
(Ayarlar → Firebase yapılandırması). Bu ayar tarayıcı ve adres başınadır.
Canlı adresteki tarayıcıyı karıştırmamak için:

1. Uygulamayı yerelde çalıştırın:
   `powershell -ExecutionPolicy Bypass -File serve.ps1 -Port 8090`
2. **Ayrı bir tarayıcı profili** açın. Örneğin Chrome'da sağ üstteki profil
   simgesinden "Ekle", profil adı "Risk360 TEST".
3. O profilde **giriş yapmadan önce** `http://localhost:8090/ayarlar.html`
   adresine gidin, test projesinin `firebaseConfig` değerini yapıştırıp kaydedin.
4. Sayfayı yenileyin ve ayarlar sayfasında proje kimliğinin `risk360-test`
   olduğunu doğrulayın. Ancak bundan sonra giriş yapın.

Bilinen durum: Kayıtlardaki fotoğraf ve belge bağlantıları hâlâ **canlı**
Storage'ı gösterir. Test ortamında bu dosyaları görüntülemek canlıyı
değiştirmez. Testte yüklenen ve silinen dosyalar ise test projesindedir.

## 5. Faz 0 kurallarını test projesinde denemek

Uygulamadaki Faz 0 değişiklikleri (FAZ0-KURALLAR.md, "Canlıya almadan
önce") tamamlandıktan sonra:

```powershell
cd altyapi
npx firebase deploy --only firestore:rules,storage --project risk360-test
```

`altyapi/firebase.json` yeni kuralları gösterir. Bu yüzden bu komutta
`--project` değerinin **test** projesi olduğundan emin olun.

Kuralları geri almak için Console'da Firestore → Kurallar sekmesindeki
geçmişten bir önceki sürümü seçip yayınlayın.

## Test kontrol listesi (her rol ile)

- [ ] Admin, düzenleyici, İK ve bakım rolleriyle giriş
- [ ] Her kullanıcı yalnız kendi firmalarını görüyor; başka firmanın verisi hiç görünmüyor
- [ ] Her modülde kayıt ekleme, düzenleme, silme, çöp kutusundan geri getirme
- [ ] Word, Excel ve PPTX çıktıları
- [ ] Fotoğraf ve belge yükleme
- [ ] QR formları (ramak kala, risk bildirimi, iş izni, ekipman kontrol): telefonla gönderim ve kaydın firmaya düşmesi
- [ ] İşlem kayıtları ve giriş kayıtları sayfaları
- [ ] Tarayıcı konsolunda `permission-denied` hatası yok
