// İş Hijyeni Ölçümleri — Periyodik Kontrol modülünün alt bölümü.
// Kullanıcı isteği (2026-12-07): "bunun içinde periyodik kontrol modülüne
// başlığına ölçüm ekle" / "iş hijyeni ekle yani" (kaynak: BAGFAŞ iş hijyeni
// ölçüm raporu — solunabilir toz, toz maruziyeti, tesis içi gürültü, kişisel
// gürültü maruziyeti, aydınlatma, termal konfor, titreşim, anlık gaz).
// İki kayıt türü: Ölçüm Raporu (laboratuvar, rapor no, tarih, PDF) ve o
// rapora bağlı tekil Ölçüm Sonuçları (yer/personel, değer, sınır, uygunluk).

// yon: 'max' -> değer sınırı aşarsa uygun değil; 'min' -> değer sınırın
// altındaysa uygun değil (aydınlatma). eylem: alt eylem değeri (gürültü 80,
// titreşim 0,5) — aşılırsa "Eylem Değeri Aşıldı".
const HIJYEN_PARAMETRELERI = [
  { anahtar: 'toz-maruziyet', ad: 'Solunabilir Toz Maruziyeti (kişisel)', birim: 'mg/m³', sinir: 5, eylem: '', yon: 'max', kisisel: true, mevzuat: 'Tozla Mücadele Yönetmeliği Ek-1' },
  { anahtar: 'toz-ortam', ad: 'Solunabilir Toz (ortam)', birim: 'mg/m³', sinir: '', eylem: '', yon: 'max', kisisel: false, mevzuat: 'Tozla Mücadele Yönetmeliği' },
  { anahtar: 'gurultu-kisisel', ad: 'Kişisel Gürültü Maruziyeti (LEX,8h)', birim: 'dB(A)', sinir: 87, eylem: 80, yon: 'max', kisisel: true, mevzuat: 'Gürültü Yönetmeliği (eylem 80/85, sınır 87 dB(A))' },
  { anahtar: 'gurultu-ortam', ad: 'Tesis İçi Ortam Gürültüsü', birim: 'dB(A)', sinir: '', eylem: '', yon: 'max', kisisel: false, mevzuat: 'Ortam ölçümü — yönetmelikte sınır değer yok, bilgi amaçlıdır' },
  { anahtar: 'aydinlatma', ad: 'Aydınlatma', birim: 'lux', sinir: '', eylem: '', yon: 'min', kisisel: false, mevzuat: 'TS EN 12464-1' },
  { anahtar: 'termal', ad: 'Termal Konfor', birim: '°C', sinir: '', eylem: '', yon: 'max', kisisel: false, mevzuat: 'TS EN ISO 7730 / 7243' },
  { anahtar: 'titresim-vucut', ad: 'Tüm Vücut Titreşimi A(8)', birim: 'm/s²', sinir: 1.15, eylem: 0.5, yon: 'max', kisisel: true, mevzuat: 'Titreşim Yönetmeliği (eylem 0,5 / sınır 1,15 m/s²)' },
  { anahtar: 'titresim-elkol', ad: 'El-Kol Titreşimi A(8)', birim: 'm/s²', sinir: 5, eylem: 2.5, yon: 'max', kisisel: true, mevzuat: 'Titreşim Yönetmeliği (eylem 2,5 / sınır 5 m/s²)' },
  { anahtar: 'anlik-gaz', ad: 'Anlık Gaz Ölçümü', birim: 'ppm', sinir: '', eylem: '', yon: 'max', kisisel: false, mevzuat: 'Kimyasal Maddelerle Çalışmalarda Sağlık ve Güvenlik Önlemleri Hk. Yönetmelik' },
  { anahtar: 'kimyasal', ad: 'Kimyasal Maruziyet (kişisel)', birim: 'mg/m³', sinir: '', eylem: '', yon: 'max', kisisel: true, mevzuat: 'Kimyasal Maddelerle Çalışmalarda Sağlık ve Güvenlik Önlemleri Hk. Yönetmelik' },
  { anahtar: 'diger', ad: 'Diğer', birim: '', sinir: '', eylem: '', yon: 'max', kisisel: false, mevzuat: '' }
];

