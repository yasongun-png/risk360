// Yüklenici Yönetimi veri modeli: Yüklenici Firmalar ve Yüklenici Personeli,
// evrak bazlı otomatik uygunluk takibi.

const FIRMA_DURUMLARI = ['Aktif', 'Pasif', 'Blokeli', 'İptal'];
const KISI_DURUMLARI = ['Girişe Uygun', 'Eksik Evrak', 'Süresi Geçmiş', 'Onay Bekliyor', 'Girişe Kapalı', 'İptal'];
const YUKLENICI_RISK_SEVIYELERI = ['Düşük', 'Orta', 'Yüksek', 'Kritik'];
const EVRAK_TURLERI = ['SGK Hizmet / Giriş Bildirgesi', 'İSG Eğitimi', 'Sağlık Raporu', 'Mesleki Yeterlilik', 'KKD Zimmet', 'İş İzni', 'Mali Mesuliyet / Sigorta', 'Sözleşme', 'İş Güvenliği Uzmanı Sözleşmesi', 'İşyeri Hekimi Sözleşmesi', 'Diğer'];
const VARSAYILAN_GEREKLI_EVRAKLAR = ['SGK Hizmet / Giriş Bildirgesi', 'İSG Eğitimi', 'Sağlık Raporu'];
// Kullanıcı isteği: "yüklenici firma girişinde sadece istenen evrak iş
// güvenliği uzmanı ve işyeri hekimi sözleşmesi olsun" — firma uygunluğu
// tüm firmalarda sadece bu ikisine göre hesaplanır (kayıtlı eski
// gerekliEvraklar listeleri dikkate alınmaz, bkz. service.js _firmaZenginlestir).
const YUKLENICI_FIRMA_GEREKLI_EVRAKLAR = ['İş Güvenliği Uzmanı Sözleşmesi', 'İşyeri Hekimi Sözleşmesi'];

function bugunIso() {
  return new Date().toISOString().slice(0, 10);
}

function gunFarkiHesapla(tarihStr, referansStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tarihStr || '')) return null;
  const hedef = new Date(tarihStr + 'T00:00:00');
  const referans = new Date((referansStr || bugunIso()) + 'T00:00:00');
  return Math.round((hedef - referans) / 86400000);
}

function gunEkle(tarihStr, gun) {
  const t = new Date((tarihStr || bugunIso()) + 'T00:00:00');
  t.setDate(t.getDate() + Number(gun || 0));
  return _yukleniciYerelTarihStr(t);
}

function sonrakiNoUret(onEk, mevcutListe, alanAdi) {
  let maks = 0;
  mevcutListe.forEach(item => {
    const m = String(item[alanAdi] || '').match(/(\d+)$/);
    if (m) maks = Math.max(maks, parseInt(m[1], 10));
  });
  return onEk + String(maks + 1).padStart(4, '0');
}

function evrakOlustur(veriler) {
  return {
    id: veriler.id || rastgeleId(),
    tur: veriler.tur || 'Diğer',
    verilisTarihi: veriler.verilisTarihi || '',
    gecerlilikTarihi: veriler.gecerlilikTarihi || '',
    dosyaAdi: (veriler.dosyaAdi || '').trim(),
    not: (veriler.not || '').trim()
  };
}

// Bir evrak listesini gerekli evrak listesiyle karşılaştırıp uygunluk özeti üretir.
function uygunlukHesapla(evraklar, gerekliEvraklar, referansTarih) {
  const liste = evraklar || [];
  // NOT: [] (boş dizi) ile undefined/null farklı anlamlara gelir — boş dizi
  // "bilinçli olarak hiç gerekli evrak yok" demektir (ör. eski uygulamadan
  // içe aktarılan firmalar), undefined/null ise "hiç belirtilmemiş, varsayılanı
  // kullan" demektir. Eskiden ikisi de varsayılana düşüyordu.
  const gerekli = Array.isArray(gerekliEvraklar) ? gerekliEvraklar : VARSAYILAN_GEREKLI_EVRAKLAR;

  const eksikEvraklar = gerekli.filter(tur => !liste.some(e => e.tur === tur));
  const suresiGecenEvraklar = liste
    .filter(e => { const fark = gunFarkiHesapla(e.gecerlilikTarihi, referansTarih); return fark !== null && fark < 0; })
    .map(e => e.tur);
  const yakindaBitecekEvraklar = liste
    .filter(e => { const fark = gunFarkiHesapla(e.gecerlilikTarihi, referansTarih); return fark !== null && fark >= 0 && fark <= 30; })
    .map(e => e.tur);

  return {
    eksikEvraklar: Array.from(new Set(eksikEvraklar)),
    suresiGecenEvraklar: Array.from(new Set(suresiGecenEvraklar)),
    yakindaBitecekEvraklar: Array.from(new Set(yakindaBitecekEvraklar)),
    uygunMu: eksikEvraklar.length === 0 && suresiGecenEvraklar.length === 0
  };
}

