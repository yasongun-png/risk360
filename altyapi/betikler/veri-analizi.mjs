#!/usr/bin/env node
// Bir yedeği (ağ bağlantısı olmadan) inceleyip Faz 0 geçişine hazırlık
// raporu çıkarır: yeni kurallarda erişilemez kalacak belgeler, e-postası
// olmayan kullanıcılar, kullanıcı başına oluşacak yetki belgesi önizlemesi.
// Rapor yedek klasörünün içine yazılır (depo dışında); kişisel veri içerir.
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { join, resolve } from 'node:path';
import { argumanlar, hata } from './ortak.mjs';

const YARDIM = `
Kullanım:
  node betikler/veri-analizi.mjs --yedek <yedek-klasörü>
`;
const a = argumanlar({ yedek: { type: 'string' } }, YARDIM);
if (!a.yedek) { console.log(YARDIM); hata('--yedek zorunlu.'); }
const klasor = resolve(a.yedek);
const manifest = JSON.parse(await readFile(join(klasor, 'manifest.json'), 'utf8'));

async function* belgeler(koleksiyon) {
  const k = manifest.firestore[koleksiyon];
  if (!k) return;
  const rl = createInterface({ input: createReadStream(join(klasor, k.dosya)), crlfDelay: Infinity });
  for await (const s of rl) if (s) yield { ...JSON.parse(s), bayt: Buffer.byteLength(s) };
}
const say = (harita, anahtar, n = 1) => harita.set(anahtar, (harita.get(anahtar) || 0) + n);

// Faz 0 kurallarının tanıdığı koleksiyonlar.
const BILINEN = ['kucuk_veri', 'buyuk_veri', 'fotograflar', 'islem_kayitlari', 'cop_kutusu', 'yetkiler', 'acik_formlar', 'gelen_formlar'];
const KUCUK_KURAL_ANAHTARLARI = ['isg_bildirimler', 'isg_oturum_gecmisi', 'isg_risk_sablonlari', 'isg_kullanicilar', 'isg_firmalar', 'isg_eposta_config'];

const rapor = {
  proje: manifest.proje,
  yedekTarihi: manifest.baslangic,
  koleksiyonlar: Object.fromEntries(Object.entries(manifest.firestore).map(([k, v]) => [k, v.belgeSayisi])),
  bilinmeyenKoleksiyonlar: Object.keys(manifest.firestore).filter(k => !BILINEN.includes(k)),
  altKoleksiyonlar: Object.values(manifest.firestore).flatMap(v => v.altKoleksiyonlar || []),
  kucukVeri: {},
  kuralDisiKucukAnahtarlar: [],
  kullanicilar: null,
  firmalar: null,
  buyukVeri: { firmaBasina: {}, erisilemeyecek: [] },
  fotograflar: { firmaBasina: {}, firmasiBos: 0 },
  islemKayitlari: { firmaBasina: {}, uidAlaniOlmayan: 0 },
  copKutusu: { firmaBasina: {}, uidAlaniOlmayan: 0 },
  yetkiOnizleme: [],
  engeller: [],
};

// ---- kucuk_veri ----
const kucuk = {};
for await (const b of belgeler('kucuk_veri')) {
  const id = b.yol.split('/')[1];
  kucuk[id] = b.veri.deger;
  rapor.kucukVeri[id] = { bayt: b.bayt, ogeSayisi: Array.isArray(b.veri.deger) ? b.veri.deger.length : null };
  if (!KUCUK_KURAL_ANAHTARLARI.includes(id)) rapor.kuralDisiKucukAnahtarlar.push(id);
}