const HIJYEN_UYGUNLUKLAR = ['Uygun', 'Eylem Değeri Aşıldı', 'Uygun Değil', 'Değerlendirilmedi'];
const HIJYEN_VARSAYILAN_PERIYOT_AY = 12;

// Varsayılan sınır/eylem değerleri ekranda Türkçe ondalıkla (1,15) gösterilir.
function hijyenVarsayilanStr(n) { return n === '' || n === null || n === undefined ? '' : String(n).replace('.', ','); }

function hijyenParametreBilgisi(anahtar) {
  return HIJYEN_PARAMETRELERI.find(p => p.anahtar === anahtar) || HIJYEN_PARAMETRELERI[HIJYEN_PARAMETRELERI.length - 1];
}

// "1.040", "1,040", "11,121" gibi Türkçe yazımları sayıya çevirir. Tek
// ayraç virgülse ondalık kabul edilir.
function hijyenSayi(v) {
  if (v === '' || v === null || v === undefined) return null;
  if (typeof v === 'number') return isFinite(v) ? v : null;
  let s = String(v).trim().replace(/\s/g, '');
  if (!s) return null;
  if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(',', '.');
  const n = Number(s);
  return isFinite(n) ? n : null;
}

function hijyenUygunlukHesapla(o) {
  const deger = hijyenSayi(o.deger), sinir = hijyenSayi(o.sinir), eylem = hijyenSayi(o.eylem);
  if (deger === null || sinir === null) return 'Değerlendirilmedi';
  const yon = o.yon || hijyenParametreBilgisi(o.parametre).yon;
  if (yon === 'min') return deger >= sinir ? 'Uygun' : 'Uygun Değil';
  if (deger > sinir) return 'Uygun Değil';
  if (eylem !== null && deger > eylem) return 'Eylem Değeri Aşıldı';
  return 'Uygun';
}

function hijyenRaporOlustur(v) {
  v = v || {};
  return {
    id: v.id || rastgeleId(),
    raporNo: String(v.raporNo || '').trim(),
    laboratuvar: String(v.laboratuvar || '').trim(),
    yeterlikBelgeNo: String(v.yeterlikBelgeNo || '').trim(),
    olcumBaslangic: v.olcumBaslangic || '',
    olcumBitis: v.olcumBitis || '',
    raporTarihi: v.raporTarihi || '',
    periyotAy: Number(v.periyotAy) > 0 ? Math.round(Number(v.periyotAy)) : HIJYEN_VARSAYILAN_PERIYOT_AY,
    sonrakiOlcumTarihi: v.sonrakiOlcumTarihi || '',
    parametreler: Array.isArray(v.parametreler) ? v.parametreler.filter(p => HIJYEN_PARAMETRELERI.some(x => x.anahtar === p)) : [],
    ekDosya: v.ekDosya && v.ekDosya.url ? { ad: v.ekDosya.ad || '', url: v.ekDosya.url, yol: v.ekDosya.yol || '', boyut: v.ekDosya.boyut || 0 } : null,
    notlar: String(v.notlar || '').trim(),
    olusturmaTarihi: v.olusturmaTarihi || new Date().toISOString()
  };
}

function hijyenOlcumOlustur(v) {
  v = v || {};
  const p = hijyenParametreBilgisi(v.parametre);
  const o = {
    id: v.id || rastgeleId(),
    raporId: v.raporId || '',
    parametre: p.anahtar,
    olcumNo: String(v.olcumNo ?? '').trim(),
    tarih: v.tarih || '',
    yer: String(v.yer || '').trim(),
    personel: String(v.personel || '').trim(),
    gorev: String(v.gorev || '').trim(),
    deger: v.deger === null || v.deger === undefined ? '' : String(v.deger).trim(),
    birim: String(v.birim ?? p.birim).trim(),
    sinir: v.sinir === undefined ? hijyenVarsayilanStr(p.sinir) : String(v.sinir ?? '').trim(),
    eylem: v.eylem === undefined ? hijyenVarsayilanStr(p.eylem) : String(v.eylem ?? '').trim(),
    referans: String(v.referans || '').trim(),
    kosullar: String(v.kosullar || '').trim(),
    uygunlukElle: HIJYEN_UYGUNLUKLAR.includes(v.uygunlukElle) ? v.uygunlukElle : '',
    aciklama: String(v.aciklama || '').trim(),
    olusturmaTarihi: v.olusturmaTarihi || new Date().toISOString()
  };
  o.uygunluk = o.uygunlukElle || hijyenUygunlukHesapla(o);
  return o;
}

