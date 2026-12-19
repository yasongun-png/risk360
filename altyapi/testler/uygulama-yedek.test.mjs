// Uygulamadaki "Yedek Al" sayfasının çekirdeği (core/yedek.js) için uçtan uca
// test: bugünkü canlı kurallarla (kök firestore.rules) anonim oturumdan okuma,
// tek dosya → klasör dönüşümü, yedek projesine yazma ve oradan geri indirme.
// Hepsinin sonucu, Node betiği yedek-al.mjs'in çıktısıyla BİREBİR aynı olmalı.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { promisify } from 'node:util';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';

const require = createRequire(import.meta.url);
const { yedekOlustur, yedegiFirestoreaYaz } = require('../../core/yedek.js');
const { gecisAnaliziYap, gecisOzetMetni, yedektenAnalizGirdisi } = require('../../core/gecis-analizi.js');
const calistir = promisify(execFile);
const BETIK = n => new URL(`../betikler/${n}`, import.meta.url).pathname;
const KAYNAK = 'demo-risk360-uyg-kaynak';
const YEDEK_PROJE = 'demo-risk360-yedekprj';
const oku = yol => readFileSync(new URL(yol, import.meta.url));

let kaynakOrtam, yedekOrtam, gecici, yedek, referansManifest;

async function betik(ad, argv) {
  const { stdout } = await calistir(process.execPath, [BETIK(ad), ...argv], { env: process.env });
  return stdout;
}
async function tekKlasor(ust) {
  const [ad] = await readdir(ust);
  return join(ust, ad);
}
const anonim = ortam => ortam.authenticatedContext('anon-' + Math.random(), { firebase: { sign_in_provider: 'anonymous' } }).firestore();

before(async () => {
  gecici = await mkdtemp(join(tmpdir(), 'risk360-uyg-yedek-'));
  kaynakOrtam = await initializeTestEnvironment({
    projectId: KAYNAK,
    firestore: { rules: oku('../../firestore.rules').toString(), host: '127.0.0.1', port: 8085 },
  });
  yedekOrtam = await initializeTestEnvironment({
    projectId: YEDEK_PROJE,
    firestore: { rules: oku('../kurallar/yedek-projesi.rules').toString(), host: '127.0.0.1', port: 8085 },
  });
  await kaynakOrtam.clearFirestore();
  await yedekOrtam.clearFirestore();

  // Gerçeğe benzer veri: Türkçe karakter, özel türler, ~700 KB'lık (yedek projesinde parçalanan) belge.
  await kaynakOrtam.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc('kucuk_veri/isg_firmalar').set({ deger: [{ id: 'f1', slug: 'firma-a', ad: 'Çağ Şimşek Ltd. Şti.' }] });
    await db.doc('kucuk_veri/isg_kullanicilar').set({ deger: [{ id: 'u1', kullaniciAdi: 'ali', adSoyad: 'Ali Öztürk' }] });
    const buyukKayitlar = Array.from({ length: 2200 }, (_, i) => ({ id: 'r' + i, tehlike: 'İskelede düşme — ğüşıöç '.repeat(10) }));
    await db.doc('buyuk_veri/isg_firma-a_risk').set({ deger: buyukKayitlar, firma: 'firma-a' });
    for (let i = 0; i < 650; i++) await db.doc(`buyuk_veri/isg_firma-a_modul${String(i).padStart(3, '0')}`).set({ deger: [{ id: 'x' + i }], firma: 'firma-a' });
    await db.doc('fotograflar/foto1').set({ deger: 'data:image/jpeg;base64,' + 'A'.repeat(50000), firma: 'firma-a' });
    await db.doc('cop_kutusu/c1').set({
      firmaSlug: 'firma-a', geriGetirildi: null,
      ts: firebase.firestore.Timestamp.fromMillis(1764583200123),
      konum: new firebase.firestore.GeoPoint(41.01, 28.97),
      ham: firebase.firestore.Blob.fromUint8Array(new Uint8Array([0, 1, 255])),
      garip: { __tur: 'kullanıcı verisi' },
    });
  });

  // Referans: Node betiğiyle (Admin SDK) alınan yedek.
  await betik('yedek-al.mjs', ['--proje', KAYNAK, '--cikti', join(gecici, 'referans'), '--yuzeysel']);
  referansManifest = JSON.parse(await readFile(join(await tekKlasor(join(gecici, 'referans')), 'manifest.json'), 'utf8'));
});

