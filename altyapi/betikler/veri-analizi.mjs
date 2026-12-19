#!/usr/bin/env node
// Bir yedeği (ağ bağlantısı olmadan) inceleyip Faz 0 geçişine hazırlık
// raporu çıkarır. Analiz kodu uygulamadaki "Geçiş Hazırlık Raporu" ile
// ortaktır: core/gecis-analizi.js
// Rapor yedek klasörünün içine yazılır (depo dışında); kişisel veri içerir.
import { createReadStream } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline';
import { join, resolve } from 'node:path';
import { argumanlar, hata } from './ortak.mjs';

const require = createRequire(import.meta.url);
const { gecisAnaliziYap, gecisOzetMetni } = require('../../core/gecis-analizi.js');

const YARDIM = `
Kullanım:
  node betikler/veri-analizi.mjs --yedek <yedek-klasörü>
`;
const a = argumanlar({ yedek: { type: 'string' } }, YARDIM);
if (!a.yedek) { console.log(YARDIM); hata('--yedek zorunlu.'); }
const klasor = resolve(a.yedek);
const manifest = JSON.parse(await readFile(join(klasor, 'manifest.json'), 'utf8'));

// Analiz yalnız birkaç alana bakar; büyük içerik (fotoğraf verisi, çöp
// kutusundaki kayıtlar) bellekte tutulmaz.
const GEREKLI_ALANLAR = {
  fotograflar: ['firma'],
  islem_kayitlari: ['firmaSlug', 'uid'],
  cop_kutusu: ['firmaSlug', 'uid'],
  giris_kayitlari: ['uid'],
  buyuk_veri: ['firma'],
};
const koleksiyonlar = {};
for (const [ad, k] of Object.entries(manifest.firestore)) {
  const liste = koleksiyonlar[ad] = [];
  const rl = createInterface({ input: createReadStream(join(klasor, k.dosya)), crlfDelay: Infinity });
  for await (const s of rl) {
    if (!s) continue;
    const { yol, veri } = JSON.parse(s);
    const alanlar = GEREKLI_ALANLAR[ad];
    liste.push({
      id: yol.split('/').pop(),
      veri: alanlar ? Object.fromEntries(alanlar.map(f => [f, veri[f]])) : veri,
      bayt: Buffer.byteLength(s),
    });
  }
}

const rapor = gecisAnaliziYap({
  proje: manifest.proje,
  tarih: manifest.baslangic,
  koleksiyonlar,
  altKoleksiyonlar: Object.values(manifest.firestore).flatMap(v => v.altKoleksiyonlar || []),
});

const cikti = join(klasor, 'analiz');
await mkdir(cikti, { recursive: true });
const { yetkiOnizleme, epostasizKullanicilar, firmasizKullanicilar, ...ozet } = rapor;
await writeFile(join(cikti, 'analiz-raporu.json'), JSON.stringify(ozet, null, 2));
await writeFile(join(cikti, 'yetki-onizleme.json'), JSON.stringify(yetkiOnizleme, null, 2));
await writeFile(join(cikti, 'ozet.txt'), gecisOzetMetni(rapor) + '\n');

console.log('\n' + gecisOzetMetni(rapor));
console.log('\nFirma verisi (buyuk_veri) firma başına:');
for (const [f, v] of Object.entries(rapor.buyukVeri.firmaBasina).sort()) console.log(`  ${f.padEnd(30)} ${String(v.belge).padStart(4)} belge  ${(v.bayt / 1024).toFixed(0).padStart(7)} KB`);
console.log(`\nAyrıntılar (kişisel veri içerir, paylaşmayın): ${cikti}`);
