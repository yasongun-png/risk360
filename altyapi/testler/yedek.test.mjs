// Yedek al → doğrula → test projesine yükle → karşılaştır; ayrıca güvenlik
// kontrolleri ve veri analizi. Emülatörde çalışır: npm run test:yedek
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cp, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { promisify } from 'node:util';
import { deleteApp, initializeApp } from 'firebase-admin/app';
import { GeoPoint, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

const calistir = promisify(execFile);
const BETIK = n => new URL(`../betikler/${n}`, import.meta.url).pathname;
const KAYNAK = 'demo-risk360-kaynak';
const HEDEF = 'demo-risk360-hedef';
const KAYNAK_BUCKET = `${KAYNAK}.firebasestorage.app`;
const HEDEF_BUCKET = `${HEDEF}.firebasestorage.app`;

if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_STORAGE_EMULATOR_HOST) {
  throw new Error('Bu test yalnız emülatörde çalışır (npm run test:yedek).');
}

let kaynakApp, hedefApp, ks, hs, gecici, yedekKlasoru;

async function betik(ad, argv, beklenenKod = 0) {
  try {
    const { stdout } = await calistir(process.execPath, [BETIK(ad), ...argv], { env: process.env });
    if (beklenenKod !== 0) assert.fail(`${ad} başarısız olmalıydı:\n${stdout}`);
    return stdout;
  } catch (e) {
    if (e.code === beklenenKod) return e.stdout + e.stderr;
    throw new Error(`${ad} beklenmedik çıkış kodu ${e.code}:\n${e.stdout}\n${e.stderr}`);
  }
}

async function tumBelgeler(db) {
  const sonuc = {};
  async function gez(kol) {
    for (const b of (await kol.get()).docs) {
      sonuc[b.ref.path] = b.data();
      for (const alt of await b.ref.listCollections()) await gez(alt);
    }
  }
  for (const kol of await db.listCollections()) await gez(kol);
  return sonuc;
}

before(async () => {
  gecici = await mkdtemp(join(tmpdir(), 'risk360-yedek-test-'));
  kaynakApp = initializeApp({ projectId: KAYNAK, storageBucket: KAYNAK_BUCKET }, 'kaynak');
  hedefApp = initializeApp({ projectId: HEDEF, storageBucket: HEDEF_BUCKET }, 'hedef');
  ks = getFirestore(kaynakApp);
  hs = getFirestore(hedefApp);
  for (const app of [kaynakApp, hedefApp]) {
    const [dosyalar] = await getStorage(app).bucket().getFiles().catch(() => [[]]);
    await Promise.all(dosyalar.map(f => f.delete()));
  }
  for (const db of [ks, hs]) for (const k of await db.listCollections()) await db.recursiveDelete(k);

  // Gerçeğe benzer kaynak verisi
  const yaz = (yol, veri) => ks.doc(yol).set(veri);
  await yaz('kucuk_veri/isg_firmalar', { deger: [
    { id: 'f1', slug: 'firma-a', ad: 'Firma A', sahipId: 'u-admin' },
    { id: 'f2', slug: 'firma-b', ad: 'Firma B', sahipId: 'u-admin', ortakAdminIdleri: ['u-admin2'] },
  ] });
  await yaz('kucuk_veri/isg_kullanicilar', { deger: [
    { id: 'u-admin', kullaniciAdi: 'yonetici', sifre: 'a'.repeat(64), adSoyad: 'Yönetici' },
    { id: 'u-admin2', kullaniciAdi: 'ortak', sifre: 'b'.repeat(64), rol: 'admin', eposta: 'ortak@ornek.test' },
    { id: 'u-ik', kullaniciAdi: 'ik', sifre: 'duzmetin', rol: 'ik', erisimFirmaIdleri: ['f2'] },
  ] });
  await yaz('kucuk_veri/isg_ozel_anahtar', { deger: 1 });
  await yaz('kucuk_veri/isg_eposta_config', { deger: { serviceId: 's', templateId: 't', publicKey: 'p', aktif: true } });
  await yaz('buyuk_veri/isg_firma-a_risk', { deger: [{ id: 'r1', tarih: '2026-01-01' }], firma: 'firma-a', parcaSayisi: 2, surum: 's1' });
  await yaz('buyuk_veri/isg_firma-a_risk__parca1', { deger: [{ id: 'r2' }], firma: 'firma-a', ana: 'isg_firma-a_risk', parcaNo: 1, surum: 's1' });
  await yaz('buyuk_veri/isg_firma-b_personel', { deger: [{ id: 'p1', ad: 'Ayşe Şimşek' }], firma: 'firma-b' });
  await yaz('buyuk_veri/isg_firma-b_logo', { deger: 'data:x', firma: '' });          // firma alanı boş
  await yaz('buyuk_veri/isg_silinmis_risk', { deger: [], firma: 'silinmis' });       // firma listesinde yok
  await yaz('buyuk_veri/eski-anahtar', { deger: [], firma: 'firma-a' });             // kimlik biçimsiz
  await yaz('fotograflar/foto1', { deger: 'data:image/jpeg;base64,AAAA', firma: 'firma-a' });
  await yaz('islem_kayitlari/i1', {
    zaman: '2026-12-01T10:00:00Z', firmaSlug: 'firma-a',
    ts: Timestamp.fromMillis(1764583200123), konum: new GeoPoint(41.01, 28.97),
    ham: Buffer.from([0, 1, 2, 255]), ref: ks.doc('buyuk_veri/isg_firma-a_risk'),
    garip: { __tur: 'kullanici verisi' }, bos: null, ic: { liste: [1, 'iki', { uc: true }] },
  });
  await yaz('cop_kutusu/c1/notlar/n1', { metin: 'alt koleksiyon' });
  await yaz('cop_kutusu/c1', { firmaSlug: 'firma-a', kayitlar: [{ id: 'x' }], geriGetirildi: null });

  const kb = getStorage(kaynakApp).bucket();
  await kb.file('risk/r1/1_foto.jpg').save(Buffer.from('JPEG-VERISI'), {
    metadata: { contentType: 'image/jpeg', metadata: { firebaseStorageDownloadTokens: 'token-123' } },
  });
  await kb.file('dokumantasyon/firma-a/talimat.pdf').save(Buffer.alloc(300000, 7), { metadata: { contentType: 'application/pdf' } });
});