// ---- Depolama ----
function _hijyenRaporAnahtari() { return tenantAnahtar('periyodik_hijyen_raporlari'); }
function _hijyenOlcumAnahtari() { return tenantAnahtar('periyodik_hijyen_olcumleri'); }
function hijyenRaporlariTumunuGetir() { return oku(_hijyenRaporAnahtari(), []); }
function hijyenOlcumleriTumunuGetir() { return oku(_hijyenOlcumAnahtari(), []); }
function _hijyenRaporlariKaydet(l) { yaz(_hijyenRaporAnahtari(), l); }
function _hijyenOlcumleriKaydet(l) { yaz(_hijyenOlcumAnahtari(), l); }
function hijyenRaporGetir(id) { return hijyenRaporlariTumunuGetir().find(r => r.id === id) || null; }
function hijyenOlcumGetir(id) { return hijyenOlcumleriTumunuGetir().find(o => o.id === id) || null; }

// ---- Servis ----
function _hijyenYetkiVarMi() {
  return typeof kullaniciEklemeYapabilirMi !== 'function' || kullaniciEklemeYapabilirMi(oturumdakiKullanici(), 'periyodik-kontrol');
}

function hijyenRaporDogrula(v) {
  const h = {};
  if (!v.laboratuvar) h.laboratuvar = 'Laboratuvar adı zorunludur.';
  if (!v.olcumBaslangic) h.olcumBaslangic = 'Ölçüm tarihi zorunludur.';
  if (v.olcumBitis && v.olcumBaslangic && v.olcumBitis < v.olcumBaslangic) h.olcumBitis = 'Bitiş, başlangıçtan önce olamaz.';
  return h;
}

// Sonraki ölçüm tarihi elle girilmemişse son ölçüm gününden periyot kadar sonra.
function _hijyenSonrakiHesapla(r) {
  if (r.sonrakiOlcumTarihi) return r;
  const taban = r.olcumBitis || r.olcumBaslangic;
  return Object.assign(r, { sonrakiOlcumTarihi: taban ? periyodikTarihAyEkle(taban, r.periyotAy) : '' });
}

function hijyenRaporEkle(v) {
  if (!_hijyenYetkiVarMi()) return { basarili: false, hatalar: { genel: 'Ekleme yetkiniz yok.' } };
  const r = _hijyenSonrakiHesapla(hijyenRaporOlustur(v));
  const h = hijyenRaporDogrula(r);
  if (Object.keys(h).length) return { basarili: false, hatalar: h };
  const l = hijyenRaporlariTumunuGetir(); l.push(r); _hijyenRaporlariKaydet(l);
  return { basarili: true, rapor: r };
}

function hijyenRaporGuncelle(id, v) {
  const l = hijyenRaporlariTumunuGetir();
  const i = l.findIndex(r => r.id === id);
  if (i < 0) return { basarili: false, hatalar: { genel: 'Rapor bulunamadı.' } };
  const r = _hijyenSonrakiHesapla(hijyenRaporOlustur(Object.assign({}, l[i], v, { id })));
  const h = hijyenRaporDogrula(r);
  if (Object.keys(h).length) return { basarili: false, hatalar: h };
  l[i] = r; _hijyenRaporlariKaydet(l);
  return { basarili: true, rapor: r };
}

function hijyenRaporSil(id) {
  if (typeof _silmeYetkisiKontrolEt === 'function' && !_silmeYetkisiKontrolEt()) return { basarili: false };
  _hijyenOlcumleriKaydet(hijyenOlcumleriTumunuGetir().filter(o => o.raporId !== id));
  _hijyenRaporlariKaydet(hijyenRaporlariTumunuGetir().filter(r => r.id !== id));
  return { basarili: true };
}

