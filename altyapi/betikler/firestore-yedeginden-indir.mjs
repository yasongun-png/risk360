#!/usr/bin/env node
// Yedek Firebase projesindeki ("Yedek Al" sayfasının yazdığı) bir yedeği
// indirir, parçalarını birleştirir, özetlerini doğrular ve diğer betiklerin
// kullandığı klasör biçimine yazar. Yedek projesinde yalnızca OKUMA yapar.
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { argumanlar, depoDisindaMi, emulatorMu, hata, uygulamaBaslat, zamanEtiketi } from './ortak.mjs';
import { yedegiDogrula } from './yedek-dogrula.mjs';

const YARDIM = `
Kullanım:
  node betikler/firestore-yedeginden-indir.mjs --proje <yedek-proje-id> --anahtar <servis-hesabi.json> [--yedek-no <no>]

  --proje     Yedek projesinin kimliği (canlı proje DEĞİL)
  --anahtar   Yedek projesinin salt-okunur servis hesabı anahtarı
  --yedek-no  İndirilecek yedek; verilmezse yedekler listelenir ve en yenisi indirilir
  --listele   Yalnızca yedekleri listele
  --cikti     Varsayılan: ~/risk360-yedekler (depo klasörünün içi kabul edilmez)
`;
const a = argumanlar({
  proje: { type: 'string' },
  anahtar: { type: 'string' },
  'yedek-no': { type: 'string' },
  listele: { type: 'boolean', default: false },
  cikti: { type: 'string', default: join(homedir(), 'risk360-yedekler') },
}, YARDIM);
if (!a.proje) { console.log(YARDIM); hata('--proje zorunlu.'); }

const { db, kapat } = uygulamaBaslat({ proje: a.proje, anahtar: a.anahtar });
console.log(`Yedek projesi: ${a.proje}${emulatorMu() ? ' (EMÜLATÖR)' : ''}`);

const ozetler = (await db.collection('yedekler').get()).docs
  .map(d => ({ id: d.id, ...d.data() }))
  .sort((x, y) => String(y.baslangic).localeCompare(String(x.baslangic)));
if (!ozetler.length) hata('Bu projede tamamlanmış yedek yok.');

console.log('\nTamamlanmış yedekler (en yeni üstte):');
for (const o of ozetler.slice(0, 20)) {
  const toplam = Object.values(o.koleksiyonlar || {}).reduce((t, k) => t + (k.belgeSayisi || 0), 0);
  console.log(`  ${o.id}   ${o.baslangic}   ${toplam} kayıt   alan: ${o.alan || '-'}   kaynak: ${o.proje}`);
}
if (ozetler.length > 20) console.log(`  … ve ${ozetler.length - 20} yedek daha`);
if (a.listele) { await kapat(); process.exit(0); }

const ozet = a['yedek-no'] ? ozetler.find(o => o.id === a['yedek-no']) : ozetler[0];
if (!ozet) hata('Yedek bulunamadı: ' + a['yedek-no']);
if (ozet.bicim !== 'risk360-yedek-firestore/1') hata('Bilinmeyen yedek biçimi: ' + ozet.bicim);
console.log(`\nİndiriliyor: ${ozet.id}`);

const klasor = resolve(a.cikti, `${ozet.proje}_${zamanEtiketi(new Date(ozet.baslangic))}_yedekprojesi`);
if (!depoDisindaMi(klasor)) hata('Çıktı klasörü depo klasörünün içinde olamaz: ' + klasor);
if (existsSync(klasor)) hata('Bu yedek zaten indirilmiş: ' + klasor);

// Parçaları koleksiyon → sıra → parça olarak topla.
const parcalar = {};
let son = null, okunan = 0;
for (;;) {
  let sorgu = db.collection('yedekler').doc(ozet.id).collection('belgeler').orderBy('__name__').limit(500);
  if (son) sorgu = sorgu.startAfter(son);
  const snap = await sorgu.get();
  for (const d of snap.docs) {
    const { k, s, p, n, m } = d.data();
    const satirlar = parcalar[k] ||= [];
    const satir = satirlar[s] ||= { n, parca: [] };
    satir.parca[p] = m;
  }
  okunan += snap.size;
  process.stdout.write(`\r  ${okunan} parça okundu…`);
  if (snap.size < 500) break;
  son = snap.docs[snap.docs.length - 1];
}
console.log();
await kapat();

await mkdir(join(klasor, 'firestore'), { recursive: true });
const manifest = {
  bicim: 'risk360-yedek/1',
  kaynak: `yedek projesi ${a.proje}, yedek no ${ozet.id}`,
  proje: ozet.proje, alan: ozet.alan || '', emulator: false,
  baslangic: ozet.baslangic, bitis: ozet.bitis, firestore: {}, storage: null,
};
for (const [ad, k] of Object.entries(ozet.koleksiyonlar)) {
  const satirlar = parcalar[ad] || [];
  if (satirlar.length !== k.belgeSayisi) hata(`${ad}: ${k.belgeSayisi} kayıt bekleniyordu, ${satirlar.length} bulundu.`);
  const metin = satirlar.map((satir, i) => {
    if (!satir) hata(`${ad}: ${i}. kayıt eksik.`);
    for (let p = 0; p < satir.n; p++) if (typeof satir.parca[p] !== 'string') hata(`${ad}: ${i}. kaydın ${p}. parçası eksik.`);
    return satir.parca.join('');
  }).join('');
  const dosya = `firestore/${ad}.ndjson`;
  await writeFile(join(klasor, dosya), metin);
  manifest.firestore[ad] = { dosya, belgeSayisi: k.belgeSayisi, altKoleksiyonlar: [], bayt: Buffer.byteLength(metin), sha256: k.sha256 };
}
await writeFile(join(klasor, 'manifest.json'), JSON.stringify(manifest, null, 2));

const { gecerli, sorunlar } = await yedegiDogrula(klasor);
if (!gecerli) hata('İndirilen yedek doğrulanamadı:\n  ' + sorunlar.join('\n  '));
console.log(`\nYedek sağlam ve indirildi: ${klasor}`);
