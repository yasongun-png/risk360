# Risk360 altyapı araçları (Faz 0 hazırlığı)

Bu klasördeki hiçbir şey canlı sistemi değiştirmez. Uygulama (kök klasördeki
HTML/JS dosyaları) bu klasörü kullanmaz.

| Belge | Ne için |
|---|---|
| [YEDEKLEME.md](YEDEKLEME.md) | Canlı verinin tam yedeğini almak, doğrulamak ve analiz etmek |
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
  kurallar/
    firestore.rules     Faz 0 hedef Firestore kuralları (TASLAK — canlıya deploy etmeyin)
    storage.rules       Faz 0 hedef Storage kuralları (TASLAK)
  testler/              Emülatör testleri (46 test)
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