const firmalar = Array.isArray(kucuk.isg_firmalar) ? kucuk.isg_firmalar : [];
const firmaSlugIdye = new Map(firmalar.map(f => [f.id, f.slug]));
const slugKumesi = new Set(firmalar.map(f => f.slug).filter(Boolean));
rapor.firmalar = { sayi: firmalar.length, sluglar: [...slugKumesi].sort() };
const tekrarSlug = firmalar.map(f => f.slug).filter((s, i, d) => s && d.indexOf(s) !== i);
if (tekrarSlug.length) rapor.engeller.push(`Aynı slug'a sahip birden çok firma var: ${[...new Set(tekrarSlug)].join(', ')}`);
const kuralDisiSlug = [...slugKumesi].filter(s => !/^[a-z0-9-]+$/.test(s));
if (kuralDisiSlug.length) rapor.engeller.push(`Slug'ı [a-z0-9-] dışında karakter içeren firmalar: ${kuralDisiSlug.join(', ')}`);

// ---- Kullanıcılar ve yetki önizlemesi ----
const kullanicilar = Array.isArray(kucuk.isg_kullanicilar) ? kucuk.isg_kullanicilar : [];
const rolSayilari = new Map();
let ozetSifre = 0, duzSifre = 0, epostasiz = 0;
for (const k of kullanicilar) {
  const admin = !k.rol || k.rol === 'admin';
  say(rolSayilari, admin ? 'admin' : k.rol);
  if (typeof k.sifre === 'string' && /^[0-9a-f]{64}$/.test(k.sifre)) ozetSifre++; else if (k.sifre) duzSifre++;
  const eposta = k.eposta || k.email || '';
  if (!eposta) epostasiz++;
  const firmaSluglari = admin
    ? firmalar.filter(f => f.sahipId === k.id || (Array.isArray(f.ortakAdminIdleri) && f.ortakAdminIdleri.includes(k.id))).map(f => f.slug)
    : (k.erisimFirmaIdleri || []).map(id => firmaSlugIdye.get(id)).filter(Boolean);
  rapor.yetkiOnizleme.push({
    uygulamaId: k.id, kullaniciAdi: k.kullaniciAdi, adSoyad: k.adSoyad || '', eposta: eposta || null,
    yetki: { aktif: true, rol: admin ? 'admin' : k.rol, firmalar: firmaSluglari },
  });
}
rapor.kullanicilar = {
  sayi: kullanicilar.length,
  roller: Object.fromEntries(rolSayilari),
  sifreOzetli: ozetSifre,
  sifreDuzMetin: duzSifre,
  epostasiOlmayan: epostasiz,
};
if (epostasiz) rapor.engeller.push(`${epostasiz} kullanıcının e-posta adresi yok; Firebase Authentication'a taşımadan önce tamamlanmalı (yetki-onizleme.json).`);
if (duzSifre) rapor.engeller.push(`${duzSifre} kullanıcının şifresi hâlâ düz metin olarak saklanıyor.`);
const firmasizKullanici = rapor.yetkiOnizleme.filter(y => !y.yetki.firmalar.length).length;
if (firmasizKullanici) rapor.engeller.push(`${firmasizKullanici} kullanıcının hiçbir firmaya erişimi çıkmıyor; yeni kurallarda hiçbir firma verisini göremez (yetki-onizleme.json).`);

// ---- buyuk_veri ----
for await (const b of belgeler('buyuk_veri')) {
  const id = b.yol.split('/')[1];
  const firma = b.veri.firma ?? '';
  const f = rapor.buyukVeri.firmaBasina[firma || '(boş)'] ||= { belge: 0, bayt: 0 };
  f.belge++; f.bayt += b.bayt;
  const idFirma = id.split('_')[1];
  let neden = null;
  if (!/^isg_[a-z0-9-]+_.+/.test(id)) neden = 'kimlik isg_<firma>_<modül> biçiminde değil';
  else if (!firma) neden = 'firma alanı boş';
  else if (firma !== idFirma) neden = `firma alanı (${firma}) kimlikteki firma (${idFirma}) ile uyuşmuyor`;
  else if (!slugKumesi.has(firma)) neden = `firma (${firma}) firma listesinde yok (silinmiş firma?)`;
  if (neden) rapor.buyukVeri.erisilemeyecek.push({ id, firma, bayt: b.bayt, neden });
}
const kilitli = rapor.buyukVeri.erisilemeyecek.filter(e => !e.neden.includes('firma listesinde yok'));
if (kilitli.length) rapor.engeller.push(`${kilitli.length} firma verisi belgesi yeni kurallarla hiçbir kullanıcıya açılmayacak; önce düzeltilmeli (analiz-raporu.json → buyukVeri.erisilemeyecek).`);

