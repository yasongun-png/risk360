# Risk360 altyapı araçları (Faz 0 hazırlığı)

Bu klasördeki hiçbir şey canlı sistemi değiştirmez. Uygulama (kök klasördeki
HTML/JS dosyaları) bu klasörü kullanmaz.

| Belge | Ne için |
|---|---|
| **Uygulamadaki 💾 Yedek Al sayfası** | En kolay yol: admin olarak tek tıkla yedek (dosya + isteğe bağlı yedek Firebase projesi) |
| [YEDEK-PROJESI.md](YEDEK-PROJESI.md) | Yedeklerin yazılacağı ayrı Firebase projesinin kurulumu |
| [YEDEKLEME.md](YEDEKLEME.md) | Komut satırından tam yedek (Storage dosyaları dahil), doğrulama ve analiz |
| [TEST-ORTAMI.md](TEST-ORTAMI.md) | Canlı verinin kopyasıyla ayrı bir test projesi kurmak |
| [FAZ0-KURALLAR.md](FAZ0-KURALLAR.md) | Yeni (firma bazlı) güvenlik kuralları; canlıya almadan önce uygulamada yapılması gerekenler |

## İçerik

```
altyapi/
  betikler/
    yedek-al.mjs        Firestore (+ Storage) tam yedek — kaynakta yalnız OKUR
    yedek-dogrula.mjs   Yedeğin bütünlük kontrolü (SHA-256, belge sayısı, MD5)
    veri-analizi.mjs    Yedekten Faz 0 geçiş raporu (ağ bağlantısı gerekmez)
    geri-yukle.mjs      Yedeği TEST projesine yükler; canlı projeye yüklemeyi reddeder
    tek-dosyadan-ac.mjs Yedek Al sayfasının indirdiği dosyayı klasör biçimine açar ve doğrular
    firestore-yedeginden-indir.mjs  Yedek projesindeki bir yedeği indirir ve doğrular
  kurallar/
    firestore.rules     Faz 0 hedef Firestore kuralları (TASLAK — canlıya deploy etmeyin)
    storage.rules       Faz 0 hedef Storage kuralları (TASLAK)
    yedek-projesi.rules Yedek projesinin kuralları (yalnız ekleme)
  testler/              Emülatör testleri (54 test)
  firebase.json         Yalnız yerel emülatör ayarı
```

## Kurulum

- Node.js 20 veya üstü
- Testler için: Java 25 veya üstü (Firebase emülatörü bunu istiyor)

```powershell
cd altyapi
npm install
npm test          # kurallar + yedekleme testleri, emülatörde (internet/canlı proje gerekmez)
```

## Güvenlik notları

- **Depo herkese açık** (GitHub Pages ile yayınlanıyor). Yedekleri, servis
  hesabı anahtarlarını ve analiz raporlarını asla depo klasörüne koymayın.
  Betikler depo içine yedek yazmayı ve depo içindeki bir anahtarı kullanmayı reddeder.
- Yedekler kişisel ve sağlık verisi içerir (KVKK kapsamında özel nitelikli veri).
  Şifreli bir diskte saklayın ve kimseyle paylaşmayın.
