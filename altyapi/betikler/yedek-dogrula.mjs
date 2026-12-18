#!/usr/bin/env node
// Bir yedeğin bütünlüğünü denetler: dosya özetleri, belge sayıları, her
// satırın okunabilirliği, Storage dosyalarının boyut ve MD5'i.
// Ağ bağlantısı gerektirmez.
import { readFile } from 'node:fs/promises';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { argumanlar, dosyaOzeti, guvenliYerelYol, hata } from './ortak.mjs';

const YARDIM = `
Kullanım:
  node betikler/yedek-dogrula.mjs --yedek <yedek-klasörü>
`;

async function* satirlar(dosya) {
  const rl = createInterface({ input: createReadStream(dosya), crlfDelay: Infinity });
  for await (const s of rl) if (s) yield s;
}

export async function yedegiDogrula(klasor, { sessiz = false } = {}) {
  const log = sessiz ? () => {} : console.log;
  const sorunlar = [];
  const manifestYolu = join(klasor, 'manifest.json');
  if (!existsSync(manifestYolu)) return { gecerli: false, sorunlar: ['manifest.json yok'] };
  const manifest = JSON.parse(await readFile(manifestYolu, 'utf8'));
  if (manifest.bicim !== 'risk360-yedek/1') sorunlar.push('Bilinmeyen yedek biçimi: ' + manifest.bicim);

  for (const [ad, k] of Object.entries(manifest.firestore)) {
    const dosya = join(klasor, k.dosya);
    if (!existsSync(dosya)) { sorunlar.push(`${ad}: dosya yok`); continue; }
    if (await dosyaOzeti(dosya) !== k.sha256) { sorunlar.push(`${ad}: SHA-256 uyuşmuyor (dosya değişmiş/bozulmuş)`); continue; }
    let n = 0;
    try {
      for await (const s of satirlar(dosya)) {
        const b = JSON.parse(s);
        if (typeof b.yol !== 'string' || typeof b.veri !== 'object') throw new Error('satır ' + (n + 1) + ' biçimsiz');
        n++;
      }
    } catch (e) { sorunlar.push(`${ad}: okunamadı (${e.message})`); continue; }
    if (n !== k.belgeSayisi) sorunlar.push(`${ad}: ${k.belgeSayisi} belge bekleniyordu, ${n} bulundu`);
    else log(`  ✓ ${ad}: ${n} belge`);
  }

  if (manifest.storage) {
    const metaYolu = join(klasor, 'storage', 'dosyalar.ndjson');
    if (!existsSync(metaYolu) || await dosyaOzeti(metaYolu) !== manifest.storage.metaSha256) {
      sorunlar.push('storage: dosyalar.ndjson eksik ya da değişmiş');
    } else {
      let n = 0, hatali = 0;
      for await (const s of satirlar(metaYolu)) {
        const m = JSON.parse(s);
        const yerel = guvenliYerelYol(join(klasor, 'storage', 'dosyalar'), m.ad);
        if (!yerel || !existsSync(yerel) || statSync(yerel).size !== m.boyut
          || (m.md5 && await dosyaOzeti(yerel, 'md5', 'base64') !== m.md5)) {
          hatali++;
          if (hatali <= 10) sorunlar.push(`storage: ${m.ad} eksik ya da bozuk`);
        }
        n++;
      }
      if (hatali > 10) sorunlar.push(`storage: toplam ${hatali} dosya eksik ya da bozuk`);
      if (n !== manifest.storage.dosyaSayisi) sorunlar.push(`storage: ${manifest.storage.dosyaSayisi} dosya bekleniyordu, ${n} bulundu`);
      if (!hatali) log(`  ✓ storage: ${n} dosya`);
    }
  }
  return { gecerli: sorunlar.length === 0, sorunlar, manifest };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = argumanlar({ yedek: { type: 'string' } }, YARDIM);
  if (!a.yedek) { console.log(YARDIM); hata('--yedek zorunlu.'); }
  const klasor = resolve(a.yedek);
  console.log(`Doğrulanıyor: ${klasor}`);
  const { gecerli, sorunlar, manifest } = await yedegiDogrula(klasor);
  if (!gecerli) {
    console.error('\nYEDEK GEÇERSİZ:');
    sorunlar.forEach(s => console.error('  ✗ ' + s));
    process.exit(2);
  }
  console.log(`\nYedek sağlam. Proje: ${manifest.proje}, alınma: ${manifest.baslangic}`);
}
