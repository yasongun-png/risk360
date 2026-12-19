# Faz 0: Firma bazlı güvenlik kuralları

Dosyalar: `kurallar/firestore.rules`, `kurallar/storage.rules`
Testler: `testler/kurallar.test.mjs` (34 test) ve `testler/storage-kurallar.test.mjs` (4 test)

> **Durum: TASLAK.** Bu kurallar, uygulamada aşağıdaki "Canlıya almadan önce"
> değişiklikleri yapılmadan deploy edilirse uygulama veriye erişemez. Veri
> silinmez, ama sistem durur. Önce test ortamında denenmeli (TEST-ORTAMI.md).

## Bugün ve Faz 0 sonrası

| | Bugün | Faz 0 sonrası |
|---|---|---|
| Giriş | Şifre tarayıcıda kontrol ediliyor; Firebase'e herkes anonim bağlanıyor | Firebase Authentication (e-posta + şifre) |
| Firma ayrımı | Yalnız ekranda | Sunucuda: kullanıcı yalnız `yetkiler/{uid}.firmalar` içindeki firmaları okur ve yazar |
| Kullanıcı listesi ve şifre özetleri | Uygulamayı açan herkes okuyabiliyor | Şifreler Firebase Auth'ta; liste yalnız giriş yapmış personele açık |
| QR formları | Anonim oturumla firmanın tüm modül verisini okuyup yazabiliyor | Yalnız `gelen_formlar`'a yeni kayıt ekleyebiliyor; firma verisini göremiyor |
| İşlem kayıtları | Herkes okur; değiştirilebilir | Firma bazlı; değiştirilemez ve silinemez; yazan kişinin uid'si sahte olamaz |
| Yetki değiştirme | — | Yalnız sunucu (Admin SDK); kullanıcı kendine yetki veremez |

## Veri modeli değişmiyor

Kurallar mevcut koleksiyonlara ve belge adlarına göre yazıldı (`kucuk_veri`,
`buyuk_veri`, `fotograflar`, `islem_kayitlari`, `cop_kutusu`). Mevcut veri
taşınmaz ve kopyalanmaz. Yalnız üç yeni koleksiyon eklenir:

- `yetkiler/{uid}`: `{ aktif, rol, firmalar: [slug...] }`. Yalnız sunucu yazar.
- `acik_formlar/{slug}`: QR formunun gördüğü firma kartı. Yalnız ad, açık
  form türleri ve logo içerir.
- `gelen_formlar/{id}`: QR formlarından gelen gönderimler.

## Canlıya almadan önce uygulamada yapılması gerekenler

1. **Gerçek giriş.** `core/auth.js` girisYap: `signInWithEmailAndPassword`.
   - Her kullanıcının e-postası olmalı. `veri-analizi.mjs`, e-postası
     eksik kullanıcıları listeler.
   - Kullanıcılar ilk girişte şifre sıfırlama e-postasıyla kendi şifresini belirler.
2. **Kullanıcı taşıma betiği.**
   - Her kullanıcı için Firebase Auth hesabı ve `yetkiler/{uid}` belgesi açılır.
     İçerik `analiz/yetki-onizleme.json` ile aynıdır.
   - Ardından `isg_kullanicilar` kaydındaki `sifre` alanları silinir.
3. **Kullanıcı yönetimi** (`kullanicilar.html`, firma ekleme ve ortak admin
   ekleme): Kullanıcı oluşturma ve yetki değiştirme bir Cloud Function
   üzerinden yapılır, çünkü yetki belgesini istemci yazamaz. Yeni firma
   oluşturulduğunda firma, oluşturan kişinin yetkisine eklenir.
4. **İşlem kaydı, çöp kutusu ve giriş kayıtları** (`core/data.js`, `core/auth.js`):
   her belgeye `uid: firebase.auth().currentUser.uid` eklenir. Terk edilmiş
   oturumları kapatma (`_oturumEskiAcikKayitlariKapat`) girişten **sonra** çalışır.
5. **İşlem kayıtları ve çöp kutusu sayfaları:** sorgulara
   `where('firmaSlug', 'in', [kullanıcının firmaları])` eklenir (sorgu başına
   en fazla 30 firma). Bunun için `(firmaSlug, zaman desc)` bileşik indeksi oluşturulur.
6. **QR formları** (`ramak-kala-bildir.html`, `risk-bildir.html`,
   `is-izni-bildir.html`, `ekipman-kontrol-bildir.html`):
   - Firma bilgisini `isg_firmalar` yerine `acik_formlar/{slug}` belgesinden okur.
   - Gönderimi `gelen_formlar`'a, fotoğrafı Storage'da `gelen/<firma>/` altına yazar.
   - Bir Cloud Function gelen formu firmanın modül verisine **otomatik** işler
     ve bildirimi oluşturur. Bu sayede sahadaki iş akışı bugünkü gibi kalır.
     Cloud Functions için Blaze (kullandıkça öde) planı gerekir.
7. **Veri düzeltmeleri:** `veri-analizi.mjs` raporundaki erişilemez
   belgeler giderilir: kimliği `isg_<firma>_<modül>` biçiminde olmayan ya da
   firma alanı boş/uyuşmayan belgeler.

## Canlıya alma (test ortamında başarıyla denendikten sonra)

1. Mesai dışı bir bakım penceresi duyurulur.
2. Yeni yedek alınır ve doğrulanır (YEDEKLEME.md).
3. Uygulamanın yeni sürümü yayınlanır, kullanıcılar ve yetkiler taşınır.
4. Kurallar deploy edilir: `npx firebase deploy --only firestore:rules,storage --project <CANLI-PROJE-ID>`
5. Test kontrol listesi (TEST-ORTAMI.md) canlıda kısaca tekrarlanır.
6. **Geri dönüş:** Console → Firestore → Kurallar → geçmişten önceki sürüm
   → Yayınla. Bu birkaç dakika sürer. Veri hiçbir adımda silinmez.

## Faz 0'dan sonra kalan açıklar (Faz 1'de kapanacak)

- `isg_kullanicilar` ve `isg_firmalar` tek belge. Tüm firmaların kullanıcı
  ve firma listesi, giriş yapmış her personele görünür. Bir firmanın admini
  bu listeyi bütün olarak yazdığı için başka firmanın kaydını da değiştirebilir.
- Firma içindeki rol kısıtları (örneğin İK'nın yalnız personel ve eğitim
  modüllerine eklemesi) hâlâ yalnız ekranda uygulanıyor. Modül verisi tek
  belgede tutulduğu için kayıt bazında kural yazılamıyor.
- Storage yollarında firma bilgisi yok (`risk/<kayitId>/...`). Dosyalar
  firma bazında değil, "aktif personel" düzeyinde korunuyor.
- Sağlık modülü için ayrı erişim rolü (KVKK) Faz 3 kapsamında.
