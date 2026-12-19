// Faz 0 Firestore kurallarının emülatör testleri.
// Çalıştırma: npm run test:kurallar  (emülatörü kendisi başlatır)
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, test } from 'node:test';
import {
  assertFails, assertSucceeds, initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query,
  serverTimestamp, setDoc, updateDoc, where, writeBatch,
} from 'firebase/firestore';

const kurallar = readFileSync(new URL('../kurallar/firestore.rules', import.meta.url), 'utf8');
let ortam;

// Kimlikler
const A_PERSONEL = 'uid-a-personel';     // yalnız firma-a
const A_ADMIN = 'uid-a-admin';           // admin, firma-a
const AB_PERSONEL = 'uid-ab';            // firma-a ve firma-b
const PASIF = 'uid-pasif';               // aktif: false
const YETKISIZ = 'uid-yetkisiz';         // e-postayla girişli ama yetki belgesi yok
const ANONIM = 'uid-anonim';

const personelDb = uid => ortam.authenticatedContext(uid, { firebase: { sign_in_provider: 'password' } }).firestore();
const anonimDb = () => ortam.authenticatedContext(ANONIM, { firebase: { sign_in_provider: 'anonymous' } }).firestore();
const girissizDb = () => ortam.unauthenticatedContext().firestore();

before(async () => {
  ortam = await initializeTestEnvironment({
    projectId: 'demo-risk360-kurallar',
    firestore: { rules: kurallar, host: '127.0.0.1', port: 8085 },
  });
});
after(async () => { await ortam?.cleanup(); });

beforeEach(async () => {
  await ortam.clearFirestore();
  await ortam.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    const yaz = (yol, veri) => setDoc(doc(db, yol), veri);
    await yaz(`yetkiler/${A_PERSONEL}`, { aktif: true, rol: 'duzenleyici', firmalar: ['firma-a'] });
    await yaz(`yetkiler/${A_ADMIN}`, { aktif: true, rol: 'admin', firmalar: ['firma-a'] });
    await yaz(`yetkiler/${AB_PERSONEL}`, { aktif: true, rol: 'ik', firmalar: ['firma-a', 'firma-b'] });
    await yaz(`yetkiler/${PASIF}`, { aktif: false, rol: 'admin', firmalar: ['firma-a', 'firma-b'] });

    await yaz('kucuk_veri/isg_kullanicilar', { deger: [{ id: 'k1', kullaniciAdi: 'ali' }] });
    await yaz('kucuk_veri/isg_firmalar', { deger: [{ id: 'f1', slug: 'firma-a' }, { id: 'f2', slug: 'firma-b' }] });

    await yaz('buyuk_veri/isg_firma-a_risk', { deger: [{ id: 'r1' }], firma: 'firma-a', parcaSayisi: 2, surum: 's1' });
    await yaz('buyuk_veri/isg_firma-a_risk__parca1', { deger: [{ id: 'r2' }], firma: 'firma-a', ana: 'isg_firma-a_risk', parcaNo: 1, surum: 's1' });
    await yaz('buyuk_veri/isg_firma-b_risk', { deger: [{ id: 'r9' }], firma: 'firma-b' });

    await yaz('fotograflar/foto-a', { deger: 'data:image/jpeg;base64,AAA', firma: 'firma-a' });
    await yaz('fotograflar/foto-b', { deger: 'data:image/jpeg;base64,BBB', firma: 'firma-b' });

    await yaz('islem_kayitlari/i-a', { zaman: '2026-12-01T10:00:00Z', firmaSlug: 'firma-a', uid: A_PERSONEL, anahtar: 'isg_firma-a_risk' });
    await yaz('islem_kayitlari/i-b', { zaman: '2026-12-01T11:00:00Z', firmaSlug: 'firma-b', uid: AB_PERSONEL, anahtar: 'isg_firma-b_risk' });
    await yaz('islem_kayitlari/i-ortak', { zaman: '2026-12-01T12:00:00Z', firmaSlug: '', uid: A_ADMIN, anahtar: 'isg_kullanicilar' });

    await yaz('giris_kayitlari/g-a', { uid: A_PERSONEL, kullaniciAdi: 'ali', girisZamani: '2026-12-01T09:00:00Z', sonAktivite: '2026-12-01T09:00:00Z', cikisZamani: null, otomatikKapandi: false });
    await yaz('giris_kayitlari/g-kapali', { uid: A_ADMIN, kullaniciAdi: 'admin', girisZamani: '2026-11-01T09:00:00Z', sonAktivite: '2026-11-01T10:00:00Z', cikisZamani: '2026-11-01T10:00:00Z', otomatikKapandi: false });
    await yaz('cop_kutusu/c-a', { firmaSlug: 'firma-a', uid: A_PERSONEL, kayitlar: [{ id: 'x' }], geriGetirildi: null });

    await yaz('acik_formlar/firma-a', { ad: 'Firma A', formlar: ['ramak_kala', 'risk_bildirimi'] });
    await yaz('gelen_formlar/g-a', { firma: 'firma-a', tur: 'ramak_kala', veri: { aciklama: 'kayma' }, durum: 'yeni' });
  });
});

