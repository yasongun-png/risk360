// "Yedek Al" sayfasının (yedek-al.html) çekirdeği: Firestore koleksiyonlarını
// YALNIZCA OKUYUP tek bir yedek dosyası (JSON) üretir. Hiçbir şey yazmaz.
//
// Dosya biçimi 'risk360-yedek-tek/1': her koleksiyon, altyapi/betikler/
// yedek-al.mjs'in ürettiği NDJSON satırlarının birebir aynısını bir metin
// olarak taşır. altyapi/betikler/tek-dosyadan-ac.mjs bu metinleri dosyaya
// yazınca SHA-256 özetleri tutar ve yedek-dogrula / veri-analizi / geri-yukle
// betikleri değişmeden çalışır.
//
// Firestore tarayıcıdan alt koleksiyonları listeleyemez; uygulama da alt
// koleksiyon kullanmadığından yalnızca kök koleksiyonlar okunur.

const YEDEK_KOLEKSIYONLARI = [
  { ad: 'kucuk_veri', baslik: 'Kullanıcılar, firmalar, şablonlar, bildirimler', varsayilan: true },
  { ad: 'buyuk_veri', baslik: 'Tüm firmaların modül kayıtları', varsayilan: true },
  { ad: 'fotograflar', baslik: 'Kayıtlara gömülü fotoğraflar', varsayilan: true },
  { ad: 'cop_kutusu', baslik: 'Çöp kutusu (silinen kayıtlar)', varsayilan: true },
  { ad: 'giris_kayitlari', baslik: 'Giriş kayıtları (kim ne zaman girdi)', varsayilan: true },
  // Her kaydetmede bir belge oluşur; ücretsiz planda günlük okuma kotasını
  // doldurup uygulamayı o gün için durdurabileceğinden varsayılan kapalı.
  { ad: 'islem_kayitlari', baslik: 'Yapılan işlemler geçmişi', varsayilan: false },
];

const _YEDEK_SAYFA = 300;

function yedekKodla(deger, fb) {
  if (deger === null || deger === undefined) return null;
  const fs = fb.firestore;
  if (deger instanceof fs.Timestamp) return { __tur: 'Timestamp', s: deger.seconds, ns: deger.nanoseconds };
  if (deger instanceof fs.GeoPoint) return { __tur: 'GeoPoint', enlem: deger.latitude, boylam: deger.longitude };
  if (deger instanceof fs.Blob) return { __tur: 'Bytes', base64: deger.toBase64() };
  if (deger instanceof fs.DocumentReference) return { __tur: 'Referans', yol: deger.path };
  if (Array.isArray(deger)) return deger.map(v => yedekKodla(v, fb));
  if (typeof deger === 'object') {
    const cikti = {};
    for (const [k, v] of Object.entries(deger)) cikti[k] = yedekKodla(v, fb);
    if (Object.prototype.hasOwnProperty.call(deger, '__tur')) return { __tur: 'Harita', deger: cikti };
    return cikti;
  }
  if (typeof deger === 'number' && !Number.isFinite(deger)) return { __tur: 'Sayi', deger: String(deger) };
  return deger;
}

