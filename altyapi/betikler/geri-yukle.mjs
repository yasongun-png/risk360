#!/usr/bin/env node
// Bir yedeği TEST projesine (ya da emülatöre) yükler.
// Yedeğin alındığı (canlı) projeye yüklemeyi REDDEDER.
import { createReadStream, existsSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { join, resolve } from 'node:path';
import { argumanlar, coz, emulatorMu, guvenliYerelYol, hata, uygulamaBaslat } from './ortak.mjs';
import { yedegiDogrula } from './yedek-dogrula.mjs';

const YARDIM = `
Kullanım:
  node betikler/geri-yukle.mjs --yedek <klasör> --hedef <test-proje-id> --onay <test-proje-id> [seçenekler]

Seçenekler:
  --yedek        yedek-al.mjs ile alınmış yedek klasörü (zorunlu)
  --hedef        Yüklenecek TEST projesinin kimliği (zorunlu). Yedeğin alındığı proje olamaz.
  --onay         Yanlışlıkla çalıştırmaya karşı hedef proje kimliğini bir kez daha yazın (zorunlu)
  --anahtar      Hedef projenin servis hesabı JSON anahtarı
  --storage      Storage dosyalarını da yükle
  --bucket       Hedef bucket (varsayılan: <hedef>.firebasestorage.app)
  --uzerine-yaz  Hedef Firestore boş değilse de devam et (aynı kimlikli belgelerin üzerine yazar)
  --epostayi-acik-birak
                 E-posta bildirimlerini KAPATMA. Varsayılan olarak test projesinde e-posta
                 gönderimi kapatılır; yoksa testte yapılan işlemler gerçek kişilere e-posta atar.
`;

const a = argumanlar({
  yedek: { type: 'string' },
  hedef: { type: 'string' },
  onay: { type: 'string' },
  anahtar: { type: 'string' },
  storage: { type: 'boolean', default: false },
  bucket: { type: 'string' },
  'uzerine-yaz': { type: 'boolean', default: false },
  'epostayi-acik-birak': { type: 'boolean', default: false },
}, YARDIM);

if (!a.yedek || !a.hedef) { console.log(YARDIM); hata('--yedek ve --hedef zorunlu.'); }
if (a.onay !== a.hedef) hata('--onay, --hedef ile aynı olmalı (yanlış projeye yüklemeyi önlemek için).');

const klasor = resolve(a.yedek);
console.log('Yedek doğrulanıyor…');
const { gecerli, sorunlar, manifest } = await yedegiDogrula(klasor, { sessiz: true });
if (!gecerli) hata('Yedek geçersiz, yükleme yapılmadı:\n  ' + sorunlar.join('\n  '));
if (manifest.proje === a.hedef) {
  hata(`Hedef (${a.hedef}) yedeğin alındığı proje ile aynı. Bu betik canlı projeye geri yükleme yapmaz.`);
}

const { db, storage, kapat } = uygulamaBaslat({ proje: a.hedef, anahtar: a.anahtar, ad: 'hedef' });
console.log(`Hedef: ${a.hedef}${emulatorMu() ? ' (EMÜLATÖR)' : ''}`);

if ((await db.listCollections()).length && !a['uzerine-yaz']) {
  hata('Hedef Firestore boş değil. Emin iseniz --uzerine-yaz ekleyin.');
}

// ---- Firestore ----
const yazici = db.bulkWriter();
let hataSayisi = 0;
yazici.onWriteError(e => {
  if (e.failedAttempts < 5) return true;
  hataSayisi++;
  console.error(`  ✗ ${e.documentRef.path}: ${e.message}`);
  return false;
});
for (const [ad, k] of Object.entries(manifest.firestore)) {
  let n = 0;
  const rl = createInterface({ input: createReadStream(join(klasor, k.dosya)), crlfDelay: Infinity });
  for await (const s of rl) {
    if (!s) continue;
    const { yol, veri } = JSON.parse(s);
    yazici.set(db.doc(yol), coz(veri, db));
    if (++n % 500 === 0) { await yazici.flush(); process.stdout.write(`\r  ${ad}: ${n}/${k.belgeSayisi}`); }
  }
  await yazici.flush();
  console.log(`\r  ${ad}: ${n} belge yüklendi`);
}
await yazici.close();

// Test ortamından gerçek kişilere e-posta gitmesin (bkz. core/eposta.js).
if (!a['epostayi-acik-birak']) {
  const ref = db.doc('kucuk_veri/isg_eposta_config');
  const snap = await ref.get();
  if (snap.exists && snap.data().deger && snap.data().deger.aktif) {
    await ref.update({ 'deger.aktif': false });
    console.log('  E-posta bildirimleri test projesinde KAPATILDI (isg_eposta_config.aktif = false).');
  }
}

// ---- Storage ----
if (a.storage && manifest.storage) {
  const bucket = storage().bucket(a.bucket || `${a.hedef}.firebasestorage.app`);
  const dosyaKoku = join(klasor, 'storage', 'dosyalar');
  let n = 0;
  const rl = createInterface({ input: createReadStream(join(klasor, 'storage', 'dosyalar.ndjson')), crlfDelay: Infinity });
  for await (const s of rl) {
    if (!s) continue;
    const m = JSON.parse(s);
    const yerel = guvenliYerelYol(dosyaKoku, m.ad);
    if (!yerel || !existsSync(yerel)) { hataSayisi++; continue; }
    // Özel meta (firebaseStorageDownloadTokens dahil) korunur; böylece
    // kayıtlardaki indirme bağlantılarının token kısmı test projesinde de geçerli olur.
    await bucket.upload(yerel, {
      destination: m.ad,
      metadata: {
        contentType: m.contentType || undefined,
        cacheControl: m.cacheControl || undefined,
        contentDisposition: m.contentDisposition || undefined,
        metadata: m.ozelMeta || {},
      },
    });
    if (++n % 25 === 0) process.stdout.write(`\r  storage: ${n}/${manifest.storage.dosyaSayisi}`);
  }
  console.log(`\r  storage: ${n} dosya yüklendi (${bucket.name})`);
}

await kapat();
if (hataSayisi) hata(`${hataSayisi} öğe yüklenemedi (yukarıya bakın).`);
console.log('\nTamam. Not: kayıtlardaki Storage indirme adresleri hâlâ CANLI bucket\'ı gösterir; test projesinde bu adresler canlı dosyaları açar.');