function hijyenOlcumDogrula(o) {
  const h = {};
  if (!o.raporId || !hijyenRaporGetir(o.raporId)) h.raporId = 'Ölçümün ait olduğu raporu seçin.';
  if (!o.yer && !o.personel) h.yer = 'Ölçüm yeri veya personel zorunludur.';
  // Değer boş bırakılabilir yalnızca uygunluk elle seçildiyse (ör. "tespit edilmedi" gaz sonuçları).
  if (o.deger === '') { if (!o.uygunlukElle) h.deger = 'Ölçülen değer zorunludur.'; }
  else if (hijyenSayi(o.deger) === null) h.deger = 'Ölçülen değer sayı olmalıdır.';
  if (o.sinir !== '' && hijyenSayi(o.sinir) === null) h.sinir = 'Sınır değer sayı olmalıdır.';
  return h;
}

function hijyenOlcumEkle(v) {
  if (!_hijyenYetkiVarMi()) return { basarili: false, hatalar: { genel: 'Ekleme yetkiniz yok.' } };
  const o = hijyenOlcumOlustur(v);
  if (!o.tarih) { const r = hijyenRaporGetir(o.raporId); if (r) o.tarih = r.olcumBaslangic; }
  const h = hijyenOlcumDogrula(o);
  if (Object.keys(h).length) return { basarili: false, hatalar: h };
  const l = hijyenOlcumleriTumunuGetir(); l.push(o); _hijyenOlcumleriKaydet(l);
  _hijyenRaporParametresiEkle(o.raporId, [o.parametre]);
  return { basarili: true, olcum: o };
}

// Toplu ekleme (Excel / rapor aktarımı) — tek yazım.
function hijyenOlcumTopluEkle(satirlar) {
  if (!_hijyenYetkiVarMi()) return { basarili: 0, basarisizSayisi: satirlar.length, hatalar: ['Ekleme yetkiniz yok.'] };
  const eklenecek = [], hatalar = [];
  satirlar.forEach((v, i) => {
    const o = hijyenOlcumOlustur(v);
    if (!o.tarih) { const r = hijyenRaporGetir(o.raporId); if (r) o.tarih = r.olcumBaslangic; }
    const h = hijyenOlcumDogrula(o);
    if (Object.keys(h).length) hatalar.push(`Satır ${i + 2}: ${Object.values(h)[0]}`);
    else eklenecek.push(o);
  });
  if (eklenecek.length) {
    _hijyenOlcumleriKaydet(hijyenOlcumleriTumunuGetir().concat(eklenecek));
    const raporlar = {};
    eklenecek.forEach(o => { (raporlar[o.raporId] = raporlar[o.raporId] || new Set()).add(o.parametre); });
    Object.keys(raporlar).forEach(id => _hijyenRaporParametresiEkle(id, Array.from(raporlar[id])));
  }
  return { basarili: eklenecek.length, basarisizSayisi: hatalar.length, hatalar };
}

function _hijyenRaporParametresiEkle(raporId, parametreler) {
  const l = hijyenRaporlariTumunuGetir();
  const r = l.find(x => x.id === raporId);
  if (!r) return;
  const yeni = parametreler.filter(p => !r.parametreler.includes(p));
  if (!yeni.length) return;
  r.parametreler = HIJYEN_PARAMETRELERI.map(p => p.anahtar).filter(p => r.parametreler.includes(p) || yeni.includes(p));
  _hijyenRaporlariKaydet(l);
}

function hijyenOlcumGuncelle(id, v) {
  const l = hijyenOlcumleriTumunuGetir();
  const i = l.findIndex(o => o.id === id);
  if (i < 0) return { basarili: false, hatalar: { genel: 'Ölçüm bulunamadı.' } };
  const o = hijyenOlcumOlustur(Object.assign({}, l[i], v, { id }));
  const h = hijyenOlcumDogrula(o);
  if (Object.keys(h).length) return { basarili: false, hatalar: h };
  l[i] = o; _hijyenOlcumleriKaydet(l);
  _hijyenRaporParametresiEkle(o.raporId, [o.parametre]);
  return { basarili: true, olcum: o };
}