function firmaOlustur(veriler) {
  return {
    id: veriler.id || rastgeleId(),
    firmaNo: veriler.firmaNo || '',
    firmaAdi: (veriler.firmaAdi || '').trim(),
    vergiNo: (veriler.vergiNo || '').trim(),
    faaliyetAlani: (veriler.faaliyetAlani || '').trim(),
    yetkiliAdi: (veriler.yetkiliAdi || '').trim(),
    telefon: (veriler.telefon || '').trim(),
    eposta: (veriler.eposta || '').trim(),
    riskSeviyesi: veriler.riskSeviyesi || 'Orta',
    // İşyeri tehlike sınıfı (az/tehlikeli/cok, boş = seçilmedi). Girildiyse
    // bu firmanın personeline otomatik uygulanır (bkz. service.js
    // yukleniciFirmaTehlikeSinifiniPersoneleUygula, ui.js kişi formu).
    tehlikeSinifi: yukleniciTehlikeSinifiNormallestir(veriler.tehlikeSinifi),
    // Evet ise personelde Yüksekte Çalışma Eğitimi zorunlu olur (bkz. yukleniciFormBelgeTanimlari).
    yuksekteCalisma: !!veriler.yuksekteCalisma,
    durum: veriler.durum || 'Aktif',
    gerekliEvraklar: Array.isArray(veriler.gerekliEvraklar) ? veriler.gerekliEvraklar : VARSAYILAN_GEREKLI_EVRAKLAR.slice(),
    evraklar: Array.isArray(veriler.evraklar) ? veriler.evraklar : [],
    notlar: (veriler.notlar || '').trim(),
    olusturmaTarihi: veriler.olusturmaTarihi || new Date().toISOString()
  };
}

// ==================== Araç / Ekipman ====================
// Eski uygulamadaki arac_ekipman koleksiyonunun birebir karşılığı (bkz.
// yuklenici-standalone.html satır 615-678, 1452-1531, 2189-2247). PTM/ZMS/
// TÜVTÜRK her biri: tarih boş bırakılırsa +1 yıl otomatik hesaplanır.

const YUKLENICI_ARAC_TURLERI = ['Araç', 'Ekipman', 'Forklift'];

// Kullanıcı kararı (2026-12-19): forkliftte yalnızca periyodik kontrol (PTM)
// yeterli; ruhsat, trafik sigortası ve TÜVTÜRK aranmaz.
function aracYalnizPtmMi(arac) {
  return !!arac && arac.tur === 'Forklift';
}

function aracOlustur(veriler) {
  return {
    id: veriler.id || rastgeleId(),
    aracNo: veriler.aracNo || '',
    firmaId: veriler.firmaId || '',
    firmaAdi: (veriler.firmaAdi || '').trim(),
    tur: YUKLENICI_ARAC_TURLERI.includes(veriler.tur) ? veriler.tur : 'Araç',
    kimlik: (veriler.kimlik || '').trim(),
    ptmVar: veriler.ptmVar === 'Var' ? 'Var' : 'Yok',
    ptmTarih: veriler.ptmTarih || '',
    ptmGecerlilik: veriler.ptmGecerlilik || '',
    ruhsat: veriler.ruhsat === 'Var' ? 'Var' : 'Yok',
    zmsTarih: veriler.zmsTarih || '',
    zmsGecerlilik: veriler.zmsGecerlilik || '',
    tuvTarih: veriler.tuvTarih || '',
    tuvGecerlilik: veriler.tuvGecerlilik || '',
    pasif: !!veriler.pasif,
    notlar: (veriler.notlar || '').trim(),
    olusturmaTarihi: veriler.olusturmaTarihi || new Date().toISOString()
  };
}

// base doluysa ve exp boşsa +1 yıl otomatik hesaplar (eski uygulama:
// "addYears(base,1) if exp left blank" — PTM/ZMS/TÜVTÜRK üçü için de aynı).
function aracEtkinBitisTarihiHesapla(base, exp) {
  if (exp) return exp;
  return base ? yukleniciYilEkle(base, 1) : '';
}

// Eski uygulamadaki a_save handler'ının persist ettiği durum mantığıyla
// birebir: her belge için exp >= bugün ise uygun (base<=bugün ayrıca
// kontrol edilmez — eski uygulamanın recomputeAracStatus'undan farklı olarak
// a_save'in kaydettiği durum budur, "birebir" için o esas alındı).
function aracUygunlukHesapla(arac, referansTarih) {
  const bugun = referansTarih || bugunIso();
  const yalnizPtm = aracYalnizPtmMi(arac);
  const ptmExp = aracEtkinBitisTarihiHesapla(arac.ptmTarih, arac.ptmGecerlilik);
  const zmsExp = yalnizPtm ? '' : aracEtkinBitisTarihiHesapla(arac.zmsTarih, arac.zmsGecerlilik);
  const tuvExp = yalnizPtm ? '' : aracEtkinBitisTarihiHesapla(arac.tuvTarih, arac.tuvGecerlilik);

  const ptmOk = arac.ptmVar === 'Var' && !!ptmExp && ptmExp >= bugun;
  const ruhsatOk = yalnizPtm || arac.ruhsat === 'Var';
  const zmsOk = yalnizPtm || (!!zmsExp && zmsExp >= bugun);
  const tuvOk = yalnizPtm || (!!tuvExp && tuvExp >= bugun);

  return {
    ptmExp, zmsExp, tuvExp, ptmOk, ruhsatOk, zmsOk, tuvOk,
    uygunMu: ptmOk && ruhsatOk && zmsOk && tuvOk
  };
}

// ==================== Ziyaretçiler ====================
// Eski uygulamadaki ziyaretciler koleksiyonunun birebir karşılığı — basit
// giriş kaydı, evrak/uygunluk hesabı yok (bkz. yuklenici-standalone.html
// satır 810-838, 4508-4591).

function ziyaretciOlustur(veriler) {
  return {
    id: veriler.id || rastgeleId(),
    adSoyad: (veriler.adSoyad || '').trim(),
    firma: (veriler.firma || '').trim(),
    ziyaretEdilen: (veriler.ziyaretEdilen || '').trim(),
    tarih: veriler.tarih || bugunIso(),
    olusturmaTarihi: veriler.olusturmaTarihi || new Date().toISOString()
  };
}