describe('giriş yapılmamış istemci', () => {
  test('hiçbir şeyi okuyamaz', async () => {
    const db = girissizDb();
    await assertFails(getDoc(doc(db, 'kucuk_veri/isg_kullanicilar')));
    await assertFails(getDoc(doc(db, 'buyuk_veri/isg_firma-a_risk')));
    await assertFails(getDoc(doc(db, 'acik_formlar/firma-a')));
  });
  test('hiçbir şey yazamaz', async () => {
    const db = girissizDb();
    await assertFails(setDoc(doc(db, 'gelen_formlar/x'), { firma: 'firma-a', tur: 'ramak_kala', veri: {}, durum: 'yeni', zaman: serverTimestamp() }));
  });
});

describe('anonim (QR form) oturumu', () => {
  test('kullanıcı listesini ve firma listesini okuyamaz', async () => {
    const db = anonimDb();
    await assertFails(getDoc(doc(db, 'kucuk_veri/isg_kullanicilar')));
    await assertFails(getDoc(doc(db, 'kucuk_veri/isg_firmalar')));
  });
  test('firma verisini okuyamaz, yazamaz', async () => {
    const db = anonimDb();
    await assertFails(getDoc(doc(db, 'buyuk_veri/isg_firma-a_risk')));
    await assertFails(getDocs(query(collection(db, 'buyuk_veri'), where('firma', '==', 'firma-a'))));
    await assertFails(setDoc(doc(db, 'buyuk_veri/isg_firma-a_ramak_kala'), { deger: [], firma: 'firma-a' }));
  });
  test('açık form kartını okuyabilir, listeleyemez', async () => {
    const db = anonimDb();
    await assertSucceeds(getDoc(doc(db, 'acik_formlar/firma-a')));
    await assertFails(getDocs(collection(db, 'acik_formlar')));
  });
  test('açık firmaya izinli türde form gönderebilir', async () => {
    const db = anonimDb();
    await assertSucceeds(setDoc(doc(db, 'gelen_formlar/yeni1'), {
      firma: 'firma-a', tur: 'ramak_kala', veri: { aciklama: 'merdiven' }, durum: 'yeni', zaman: serverTimestamp(), cihazId: 'c1',
    }));
  });
  test('izin verilmeyen tür, kapalı firma, sahte durum veya fazla alan reddedilir', async () => {
    const db = anonimDb();
    const temel = { firma: 'firma-a', tur: 'ramak_kala', veri: {}, durum: 'yeni', zaman: serverTimestamp() };
    await assertFails(setDoc(doc(db, 'gelen_formlar/f1'), { ...temel, tur: 'is_izni' }));
    await assertFails(setDoc(doc(db, 'gelen_formlar/f2'), { ...temel, firma: 'firma-b' }));
    await assertFails(setDoc(doc(db, 'gelen_formlar/f3'), { ...temel, durum: 'islendi' }));
    await assertFails(setDoc(doc(db, 'gelen_formlar/f4'), { ...temel, ekAlan: 1 }));
    await assertFails(setDoc(doc(db, 'gelen_formlar/f5'), { ...temel, zaman: '2020-01-01' }));
  });
  test('gelen formları okuyamaz, değiştiremez', async () => {
    const db = anonimDb();
    await assertFails(getDoc(doc(db, 'gelen_formlar/g-a')));
    await assertFails(updateDoc(doc(db, 'gelen_formlar/g-a'), { durum: 'islendi' }));
  });
  test('açık firmaya fotoğraf ekleyebilir ama okuyamaz', async () => {
    const db = anonimDb();
    await assertSucceeds(setDoc(doc(db, 'fotograflar/anon1'), { deger: 'data:image/jpeg;base64,CC', firma: 'firma-a' }));
    await assertFails(setDoc(doc(db, 'fotograflar/anon2'), { deger: 'data:image/jpeg;base64,CC', firma: 'firma-b' }));
    await assertFails(getDoc(doc(db, 'fotograflar/foto-a')));
  });
  test('kendine yetki yazamaz', async () => {
    const db = anonimDb();
    await assertFails(setDoc(doc(db, `yetkiler/${ANONIM}`), { aktif: true, rol: 'admin', firmalar: ['firma-a'] }));
  });
});