function hijyenOlcumSil(ids) {
  if (typeof _silmeYetkisiKontrolEt === 'function' && !_silmeYetkisiKontrolEt()) return { basarili: false };
  const silinecek = new Set([].concat(ids));
  _hijyenOlcumleriKaydet(hijyenOlcumleriTumunuGetir().filter(o => !silinecek.has(o.id)));
  return { basarili: true };
}

function hijyenOlcumleriGetir(f) {
  f = f || {};
  let l = hijyenOlcumleriTumunuGetir();
  if (f.raporId) l = l.filter(o => o.raporId === f.raporId);
  if (f.parametre) l = l.filter(o => o.parametre === f.parametre);
  if (f.uygunluk) l = l.filter(o => o.uygunluk === f.uygunluk);
  if (f.arama) {
    const q = f.arama.trim().toLocaleLowerCase('tr-TR');
    l = l.filter(o => [o.yer, o.personel, o.gorev, o.aciklama, o.referans].join(' ').toLocaleLowerCase('tr-TR').includes(q));
  }
  const pSira = p => HIJYEN_PARAMETRELERI.findIndex(x => x.anahtar === p);
  // Rapor (yeniden eskiye) -> parametre -> ölçüm no.
  const raporTarihi = new Map(hijyenRaporlariTumunuGetir().map(r => [r.id, r.olcumBaslangic || '']));
  return l.slice().sort((a, b) => String(raporTarihi.get(b.raporId) || '').localeCompare(String(raporTarihi.get(a.raporId) || '')) || pSira(a.parametre) - pSira(b.parametre) || String(a.olcumNo).localeCompare(String(b.olcumNo), 'tr', { numeric: true }));
}

function hijyenRaporlariGetir() {
  return hijyenRaporlariTumunuGetir().slice().sort((a, b) => String(b.olcumBaslangic).localeCompare(String(a.olcumBaslangic)));
}

function hijyenRaporDurumu(r, bugun) {
  if (!r.sonrakiOlcumTarihi) return '';
  bugun = bugun || bugunIso();
  // Daha yeni bir rapor varsa bu raporun "sonraki ölçüm" uyarısı geçersizdir.
  const dahaYeni = hijyenRaporlariTumunuGetir().some(x => x.id !== r.id && String(x.olcumBaslangic) > String(r.olcumBaslangic));
  if (dahaYeni) return 'yenilendi';
  if (r.sonrakiOlcumTarihi < bugun) return 'gecikmis';
  if (r.sonrakiOlcumTarihi <= periyodikTarihAyEkle(bugun, 1)) return 'yaklasiyor';
  return 'gecerli';
}

// Parametre bazında özet (rapor filtresi ile).
function hijyenOzetHesapla(raporId) {
  const l = hijyenOlcumleriGetir({ raporId });
  return HIJYEN_PARAMETRELERI.map(p => {
    const pl = l.filter(o => o.parametre === p.anahtar);
    const say = u => pl.filter(o => o.uygunluk === u).length;
    const sayilar = pl.map(o => hijyenSayi(o.deger)).filter(x => x !== null);
    return {
      parametre: p, toplam: pl.length,
      uygun: say('Uygun'), eylem: say('Eylem Değeri Aşıldı'), uygunDegil: say('Uygun Değil'), degerlendirilmedi: say('Değerlendirilmedi'),
      enYuksek: sayilar.length ? Math.max(...sayilar) : null, enDusuk: sayilar.length ? Math.min(...sayilar) : null
    };
  }).filter(x => x.toplam);
}