function kisiOlustur(veriler) {
  return {
    id: veriler.id || rastgeleId(),
    personelNo: veriler.personelNo || '',
    adSoyad: (veriler.adSoyad || '').trim(),
    kimlikNo: (veriler.kimlikNo || '').trim(),
    firmaId: veriler.firmaId || '',
    firmaAdi: (veriler.firmaAdi || '').trim(),
    bolum: (veriler.bolum || '').trim(),
    gorev: (veriler.gorev || '').trim(),
    telefon: (veriler.telefon || '').trim(),
    durum: veriler.durum || 'Onay Bekliyor',
    // Eski uygulamadaki tehlike sınıfı / personel türü — Sağlık Raporu ve Temel
    // İSG Eğitimi belgelerinin geçerlilik süresini belirler (bkz. YUKLENICI_BELGE_TANIMLARI).
    tehlikeSinifi: YUKLENICI_TEHLIKE_SINIFLARI.includes(veriler.tehlikeSinifi) ? veriler.tehlikeSinifi : 'az',
    personelTuru: YUKLENICI_PERSONEL_TURLERI.includes(veriler.personelTuru) ? veriler.personelTuru : 'teknik',
    // "Pasif Yap" — Dashboard/Kayıtlar/PDF'ten hariç tutulur ama kayıt silinmez.
    pasif: !!veriler.pasif,
    // "İlk Giriş" — işaretliyse Kayıtlar/PDF'teki uygunluk metni "Eğitim Verilecek"
    // olarak görünür, diğer tüm belge kontrolleri bu durumda atlanır.
    ilkGiris: !!veriler.ilkGiris,
    // İSG onayı: eksik evrağa rağmen İSG Onaylı Listede "Uygun" görünür
    // (bkz. yukleniciGirebilecegiSonTarihHesapla).
    isgOnayBypass: !!veriler.isgOnayBypass,
    // Ek belgeler / sertifikalar (Forklift Operatör Belgesi vb.) — bilgi amaçlı,
    // girişe uygunluğu etkilemez (bkz. yukleniciEkBelgeleriNormallestir).
    ekBelgeler: yukleniciEkBelgeleriNormallestir(veriler.ekBelgeler),
    // Sabit belge checklist'i: YUKLENICI_BELGE_TANIMLARI'ndaki her id için bir
    // kayıt tutar (bkz. yukleniciBosBelgeler). Şekli belge türüne göre değişir:
    // var-yok -> {deger:'Var'|'Yok'}, tarih-manuel -> {base,exp}, tarih-tehlike
    // -> {base} (exp tehlike sınıfına göre hesaplanır), egitim -> {base,ay,egitmen}.
    belgeler: veriler.belgeler && typeof veriler.belgeler === 'object' ? veriler.belgeler : yukleniciBosBelgeler(),
    // NOT: gerekliEvraklar/evraklar risk360'ın eski serbest evrak modelinden
    // kalan alanlar — Yüklenici kişi formu sabit checklist'e taşınana kadar
    // (bkz. görev #2) geriye dönük uyumluluk için tutuluyor, silinmedi.
    gerekliEvraklar: Array.isArray(veriler.gerekliEvraklar) ? veriler.gerekliEvraklar : VARSAYILAN_GEREKLI_EVRAKLAR.slice(),
    evraklar: Array.isArray(veriler.evraklar) ? veriler.evraklar : [],
    sonrakiKontrolTarihi: veriler.sonrakiKontrolTarihi || gunEkle(bugunIso(), 30),
    notlar: (veriler.notlar || '').trim(),
    olusturmaTarihi: veriler.olusturmaTarihi || new Date().toISOString()
  };
}

// ==================== Sabit Belge Checklist Modeli ====================
// Eski uygulamadaki (isg1/yuklenici-standalone.html) 16 sabit belgeyi ve
// tehlike-sınıfı bazlı süre hesaplarını birebir taşır (satır 994-1018,
// 2584-2894, 3371-3427).

const YUKLENICI_TEHLIKE_SINIFLARI = ['az', 'tehlikeli', 'cok'];
const YUKLENICI_TEHLIKE_SINIFI_ETIKETLERI = { az: 'Az Tehlikeli', tehlikeli: 'Tehlikeli', cok: 'Çok Tehlikeli' };

// Firma tehlike sınıfı: kod (az/tehlikeli/cok) veya Türkçe etiket kabul eder
// (Excel içe aktarımı için); tanınmazsa '' (seçilmedi).
function yukleniciTehlikeSinifiNormallestir(deger) {
  const ham = String(deger || '').trim();
  if (YUKLENICI_TEHLIKE_SINIFLARI.includes(ham.toLowerCase())) return ham.toLowerCase();
  const bulunan = Object.entries(YUKLENICI_TEHLIKE_SINIFI_ETIKETLERI).find(([, ad]) => ad.toLocaleLowerCase('tr') === ham.toLocaleLowerCase('tr'));
  return bulunan ? bulunan[0] : '';
}
const YUKLENICI_PERSONEL_TURLERI = ['teknik', 'operator'];
const YUKLENICI_PERSONEL_TURU_ETIKETLERI = { teknik: 'Teknik Personel', operator: 'Operatör' };

// Sağlık Raporu / Temel İSG Eğitimi: base tarihinden itibaren kaç yıl geçerli
// (eski uygulama: mapSaglikYears/mapEgitimYears).
const YUKLENICI_SAGLIK_YIL_HARITASI = { az: 5, tehlikeli: 3, cok: 1 };
const YUKLENICI_EGITIM_YIL_HARITASI = { az: 3, tehlikeli: 2, cok: 1 };