describe('yetki belgesi', () => {
  test('kişi kendi yetkisini okuyabilir, başkasınınkini okuyamaz', async () => {
    await assertSucceeds(getDoc(doc(personelDb(A_PERSONEL), `yetkiler/${A_PERSONEL}`)));
    await assertFails(getDoc(doc(personelDb(A_PERSONEL), `yetkiler/${A_ADMIN}`)));
  });
  test('admin bile yetki yazamaz (yalnız sunucu)', async () => {
    await assertFails(setDoc(doc(personelDb(A_ADMIN), `yetkiler/${A_PERSONEL}`), { aktif: true, rol: 'admin', firmalar: ['firma-a', 'firma-b'] }));
    await assertFails(updateDoc(doc(personelDb(A_PERSONEL), `yetkiler/${A_PERSONEL}`), { firmalar: ['firma-a', 'firma-b'] }));
  });
  test('yetki belgesi olmayan ya da pasif kullanıcı hiçbir veriye erişemez', async () => {
    for (const uid of [YETKISIZ, PASIF]) {
      const db = personelDb(uid);
      await assertFails(getDoc(doc(db, 'kucuk_veri/isg_firmalar')));
      await assertFails(getDoc(doc(db, 'buyuk_veri/isg_firma-a_risk')));
    }
  });
});

