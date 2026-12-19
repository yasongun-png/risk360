#!/usr/bin/env node
// Uygulamadaki "Yedek Al" sayfasının (yedek-al.html) indirdiği tek dosyalık
// yedeği, diğer betiklerin kullandığı klasör biçimine açar ve doğrular.
// Ağ bağlantısı gerektirmez.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { argumanlar, depoDisindaMi, hata, zamanEtiketi } from './ortak.mjs';
import { yedegiDogrula } from './yedek-dogrula.mjs';

const YARDIM = `
Kullanım:
  node betikler/tek-dosyadan-ac.mjs --dosya <risk360-yedek_....json> [--cikti <üst klasör>]

  --cikti  Varsayılan: ~/risk360-yedekler (depo klasörünün içi kabul edilmez)
`;
const a = argumanlar({
  dosya: { type: 'string' },
  cikti: { type: 'string', default: join(homedir(), 'risk360-yedekler') },
}, YARDIM);
if (!a.dosya) { console.log(YARDIM); hata('--dosya zorunlu.'); }
if (!existsSync(a.dosya)) hata('Dosya bulunamadı: ' + a.dosya);

let tek;
try { tek = JSON.parse(await readFile(a.dosya, 'utf8')); } catch (e) { hata('Dosya okunamadı ya da yarım inmiş: ' + e.message); }
if (tek.bicim !== 'risk360-yedek-tek/1') hata('Bu bir Risk360 "Yedek Al" dosyası değil (biçim: ' + tek.bicim + ').');

const klasor = resolve(a.cikti, `${tek.proje}_${zamanEtiketi(new Date(tek.baslangic))}_uygulama`);
if (!depoDisindaMi(klasor)) hata('Çıktı klasörü depo klasörünün içinde olamaz: ' + klasor);
if (existsSync(klasor)) hata('Bu yedek zaten açılmış: ' + klasor);
await mkdir(join(klasor, 'firestore'), { recursive: true });

const manifest = {
  bicim: 'risk360-yedek/1',
  kaynak: 'uygulama Yedek Al sayfası (' + basename(a.dosya) + ')',
  proje: tek.proje,
  alan: tek.alan || '',
  emulator: false,
  baslangic: tek.baslangic,
  bitis: tek.bitis,
  firestore: {},
  storage: null,
};
for (const [ad, k] of Object.entries(tek.koleksiyonlar)) {
  const dosya = `firestore/${ad}.ndjson`;
  await writeFile(join(klasor, dosya), k.satirlar);
  manifest.firestore[ad] = {
    dosya, belgeSayisi: k.belgeSayisi, altKoleksiyonlar: [],
    bayt: Buffer.byteLength(k.satirlar), sha256: k.sha256,
  };
}
await writeFile(join(klasor, 'manifest.json'), JSON.stringify(manifest, null, 2));

const { gecerli, sorunlar } = await yedegiDogrula(klasor);
if (!gecerli) hata('Yedek dosyası bozuk:\n  ' + sorunlar.join('\n  '));
console.log(`\nYedek sağlam ve açıldı: ${klasor}`);
console.log('Analiz için: node betikler/veri-analizi.mjs --yedek "' + klasor + '"');