const YUKLENICI_FIRMA_EGITIMI_AY_SECENEKLERI = [1, 2, 3, 4, 5, 6, 9, 12];
const YUKLENICI_FIRMA_EGITIMI_VARSAYILAN_AY = 6;

// tur: 'var-yok' | 'tarih-aralik' (Geçici Görevlendirme; başlangıç — base —
// ve bitiş — exp — elle girilir) | 'tarih-tehlike'
// (Sağlık/Temel İSG; exp boşsa base+tehlike-sınıfı-yılı ile hesaplanır) |
// 'egitim' (Firma Eğitimi; exp boşsa base+ay ile hesaplanır, eğitmen adı zorunlu).
// girisEngelleyici: eksik/süresi geçmişse "Giriş Engeli" (kritik) sayılır —
// false olanlar (Diploma, İG Uzmanı/Hekim atama belgeleri, operatör belgeleri)
// eski uygulamada da girişi engellemez, sadece bilgi amaçlıdır.
// bolum: sadece UI'da gruplama/başlıklandırma için (hesaplamayı etkilemez).
const YUKLENICI_BELGE_BOLUMLERI = {
  zorunlu: 'Girişi Etkileyen Zorunlu Belgeler',
  firma: 'Firma / Diğer Belgeler',
  operator: 'Operatör Belgeleri'
};

// Kullanıcı isteği: modalda önce Var/Yok tipi belgeler, sonra tarihli
// (tek/çok tarihli) belgeler gösterilsin — bu yüzden dizi sırası da tur'a
// göre: var-yok'lar başta, tarihliler sonda (bolum grubu içinde).
const YUKLENICI_BELGE_TANIMLARI = [
  { id: 'sgk', ad: 'İşe Giriş Bildirgesi (SGK)', tur: 'var-yok', girisEngelleyici: true, bolum: 'zorunlu' },
  { id: 'kkd', ad: 'KKD Zimmet Formu', tur: 'var-yok', girisEngelleyici: true, bolum: 'zorunlu' },
  { id: 'adliSicil', ad: 'Adli Sicil Kaydı', tur: 'var-yok', girisEngelleyici: true, bolum: 'zorunlu' },
  // NOT: İş Güv. Uzmanı / İşyeri Hekimi atama belgeleri kişi bazında DEĞİL,
  // firma bazında bir kez var olan sözleşmelerdir — bir firmanın tüm
  // personeli için aynı belgedir. Kullanıcı isteğiyle personel checklist'inden
  // çıkarılıp Firma modalındaki genel evrak listesine taşındı (bkz.
  // EVRAK_TURLERI: 'İş Güvenliği Uzmanı Sözleşmesi', 'İşyeri Hekimi Sözleşmesi').
  { id: 'diploma', ad: 'Diploma', tur: 'var-yok', girisEngelleyici: false, karsilikliId: 'myk', bolum: 'zorunlu' },
  // Kullanıcı isteği: MYK Belgesi'nde tarih girişi olmasın, SGK/Adli Sicil/KKD
  // gibi basit Var/Yok olsun (dizi sırası da bu yüzden var-yok grubuna taşındı).
  { id: 'myk', ad: 'MYK Belgesi', tur: 'var-yok', girisEngelleyici: true, karsilikliId: 'diploma', bolum: 'zorunlu' },
  // Kullanıcı isteği: "formlara yüksekte çalışma eğitimi ekleyelim, ama
  // herhangi bir zorunluluk olmasın, personelin uygunluğunu etkilemesin
  // şimdilik". bilgiAmacli: sadece formda girilir/saklanır; uygunluk, eksik
  // belge sayısı ve raporlardaki belge listeleri (yukleniciGecerliBelgeTanimlari)
  // bu tanımı HİÇ görmez. Kullanıcı isteği: tarihli değil Var/Yok; ayrı "bilgi
  // amaçlı" başlığı yerine Var/Yok'ların hemen altında gösterilsin.
  { id: 'yuksekteCalisma', ad: 'Yüksekte Çalışma Eğitimi', tur: 'var-yok', girisEngelleyici: false, bilgiAmacli: true, bolum: 'zorunlu' },
  // Kullanıcı isteği (2026-10-17): tek tarih iyi olmadı, eskisi gibi
  // başlangıç–bitiş tarih aralığı olsun. Tek tarih döneminde sadece bitişle
  // (exp) kaydedilmiş kişiler bozulmasın diye uygunlukta sadece bitişe bakılır.
  // Kullanıcı isteği (2026-10-19): başlangıç ileri bir tarih olsa da fark etmez.
  { id: 'geciciGorev', ad: 'Geçici Görevlendirme Belgesi', tur: 'tarih-aralik', girisEngelleyici: true, bolum: 'zorunlu' },
  { id: 'saglik', ad: 'Sağlık Raporu', tur: 'tarih-tehlike', girisEngelleyici: true, yilHaritasi: 'saglik', bolum: 'zorunlu' },
  { id: 'temelIsg', ad: 'Temel İSG Eğitimi Belgesi', tur: 'tarih-tehlike', girisEngelleyici: true, yilHaritasi: 'egitim', bolum: 'zorunlu' },
  { id: 'firmaEgitimi', ad: 'Firma Eğitimi', tur: 'egitim', girisEngelleyici: true, bolum: 'zorunlu' },
  { id: 'psikoteknik', ad: 'Psikoteknik Belgesi', tur: 'var-yok', girisEngelleyici: false, operatorSart: true, bolum: 'operator' },
  { id: 'src', ad: 'SRC Belgesi', tur: 'var-yok', girisEngelleyici: false, operatorSart: true, bolum: 'operator' },
  { id: 'operatorluk', ad: 'Operatörlük Belgesi', tur: 'var-yok', girisEngelleyici: false, operatorSart: true, bolum: 'operator' },
  { id: 'ehliyet', ad: 'Ehliyet', tur: 'var-yok', girisEngelleyici: false, operatorSart: true, bolum: 'operator' }
];