describe('firma verisi (buyuk_veri) — firma ayrımı', () => {
  test('kendi firmasının belgesini okur, başka firmanınkini okuyamaz', async () => {
    const db = personelDb(A_PERSONEL);
    await assertSucceeds(getDoc(doc(db, 'buyuk_veri/isg_firma-a_risk')));
    await assertSucceeds(getDoc(doc(db, 'buyuk_veri/isg_firma-a_risk__parca1')));
    await assertFails(getDoc(doc(db, 'buyuk_veri/isg_firma-b_risk')));
  });
  test('kendi firmasında var olmayan belge "yok" döner (hata değil)', async () => {
    const snap = await assertSucceeds(getDoc(doc(personelDb(A_PERSONEL), 'buyuk_veri/isg_firma-a_planlayici')));
    if (snap.exists()) throw new Error('belge olmamalıydı');
  });
  test('uygulamanın firma sorgusu çalışır; filtresiz ya da başka firma sorgusu reddedilir', async () => {
    const db = personelDb(A_PERSONEL);
    const snap = await assertSucceeds(getDocs(query(collection(db, 'buyuk_veri'), where('firma', '==', 'firma-a'))));
    if (snap.size !== 2) throw new Error('2 belge bekleniyordu, gelen: ' + snap.size);
    await assertFails(getDocs(query(collection(db, 'buyuk_veri'), where('firma', '==', 'firma-b'))));
    await assertFails(getDocs(collection(db, 'buyuk_veri')));
  });
  test('iki firmalı kullanıcı iki firmayı da sorgular', async () => {
    const db = personelDb(AB_PERSONEL);
    await assertSucceeds(getDocs(query(collection(db, 'buyuk_veri'), where('firma', '==', 'firma-b'))));
  });
  test('kendi firmasına yazar (parçalı batch dahil)', async () => {
    const db = personelDb(A_PERSONEL);
    const batch = writeBatch(db);
    batch.set(doc(db, 'buyuk_veri/isg_firma-a_risk'), { deger: [{ id: 'r1' }], firma: 'firma-a', parcaSayisi: 3, surum: 's2' });
    batch.set(doc(db, 'buyuk_veri/isg_firma-a_risk__parca1'), { deger: [{ id: 'r2' }], firma: 'firma-a', ana: 'isg_firma-a_risk', parcaNo: 1, surum: 's2' });
    batch.set(doc(db, 'buyuk_veri/isg_firma-a_risk__parca2'), { deger: [{ id: 'r3' }], firma: 'firma-a', ana: 'isg_firma-a_risk', parcaNo: 2, surum: 's2' });
    batch.delete(doc(db, 'buyuk_veri/isg_firma-a_risk__parca7')); // var olmayan fazla parça
    await assertSucceeds(batch.commit());
  });
  test('başka firmaya yazamaz, firma etiketiyle hile yapamaz', async () => {
    const db = personelDb(A_PERSONEL);
    await assertFails(setDoc(doc(db, 'buyuk_veri/isg_firma-b_risk'), { deger: [], firma: 'firma-b' }));
    await assertFails(setDoc(doc(db, 'buyuk_veri/isg_firma-b_risk'), { deger: [], firma: 'firma-a' }));
    await assertFails(setDoc(doc(db, 'buyuk_veri/isg_firma-b_yeni'), { deger: [], firma: 'firma-a' }));
    await assertFails(setDoc(doc(db, 'buyuk_veri/isg_firma-a_yeni'), { deger: [], firma: 'firma-b' }));
    await assertFails(setDoc(doc(db, 'buyuk_veri/firma-a-kural-disi'), { deger: [], firma: 'firma-a' }));
    await assertFails(deleteDoc(doc(db, 'buyuk_veri/isg_firma-b_risk')));
  });
});

describe('küçük veriler (kucuk_veri)', () => {
  test('personel okur', async () => {
    await assertSucceeds(getDoc(doc(personelDb(A_PERSONEL), 'kucuk_veri/isg_kullanicilar')));
  });
  test('kullanıcı ve firma listesini yalnız admin yazar', async () => {
    await assertFails(setDoc(doc(personelDb(A_PERSONEL), 'kucuk_veri/isg_kullanicilar'), { deger: [] }));
    await assertFails(setDoc(doc(personelDb(A_PERSONEL), 'kucuk_veri/isg_firmalar'), { deger: [] }));
    await assertSucceeds(setDoc(doc(personelDb(A_ADMIN), 'kucuk_veri/isg_firmalar'), { deger: [{ id: 'f1', slug: 'firma-a' }] }));
  });
  test('bildirimleri tüm personel yazar; bilinmeyen anahtar ve silme reddedilir', async () => {
    await assertSucceeds(setDoc(doc(personelDb(A_PERSONEL), 'kucuk_veri/isg_bildirimler'), { deger: [] }));
    await assertFails(setDoc(doc(personelDb(A_ADMIN), 'kucuk_veri/isg_baska'), { deger: 1 }));
    await assertFails(deleteDoc(doc(personelDb(A_ADMIN), 'kucuk_veri/isg_firmalar')));
  });
});

