// Yedekleme betiklerinin ortak yardımcıları.
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { cert, deleteApp, initializeApp } from 'firebase-admin/app';
import { FieldValue, GeoPoint, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

export const DEPO_KOKU = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

export function hata(mesaj) {
  console.error('\nHATA: ' + mesaj + '\n');
  process.exit(1);
}

export function argumanlar(secenekler, yardim) {
  let sonuc;
  try {
    sonuc = parseArgs({ options: { ...secenekler, yardim: { type: 'boolean', short: 'h' } }, allowPositionals: false });
  } catch (e) {
    console.error(yardim);
    hata(e.message);
  }
  if (sonuc.values.yardim) { console.log(yardim); process.exit(0); }
  return sonuc.values;
}

export function emulatorMu() {
  return Boolean(process.env.FIRESTORE_EMULATOR_HOST);
}

// Yedekler kişisel ve sağlık verisi içerir. Depo GitHub Pages ile herkese
// açık yayınlandığı için yedek ASLA depo klasörünün içine yazılamaz.
export function depoDisindaMi(yol) {
  const mutlak = resolve(yol);
  let kok = DEPO_KOKU;
  try { kok = realpathSync(DEPO_KOKU); } catch { /* yoksa olduğu gibi */ }
  const gercek = existsSync(mutlak) ? realpathSync(mutlak) : mutlak;
  const goreli = relative(kok, gercek);
  return goreli.startsWith('..') || resolve(goreli) === goreli;
}

export function uygulamaBaslat({ proje, anahtar, bucket, ad }) {
  const ayar = { projectId: proje };
  if (bucket) ayar.storageBucket = bucket;
  if (anahtar) {
    if (!existsSync(anahtar)) hata('Servis hesabı anahtar dosyası bulunamadı: ' + anahtar);
    if (!depoDisindaMi(anahtar)) hata('Servis hesabı anahtarı depo klasörünün içinde duruyor. Depo herkese açık; anahtarı depo dışına taşıyın.');
    ayar.credential = cert(JSON.parse(readFileSync(anahtar, 'utf8')));
  }
  const app = initializeApp(ayar, ad || proje);
  return {
    app,
    db: getFirestore(app),
    storage: () => getStorage(app),
    kapat: () => deleteApp(app),
  };
}

// ---- Firestore değerlerini tür kaybı olmadan JSON'a çevirme ----
export function kodla(deger) {
  if (deger === null || deger === undefined) return deger ?? null;
  if (deger instanceof Timestamp) return { __tur: 'Timestamp', s: deger.seconds, ns: deger.nanoseconds };
  if (deger instanceof GeoPoint) return { __tur: 'GeoPoint', enlem: deger.latitude, boylam: deger.longitude };
  if (Buffer.isBuffer(deger) || deger instanceof Uint8Array) return { __tur: 'Bytes', base64: Buffer.from(deger).toString('base64') };
  if (typeof deger === 'object' && typeof deger.path === 'string' && deger.firestore && typeof deger.collection === 'function') {
    return { __tur: 'Referans', yol: deger.path };
  }
  if (Array.isArray(deger)) return deger.map(kodla);
  if (typeof deger === 'object') {
    const cikti = {};
    for (const [k, v] of Object.entries(deger)) cikti[k] = kodla(v);
    if ('__tur' in deger) return { __tur: 'Harita', deger: cikti };
    return cikti;
  }
  if (typeof deger === 'number' && !Number.isFinite(deger)) return { __tur: 'Sayi', deger: String(deger) };
  return deger;
}

export function coz(deger, db) {
  if (deger === null || typeof deger !== 'object') return deger;
  if (Array.isArray(deger)) return deger.map(v => coz(v, db));
  switch (deger.__tur) {
    case 'Timestamp': return new Timestamp(deger.s, deger.ns);
    case 'GeoPoint': return new GeoPoint(deger.enlem, deger.boylam);
    case 'Bytes': return Buffer.from(deger.base64, 'base64');
    case 'Referans': return db.doc(deger.yol);
    case 'Sayi': return Number(deger.deger);
    case 'Harita': {
      const cikti = {};
      for (const [k, v] of Object.entries(deger.deger)) cikti[k] = coz(v, db);
      return cikti;
    }
    default: {
      const cikti = {};
      for (const [k, v] of Object.entries(deger)) cikti[k] = coz(v, db);
      return cikti;
    }
  }
}

export function dosyaOzeti(yol, algoritma = 'sha256', kodlama = 'hex') {
  return new Promise((coz_, reddet) => {
    const h = createHash(algoritma);
    createReadStream(yol).on('error', reddet).on('data', p => h.update(p)).on('end', () => coz_(h.digest(kodlama)));
  });
}

// Storage nesne adını yerel yola güvenle çevirir ('..' ve mutlak yol yok).
export function guvenliYerelYol(kok, nesneAdi) {
  const parcalar = nesneAdi.split('/');
  if (!nesneAdi || parcalar.some(p => p === '..' || p === '.' || p === '') || nesneAdi.includes('\\') || nesneAdi.includes('\0')) return null;
  const hedef = join(kok, ...parcalar);
  return hedef.startsWith(resolve(kok) + sep) ? hedef : null;
}

export function zamanEtiketi(tarih = new Date()) {
  return tarih.toISOString().replace(/[:]/g, '-').replace(/\..+$/, '');
}

export { FieldValue };