// ---- fotograflar, islem_kayitlari, cop_kutusu ----
for await (const b of belgeler('fotograflar')) {
  const firma = b.veri.firma || '';
  if (!firma) rapor.fotograflar.firmasiBos++;
  rapor.fotograflar.firmaBasina[firma || '(boş)'] = (rapor.fotograflar.firmaBasina[firma || '(boş)'] || 0) + 1;
}
for (const [kol, hedef] of [['islem_kayitlari', rapor.islemKayitlari], ['cop_kutusu', rapor.copKutusu]]) {
  for await (const b of belgeler(kol)) {
    const f = b.veri.firmaSlug || '(boş: yalnız admin görür)';
    hedef.firmaBasina[f] = (hedef.firmaBasina[f] || 0) + 1;
    if (!b.veri.uid) hedef.uidAlaniOlmayan++;
  }
}

if (rapor.bilinmeyenKoleksiyonlar.length) rapor.engeller.push(`Yeni kuralların tanımadığı koleksiyonlar (erişime kapanacak): ${rapor.bilinmeyenKoleksiyonlar.join(', ')}`);
if (rapor.altKoleksiyonlar.length) rapor.engeller.push(`Alt koleksiyonlar var (yeni kurallar kapatır): ${rapor.altKoleksiyonlar.join(', ')}`);
if (rapor.kuralDisiKucukAnahtarlar.length) rapor.engeller.push(`Yeni kuralların yazmaya izin vermediği kucuk_veri anahtarları: ${rapor.kuralDisiKucukAnahtarlar.join(', ')}`);

// ---- Çıktı ----
const cikti = join(klasor, 'analiz');
await mkdir(cikti, { recursive: true });
await writeFile(join(cikti, 'analiz-raporu.json'), JSON.stringify({ ...rapor, yetkiOnizleme: undefined }, null, 2));
await writeFile(join(cikti, 'yetki-onizleme.json'), JSON.stringify(rapor.yetkiOnizleme, null, 2));

console.log(`\nProje: ${rapor.proje}   Yedek: ${rapor.yedekTarihi}\n`);
console.log('Koleksiyonlar:');
for (const [k, n] of Object.entries(rapor.koleksiyonlar)) console.log(`  ${k.padEnd(18)} ${n}`);
console.log(`\nFirmalar: ${rapor.firmalar.sayi}`);
console.log(`Kullanıcılar: ${rapor.kullanicilar.sayi} (${Object.entries(rapor.kullanicilar.roller).map(([r, n]) => `${r}: ${n}`).join(', ')}), e-postası olmayan: ${epostasiz}`);
console.log('\nFirma verisi (buyuk_veri) firma başına:');
for (const [f, v] of Object.entries(rapor.buyukVeri.firmaBasina).sort()) console.log(`  ${f.padEnd(30)} ${String(v.belge).padStart(4)} belge  ${(v.bayt / 1024).toFixed(0).padStart(7)} KB`);
console.log(`\nYeni kurallarla erişilemeyecek buyuk_veri belgesi: ${rapor.buyukVeri.erisilemeyecek.length}`);
console.log(rapor.engeller.length ? '\nGEÇİŞTEN ÖNCE ÇÖZÜLMESİ GEREKENLER:' : '\nEngel bulunmadı.');
rapor.engeller.forEach(e => console.log('  • ' + e));
console.log(`\nAyrıntılar: ${cikti}${existsSync(cikti) ? '' : ' (yazılamadı)'}`);