describe('işlem kayıtları (denetim izi)', () => {
  test('kendi uid\'siyle kendi firmasına kayıt ekler', async () => {
    await assertSucceeds(setDoc(doc(personelDb(A_PERSONEL), 'islem_kayitlari/yeni'), { zaman: 'z', firmaSlug: 'firma-a', uid: A_PERSONEL }));
  });
  test('başkası adına ya da başka firmaya kayıt ekleyemez', async () => {
    await assertFails(setDoc(doc(personelDb(A_PERSONEL), 'islem_kayitlari/sahte'), { zaman: 'z', firmaSlug: 'firma-a', uid: A_ADMIN }));
    await assertFails(setDoc(doc(personelDb(A_PERSONEL), 'islem_kayitlari/b'), { zaman: 'z', firmaSlug: 'firma-b', uid: A_PERSONEL }));
  });
  test('kayıtlar değiştirilemez, silinemez', async () => {
    await assertFails(updateDoc(doc(personelDb(A_ADMIN), 'islem_kayitlari/i-a'), { anahtar: 'x' }));
    await assertFails(deleteDoc(doc(personelDb(A_ADMIN), 'islem_kayitlari/i-a')));
  });
  test('firma filtreli sorgu çalışır, filtresiz sorgu reddedilir', async () => {
    const db = personelDb(A_PERSONEL);
    const snap = await assertSucceeds(getDocs(query(collection(db, 'islem_kayitlari'), where('firmaSlug', '==', 'firma-a'), orderBy('zaman', 'desc'), limit(300))));
    if (snap.size !== 1) throw new Error('1 kayıt bekleniyordu');
    await assertFails(getDocs(query(collection(db, 'islem_kayitlari'), orderBy('zaman', 'desc'), limit(300))));
  });
  test('birden çok firmalı kullanıcı "in" sorgusu yapabilir', async () => {
    const db = personelDb(AB_PERSONEL);
    const snap = await assertSucceeds(getDocs(query(collection(db, 'islem_kayitlari'), where('firmaSlug', 'in', ['firma-a', 'firma-b']))));
    if (snap.size !== 2) throw new Error('2 kayıt bekleniyordu');
  });
  test('ortak (firmasız) kayıtları yalnız admin görür', async () => {
    await assertSucceeds(getDoc(doc(personelDb(A_ADMIN), 'islem_kayitlari/i-ortak')));
    await assertFails(getDoc(doc(personelDb(A_PERSONEL), 'islem_kayitlari/i-ortak')));
  });
});

describe('giriş kayıtları', () => {
  test('kendi oturum kaydını açar, kalp atışı yazar, kapatır', async () => {
    const db = personelDb(AB_PERSONEL);
    await assertSucceeds(setDoc(doc(db, 'giris_kayitlari/yeni'), { uid: AB_PERSONEL, girisZamani: 'z', sonAktivite: 'z', cikisZamani: null, otomatikKapandi: false }));
    await assertSucceeds(updateDoc(doc(db, 'giris_kayitlari/yeni'), { sonAktivite: 'z2' }));
    await assertSucceeds(updateDoc(doc(db, 'giris_kayitlari/yeni'), { cikisZamani: 'z3' }));
  });
  test('başkası adına kayıt açamaz, başkasının kaydını değiştiremez', async () => {
    const db = personelDb(AB_PERSONEL);
    await assertFails(setDoc(doc(db, 'giris_kayitlari/sahte'), { uid: A_PERSONEL, girisZamani: 'z', cikisZamani: null }));
    await assertFails(updateDoc(doc(db, 'giris_kayitlari/g-a'), { sonAktivite: 'z9' }));
    await assertFails(updateDoc(doc(db, 'giris_kayitlari/g-a'), { cikisZamani: 'z9', otomatikKapandi: true, kullaniciAdi: 'x' }));
    await assertFails(deleteDoc(doc(db, 'giris_kayitlari/g-a')));
  });
  test('terk edilmiş açık oturumu yalnız "otomatik kapandı" olarak kapatabilir', async () => {
    const db = personelDb(AB_PERSONEL);
    const acik = await assertSucceeds(getDocs(query(collection(db, 'giris_kayitlari'), where('cikisZamani', '==', null))));
    if (acik.size !== 1) throw new Error('1 açık oturum bekleniyordu');
    await assertSucceeds(updateDoc(doc(db, 'giris_kayitlari/g-a'), { cikisZamani: '2026-12-01T09:30:00Z', otomatikKapandi: true }));
    await assertFails(updateDoc(doc(db, 'giris_kayitlari/g-kapali'), { cikisZamani: 'z', otomatikKapandi: true }));
  });
  test('tüm geçmişi yalnız admin görür', async () => {
    await assertSucceeds(getDocs(query(collection(personelDb(A_ADMIN), 'giris_kayitlari'), orderBy('girisZamani', 'desc'), limit(1000))));
    await assertFails(getDocs(query(collection(personelDb(A_PERSONEL), 'giris_kayitlari'), orderBy('girisZamani', 'desc'), limit(1000))));
    await assertFails(getDoc(doc(personelDb(AB_PERSONEL), 'giris_kayitlari/g-kapali')));
  });
  test('anonim oturum giriş kayıtlarına erişemez', async () => {
    await assertFails(getDocs(query(collection(anonimDb(), 'giris_kayitlari'), where('cikisZamani', '==', null))));
    await assertFails(setDoc(doc(anonimDb(), 'giris_kayitlari/x'), { uid: ANONIM, cikisZamani: null }));
  });
});