after(async () => {
  await Promise.all([kaynakApp, hedefApp].filter(Boolean).map(deleteApp));
  if (gecici) await rm(gecici, { recursive: true, force: true });
});

describe('yedek alma', () => {
  test('depo klasörünün içine yedek almayı reddeder', async () => {
    const cikti = await betik('yedek-al.mjs', ['--proje', KAYNAK, '--cikti', new URL('../', import.meta.url).pathname], 1);
    assert.match(cikti, /depo klasörünün içinde olamaz/);
  });

  test('tüm koleksiyonları ve Storage dosyalarını yedekler', async () => {
    const cikti = await betik('yedek-al.mjs', ['--proje', KAYNAK, '--cikti', gecici, '--storage']);
    const [ad] = await readdir(gecici);
    yedekKlasoru = join(gecici, ad);
    const manifest = JSON.parse(await readFile(join(yedekKlasoru, 'manifest.json'), 'utf8'));
    assert.equal(manifest.firestore.buyuk_veri.belgeSayisi, 6);
    assert.equal(manifest.firestore.cop_kutusu.belgeSayisi, 2, 'alt koleksiyon belgesi de yedeklenmeli');
    assert.deepEqual(manifest.firestore.cop_kutusu.altKoleksiyonlar, ['cop_kutusu/*/notlar']);
    assert.equal(manifest.storage.dosyaSayisi, 2);
    assert.match(cikti, /EMÜLATÖR/);
  });

  test('doğrulama sağlam yedeği kabul eder, bozulmuş yedeği yakalar', async () => {
    assert.match(await betik('yedek-dogrula.mjs', ['--yedek', yedekKlasoru]), /Yedek sağlam/);
    const bozuk = join(gecici, 'bozuk');
    await cp(yedekKlasoru, bozuk, { recursive: true });
    const dosya = join(bozuk, 'firestore', 'buyuk_veri.ndjson');
    await writeFile(dosya, (await readFile(dosya, 'utf8')).replace('Ayşe', 'Ayse'));
    await writeFile(join(bozuk, 'storage', 'dosyalar', 'risk', 'r1', '1_foto.jpg'), 'DEGISTI');
    const cikti = await betik('yedek-dogrula.mjs', ['--yedek', bozuk], 2);
    assert.match(cikti, /buyuk_veri: SHA-256 uyuşmuyor/);
    assert.match(cikti, /risk\/r1\/1_foto.jpg eksik ya da bozuk/);
    await rm(bozuk, { recursive: true });
  });
});

