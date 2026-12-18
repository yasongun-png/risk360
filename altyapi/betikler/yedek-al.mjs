#!/usr/bin/env node
// Risk360 tam yedek: Firestore'daki tüm koleksiyonlar (+ istenirse Storage
// dosyaları) yerel bir klasöre. Kaynak projede YALNIZCA OKUMA yapar.
import { createWriteStream } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { once } from 'node:events';
import { FieldPath } from 'firebase-admin/firestore';
import {
  argumanlar, depoDisindaMi, dosyaOzeti, emulatorMu, guvenliYerelYol, hata, kodla, uygulamaBaslat, zamanEtiketi,
} from './ortak.mjs';

const YARDIM = `
Kullanım:
  node betikler/yedek-al.mjs --proje <firebase-proje-id> [seçenekler]

Seçenekler:
  --proje      Yedeği alınacak Firebase proje kimliği (zorunlu)
  --anahtar    Servis hesabı JSON anahtarı (verilmezse: gcloud auth application-default login)
  --cikti      Yedeklerin yazılacağı üst klasör (varsayılan: ~/risk360-yedekler)
               Depo klasörünün içi KABUL EDİLMEZ (depo herkese açık yayınlanıyor).
  --storage    Storage dosyalarını da indir
  --bucket     Storage bucket adı (varsayılan: <proje>.firebasestorage.app, yoksa <proje>.appspot.com)
  --yuzeysel   Alt koleksiyonları arama (daha hızlı; uygulama alt koleksiyon kullanmıyor)
`;

const a = argumanlar({
  proje: { type: 'string' },
  anahtar: { type: 'string' },
  cikti: { type: 'string', default: join(homedir(), 'risk360-yedekler') },
  storage: { type: 'boolean', default: false },
  bucket: { type: 'string' },
  yuzeysel: { type: 'boolean', default: false },
}, YARDIM);

if (!a.proje) { console.log(YARDIM); hata('--proje zorunlu.'); }
const klasor = resolve(a.cikti, `${a.proje}_${zamanEtiketi()}`);
if (!depoDisindaMi(klasor)) hata('Yedek klasörü depo klasörünün içinde olamaz: ' + klasor);

const { db, storage, kapat } = uygulamaBaslat({ proje: a.proje, anahtar: a.anahtar });
console.log(`Kaynak: ${a.proje}${emulatorMu() ? ' (EMÜLATÖR)' : ''}`);
console.log(`Hedef klasör: ${klasor}\n`);
await mkdir(join(klasor, 'firestore'), { recursive: true });

const manifest = {
  bicim: 'risk360-yedek/1',
  proje: a.proje,
  emulator: emulatorMu(),
  baslangic: new Date().toISOString(),
  firestore: {},
  storage: null,
};

// ---- Firestore ----
async function koleksiyonuYaz(kok, akis, sayac) {
  let son = null;
  for (;;) {
    let sorgu = kok.orderBy(FieldPath.documentId()).limit(500);
    if (son) sorgu = sorgu.startAfter(son);
    const snap = await sorgu.get();
    for (const belge of snap.docs) {
      if (!akis.write(JSON.stringify({ yol: belge.ref.path, veri: kodla(belge.data()) }) + '\n')) await once(akis, 'drain');
      sayac.belge++;
      if (!a.yuzeysel) {
        for (const alt of await belge.ref.listCollections()) {
          sayac.altKoleksiyonlar.add(alt.path.replace(/\/[^/]+\/[^/]+$/, '/*/' + alt.id));
          await koleksiyonuYaz(alt, akis, sayac);
        }
      }
    }
    if (snap.size < 500) break;
    son = snap.docs[snap.docs.length - 1];
    process.stdout.write(`\r  ${kok.path}: ${sayac.belge} belge…`);
  }
}