after(async () => {
  await kaynakOrtam?.cleanup();
  await yedekOrtam?.cleanup();
  if (gecici) await rm(gecici, { recursive: true, force: true });
});

const KOLEKSIYONLAR = ['kucuk_veri', 'buyuk_veri', 'fotograflar', 'cop_kutusu', 'islem_kayitlari'];

describe('Yedek Al sayfası', () => {
  test('bugünkü canlı kurallarla anonim oturumdan tüm veriyi okur', async () => {
    const ilerleme = [];
    yedek = await yedekOlustur(anonim(kaynakOrtam), firebase, {
      koleksiyonlar: KOLEKSIYONLAR, proje: KAYNAK, alan: 'Test Admin',
      ilerleme: (ad, n) => ilerleme.push([ad, n]),
    });
    assert.equal(yedek.koleksiyonlar.buyuk_veri.belgeSayisi, 651);
    assert.equal(yedek.koleksiyonlar.islem_kayitlari.belgeSayisi, 0);
    assert.ok(ilerleme.some(([ad, n]) => ad === 'buyuk_veri' && n === 300), 'sayfa sayfa ilerleme bildirmeli');
  });

  test('ürettiği veri Node betiğinin yedeğiyle birebir aynı (SHA-256)', () => {
    // Boş koleksiyon Firestore'da "yok" sayılır; Node betiği onu hiç listelemez.
    assert.deepEqual(Object.keys(referansManifest.firestore).sort(), KOLEKSIYONLAR.filter(ad => ad !== 'islem_kayitlari').sort());
    for (const ad of Object.keys(referansManifest.firestore)) {
      assert.equal(yedek.koleksiyonlar[ad].sha256, referansManifest.firestore[ad].sha256, ad);
      assert.equal(yedek.koleksiyonlar[ad].belgeSayisi, referansManifest.firestore[ad].belgeSayisi, ad);
    }
  });

  test('indirilen tek dosya klasöre açılıp doğrulanır', async () => {
    const dosya = join(gecici, 'risk360-yedek_test.json');
    await writeFile(dosya, JSON.stringify(yedek));
    const cikti = await betik('tek-dosyadan-ac.mjs', ['--dosya', dosya, '--cikti', join(gecici, 'acilan')]);
    assert.match(cikti, /Yedek sağlam ve açıldı/);
    const klasor = await tekKlasor(join(gecici, 'acilan'));
    const metin = await readFile(join(klasor, 'firestore', 'buyuk_veri.ndjson'), 'utf8');
    const referans = await readFile(join(await tekKlasor(join(gecici, 'referans')), 'firestore', 'buyuk_veri.ndjson'), 'utf8');
    assert.equal(metin, referans);
  });

  test('yarım inmiş dosyayı reddeder', async () => {
    const dosya = join(gecici, 'yarim.json');
    await writeFile(dosya, JSON.stringify(yedek).slice(0, 5000));
    await assert.rejects(betik('tek-dosyadan-ac.mjs', ['--dosya', dosya, '--cikti', join(gecici, 'yarim')]), /yarım inmiş/);
  });
});