describe('çöp kutusu', () => {
  test('yalnız "geri getirildi" işareti konabilir', async () => {
    const db = personelDb(A_PERSONEL);
    await assertSucceeds(updateDoc(doc(db, 'cop_kutusu/c-a'), { geriGetirildi: { zaman: 'z', adSoyad: 'Ali' } }));
    await assertFails(updateDoc(doc(db, 'cop_kutusu/c-a'), { kayitlar: [] }));
  });
  test('başka firmanın çöp kutusunu göremez', async () => {
    const yalnizB = ortam.authenticatedContext('uid-b', { firebase: { sign_in_provider: 'password' } }).firestore();
    await ortam.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), 'yetkiler/uid-b'), { aktif: true, rol: 'admin', firmalar: ['firma-b'] }));
    await assertFails(getDoc(doc(yalnizB, 'cop_kutusu/c-a')));
    await assertFails(deleteDoc(doc(yalnizB, 'cop_kutusu/c-a')));
  });
});

describe('fotoğraflar', () => {
  test('kendi firmasının fotoğrafını okur, başkasınınkini okuyamaz', async () => {
    const db = personelDb(A_PERSONEL);
    await assertSucceeds(getDoc(doc(db, 'fotograflar/foto-a')));
    await assertFails(getDoc(doc(db, 'fotograflar/foto-b')));
  });
});

describe('gelen formlar ve açık form kartı', () => {
  test('firma personeli gelen formları listeler ve işler', async () => {
    const db = personelDb(A_PERSONEL);
    await assertSucceeds(getDocs(query(collection(db, 'gelen_formlar'), where('firma', '==', 'firma-a'))));
    await assertSucceeds(updateDoc(doc(db, 'gelen_formlar/g-a'), { durum: 'islendi', islenme: { uid: A_PERSONEL } }));
  });
  test('başka firmanın gelen formlarına erişemez; form içeriğini değiştiremez', async () => {
    const db = personelDb(A_PERSONEL);
    await assertFails(getDocs(query(collection(db, 'gelen_formlar'), where('firma', '==', 'firma-b'))));
    await assertFails(updateDoc(doc(db, 'gelen_formlar/g-a'), { veri: { aciklama: 'değişti' } }));
  });
  test('açık form kartını yalnız o firmanın personeli yazar', async () => {
    await assertSucceeds(setDoc(doc(personelDb(A_PERSONEL), 'acik_formlar/firma-a'), { ad: 'Firma A', formlar: ['ramak_kala'] }));
    await assertFails(setDoc(doc(personelDb(A_PERSONEL), 'acik_formlar/firma-b'), { ad: 'Firma B', formlar: ['ramak_kala'] }));
    await assertFails(setDoc(doc(personelDb(A_PERSONEL), 'acik_formlar/firma-a'), { ad: 'Firma A', formlar: [], adres: 'gizli' }));
  });
});
