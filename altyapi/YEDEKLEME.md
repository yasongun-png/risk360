# Canlı verinin yedeğini almak

> **Kolay yol:** Uygulamada admin olarak **Kontrol Paneli → 💾 Yedek Al**.
> Kurulum gerekmez. Aşağıdaki komut satırı yolu, Storage'daki fotoğraf ve
> belge dosyalarını da almak gerektiğinde kullanılır.
>
> Yedek Al sayfasının dosyasını analiz etmek için önce klasöre açın:
> `node betikler/tek-dosyadan-ac.mjs --dosya risk360-yedek_....json`

Yedek alma betiği canlı projede **yalnızca okuma** yapar. Bunu yetki
düzeyinde de garanti etmek için aşağıda salt-okunur bir servis hesabı
kullanılır: bu hesapla yazma yapılamaz.

İki bağımsız yedek önerilir:

1. **Yerel yedek** (bu betikler): JSON dosyaları. Her makinede açılabilir ve
   test ortamına yüklenebilir. Ücretsiz Spark planında da çalışır.
2. **Google yönetimli dışa aktarım** (`gcloud firestore export`): Google'ın
   kendi biçimi. Blaze planı ve bir Cloud Storage bucket'ı gerektirir.

## 1. Salt-okunur servis hesabı (bir kez)

Google Cloud Console'da, canlı projede:

1. **IAM ve Yönetici → Hizmet hesapları → Hizmet hesabı oluştur**. Ad: `risk360-yedek-okuma`
2. Roller:
   - `Cloud Datastore Viewer` (Firestore okuma)
   - `Storage Object Viewer` (Storage okuma)
3. **Anahtarlar → Anahtar ekle → JSON**. İnen dosyayı depo **dışında** bir
   klasöre koyun. Örnek: `C:\risk360-gizli\yedek-okuma.json`

> Bu anahtar, tüm firmaların verisini okuyabilir. Kimseyle paylaşmayın.
> İşiniz bitince Console'dan silebilir, gerektiğinde yenisini oluşturabilirsiniz.

## 2. Yedeği almak

```powershell
cd altyapi
npm install
node betikler/yedek-al.mjs --proje <CANLI-PROJE-ID> --anahtar C:\risk360-gizli\yedek-okuma.json --storage
```

- Proje kimliği `core/data.js` içindeki `VARSAYILAN_FIREBASE_CONFIG.projectId` değeridir.
- Yedek varsayılan olarak `~/risk360-yedekler/<proje>_<tarih>/` klasörüne
  yazılır (Windows'ta `C:\Users\<siz>\risk360-yedekler\...`). Başka bir klasör
  için `--cikti` kullanın.
- `--storage`: fotoğraf ve belgeleri de indirir. Daha uzun sürer.
- Mesai dışında alın. Yedek sırasında yapılan bir değişiklik, yedekte
  kısmen yer alabilir.

Yedek klasörünün içeriği:

```
manifest.json                 koleksiyonlar, belge sayıları, SHA-256 özetleri
firestore/<koleksiyon>.ndjson her satır bir belge (tarih/konum/ikili veri türleri korunur)
storage/dosyalar/...          Storage dosyaları (aynı klasör yapısıyla)
storage/dosyalar.ndjson       dosya meta bilgisi (indirme token'ları dahil)
```

## 3. Doğrulamak

```powershell
node betikler/yedek-dogrula.mjs --yedek "C:\Users\<siz>\risk360-yedekler\<klasör>"
```

Her dosyanın özetini, belge sayısını ve Storage dosyalarının MD5 değerini
kontrol eder. "Yedek sağlam" yazmıyorsa yedeği yeniden alın.

## 4. Analiz raporu (Faz 0 hazırlığı)

```powershell
node betikler/veri-analizi.mjs --yedek "C:\Users\<siz>\risk360-yedekler\<klasör>"
```

Ağ bağlantısı gerektirmez. Ekrana bir özet yazar, ayrıntıları yedek
klasöründeki `analiz/` alt klasörüne koyar:

- `analiz-raporu.json`: koleksiyonlar, firma başına veri miktarı, yeni kurallarla
  erişilemez kalacak belgeler ve geçişten önce çözülmesi gerekenler
- `yetki-onizleme.json`: her kullanıcı için oluşacak yetki belgesi (rol ve
  firmalar), e-postası olmayan kullanıcılar

Ekranda görünen **"GEÇİŞTEN ÖNCE ÇÖZÜLMESİ GEREKENLER"** listesi, Faz 0'ın
yapılacaklar listesidir.

## 5. Google yönetimli dışa aktarım (isteğe bağlı, Blaze planı)

```powershell
gcloud auth login
gcloud firestore export gs://<YEDEK-BUCKET>/risk360/$(Get-Date -Format yyyy-MM-dd) --project <CANLI-PROJE-ID>
```

Bu komut için hesabınızda `Cloud Datastore Import Export Admin` rolü ve
bucket'a yazma izni gerekir. Geri yükleme `gcloud firestore import` ile
yapılır. Bunu yalnız test projesine yapın.

## Saklama

- En az iki kopya tutun: yerel diskte ve şifreli bir harici diskte veya bulutta.
- Faz 0 ve Faz 1'deki her canlı değişiklikten hemen önce yeni bir yedek alın.
- Eski yedekleri KVKK saklama politikanıza göre silin.