describe('Geçiş Hazırlık Raporu (sayfa)', () => {
  test('yedekten engelleri çıkarır; özet metni kişi adı içermez', async () => {
    const rapor = gecisAnaliziYap(yedektenAnalizGirdisi(yedek));
    assert.equal(rapor.kullanicilar.sayi, 1);
    assert.equal(rapor.kullanicilar.epostasiOlmayan, 1);
    assert.equal(rapor.firmasizKullanicilar.length, 1, 'firmanın sahibi olmayan admin firmasız görünmeli');
    assert.ok(rapor.engeller.some(e => /e-posta adresi yok/.test(e)));
    assert.equal(rapor.buyukVeri.erisilemeyecek.length, 0);
    assert.equal(rapor.fotograflar.firmaBasina['firma-a'], 1);
    const ozet = gecisOzetMetni(rapor);
    assert.match(ozet, /GEÇİŞTEN ÖNCE ÇÖZÜLMESİ GEREKENLER/);
    assert.doesNotMatch(ozet, /Ali Öztürk|ali\b/);
  });

  test('Node analiz betiğiyle aynı sonucu verir', async () => {
    const klasor = await tekKlasor(join(gecici, 'referans'));
    await betik('veri-analizi.mjs', ['--yedek', klasor]);
    const dosyadaki = JSON.parse(await readFile(join(klasor, 'analiz', 'analiz-raporu.json'), 'utf8'));
    const sayfadaki = gecisAnaliziYap(yedektenAnalizGirdisi(yedek));
    assert.deepEqual(dosyadaki.engeller, sayfadaki.engeller);
    assert.deepEqual(dosyadaki.kullanicilar, sayfadaki.kullanicilar);
    assert.deepEqual(dosyadaki.buyukVeri.erisilemeyecek, sayfadaki.buyukVeri.erisilemeyecek);
  });
});

describe('yedek Firebase projesi', () => {
  let yedekId;

  test('anonim oturum yedeği yazabilir (uzun kayıt parçalanır)', async () => {
    const r = await assertSucceeds(yedegiFirestoreaYaz(anonim(yedekOrtam), yedek));
    yedekId = r.yedekId;
    assert.ok(r.yazilanBelge > 655, 'parçalı kayıt birden çok belge olmalı');
  });

  test('uygulama yedekleri okuyamaz, değiştiremez, silemez', async () => {
    const db = anonim(yedekOrtam);
    await assertFails(db.collection('yedekler').get());
    await assertFails(db.doc(`yedekler/${yedekId}`).get());
    await assertFails(db.doc(`yedekler/${yedekId}`).update({ proje: 'x' }));
    await assertFails(db.doc(`yedekler/${yedekId}`).delete());
    await assertFails(db.collection(`yedekler/${yedekId}/belgeler`).get());
    await assertFails(db.doc(`yedekler/${yedekId}`).set({ bicim: 'risk360-yedek-firestore/1', koleksiyonlar: {} }));
  });

  test('girişsiz istemci ve biçimsiz kayıt reddedilir', async () => {
    const girissiz = yedekOrtam.unauthenticatedContext().firestore();
    await assertFails(girissiz.doc('yedekler/x').set({ bicim: 'risk360-yedek-firestore/1', koleksiyonlar: {} }));
    const db = anonim(yedekOrtam);
    await assertFails(db.doc('yedekler/y/belgeler/z').set({ k: 'a', s: 0, p: 0, n: 1, m: 'x', fazla: 1 }));
    await assertFails(db.doc('baska/z').set({ a: 1 }));
  });

  test('servis hesabıyla geri indirilen yedek kaynakla birebir aynı', async () => {
    const cikti = await betik('firestore-yedeginden-indir.mjs', ['--proje', YEDEK_PROJE, '--cikti', join(gecici, 'indirilen')]);
    assert.match(cikti, /Yedek sağlam ve indirildi/);
    assert.match(cikti, new RegExp(yedekId));
    const manifest = JSON.parse(await readFile(join(await tekKlasor(join(gecici, 'indirilen')), 'manifest.json'), 'utf8'));
    assert.equal(manifest.firestore.islem_kayitlari.belgeSayisi, 0);
    for (const ad of Object.keys(referansManifest.firestore)) assert.equal(manifest.firestore[ad].sha256, referansManifest.firestore[ad].sha256, ad);
    assert.equal(manifest.proje, KAYNAK);
  });
});