async function _yedekSha256(metin) {
  const ozet = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(metin));
  return Array.from(new Uint8Array(ozet)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function yedekKoleksiyonuOku(db, fb, ad, ilerleme) {
  const parcalar = [];
  let son = null, sayi = 0;
  for (;;) {
    let sorgu = db.collection(ad).orderBy(fb.firestore.FieldPath.documentId()).limit(_YEDEK_SAYFA);
    if (son) sorgu = sorgu.startAfter(son);
    // Önbellekten değil, mutlaka sunucudan oku: eksik yedek olmasın.
    const snap = await sorgu.get({ source: 'server' });
    snap.docs.forEach(belge => {
      parcalar.push(JSON.stringify({ yol: belge.ref.path, veri: yedekKodla(belge.data(), fb) }) + '\n');
    });
    sayi += snap.size;
    if (ilerleme) ilerleme(ad, sayi);
    if (snap.size < _YEDEK_SAYFA) break;
    son = snap.docs[snap.docs.length - 1];
  }
  const satirlar = parcalar.join('');
  return { satirlar, belgeSayisi: sayi, sha256: await _yedekSha256(satirlar) };
}

async function yedekOlustur(db, fb, { koleksiyonlar, proje, alan, ilerleme }) {
  const yedek = {
    bicim: 'risk360-yedek-tek/1',
    proje,
    alan: alan || '',
    baslangic: new Date().toISOString(),
    koleksiyonlar: {},
  };
  for (const ad of koleksiyonlar) {
    yedek.koleksiyonlar[ad] = await yedekKoleksiyonuOku(db, fb, ad, ilerleme);
  }
  yedek.bitis = new Date().toISOString();
  return yedek;
}

// ---- Yedeği ikinci bir Firebase projesinin Firestore'una yazma ----
// Yedek projesinin kuralları yalnızca EKLEMEye izin verir (bkz.
// altyapi/kurallar/yedek-projesi.rules): yazılan yedek okunamaz,
// değiştirilemez, silinemez. Yapı:
//   yedekler/{yedekId}                  özet (EN SON yazılır; yoksa yedek yarım kalmıştır)
//   yedekler/{yedekId}/belgeler/{auto}  { k: koleksiyon, s: sıra, p: parça, n: parça sayısı, m: metin }
// Her kaynak belge, NDJSON satırının METNİ olarak saklanır (biçim ve özet
// birebir korunur); Firestore'un belge sınırına takılmamak için uzun satırlar
// parçalara bölünür.
const _YEDEK_PARCA_KARAKTER = 200000;      // UTF-8'de en fazla ~800 KB
const _YEDEK_TOPLU_BAYT = 7 * 1024 * 1024; // toplu yazım isteği sınırı 10 MB
const _YEDEK_TOPLU_ADET = 400;             // toplu yazım sınırı 500 işlem

function yedekKimligiOlustur(baslangic) {
  return baslangic.replace(/[:.]/g, '-') + '_' + Math.random().toString(36).slice(2, 8);
}

async function yedegiFirestoreaYaz(hedefDb, yedek, ilerleme) {
  const yedekId = yedekKimligiOlustur(yedek.baslangic);
  const kok = hedefDb.collection('yedekler').doc(yedekId);
  let toplu = hedefDb.batch(), adet = 0, bayt = 0, yazilan = 0;
  const gonder = async () => {
    if (!adet) return;
    await toplu.commit();
    yazilan += adet;
    toplu = hedefDb.batch(); adet = 0; bayt = 0;
    if (ilerleme) ilerleme(yazilan);
  };
  const ozet = {};
  for (const [ad, k] of Object.entries(yedek.koleksiyonlar)) {
    const satirlar = k.satirlar ? k.satirlar.split('\n').filter(Boolean) : [];
    let parcaBelge = 0;
    for (let s = 0; s < satirlar.length; s++) {
      const metin = satirlar[s] + '\n';
      const n = Math.max(1, Math.ceil(metin.length / _YEDEK_PARCA_KARAKTER));
      for (let p = 0; p < n; p++) {
        const m = metin.slice(p * _YEDEK_PARCA_KARAKTER, (p + 1) * _YEDEK_PARCA_KARAKTER);
        const b = m.length * 3 + 200;
        if (adet && (adet >= _YEDEK_TOPLU_ADET || bayt + b > _YEDEK_TOPLU_BAYT)) await gonder();
        toplu.set(kok.collection('belgeler').doc(), { k: ad, s, p, n, m });
        adet++; bayt += b; parcaBelge++;
      }
    }
    ozet[ad] = { belgeSayisi: k.belgeSayisi, sha256: k.sha256, parcaBelgeSayisi: parcaBelge };
  }
  await gonder();
  await kok.set({
    bicim: 'risk360-yedek-firestore/1',
    proje: yedek.proje,
    alan: yedek.alan || '',
    baslangic: yedek.baslangic,
    bitis: yedek.bitis,
    koleksiyonlar: ozet,
  });
  return { yedekId, yazilanBelge: yazilan + 1 };
}

if (typeof module !== 'undefined') module.exports = { YEDEK_KOLEKSIYONLARI, yedekKodla, yedekKoleksiyonuOku, yedekOlustur, yedegiFirestoreaYaz };