const koleksiyonlar = await db.listCollections();
if (!koleksiyonlar.length) console.warn('UYARI: Projede hiç koleksiyon bulunamadı. Proje kimliği doğru mu?');
for (const kol of koleksiyonlar) {
  const dosya = join(klasor, 'firestore', `${kol.id}.ndjson`);
  const akis = createWriteStream(dosya);
  const sayac = { belge: 0, altKoleksiyonlar: new Set() };
  await koleksiyonuYaz(kol, akis, sayac);
  akis.end();
  await once(akis, 'finish');
  manifest.firestore[kol.id] = {
    dosya: `firestore/${kol.id}.ndjson`,
    belgeSayisi: sayac.belge,
    altKoleksiyonlar: [...sayac.altKoleksiyonlar],
    bayt: (await stat(dosya)).size,
    sha256: await dosyaOzeti(dosya),
  };
  console.log(`\r  ${kol.id}: ${sayac.belge} belge${sayac.altKoleksiyonlar.size ? ` (alt koleksiyonlar: ${[...sayac.altKoleksiyonlar].join(', ')})` : ''}`);
}

// ---- Storage ----
if (a.storage) {
  const adaylar = a.bucket ? [a.bucket] : [`${a.proje}.firebasestorage.app`, `${a.proje}.appspot.com`];
  let bucket = null;
  for (const ad of adaylar) {
    const b = storage().bucket(ad);
    // Emülatör bucket meta sorgusunu desteklemediğinden listeleme ile yoklanır.
    try { await b.getFiles({ maxResults: 1, autoPaginate: false }); bucket = b; break; } catch (e) { /* sonraki aday */ }
  }
  if (!bucket) hata('Storage bucket bulunamadı: ' + adaylar.join(', ') + ' — --bucket ile belirtin.');
  console.log(`\nStorage: ${bucket.name}`);
  const dosyaKoku = join(klasor, 'storage', 'dosyalar');
  await mkdir(dosyaKoku, { recursive: true });
  const meta = createWriteStream(join(klasor, 'storage', 'dosyalar.ndjson'));
  const ozet = { bucket: bucket.name, dosyaSayisi: 0, bayt: 0, atlananlar: [] };
  const [dosyalar] = await bucket.getFiles({ autoPaginate: true });
  for (const f of dosyalar) {
    const yerel = guvenliYerelYol(dosyaKoku, f.name);
    if (!yerel) { ozet.atlananlar.push(f.name); continue; }
    await mkdir(resolve(yerel, '..'), { recursive: true });
    await f.download({ destination: yerel, validation: 'md5' });
    const m = f.metadata;
    meta.write(JSON.stringify({
      ad: f.name, boyut: Number(m.size), md5: m.md5Hash || null, contentType: m.contentType || null,
      cacheControl: m.cacheControl || null, contentDisposition: m.contentDisposition || null,
      ozelMeta: m.metadata || {},
    }) + '\n');
    ozet.dosyaSayisi++;
    ozet.bayt += Number(m.size);
    if (ozet.dosyaSayisi % 25 === 0) process.stdout.write(`\r  ${ozet.dosyaSayisi}/${dosyalar.length} dosya…`);
  }
  meta.end();
  await once(meta, 'finish');
  ozet.metaSha256 = await dosyaOzeti(join(klasor, 'storage', 'dosyalar.ndjson'));
  manifest.storage = ozet;
  console.log(`\r  ${ozet.dosyaSayisi} dosya, ${(ozet.bayt / 1048576).toFixed(1)} MB`);
  if (ozet.atlananlar.length) console.warn(`  UYARI: Adı güvenli olmayan ${ozet.atlananlar.length} dosya atlandı (manifest.json → storage.atlananlar).`);
}

manifest.bitis = new Date().toISOString();
await writeFile(join(klasor, 'manifest.json'), JSON.stringify(manifest, null, 2));
await kapat();

const toplam = Object.values(manifest.firestore).reduce((t, k) => t + k.belgeSayisi, 0);
console.log(`\nTamam: ${Object.keys(manifest.firestore).length} koleksiyon, ${toplam} belge.`);
console.log(`Yedek: ${klasor}`);
console.log('Sonraki adım: node betikler/yedek-dogrula.mjs --yedek "' + klasor + '"');