describe('test projesine geri yükleme', () => {
  test('kaynak (canlı) projeye yüklemeyi reddeder', async () => {
    const cikti = await betik('geri-yukle.mjs', ['--yedek', yedekKlasoru, '--hedef', KAYNAK, '--onay', KAYNAK], 1);
    assert.match(cikti, /canlı projeye geri yükleme yapmaz/);
  });

  test('onay eşleşmezse reddeder', async () => {
    const cikti = await betik('geri-yukle.mjs', ['--yedek', yedekKlasoru, '--hedef', HEDEF, '--onay', 'baska'], 1);
    assert.match(cikti, /--onay/);
  });

  test('yükler; belgeler ve dosyalar kaynakla birebir aynı', async () => {
    await betik('geri-yukle.mjs', ['--yedek', yedekKlasoru, '--hedef', HEDEF, '--onay', HEDEF, '--storage', '--bucket', HEDEF_BUCKET]);
    const [kaynak, hedef] = await Promise.all([tumBelgeler(ks), tumBelgeler(hs)]);
    assert.deepEqual(Object.keys(hedef).sort(), Object.keys(kaynak).sort());
    for (const yol of Object.keys(kaynak)) {
      if (yol === 'islem_kayitlari/i1' || yol === 'kucuk_veri/isg_eposta_config') continue;
      assert.deepEqual(hedef[yol], kaynak[yol], yol);
    }
    const i = hedef['islem_kayitlari/i1'];
    assert.ok(i.ts instanceof Timestamp && i.ts.toMillis() === 1764583200123, 'Timestamp korunmalı');
    assert.ok(i.konum instanceof GeoPoint && i.konum.latitude === 41.01);
    assert.deepEqual([...i.ham], [0, 1, 2, 255]);
    assert.equal(i.ref.path, 'buyuk_veri/isg_firma-a_risk');
    assert.deepEqual(i.garip, { __tur: 'kullanici verisi' });
    assert.deepEqual(i.ic, { liste: [1, 'iki', { uc: true }] });
    assert.equal(i.bos, null);
    assert.equal(hedef['kucuk_veri/isg_eposta_config'].deger.aktif, false, 'test projesinde e-posta kapatılmalı');
    assert.equal(kaynak['kucuk_veri/isg_eposta_config'].deger.aktif, true, 'kaynak değişmemeli');

    const hb = getStorage(hedefApp).bucket();
    const [foto] = await hb.file('risk/r1/1_foto.jpg').download();
    assert.equal(foto.toString(), 'JPEG-VERISI');
    const [meta] = await hb.file('risk/r1/1_foto.jpg').getMetadata();
    assert.equal(meta.contentType, 'image/jpeg');
    assert.match(meta.metadata.firebaseStorageDownloadTokens, /token-123/);
    const [pdf] = await hb.file('dokumantasyon/firma-a/talimat.pdf').download();
    assert.equal(pdf.length, 300000);
  });

  test('dolu hedefe ikinci kez yüklemeyi reddeder', async () => {
    const cikti = await betik('geri-yukle.mjs', ['--yedek', yedekKlasoru, '--hedef', HEDEF, '--onay', HEDEF], 1);
    assert.match(cikti, /Hedef Firestore boş değil/);
  });
});

describe('veri analizi', () => {
  test('geçiş engellerini ve yetki önizlemesini çıkarır', async () => {
    const cikti = await betik('veri-analizi.mjs', ['--yedek', yedekKlasoru]);
    const rapor = JSON.parse(await readFile(join(yedekKlasoru, 'analiz', 'analiz-raporu.json'), 'utf8'));
    const onizleme = JSON.parse(await readFile(join(yedekKlasoru, 'analiz', 'yetki-onizleme.json'), 'utf8'));

    assert.equal(rapor.kullanicilar.epostasiOlmayan, 2);
    assert.equal(rapor.kullanicilar.sifreDuzMetin, 1);
    assert.deepEqual(rapor.kuralDisiKucukAnahtarlar, ['isg_ozel_anahtar']);
    assert.deepEqual(rapor.buyukVeri.erisilemeyecek.map(e => e.id).sort(), ['eski-anahtar', 'isg_firma-b_logo', 'isg_silinmis_risk']);
    assert.deepEqual(rapor.altKoleksiyonlar, ['cop_kutusu/*/notlar']);

    const yetki = Object.fromEntries(onizleme.map(o => [o.uygulamaId, o.yetki]));
    assert.deepEqual(yetki['u-admin'], { aktif: true, rol: 'admin', firmalar: ['firma-a', 'firma-b'] });
    assert.deepEqual(yetki['u-admin2'], { aktif: true, rol: 'admin', firmalar: ['firma-b'] });
    assert.deepEqual(yetki['u-ik'], { aktif: true, rol: 'ik', firmalar: ['firma-b'] });
    assert.match(cikti, /GEÇİŞTEN ÖNCE ÇÖZÜLMESİ GEREKENLER/);
  });
});