// Kullanıcı isteği (2026-12-04): "bu kişi forklift operatör belgesi almış,
// buraya işlemek istiyorum ... buna benzer durumların hepsini klik şeklinde".
// Kişinin sahip olduğu ek belgeler tıklanarak seçilir; isteğe bağlı belge
// tarihi ve geçerlilik bitişi girilir. Girişe uygunluğu ETKİLEMEZ.
const YUKLENICI_EK_BELGE_KATALOGU = [
  'Forklift Operatör Belgesi',
  'Vinç Operatör Belgesi',
  'Mobil Vinç Operatör Belgesi',
  'Platform (Manlift / Makaslı) Operatör Belgesi',
  'İş Makinası Operatör Belgesi',
  'Sapancı (Rigger) Belgesi',
  'İskele Kurulum Belgesi',
  'Kaynakçı Sertifikası',
  'Elektrik Yetki Belgesi',
  'Basınçlı Kap Operatör Belgesi',
  'İlkyardım Sertifikası',
  'Kapalı Alanda Çalışma Eğitimi',
  'Sıcak Çalışma Eğitimi',
  'Yangın Söndürme Eğitimi',
  'Tehlikeli Madde (ADR / SRC5) Belgesi'
];

// [{ ad, tarih, bitis }] — ad zorunlu, aynı ad bir kez.
function yukleniciEkBelgeleriNormallestir(liste) {
  if (!Array.isArray(liste)) return [];
  const gorulen = new Set();
  return liste.map(b => (typeof b === 'string' ? { ad: b } : (b || {})))
    .map(b => ({ ad: String(b.ad || '').trim(), tarih: b.tarih || '', bitis: b.bitis || '' }))
    .filter(b => { const k = b.ad.toLocaleLowerCase('tr'); if (!b.ad || gorulen.has(k)) return false; gorulen.add(k); return true; });
}

// "Forklift Operatör Belgesi (bitiş 01.05.2027)" biçiminde kısa metin; süresi
// geçmişse "(süresi dolmuş …)".
function yukleniciEkBelgeMetni(b, referansTarih) {
  const bugun = referansTarih || bugunIso();
  const tg = t => (typeof formatTarihGoster === 'function' ? formatTarihGoster(t) : t);
  if (!b.bitis) return b.ad;
  return b.bitis < bugun ? `${b.ad} (süresi dolmuş ${tg(b.bitis)})` : `${b.ad} (bitiş ${tg(b.bitis)})`;
}

function yukleniciBelgeTanimiGetir(id) {
  return YUKLENICI_BELGE_TANIMLARI.find(b => b.id === id) || null;
}

// Kullanıcı isteği: firmada "Yüksekte Çalışma Yapacak mı" Evet ise o firmanın
// personelinde Yüksekte Çalışma Eğitimi zorunlu olur. Kişiye kopyalanmaz, her
// hesapta firmadan okunur; Hayır firmalarda eğitim bilgi amaçlı kalır.
function yukleniciFirmaYuksekteCalisirMi(firmaId) {
  const firma = firmaId ? yukleniciFirmaIdIleGetirRepo(firmaId) : null;
  return !!(firma && firma.yuksekteCalisma);
}

function yukleniciYuksekteEgitimiEksikMi(kisi) {
  return yukleniciFirmaYuksekteCalisirMi(kisi.firmaId) && !yukleniciBelgeVarMi((kisi.belgeler || {}).yuksekteCalisma);
}

// Uygunluk / eksik belge hesabına giren belgeler (bilgi amaçlılar hariç).
function yukleniciGecerliBelgeTanimlari(personelTuru, firmaId) {
  return yukleniciFormBelgeTanimlari(personelTuru, firmaId).filter(b => !b.bilgiAmacli);
}

// Personel formunda gösterilen belgeler (bilgi amaçlılar dahil).
function yukleniciFormBelgeTanimlari(personelTuru, firmaId) {
  const yuksekteZorunlu = yukleniciFirmaYuksekteCalisirMi(firmaId);
  return YUKLENICI_BELGE_TANIMLARI
    .filter(b => !b.operatorSart || personelTuru === 'operator')
    .map(b => (yuksekteZorunlu && b.id === 'yuksekteCalisma' ? Object.assign({}, b, { girisEngelleyici: true, bilgiAmacli: false }) : b));
}

function yukleniciBosBelgeler() {
  const sonuc = {};
  YUKLENICI_BELGE_TANIMLARI.forEach(b => { sonuc[b.id] = {}; });
  return sonuc;
}