// ---- Rapor dosyası (PDF) ----
async function hijyenEkDosyaYukle(raporId, dosya) {
  const r = hijyenRaporGetir(raporId);
  if (!r) return { basarili: false, hata: 'Rapor bulunamadı.' };
  if (!/\.(pdf|jpe?g|png|docx?|xlsx?)$/i.test(dosya.name)) return { basarili: false, hata: 'PDF, Word, Excel veya görsel yükleyin.' };
  if (dosya.size > 50 * 1024 * 1024) return { basarili: false, hata: 'Dosya çok büyük (en fazla 50 MB).' };
  const storage = typeof bulutStorageAl === 'function' ? bulutStorageAl() : null;
  if (!storage) return { basarili: false, hata: 'Bulut depolama şu an kullanılamıyor — internet bağlantınızı kontrol edin.' };
  const firma = aktifFirmaGetir();
  const yol = `periyodik-hijyen/${firma ? firma.slug : 'ortak'}/${raporId}_${Date.now()}_${String(dosya.name).replace(/[^a-zA-Z0-9._-]+/g, '_').slice(-100)}`;
  try {
    const anlik = await storage.ref().child(yol).put(dosya, { contentType: dosya.type || 'application/octet-stream' });
    const url = await anlik.ref.getDownloadURL();
    const eski = r.ekDosya;
    hijyenRaporGuncelle(raporId, { ekDosya: { ad: dosya.name, url, yol, boyut: dosya.size } });
    if (eski && eski.yol) storage.ref().child(eski.yol).delete().catch(() => {});
    return { basarili: true };
  } catch (e) {
    return { basarili: false, hata: 'Dosya yüklenemedi: ' + (e.message || e) };
  }
}

// ---- Excel ----
const HIJYEN_EXCEL_KOLONLARI = [
  { anahtar: 'parametre', baslik: 'Parametre', esanlamlar: ['Ölçüm Türü', 'Parametre Adı'] },
  { anahtar: 'olcumNo', baslik: 'Ölçüm No' },
  { anahtar: 'tarih', baslik: 'Ölçüm Tarihi', esanlamlar: ['Tarih'] },
  { anahtar: 'yer', baslik: 'Ölçüm Yeri / Bölüm', esanlamlar: ['Ölçüm Yapılan Yer', 'Ölçüm Noktası Adı', 'Bölüm', 'Yer'] },
  { anahtar: 'personel', baslik: 'Personel', esanlamlar: ['Ölçüm Yapılan Personel', 'Adı Soyadı'] },
  { anahtar: 'gorev', baslik: 'Görevi', esanlamlar: ['Görev'] },
  { anahtar: 'deger', baslik: 'Ölçülen Değer', esanlamlar: ['Değer', 'Sonuç'] },
  { anahtar: 'birim', baslik: 'Birim' },
  { anahtar: 'sinir', baslik: 'Sınır Değer', esanlamlar: ['Sınır'] },
  { anahtar: 'eylem', baslik: 'Eylem Değeri' },
  { anahtar: 'referans', baslik: 'Referans', esanlamlar: ['Referans No', 'TS EN 12464-1 Referans No'] },
  { anahtar: 'kosullar', baslik: 'Ortam Koşulları', esanlamlar: ['Koşullar'] },
  { anahtar: 'uygunluk', baslik: 'Uygunluk' },
  { anahtar: 'aciklama', baslik: 'Açıklama', esanlamlar: ['Not'] }
];

// Excel'deki "Parametre" metnini (ör. "Aydınlatma", "Kişisel Gürültü")
// anahtara çevirir.
function hijyenParametreCoz(metin) {
  const t = String(metin || '').toLocaleLowerCase('tr-TR');
  if (!t) return '';
  const dogrudan = HIJYEN_PARAMETRELERI.find(p => p.anahtar === t || p.ad.toLocaleLowerCase('tr-TR') === t);
  if (dogrudan) return dogrudan.anahtar;
  if (t.includes('toz')) return t.includes('ortam') || t.includes('alan') ? 'toz-ortam' : 'toz-maruziyet';
  if (t.includes('gürültü') || t.includes('gurultu')) return t.includes('kişisel') || t.includes('kisisel') || t.includes('maruz') ? 'gurultu-kisisel' : 'gurultu-ortam';
  if (t.includes('aydınlat') || t.includes('aydinlat') || t.includes('lux')) return 'aydinlatma';
  if (t.includes('termal') || t.includes('sıcaklık') || t.includes('konfor')) return 'termal';
  if (t.includes('el-kol') || t.includes('el kol')) return 'titresim-elkol';
  if (t.includes('titreşim') || t.includes('titresim')) return 'titresim-vucut';
  if (t.includes('gaz')) return 'anlik-gaz';
  if (t.includes('kimyasal')) return 'kimyasal';
  return 'diger';
}