// toISOString() UTC'ye çevirdiği için UTC+3 gibi dilimlerde yerel gece
// yarısını bir gün geriye kaydırabilir (bkz. görev doğrulamasında yakalanan
// hata) — bu yüzden yerel Y/A/G bileşenlerinden string üretiyoruz.
function _yukleniciYerelTarihStr(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function yukleniciAyEkle(tarihStr, ay) {
  if (!tarihStr) return '';
  const t = new Date(tarihStr + 'T00:00:00');
  if (isNaN(t)) return '';
  t.setMonth(t.getMonth() + Number(ay || 0));
  return _yukleniciYerelTarihStr(t);
}

function yukleniciYilEkle(tarihStr, yil) {
  if (!tarihStr) return '';
  const t = new Date(tarihStr + 'T00:00:00');
  if (isNaN(t)) return '';
  t.setFullYear(t.getFullYear() + Number(yil || 0));
  return _yukleniciYerelTarihStr(t);
}

// Bir belge kaydının (deger/base/exp/ay/egitmen) etkin bitiş tarihini
// (YYYY-MM-DD ya da boş) hesaplar. Eski uygulamadaki calcRowExpISO/
// effectiveExpDate ile birebir aynı kurallar.
function yukleniciBelgeBitisTarihiHesapla(belgeTanimi, kayit, tehlikeSinifi) {
  if (!belgeTanimi || !kayit) return '';
  if (belgeTanimi.tur === 'var-yok') return '';

  if (belgeTanimi.tur === 'egitim') {
    if (kayit.exp) return kayit.exp;
    const ay = Number(kayit.ay || YUKLENICI_FIRMA_EGITIMI_VARSAYILAN_AY);
    return kayit.base ? yukleniciAyEkle(kayit.base, ay) : '';
  }

  if (belgeTanimi.tur === 'tarih-tehlike') {
    if (kayit.exp) return kayit.exp;
    if (!kayit.base) return '';
    const yilHaritasi = belgeTanimi.yilHaritasi === 'saglik' ? YUKLENICI_SAGLIK_YIL_HARITASI : YUKLENICI_EGITIM_YIL_HARITASI;
    return yukleniciYilEkle(kayit.base, yilHaritasi[tehlikeSinifi] || 1);
  }

  // tarih-aralik (Geçici Görevlendirme) — bitiş (exp) elle girilir.
  return kayit.exp || '';
}

function yukleniciBelgeVarMi(kayit) {
  if (!kayit) return false;
  if (kayit.deger) return String(kayit.deger).toLowerCase() === 'var';
  // Geriye dönük uyumluluk: MYK Belgesi tarihli (base/exp) bir alanken
  // Var/Yok'a çevrildi (kullanıcı isteği) — bu değişiklikten önce kaydedilmiş
  // kişilerde "deger" alanı yok, ama bir Veriliş (base) tarihi girilmişse
  // belge fiilen mevcuttu; bu durumda "Var" sayılır.
  return !!kayit.base;
}

// Öncelik sıralı "kritik sebep" hesabı — eski uygulamadaki computeCriticalReason
// ile birebir aynı sıra ve metinler: SGK -> Adli Sicil -> KKD -> (Sağlık/Temel
// İSG, en erken biten) -> Geçici Görevlendirme -> MYK -> Firma Eğitimi.
// İlk başarısız kontrolde durur ve onu döner; hiçbir sorun yoksa null döner.
function yukleniciKisiKritikSebepHesapla(kisi, referansTarih) {
  const bugun = referansTarih || bugunIso();
  const belgeler = kisi.belgeler || {};
  const tehlike = kisi.tehlikeSinifi || 'az';

  const belgeGetir = id => belgeler[id] || {};
  const tanimGetir = id => yukleniciBelgeTanimiGetir(id);
  const kalanGunHesapla = tarihIso => (tarihIso ? gunFarkiHesapla(tarihIso, bugun) : null);
  const sorunUret = (sebep, sonIso, girisEngeli, belgeLabel) => ({
    girisEngeli: girisEngeli !== false,
    sebep,
    sonTarih: sonIso || '',
    kalanGun: kalanGunHesapla(sonIso),
    belgeLabel: belgeLabel || ''
  });

  if (!yukleniciBelgeVarMi(belgeGetir('sgk'))) return sorunUret('SGK yok', '', true, 'SGK');
  if (!yukleniciBelgeVarMi(belgeGetir('adliSicil'))) return sorunUret('Adli Sicil yok', '', true, 'Adli Sicil');
  if (!yukleniciBelgeVarMi(belgeGetir('kkd'))) return sorunUret('KKD Zimmet yok', '', true, 'KKD Zimmet');
  // "yaklaşıyor" uyarıları aşağıda erken döndüğü için onlardan önce bakılır,
  // yoksa geçici görevi 30 günden kısa olan kişide bu engel hiç görünmezdi.
  if (yukleniciYuksekteEgitimiEksikMi(kisi)) return sorunUret('Yüksekte Çalışma Eğitimi yok', '', true, 'Yüksekte Çalışma');

  const saglik = belgeGetir('saglik');
  const temelIsg = belgeGetir('temelIsg');
  if (!saglik.base) return sorunUret('Sağlık raporu yok', '', true, 'Sağlık');
  if (!temelIsg.base) return sorunUret('Temel İSG yok', '', true, 'Temel İSG');

  const saglikExp = yukleniciBelgeBitisTarihiHesapla(tanimGetir('saglik'), saglik, tehlike);
  const temelIsgExp = yukleniciBelgeBitisTarihiHesapla(tanimGetir('temelIsg'), temelIsg, tehlike);
  const adaylar = [{ etiket: 'Sağlık', exp: saglikExp }, { etiket: 'Temel İSG', exp: temelIsgExp }]
    .filter(a => a.exp)
    .sort((a, b) => a.exp.localeCompare(b.exp));
  const ilkBiten = adaylar[0];
  if (ilkBiten) {
    const kalan = kalanGunHesapla(ilkBiten.exp);
    if (kalan !== null && kalan < 0) return sorunUret(`${ilkBiten.etiket} süresi dolmuş`, ilkBiten.exp, true, ilkBiten.etiket);
    if (kalan !== null && kalan <= 30) return sorunUret(`${ilkBiten.etiket} yaklaşıyor`, ilkBiten.exp, false, ilkBiten.etiket);
  }

  // tarih-aralik: başlangıç (base, opsiyonel) – bitiş (exp, zorunlu).
  const gecici = belgeGetir('geciciGorev');
  if (!gecici.exp) return sorunUret('Geçici Görevlendirme yok', '', true, 'Geçici Görev');
  const geciciKalan = kalanGunHesapla(gecici.exp);
  if (geciciKalan !== null && geciciKalan < 0) return sorunUret('Geçici Görevlendirme süresi dolmuş', gecici.exp, true, 'Geçici Görev');
  if (geciciKalan !== null && geciciKalan <= 30) return sorunUret('Geçici Görevlendirme yaklaşıyor', gecici.exp, false, 'Geçici Görev');

  // Kullanıcı isteği: MYK artık tarihsiz, basit Var/Yok.
  // Kullanıcı isteği: Diploma veya MYK'dan biri yeterli (renk ve eksik evrak maili gibi).
  if (!yukleniciBelgeVarMi(belgeGetir('myk')) && !yukleniciBelgeVarMi(belgeGetir('diploma'))) return sorunUret('MYK veya Diploma yok', '', true, 'MYK');

  const firmaEgitimi = belgeGetir('firmaEgitimi');
  const feExp = yukleniciBelgeBitisTarihiHesapla(tanimGetir('firmaEgitimi'), firmaEgitimi, tehlike);
  if (!firmaEgitimi.base || !feExp || !(firmaEgitimi.egitmen || '').trim()) return sorunUret('Firma Eğitimi yok / eksik', '', true, 'Firma Eğitimi');
  const feKalan = kalanGunHesapla(feExp);
  if (feKalan !== null && feKalan < 0) return sorunUret('Firma Eğitimi süresi dolmuş', feExp, true, 'Firma Eğitimi');
  if (feKalan !== null && feKalan <= 30) return sorunUret('Firma Eğitimi yaklaşıyor', feExp, false, 'Firma Eğitimi');

  return null;
}

// Tek bir belgenin "Uygun" sayılıp sayılmayacağı — satır renklendirme
// (getRowClassForPersonel) ve Dashboard KPI'ları için kullanılır. var-yok
// belgede deger==='Var' (veya eski tarihli kayıtlarda base, bkz.
// yukleniciBelgeVarMi); tarih-aralik'ta (Geçici Görevlendirme) sadece
// bugün<=exp (başlangıç ileri tarihli olabilir); diğer tarihli belgelerde
// base<=bugün<=exp aralığında olması gerekir.
function yukleniciBelgeUygunMu(belgeTanimi, kayit, tehlikeSinifi, referansTarih) {
  const bugun = referansTarih || bugunIso();
  const k = kayit || {};
  if (belgeTanimi.tur === 'var-yok') return yukleniciBelgeVarMi(k);
  const exp = yukleniciBelgeBitisTarihiHesapla(belgeTanimi, k, tehlikeSinifi);
  if (!exp) return false;
  // Kullanıcı isteği: başlangıç ileri bir tarih olsa da fark etmez — sadece bitişe bakılır.
  if (belgeTanimi.tur === 'tarih-aralik') return bugun <= exp;
  if (!k.base) return false;
  return k.base <= bugun && bugun <= exp;
}

// Eski uygulamadaki getRowClassForPersonel ile birebir: Firma Eğitimi renge
// etki etmez, geçerli belgelerin >=9'u uygunsa ya da hepsi tamsa yeşil (row-ok),
// >=6'sı uygunsa sarı (row-mid), aksi halde kırmızı (row-bad).
function yukleniciKisiSatirSinifiHesapla(kisi, referansTarih) {
  const tanimlar = yukleniciGecerliBelgeTanimlari(kisi.personelTuru).filter(b => b.id !== 'firmaEgitimi');
  if (!tanimlar.length) return 'row-bad';
  const uygunMu = b => yukleniciBelgeUygunMu(b, (kisi.belgeler || {})[b.id], kisi.tehlikeSinifi, referansTarih);
  const uygunSayisi = tanimlar.filter(uygunMu).length;
  // Kullanıcı isteği: sözleşmeler firmaya taşınınca teknik personelde en fazla
  // 8 belge kaldı ve >=9 eşiğine hiç ulaşılamıyordu; belgeleri tam olan
  // (Diploma/MYK'dan biri yeterli) yeşil olur, tek eksiği olan sarı kalır.
  const hepsiUygun = tanimlar.every(b => uygunMu(b) || (b.karsilikliId && uygunMu(tanimlar.find(t => t.id === b.karsilikliId))));
  // Eşikler kaymasın diye Yüksekte Çalışma sayıma katılmaz; zorunluysa ve yoksa yeşil olamaz.
  if (uygunSayisi >= 9 || hepsiUygun) return yukleniciYuksekteEgitimiEksikMi(kisi) ? 'row-mid' : 'row-ok';
  if (uygunSayisi >= 6) return 'row-mid';
  return 'row-bad';
}

// Eski uygulamadaki getRowClassForArac ile birebir: PTM/Ruhsat/ZMS/TÜVTÜRK'ün
// hepsi uygunsa yeşil, aksi halde kırmızı (ara durum yok).
function yukleniciAracSatirSinifiHesapla(arac) {
  return arac.uygunMu ? 'row-ok' : 'row-bad';
}

// ==================== Detaylı Arama: Bulanık Eşleştirme ====================
// Eski uygulamadaki normalizeText/levenshtein/fuzzyMatch ile birebir
// (yuklenici-standalone.html satır 1296-1334) — Detaylı Arama sekmesinde
// firma/personel/kimlik metin araması için kullanılır.

function _yukleniciAramaNormallestir(str) {
  return (str || '')
    .toString()
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u')
    .replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .replace(/\s+/g, ' ')
    .trim();
}

function _yukleniciLevenshtein(a, b) {
  const m = a.length, n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function yukleniciFuzzyEslesir(text, query) {
  const t = _yukleniciAramaNormallestir(text);
  const q = _yukleniciAramaNormallestir(query);
  if (!q) return true;
  if (!t) return false;
  if (t.includes(q)) return true;
  const kelimeler = t.split(' ');
  const maksMesafe = Math.max(1, Math.round(q.length / 4));
  return kelimeler.some(k => _yukleniciLevenshtein(k, q) <= maksMesafe);
}

// PDF'in ("Kayıtlar" sekmesi) kullandığı DAR uygunluk kontrolü — eski
// uygulamadaki computeGirebilecegiSonTarih ile birebir. computeCriticalReason'dan
// (yukarısı, Dashboard'da kullanılır) KASITLI olarak daha dar: sadece
// SGK+Adli Sicil (var/yok) ile Sağlık/Temel İSG tarihlerine bakar; KKD, Geçici
// Görevlendirme, MYK, Firma Eğitimi'ni kontrol ETMEZ. Bu asimetri eski
// uygulamada da vardı — "birebir" eşleşme için burada da korunmalı, düzeltilmemeli.
function yukleniciGirebilecegiSonTarihHesapla(kisi, referansTarih) {
  const bugun = referansTarih || bugunIso();
  const belgeler = kisi.belgeler || {};
  const tehlike = kisi.tehlikeSinifi || 'az';

  const sgkVar = yukleniciBelgeVarMi(belgeler.sgk);
  const adliVar = yukleniciBelgeVarMi(belgeler.adliSicil);
  const saglikExp = yukleniciBelgeBitisTarihiHesapla(yukleniciBelgeTanimiGetir('saglik'), belgeler.saglik || {}, tehlike);
  const temelIsgExp = yukleniciBelgeBitisTarihiHesapla(yukleniciBelgeTanimiGetir('temelIsg'), belgeler.temelIsg || {}, tehlike);

  let secilen = '';
  if (saglikExp && temelIsgExp) secilen = saglikExp <= temelIsgExp ? saglikExp : temelIsgExp;
  else secilen = saglikExp || temelIsgExp || '';

  const eksik = !sgkVar || !adliVar || !saglikExp || !temelIsgExp || (secilen && secilen < bugun) || yukleniciYuksekteEgitimiEksikMi(kisi);
  // Kullanıcı düzeltmesi (2026-12-19): "adli sicil kaydı yok ama eğitim
  // verilecek yazıyor" — İlk Giriş, eksik evrağı gizlemez; önce eksik evrak yazılır.
  if (kisi.ilkGiris) {
    const evrakEksik = !!eksik && !kisi.isgOnayBypass;
    return {
      sonTarih: secilen,
      durumMetni: evrakEksik ? 'Eksik evrak - İSG ile görüşün' : 'Eğitim Verilecek - İSG ile görüşün',
      uygunMu: false, ilkGiris: true, evrakEksik
    };
  }
  // Kullanıcı isteği: "kişinin butonuna tıkladığımda İSG onaylı listede uygun
  // görünsün, eksik evrakları olsa da bypass olsun" — İSG'nin elle verdiği
  // onay eksik evrağı geçersiz kılar (İlk Giriş/eğitim kuralı hâlâ önce gelir).
  if (eksik && kisi.isgOnayBypass) {
    return { sonTarih: secilen && secilen >= bugun ? secilen : '', durumMetni: 'Uygun (İSG geçici onay)', uygunMu: true, ilkGiris: false, bypass: true };
  }
  return {
    sonTarih: secilen,
    durumMetni: eksik ? 'Eksik evrak - İSG ile görüşün' : 'Uygun',
    uygunMu: !eksik,
    ilkGiris: false
  };
}

// Kullanıcı isteği (2026-11-30): "neden eksik evrak gösteriliyor, onu bul" —
// İSG Onaylı Listede (PDF) "Eksik evrak" yazmasının nedenleri, yukarıdaki
// yukleniciGirebilecegiSonTarihHesapla ile AYNI kontroller (SGK, Adli Sicil,
// Sağlık, Temel İSG, yüksekte çalışan firmada Yüksekte Çalışma Eğitimi).
function yukleniciPdfEksikSebepleri(kisi, referansTarih) {
  const bugun = referansTarih || bugunIso();
  const belgeler = kisi.belgeler || {};
  const tehlike = kisi.tehlikeSinifi || 'az';
  const sebepler = [];
  if (!yukleniciBelgeVarMi(belgeler.sgk)) sebepler.push('SGK İşe Giriş Bildirgesi yok');
  if (!yukleniciBelgeVarMi(belgeler.adliSicil)) sebepler.push('Adli Sicil Kaydı yok');
  [['saglik', 'Sağlık Raporu'], ['temelIsg', 'Temel İSG Eğitimi']].forEach(([id, ad]) => {
    const exp = yukleniciBelgeBitisTarihiHesapla(yukleniciBelgeTanimiGetir(id), belgeler[id] || {}, tehlike);
    if (!exp) sebepler.push(`${ad} yok`);
    else if (exp < bugun) sebepler.push(`${ad} süresi dolmuş (${typeof formatTarihGoster === 'function' ? formatTarihGoster(exp) : exp})`);
  });
  if (yukleniciYuksekteEgitimiEksikMi(kisi)) sebepler.push('Yüksekte Çalışma Eğitimi yok');
  return sebepler;
}
