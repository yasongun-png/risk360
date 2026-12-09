// Risk Değerlendirmesi iş kuralları: puan/düzey hesaplama, risk no üretimi,
// gecikme tespiti ve özet istatistikler.

function _bugun() {
  return new Date().toISOString().slice(0, 10);
}

// ---- Değerlendirme yılı (bkz. model.js riskYili) ----
// Ekranda seçili yıl; liste, özet, raporlar ve yeni kayıtlar bu yıla göre
// çalışır. Seçim bu tarayıcıda firma bazında hatırlanır (kişisel kolaylık).
let _riskAktifYilDegeri = null;

function _riskAktifYilYerelAnahtar() {
  const f = typeof aktifFirmaGetir === 'function' ? aktifFirmaGetir() : null;
  return 'isg_risk_aktif_yil_' + ((f && (f.slug || f.id)) || '');
}

function riskYillariListesi() {
  const kume = new Set(riskYillariKayitliGetir());
  riskTumunuGetir().forEach(r => kume.add(riskYili(r)));
  bolumleriTumunuGetir().forEach(b => kume.add(riskYili(b)));
  if (!kume.size) kume.add(RISK_ESKI_KAYIT_YILI);
  return Array.from(kume).filter(y => riskYilGecerliMi(y)).sort((a, b) => a - b);
}

function riskAktifYil() {
  const yillar = riskYillariListesi();
  if (_riskAktifYilDegeri && yillar.includes(_riskAktifYilDegeri)) return _riskAktifYilDegeri;
  let kayitli = null;
  try { kayitli = Number(localStorage.getItem(_riskAktifYilYerelAnahtar())); } catch (e) { /* yok sayılır */ }
  _riskAktifYilDegeri = yillar.includes(kayitli) ? kayitli : yillar[yillar.length - 1];
  return _riskAktifYilDegeri;
}

function riskAktifYilAyarla(yil) {
  _riskAktifYilDegeri = Number(yil);
  try { localStorage.setItem(_riskAktifYilYerelAnahtar(), String(_riskAktifYilDegeri)); } catch (e) { /* yok sayılır */ }
}

function riskYilEkle(yil) {
  const y = riskYilNormallestir(yil);
  if (Number.isNaN(y)) return { basarili: false, hata: 'Geçerli bir yıl yazın (ör. 2027; aynı yıl içinde yeni dönem için 2027.1, 2027.2 … 2027.9).' };
  if (riskYillariListesi().includes(y)) return { basarili: false, hata: `${y} zaten var.` };
  riskYillariKaydet(Array.from(new Set(riskYillariKayitliGetir().concat([y]))).sort((a, b) => a - b));
  return { basarili: true, yil: y };
}

// Seçili yıla ait riskler / kalıcı konular.
function _yilRiskleri(yil) {
  const y = yil || riskAktifYil();
  return riskTumunuGetir().filter(r => riskYili(r) === y);
}

function _yilBolumleri(yil) {
  const y = yil || riskAktifYil();
  return bolumleriTumunuGetir().filter(b => riskYili(b) === y);
}

// Ham kaydı, RP1/düzey/RP2/düzey2/azalma/görüntülenecek-durum ile zenginleştirir.
// Hesaplanan alanlar depoya YAZILMAZ; her okumada türetilir.
function _riskiZenginlestir(risk) {
  const yontem = risk.yontem === '5x5' ? '5x5' : 'Fine-Kinney';
  const rp1 = riskPuaniHesapla(risk.O, risk.F, risk.S, yontem);
  const duzey1 = riskDuzeyiGetir(rp1, yontem);
  // Fine-Kinney'de RP2 için O/F/Ş(2) gerekir; 5x5 Matris'te frekans boyutu olmadığından
  // yalnızca O/Ş(2) yeterlidir.
  const rp2Hesaplanabilir = yontem === '5x5' ? (risk.On && risk.Sn) : (risk.On && risk.Fn && risk.Sn);
  const rp2 = rp2Hesaplanabilir ? riskPuaniHesapla(risk.On, risk.Fn, risk.Sn, yontem) : null;
  const duzey2 = rp2 !== null ? riskDuzeyiGetir(rp2, yontem) : null;
  const gecikmisMi = riskGecikmisMi(risk, _bugun());

  return Object.assign({}, risk, {
    yontem,
    RP1: rp1,
    duzey1: duzey1.etiket,
    aksiyon1: duzey1.aksiyon,
    RP2: rp2,
    duzey2: duzey2 ? duzey2.etiket : null,
    azalma: rp2 !== null ? azalmaYuzdesiHesapla(rp1, rp2) : '',
    durumGoruntu: gecikmisMi ? 'Gecikmiş' : risk.durum
  });
}

// Formdaki "Bölüm" (altBolum) ayrı alan olmadan önce girilen kayıtlarda boştur;
// o kayıtlarda bölüm olarak eskiden girilen ad (artık konu adı) gösterilir.
function riskBolumGoruntu(r) {
  return (r && (r.altBolum || r.bolum)) || '';
}

// Bölüm seçim kutusu: kalıcı (elle eklenmiş, henüz riski olmayan) bölümlerle
// mevcut risk kayıtlarında geçen bölüm adlarını birleştirir. Bir bölümü
// kalıcı listeden silmek mevcut risk kayıtlarındaki bolum metnini SİLMEZ —
// o bölümde hâlâ risk varsa listede görünmeye devam eder (veri kaybı olmaz).
// grup: 'devam' (analizi süren konular), 'tamamlanan' ya da boş (hepsi).
function bolumleriGetir(grup) {
  const kalicilar = _yilBolumleri();
  const risklerdenGelenler = Array.from(new Set(_yilRiskleri().map(r => r.bolum).filter(Boolean)));
  const adSeti = new Set(kalicilar.map(b => b.ad));
  risklerdenGelenler.forEach(ad => { if (!adSeti.has(ad)) { adSeti.add(ad); kalicilar.push({ id: '', ad }); } });
  const liste = grup === 'tamamlanan' ? kalicilar.filter(b => b.tamamlandi)
    : grup === 'devam' ? kalicilar.filter(b => !b.tamamlandi)
      : kalicilar;
  return liste.slice().sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
}

// Kullanıcı isteği (2026-10-23): "risk analizleri bitmiş olanların ayrı bir
// yerde olmasını istiyorum, devam edenler ayrı yerde". Konu kalıcı listede
// tamamlandı olarak işaretlenir; risklerden türeyip kalıcı karşılığı olmayan
// konu için önce kalıcı kayıt açılır. Risk kayıtlarına dokunulmaz.
function bolumTamamlandiAyarla(ad, tamamlandi) {
  if (!ad) return { basarili: false, hata: 'Önce bir tesis/konu seçin.' };
  const kalicilar = bolumleriTumunuGetir();
  const yil = riskAktifYil();
  let kayit = kalicilar.find(b => b.ad === ad && riskYili(b) === yil);
  if (!kayit) {
    kayit = bolumOlustur({ ad, yil });
    kalicilar.push(kayit);
  }
  kayit.tamamlandi = !!tamamlandi;
  kayit.tamamlanmaTarihi = tamamlandi ? _bugun() : '';
  _bolumListesiKaydet(kalicilar);
  return { basarili: true };
}

function bolumEkle(ad, mudurluk) {
  const temiz = (ad || '').trim();
  if (!temiz) return { basarili: false, hata: 'Konu adı boş olamaz.' };
  if (bolumleriGetir().some(b => b.ad.toLocaleLowerCase('tr-TR') === temiz.toLocaleLowerCase('tr-TR'))) {
    return { basarili: false, hata: `Bu risk değerlendirme konusu ${riskAktifYil()} yılında zaten var.` };
  }
  const yeni = bolumOlustur({ ad: temiz, yil: riskAktifYil(), mudurluk: mudurluk || '' });
  bolumEkleRepo(yeni);
  return { basarili: true, bolum: yeni };
}

// Yalnızca kalıcı listeden çıkarır. "ad" ile silinir (risklerden türeyen
// bölümlerin kalıcı karşılığı olmayabilir, id'siz gösterilirler).
function bolumSil(ad) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  const kayit = _yilBolumleri().find(b => b.ad === ad);
  if (!kayit) return { basarili: false, hata: 'Bu konu kalıcı listede değil (risk kayıtlarından türemiş olabilir).' };
  bolumSilRepo(kayit.id);
  return { basarili: true };
}

// Kullanıcı isteği: "bölüm adını istediğimde değiştirebileyim". Kalıcı bölüm
// listesindeki ad, o bölümdeki TÜM risklerin bolum alanı ve bölüme atanmış
// ekiplerin bolumler listesi birlikte güncellenir. Yeni ad başka bir mevcut
// bölümle aynıysa ancak birlestir=true ile yapılır (iki bölüm tek olur).
// Risk No'lar değişmez (eski önekle kalır; yeni riskler yeni adın önekini alır).
async function bolumYenidenAdlandir(eskiAd, yeniAd, birlestir) {
  const yeni = (yeniAd || '').trim();
  if (!eskiAd) return { basarili: false, hata: 'Önce yeniden adlandırılacak konuyu seçin.' };
  if (!yeni) return { basarili: false, hata: 'Konu adı boş olamaz.' };
  if (yeni === eskiAd) return { basarili: true, guncellenen: 0 };
  const cakisan = bolumleriGetir().find(b => b.ad !== eskiAd && b.ad.toLocaleLowerCase('tr-TR') === yeni.toLocaleLowerCase('tr-TR'));
  if (cakisan && !birlestir) return { basarili: false, cakisma: cakisan.ad };
  const hedefAd = cakisan ? cakisan.ad : yeni;

  // Yalnızca seçili yıldaki konu ve riskleri etkiler (diğer yıllardaki aynı adlı konu değişmez).
  const yil = riskAktifYil();
  const idler = _yilRiskleri(yil).filter(r => r.bolum === eskiAd).map(r => r.id);
  if (idler.length) {
    const sonuc = await riskBolumTopluGuncelleRepo(idler, hedefAd);
    if (!sonuc.basarili) return { basarili: false, hata: 'Bulut yazımı başarısız oldu, konu adı değiştirilmedi.' };
  }

  const kalicilar = bolumleriTumunuGetir();
  const buYil = b => riskYili(b) === yil;
  const hedefVar = kalicilar.some(b => buYil(b) && b.ad === hedefAd);
  const yeniKalicilar = kalicilar
    .filter(b => !(buYil(b) && b.ad === eskiAd && hedefVar))
    .map(b => buYil(b) && b.ad === eskiAd ? Object.assign({}, b, { ad: hedefAd }) : b);
  if (JSON.stringify(yeniKalicilar) !== JSON.stringify(kalicilar)) _bolumListesiKaydet(yeniKalicilar);

  const ekipler = riskEkipleriGetir();
  let ekipDegisti = false;
  const yeniEkipler = ekipler.map(e => {
    if (!(e.bolumler || []).includes(eskiAd)) return e;
    ekipDegisti = true;
    return Object.assign({}, e, { bolumler: Array.from(new Set(e.bolumler.map(b => b === eskiAd ? hedefAd : b))) });
  });
  if (ekipDegisti) riskEkipleriKaydet(yeniEkipler);

  return { basarili: true, guncellenen: idler.length, hedefAd };
}

// Kullanıcı isteği: "bölümler arasında risk taşınabilsin" -- listede
// seçilen birden çok riski tek seferde başka bir bölüme taşır.
// Kullanıcı isteği (2026-12-09): "burada başka bir yıla da taşıma olsun".
// hedefYil verilir ve riskin yılından farklıysa risk o değerlendirme yılına
// geçer: hedef yılda yeni Risk No alır (numara çakışmasın), inceleme onayı
// sıfırlanır (yeni yılda incelenecek olur). Konu hedef yılda yoksa aynı adla
// (kaynak konunun müdürlüğüyle) açılır.
function _riskHedefYilKonusunuHazirla(bolum, hedefYil, kaynakYil) {
  if (_yilBolumleri(hedefYil).some(b => b.ad === bolum)) return;
  bolumEkleRepo(bolumOlustur({ ad: bolum, yil: hedefYil, mudurluk: riskKonuMudurlugu(bolum, kaynakYil) || '' }));
}

async function riskTopluTasi(idler, yeniBolum, hedefYil) {
  const bolum = (yeniBolum || '').trim();
  if (!bolum) return { basarili: false, hata: 'Hedef konu seçilmedi.' };
  if (!idler || !idler.length) return { basarili: false, hata: 'Taşınacak risk seçilmedi.' };
  const yil = Number(hedefYil);
  if (!riskYilGecerliMi(yil)) {
    const sonuc = await riskBolumTopluGuncelleRepo(idler, bolum);
    if (!sonuc.basarili) return { basarili: false, hata: 'Bulut yazımı başarısız oldu.' };
    return { basarili: true, tasinan: sonuc.sayac };
  }
  const idSeti = new Set(idler);
  const liste = riskTumunuGetir();
  const kaynakYil = (liste.find(r => idSeti.has(r.id)) || {}).yil;
  _riskHedefYilKonusunuHazirla(bolum, yil, riskYili({ yil: kaynakYil }));
  let sayac = 0;
  const yeniListe = [];
  liste.forEach(r => {
    if (!idSeti.has(r.id)) { yeniListe.push(r); return; }
    sayac++;
    if (riskYili(r) === yil) { yeniListe.push(Object.assign({}, r, { bolum })); return; }
    const riskNo = sonrakiRiskNoUret(bolum, liste.filter(x => !idSeti.has(x.id)).concat(yeniListe.filter(x => idSeti.has(x.id))), yil);
    yeniListe.push(Object.assign({}, r, { bolum, yil, riskNo, inceleme: null }));
  });
  if (!sayac) return { basarili: true, tasinan: 0 };
  const sonuc = await yazVeSonucuGetir(tenantAnahtar('risk_kayitlari'), yeniListe);
  if (!sonuc.basarili) return { basarili: false, hata: 'Bulut yazımı başarısız oldu.' };
  return { basarili: true, tasinan: sayac };
}

// Kullanıcı isteği: "kopyalama, diğer konuya da ekleme" -- seçilen riskler
// hedef konuya yeni kayıt olarak (yeni id ve hedef konunun Risk No'suyla)
// eklenir; asıllar yerinde kalır. Harita konumu kopyalanmaz (aynı noktada iki
// işaret olmasın).
async function riskTopluKopyala(idler, yeniBolum, hedefYil) {
  const bolum = (yeniBolum || '').trim();
  if (!bolum) return { basarili: false, hata: 'Hedef konu seçilmedi.' };
  if (!idler || !idler.length) return { basarili: false, hata: 'Kopyalanacak risk seçilmedi.' };
  const mevcut = riskTumunuGetir();
  const idSeti = new Set(idler);
  const yil = Number(hedefYil);
  const yilVar = riskYilGecerliMi(yil);
  const kaynaklar = mevcut.filter(r => idSeti.has(r.id));
  if (yilVar && kaynaklar.length) _riskHedefYilKonusunuHazirla(bolum, yil, riskYili(kaynaklar[0]));
  const kopyalar = [];
  kaynaklar.forEach(r => {
    const baskaYil = yilVar && yil !== riskYili(r);
    const hedef = baskaYil ? yil : riskYili(r);
    const riskNo = sonrakiRiskNoUret(bolum, mevcut.concat(kopyalar), hedef);
    kopyalar.push(riskKaydiOlustur(Object.assign({}, r, {
      id: '', riskNo, bolum, olusturmaTarihi: '', haritaTesisId: '', haritaX: '', haritaY: ''
    }, baskaYil ? { yil: hedef, inceleme: null } : {})));
  });
  const sonuc = await riskKayitlariTopluEkleRepo(kopyalar);
  if (!sonuc.basarili) return { basarili: false, hata: 'Bulut yazımı başarısız oldu.' };
  return { basarili: true, kopyalanan: kopyalar.length };
}

function riskleriGetir(aramaMetni, filtreler) {
  const f = filtreler || {};
  // Seçili değerlendirme yılı (f.tumYillar ile tüm yıllar).
  let liste = (f.tumYillar ? riskTumunuGetir() : _yilRiskleri(f.yil)).map(_riskiZenginlestir);

  // Bölüm (müdürlük): o müdürlüğe bağlı tesis/konuların riskleri ('__bos__' = bağlanmamış).
  if (f.mudurluk) {
    const yilKonulari = new Map();
    _yilBolumleri(f.yil).forEach(b => yilKonulari.set(b.ad, (b.mudurluk || '').trim()));
    liste = liste.filter(r => { const m = yilKonulari.get(r.bolum) || ''; return f.mudurluk === '__bos__' ? !m : m === f.mudurluk; });
  }
  if (f.bolum) liste = liste.filter(r => r.bolum === f.bolum);
  else if (f.bolumler) {
    const konuSeti = new Set(f.bolumler);
    liste = liste.filter(r => konuSeti.has(r.bolum));
  }
  // Bölüm klasörü (bkz. ui.js _riskAltBolumFiltre); '__bos__' = bölümü boş olanlar.
  if (f.altBolum) liste = liste.filter(r => f.altBolum === '__bos__' ? !String(r.altBolum || '').trim() : String(r.altBolum || '').trim() === f.altBolum);
  if (f.durum) liste = liste.filter(r => r.durumGoruntu === f.durum);
  if (f.duzey) liste = liste.filter(r => r.duzey1 === f.duzey);

  if (aramaMetni) {
    const kucuk = aramaMetni.trim().toLowerCase();
    liste = liste.filter(r =>
      r.bolum.toLowerCase().includes(kucuk) ||
      (r.altBolum || '').toLowerCase().includes(kucuk) ||
      r.yer.toLowerCase().includes(kucuk) ||
      r.faaliyet.toLowerCase().includes(kucuk) ||
      r.tehlike.toLowerCase().includes(kucuk) ||
      r.risk.toLowerCase().includes(kucuk) ||
      (r.riskNo || '').toLowerCase().includes(kucuk)
    );
  }

  // Kullanıcı isteği: "en son yazdığım risk en üstte görünsün" -- en son
  // eklenen (olusturmaTarihi'ne göre) en üstte. Başka bir sıralama için
  // bkz. riskSiralamaUygula.
  return liste.sort((a, b) => (b.olusturmaTarihi || '').localeCompare(a.olusturmaTarihi || ''));
}

// Kullanıcı isteği: "risk no ile sıralama yapılabilsin büyükten küçüğe
// küçükten büyüğe". Risk No'lar "BAG0012" biçiminde olduğundan sayısal
// duyarlı karşılaştırılır (BAG0009 < BAG0010). 'duzey': raporların eski
// varsayılanı -- önce ortak ciddiyet sırası, sonra ölçeğe göre göreli puan.
const RISK_SIRALAMALARI = [
  { deger: 'yeni', etiket: 'En son eklenen üstte' },
  { deger: 'noArtan', etiket: 'Risk No (küçükten büyüğe)' },
  { deger: 'noAzalan', etiket: 'Risk No (büyükten küçüğe)' },
  { deger: 'duzey', etiket: 'Risk düzeyi (yüksekten düşüğe)' }
];

function riskSiralamaUygula(liste, siralama) {
  const noKarsilastir = (a, b) => String(a.riskNo || '').localeCompare(String(b.riskNo || ''), 'tr', { numeric: true, sensitivity: 'base' });
  const kopya = liste.slice();
  if (siralama === 'noArtan') return kopya.sort(noKarsilastir);
  if (siralama === 'noAzalan') return kopya.sort((a, b) => noKarsilastir(b, a));
  if (siralama === 'duzey') {
    const goreliPuan = r => r.RP1 / (r.yontem === '5x5' ? 25 : 1000);
    return kopya.sort((a, b) => (riskSeviyesiSirasi(b.duzey1) - riskSeviyesiSirasi(a.duzey1)) || (goreliPuan(b) - goreliPuan(a)) || noKarsilastir(a, b));
  }
  return kopya;
}

// Excel toplu içe aktarma için -- bkz. modules/tespit-oneri/service.js
// tespitOneriTopluEkle ile aynı gerekçe: satır satır riskEkle çağırmak (ve
// dolayısıyla satır başına ayrı bir Firestore yazımı) büyük içe
// aktarımlarda (ör. eski bir uygulamadan taşınan yüzlerce risk kaydı)
// sayfa erken yenilenirse veri kaybına yol açabiliyordu. Her satır önce
// doğrulanıp bellekte kayda dönüştürülür (riskNo'lar da bellekte art arda
// üretilir), sonuçta riskKayitlariTopluEkleRepo ile TEK BİR toplu (ve
// GERÇEKTEN Firestore'a ulaştığı doğrulanan) yazımla kaydedilir.
// İki risk kaydının "aynı risk" sayılması için karşılaştırılan alanlar —
// risk no, id, tarih, durum ve fotoğraflar hariç içerik alanları. Büyük/küçük
// harf ve boşluk farkları yok sayılır.
// 'yil': farklı yıllardaki aynı içerikli kayıtlar (yıllık revizyon) mükerrer sayılmaz.
const _RISK_MUKERRER_ALANLARI = ['yil', 'bolum', 'altBolum', 'yer', 'faaliyet', 'tehlike', 'risk', 'onlem', 'O', 'F', 'S', 'planlanan', 'On', 'Fn', 'Sn'];

function riskMukerrerAnahtari(kayit) {
  return _RISK_MUKERRER_ALANLARI
    .map(alan => alan === 'yil' ? String(riskYili(kayit)) : String(kayit[alan] ?? '').toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim())
    .join('|');
}

// Aynı içerikteki kayıt gruplarından ilki (listede önce olan — genelde ilk
// içe aktarılan) kalır; diğerleri silinecekler listesine girer. Kullanıcının
// sonradan düzenlediği bir kopya artık farklı içerikte olduğundan dokunulmaz.
function riskMukerrerleriBul() {
  const ilkGorulen = new Map();
  const silinecekler = [];
  riskTumunuGetir().forEach(r => {
    const anahtar = riskMukerrerAnahtari(r);
    if (ilkGorulen.has(anahtar)) silinecekler.push(r);
    else ilkGorulen.set(anahtar, r);
  });
  const bolumBazinda = {};
  silinecekler.forEach(r => { bolumBazinda[r.bolum || '-'] = (bolumBazinda[r.bolum || '-'] || 0) + 1; });
  return { silinecekler, bolumBazinda, kalacakSayisi: ilkGorulen.size };
}

async function riskMukerrerleriTemizle() {
  const { silinecekler } = riskMukerrerleriBul();
  if (!silinecekler.length) return { basarili: true, silinen: 0 };
  const silinecekIdler = new Set(silinecekler.map(r => r.id));
  const yeniListe = _riskNumaraBosluklariniKapat(riskTumunuGetir().filter(r => !silinecekIdler.has(r.id)), silinecekler.map(riskYili)).liste;
  const sonuc = await yazVeSonucuGetir(tenantAnahtar('risk_kayitlari'), yeniListe);
  return sonuc.basarili ? { basarili: true, silinen: silinecekler.length } : { basarili: false, hata: 'Bulut yazımı başarısız oldu.' };
}

async function riskExcelTopluEkle(verilerListesi) {
  const mevcutListe = riskTumunuGetir();
  const basariliKayitlar = [];
  const hatalar = [];
  // Aynı dosya ikinci kez içe aktarılırsa mükerrer kayıt açılmasın:
  // mevcut kayıtlarla (ve dosyanın kendi içinde) birebir aynı satırlar atlanır.
  const mevcutAnahtarlar = new Set(mevcutListe.map(riskMukerrerAnahtari));
  let atlanan = 0;
  verilerListesi.forEach((veriler, index) => {
    const dogrulama = riskDogrula(veriler);
    if (!dogrulama.gecerli) {
      hatalar.push(`Satır ${index + 2}: ${Object.values(dogrulama.hatalar)[0]}`);
      return;
    }
    const riskNo = sonrakiRiskNoUret(veriler.bolum, mevcutListe.concat(basariliKayitlar), riskAktifYil());
    const kayit = riskKaydiOlustur(Object.assign({}, veriler, { riskNo, yil: riskAktifYil() }));
    const anahtar = riskMukerrerAnahtari(kayit);
    if (mevcutAnahtarlar.has(anahtar)) { atlanan++; return; }
    mevcutAnahtarlar.add(anahtar);
    basariliKayitlar.push(kayit);
  });

  if (!basariliKayitlar.length) return { basarili: 0, basarisizSayisi: hatalar.length, hatalar, atlanan };
  const yazimSonucu = await riskKayitlariTopluEkleRepo(basariliKayitlar);
  if (!yazimSonucu.basarili) return { basarili: 0, basarisizSayisi: verilerListesi.length, hatalar: hatalar.concat(['Bulut yazımı başarısız oldu.']), atlanan: 0 };
  return { basarili: basariliKayitlar.length, basarisizSayisi: hatalar.length, hatalar, atlanan };
}

function riskEkle(veriler) {
  const dogrulama = riskDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  const mevcutRiskler = riskTumunuGetir();
  const riskNo = sonrakiRiskNoUret(veriler.bolum, mevcutRiskler, veriler.yil || riskAktifYil());
  const yeniRisk = riskKaydiOlustur(Object.assign({}, veriler, { riskNo, yil: veriler.yil || riskAktifYil() }));
  riskEkleRepo(yeniRisk);
  return { basarili: true, risk: yeniRisk };
}

function riskGuncelle(id, veriler) {
  const dogrulama = riskDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  const guncellenen = riskGuncelleRepo(id, {
    yontem: RISK_YONTEMLERI.includes(veriler.yontem) ? veriler.yontem : 'Fine-Kinney',
    bolum: veriler.bolum.trim(),
    altBolum: (veriler.altBolum || '').trim(),
    yer: veriler.yer.trim(),
    faaliyet: veriler.faaliyet.trim(),
    tehlike: veriler.tehlike.trim(),
    risk: veriler.risk.trim(),
    onlem: (veriler.onlem || '').trim(),
    O: veriler.O,
    F: veriler.F,
    S: veriler.S,
    fotoOncesi: veriler.fotoOncesi || '',
    planlanan: (veriler.planlanan || '').trim(),
    On: veriler.On || '',
    Fn: veriler.Fn || '',
    Sn: veriler.Sn || '',
    fotoSonrasi: veriler.fotoSonrasi || '',
    sorumlu: (veriler.sorumlu || '').trim(),
    termin: veriler.termin || '',
    durum: veriler.durum || 'Açık',
    tespit: (veriler.tespit || '').trim(),
    gerceklesmeTarihi: veriler.gerceklesmeTarihi !== undefined ? _riskTarihNormal(veriler.gerceklesmeTarihi) : ((riskIdIleGetirRepo(id) || {}).gerceklesmeTarihi || ''),
    // Yasal şart: formda alan yoksa (undefined) mevcut değer korunur.
    yasalSartlar: Array.isArray(veriler.yasalSartlar) ? veriler.yasalSartlar.filter(Boolean) : ((riskIdIleGetirRepo(id) || {}).yasalSartlar || []),
    yasalSart: veriler.yasalSart !== undefined ? String(veriler.yasalSart || '').trim() : ((riskIdIleGetirRepo(id) || {}).yasalSart || '')
  });
  return { basarili: true, risk: guncellenen };
}

// Kullanıcı isteği (2026-11-20): "sildiğim risklerden sonra da tekrar sıralama
// … boş kalmasın diye" — silinen riskin yılındaki numaralar silmeyle aynı
// yazımda 0001'den boşluksuz yeniden verilir (bkz. riskYilNumaralariOnizle).
function _riskNumaraBosluklariniKapat(liste, yillar) {
  const harita = new Map();
  Array.from(new Set(yillar)).forEach(y => riskYilNumaralariOnizle(y, liste).forEach(d => harita.set(d.id, d.yeni)));
  return { liste: harita.size ? liste.map(r => harita.has(r.id) ? Object.assign({}, r, { riskNo: harita.get(r.id) }) : r) : liste, degisen: harita.size };
}

function riskSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  const tum = riskTumunuGetir();
  const silinen = tum.find(r => r.id === id);
  if (!silinen) return { basarili: true, degisen: 0 };
  const s = _riskNumaraBosluklariniKapat(tum.filter(r => r.id !== id), [riskYili(silinen)]);
  _riskKaydet(s.liste);
  return { basarili: true, degisen: s.degisen };
}

function riskTopluSil(idler) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  if (!idler || !idler.length) return { basarili: false, hata: 'Silinecek risk seçilmedi.' };
  const idSeti = new Set(idler);
  const tum = riskTumunuGetir();
  const silinenler = tum.filter(r => idSeti.has(r.id));
  const s = _riskNumaraBosluklariniKapat(tum.filter(r => !idSeti.has(r.id)), silinenler.map(riskYili));
  _riskKaydet(s.liste);
  return { basarili: true, silinen: silinenler.length, degisen: s.degisen };
}

// ---- Şablonlar (sektöre göre hazır risk şablonları + kullanıcının kendi
// kaydettiği şablonlar) ----
// Hazır kütüphane (kaynak: 'hazir') herkese açıktır; kullanıcının kendi
// kaydettiği şablonlar (kaynak: 'kullanici') yalnızca sahipId'si eşleşen
// kullanıcıya görünür — böylece farklı platform müşterilerinin şablonları
// karışmaz, ama aynı kullanıcı yönettiği farklı firmalar arasında taşıyabilir
// (bkz. sablon-repository.js -- tenantAnahtar kullanmadan firma-bağımsız saklanır).
function riskSablonlariGetir(sektorFiltresi, konuFiltresi, yonetmelikFiltresi) {
  const kullanici = oturumdakiKullanici();
  const kendi = kullanici
    ? riskSablonlariTumunuGetir().filter(s => s.kaynak === 'kullanici' && s.sahipId === kullanici.id)
    : [];
  let tumu = HAZIR_RISK_SABLONLARI.concat(kendi);
  if (sektorFiltresi) tumu = tumu.filter(s => s.sektor === sektorFiltresi);
  if (konuFiltresi) tumu = tumu.filter(s => s.konu === konuFiltresi);
  if (yonetmelikFiltresi) tumu = tumu.filter(s => s.yonetmelik === yonetmelikFiltresi);
  return tumu;
}

function riskSablonKaydetKayittan(riskId) {
  const kullanici = oturumdakiKullanici();
  if (!kullanici) return { basarili: false, hata: 'Oturum bulunamadı.' };
  const risk = riskIdIleGetirRepo(riskId);
  if (!risk) return { basarili: false, hata: 'Risk kaydı bulunamadı.' };

  const aktifFirma = aktifFirmaGetir();
  const yeni = riskSablonuOlustur({
    kaynak: 'kullanici',
    sahipId: kullanici.id,
    sektor: aktifFirma ? aktifFirma.sektor : 'Diğer',
    faaliyet: risk.faaliyet,
    tehlike: risk.tehlike,
    risk: risk.risk,
    onlem: risk.onlem,
    yontem: risk.yontem,
    O: risk.O,
    F: risk.F,
    S: risk.S
  });
  riskSablonEkleRepo(yeni);
  return { basarili: true, sablon: yeni };
}

function riskSablonSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  const kullanici = oturumdakiKullanici();
  const sablon = riskSablonlariTumunuGetir().find(s => s.id === id);
  if (!sablon) return { basarili: false, hata: 'Şablon bulunamadı.' };
  if (sablon.kaynak !== 'kullanici' || !kullanici || sablon.sahipId !== kullanici.id) {
    return { basarili: false, hata: 'Bu şablonu silme yetkiniz yok (yalnızca kendi eklediğiniz şablonlar silinebilir).' };
  }
  riskSablonSilRepo(id);
  return { basarili: true };
}

// Seçilen şablonları verilen bölüm/yer altında yeni risk kayıtları olarak
// ekler; oluşturulan kayıtlar taslak niteliğindedir, kullanıcı O/F/Ş
// değerlerini ve metinleri "Düzenle" ile firmaya özgü hâle getirebilir.
function riskSablonlardanEkle(sablonIdleri, bolum, yer) {
  const temizBolum = (bolum || '').trim();
  if (!temizBolum) return { basarili: false, hata: 'Tesis/Konu seçiniz.' };
  const temizYer = (yer || '').trim() || 'Genel';

  const tumSablonlar = riskSablonlariGetir();
  const secilenler = (sablonIdleri || []).map(id => tumSablonlar.find(s => s.id === id)).filter(Boolean);
  if (!secilenler.length) return { basarili: false, hata: 'En az bir şablon seçiniz.' };

  let eklenen = 0;
  const hatalar = [];
  secilenler.forEach(sablon => {
    const sonuc = riskEkle({
      yontem: sablon.yontem,
      bolum: temizBolum,
      yer: temizYer,
      faaliyet: sablon.faaliyet,
      tehlike: sablon.tehlike,
      risk: sablon.risk,
      onlem: sablon.onlem,
      O: sablon.O,
      F: sablon.F,
      S: sablon.S,
      planlanan: sablon.planlanan,
      On: sablon.On,
      Fn: sablon.Fn,
      Sn: sablon.Sn,
      durum: 'Açık'
    });
    if (sonuc.basarili) eklenen++;
    else hatalar.push(sablon.tehlike);
  });
  return { basarili: true, eklenen, basarisiz: hatalar.length, hatalar };
}

// ---- JSON yedekleme / taşıma ----
// fotoOncesi/fotoSonrasi kayıtta "fotoref:<id>" gibi ayrı bir Firestore
// belgesine işaret eden bir referans olabilir; JSON taşınabilir/kendi
// kendine yeterli olsun diye dışa aktarırken gerçek görsel veriye çözülür.
async function riskKayitlariniJsonaAktar(aramaMetni, filtreler) {
  const kayitlar = riskleriGetir(aramaMetni, filtreler);
  const cozulmus = await Promise.all(kayitlar.map(async r => Object.assign({}, r, {
    fotoOncesi: await fotoBuyukCoz(r.fotoOncesi),
    fotoSonrasi: await fotoBuyukCoz(r.fotoSonrasi)
  })));
  return {
    schema: 'risk360-risk-degerlendirme@1',
    exportedAt: new Date().toISOString(),
    kayitlar: cozulmus
  };
}

// Var olan id'yle eşleşen kayıtlar (aynı dosyanın yanlışlıkla iki kez
// yüklenmesi gibi durumlarda) yinelenmiş sayılıp atlanır. Gömülü base64
// fotoğraflar tekrar sıkıştırılıp kendi ayrı belgesine ("fotoref:...") yazılır
// — kayıt dizisinin kendisi ham görsel veri taşımasın diye (Firestore ~1MB
// belge sınırı).
async function riskKayitlariniJsondanIceAktar(kayitlarHam) {
  const mevcutIdSeti = new Set(riskTumunuGetir().map(r => r.id));
  const hatalar = [];
  const yeniKayitlar = [];
  let yinelenenSayisi = 0;
  const firmaSlug = (aktifFirmaGetir() || {}).slug || '';

  for (let index = 0; index < (kayitlarHam || []).length; index++) {
    const veriler = kayitlarHam[index] || {};
    if (veriler.id && mevcutIdSeti.has(veriler.id)) { yinelenenSayisi++; continue; }
    const dogrulama = riskDogrula(veriler);
    if (!dogrulama.gecerli) {
      hatalar.push(`Kayıt ${index + 1}${veriler.riskNo ? ' (' + veriler.riskNo + ')' : ''}: ${Object.values(dogrulama.hatalar)[0]}`);
      continue;
    }
    const [fotoOncesi, fotoSonrasi] = await Promise.all([
      _riskFotoYenidenSaklaIhtiyacHalinde(veriler.fotoOncesi, firmaSlug),
      _riskFotoYenidenSaklaIhtiyacHalinde(veriler.fotoSonrasi, firmaSlug)
    ]);
    // JSON'daki yıl korunur; yıl alanı olmayan (eski) yedekler seçili yıla girer.
    yeniKayitlar.push(riskKaydiOlustur(Object.assign({}, veriler, { fotoOncesi, fotoSonrasi, yil: veriler.yil || riskAktifYil() })));
  }

  const yazimSonucu = await riskKayitlariTopluEkleRepo(yeniKayitlar);
  return {
    basarili: yazimSonucu.basarili ? yeniKayitlar.length : 0,
    basarisizSayisi: yazimSonucu.basarili ? hatalar.length : (yeniKayitlar.length + hatalar.length),
    hatalar: yazimSonucu.basarili ? hatalar : hatalar.concat(['Bulut yazımı başarısız oldu.']),
    yinelenenSayisi,
    bulutBasarili: yazimSonucu.basarili
  };
}

// Değer zaten "fotoref:..." (henüz çözülmemiş referans) ya da boşsa dokunmaz;
// gerçek base64 data URL ise (dışa aktarımdan geldiği için) kendi ayrı
// belgesine yazıp referansa çevirir.
async function _riskFotoYenidenSaklaIhtiyacHalinde(deger, firmaSlug) {
  if (!deger || deger.startsWith('fotoref:') || /^https?:\/\//i.test(deger)) return deger || '';
  return fotoBuyukKaydet(deger, firmaSlug);
}

// liste verilirse özet yalnızca o risklerden hesaplanır (Word/Excel raporu:
// kullanıcı isteği 2026-11-16, "toplam/açık/gecikmiş sadece o konuya ait olmalı").
function riskOzetiHesapla(verilenListe) {
  const liste = Array.isArray(verilenListe) ? verilenListe : riskleriGetir('', {});
  const grupla = (secici) => {
    const sonuc = {};
    liste.forEach(r => {
      const anahtar = secici(r) || 'Belirsiz';
      sonuc[anahtar] = (sonuc[anahtar] || 0) + 1;
    });
    return sonuc;
  };

  return {
    toplam: liste.length,
    acik: liste.filter(r => !['Kapalı', 'İptal', 'Operasyonel'].includes(r.durumGoruntu)).length,
    operasyonel: liste.filter(r => r.durum === 'Operasyonel').length,
    kapali: liste.filter(r => r.durum === 'Kapalı').length,
    gecikmis: liste.filter(r => r.durumGoruntu === 'Gecikmiş').length,
    onemliVeUstu: liste.filter(r => riskSeviyesiSirasi(r.duzey1) >= 4).length,
    toleransGosterilemez: liste.filter(r => riskSeviyesiSirasi(r.duzey1) >= 5).length,
    bolumeGore: grupla(r => r.bolum),
    duzeyeGore: grupla(r => r.duzey1),
    sorumluyaGore: grupla(r => r.sorumlu || 'Atanmamış'),
    // Farklı yöntemlerin ham RP değerleri kıyaslanamaz olduğundan önce ciddiyet
    // sırasına, eşitlikte kendi ölçeği içindeki göreli puana (RP/skala max) göre sıralanır.
    enYuksekRiskler: liste.slice().sort((a, b) => {
      const siraFarki = riskSeviyesiSirasi(b.duzey1) - riskSeviyesiSirasi(a.duzey1);
      if (siraFarki !== 0) return siraFarki;
      const goreliPuan = r => r.RP1 / (r.yontem === '5x5' ? 25 : 1000);
      return goreliPuan(b) - goreliPuan(a);
    }).slice(0, 10)
  };
}


// Kullanıcı isteği (2026-11-20): "numaralandırma her yıl için birden başlasın"
// — seçilen yılın risk numaraları her önek (NIT, CAN …) için mevcut sıra
// korunarak 0001'den yeniden verilir. Diğer yılların kayıtlarına dokunulmaz.
// Dönüş: { basarili, degisen, ornek: ['NIT0233 → NIT0001', …] }.
function riskYilNumaralariOnizle(yil, liste) {
  const y = Number(yil);
  const gruplar = {};
  (liste || riskTumunuGetir()).filter(r => riskYili(r) === y).forEach(r => {
    const no = String(r.riskNo || '');
    const onEk = /^[A-Z0-9]{3}\d+$/.test(no) ? no.slice(0, 3) : riskNoOnEkiUret(r.bolum);
    (gruplar[onEk] = gruplar[onEk] || []).push(r);
  });
  const degisim = [];
  Object.keys(gruplar).forEach(onEk => {
    gruplar[onEk]
      .sort((a, b) => (parseInt(String(a.riskNo).slice(3), 10) || 1e9) - (parseInt(String(b.riskNo).slice(3), 10) || 1e9) ||
        String(a.olusturmaTarihi || '').localeCompare(String(b.olusturmaTarihi || '')))
      .forEach((r, i) => {
        const yeni = onEk + String(i + 1).padStart(4, '0');
        if (yeni !== r.riskNo) degisim.push({ id: r.id, eski: r.riskNo || '-', yeni });
      });
  });
  return degisim;
}

async function riskYilNumaralariniSirala(yil) {
  const degisim = riskYilNumaralariOnizle(yil);
  if (!degisim.length) return { basarili: true, degisen: 0 };
  const harita = new Map(degisim.map(d => [d.id, d.yeni]));
  const yeniListe = riskTumunuGetir().map(r => harita.has(r.id) ? Object.assign({}, r, { riskNo: harita.get(r.id) }) : r);
  const sonuc = await yazVeSonucuGetir(tenantAnahtar('risk_kayitlari'), yeniListe);
  return sonuc.basarili ? { basarili: true, degisen: degisim.length } : { basarili: false, hata: 'Bulut yazımı başarısız oldu.' };
}

// Kullanıcı isteği (2026-11-20): "2027'deki 76 riskte bölüm olarak 20000 tonluk
// amonyak tankı yazsın" — seçilen risklerin Bölüm (altBolum) alanı tek yazımda.
async function riskAltBolumTopluGuncelle(idler, yeniBolum) {
  const ad = String(yeniBolum || '').trim();
  if (!ad) return { basarili: false, hata: 'Lokasyon adı boş olamaz.' };
  const idSeti = new Set(idler || []);
  if (!idSeti.size) return { basarili: false, hata: 'Değiştirilecek risk yok.' };
  let sayac = 0;
  const yeniListe = riskTumunuGetir().map(r => { if (!idSeti.has(r.id)) return r; sayac++; return Object.assign({}, r, { altBolum: ad }); });
  const sonuc = await yazVeSonucuGetir(tenantAnahtar('risk_kayitlari'), yeniListe);
  return sonuc.basarili ? { basarili: true, sayac } : { basarili: false, hata: 'Bulut yazımı başarısız oldu.' };
}

// Kullanıcı isteği (2026-11-20): "tesisi konu gibi, sonra bölüm de seçilebilsin"
// — seçilen Tesis/Konu'daki (o yıl) risklerin bölüm adları önce, ardından
// firmanın bölümleri. Listede olmayan bölüm elle de yazılabilir.
function riskBolumOnerileri(konu, yil) {
  const y = Number(yil) || riskAktifYil();
  const tesisin = new Set();
  riskTumunuGetir().forEach(r => {
    if (riskYili(r) !== y) return;
    if (konu && r.bolum !== konu) return;
    const b = String(r.altBolum || '').trim();
    if (b) tesisin.add(b);
  });
  // Firma bölümleri artık müdürlük (üst katman) olduğundan lokasyon önerisine girmez.
  return Array.from(tesisin).sort((a, b) => a.localeCompare(b, 'tr'));
}

// ---- Bölüm (müdürlük) → Tesis/Konu → Lokasyon (2026-11-20) ----
// Müdürlükler Firma Yönetimi'ndeki bölüm listesidir; tesis kayıtlarında
// geçen ama listede olmayan eski adlar da (kaybolmasın diye) eklenir.
function riskMudurlukleri(yil) {
  const firma = typeof aktifFirmaGetir === 'function' ? aktifFirmaGetir() : null;
  const adlar = ((firma && firma.bolumler) || []).map(b => String(b || '').trim()).filter(Boolean);
  _yilBolumleri(yil).forEach(b => { const m = (b.mudurluk || '').trim(); if (m && !adlar.includes(m)) adlar.push(m); });
  return adlar;
}

function riskKonuMudurlugu(konuAd, yil) {
  const k = _yilBolumleri(yil).find(b => b.ad === konuAd);
  return k ? (k.mudurluk || '').trim() : '';
}

// Tesis/Konuyu bir müdürlüğe bağlar (seçili yıl). Kalıcı kaydı yoksa açılır.
function bolumMudurlukAyarla(ad, mudurluk, yilVerilen) {
  if (!ad) return { basarili: false, hata: 'Önce bir tesis/konu seçin.' };
  const kalicilar = bolumleriTumunuGetir();
  const yil = Number(yilVerilen) || riskAktifYil();
  let kayit = kalicilar.find(b => b.ad === ad && riskYili(b) === yil);
  if (!kayit) { kayit = bolumOlustur({ ad, yil }); kalicilar.push(kayit); }
  kayit.mudurluk = String(mudurluk || '').trim();
  _bolumListesiKaydet(kalicilar);
  return { basarili: true };
}

// Kullanıcı isteği (2026-11-20): "mevcut risk değerlendirmelerini de buna
// göre düzenle — sadece 2027'yi". Müdürlüğü olmayan tesis/konular için öneri:
//  1) Tesis adında müdürlüğün adı (Müdürlüğü/Müdürlük sözcüğü hariç) geçiyorsa o,
//  2) yoksa tesisin risklerinde Sorumlu olarak en çok yazılan müdürlük.
function _riskKatla(s) {
  return String(s || '').toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u')
    .replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[^a-z0-9]+/g, ' ').trim();
}
function riskMudurlukOnerileri(yil) {
  const y = Number(yil) || riskAktifYil();
  const mudurlukler = riskMudurlukleri(y);
  const cekirdek = m => _riskKatla(m).replace(/\b(mudurlugu|mudurluk|mudurlukleri)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const konular = Array.from(new Set(_yilBolumleri(y).map(b => b.ad).concat(_yilRiskleri(y).map(r => r.bolum)).filter(Boolean)));
  const sonuc = [];
  konular.forEach(ad => {
    if (riskKonuMudurlugu(ad, y)) return;
    const katli = ' ' + _riskKatla(ad) + ' ';
    let oneri = '', neden = '';
    const adEslesen = mudurlukler.filter(m => cekirdek(m) && katli.includes(' ' + cekirdek(m) + ' '))
      .sort((a, b) => cekirdek(b).length - cekirdek(a).length)[0];
    if (adEslesen) { oneri = adEslesen; neden = 'adında geçiyor'; }
    else {
      const say = new Map();
      _yilRiskleri(y).filter(r => r.bolum === ad).forEach(r => {
        String(r.sorumlu || '').split(/[,;\n]/).map(s => s.trim()).filter(Boolean).forEach(s => {
          const m = mudurlukler.find(x => _riskKatla(x) === _riskKatla(s));
          if (m) say.set(m, (say.get(m) || 0) + 1);
        });
      });
      const enCok = Array.from(say.entries()).sort((a, b) => b[1] - a[1])[0];
      if (enCok) { oneri = enCok[0]; neden = enCok[1] + ' riskte sorumlu'; }
    }
    sonuc.push({ ad, oneri, neden });
  });
  return sonuc.sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
}

function riskMudurlukOnerileriniUygula(yil, oneriler) {
  const y = Number(yil);
  const kalicilar = bolumleriTumunuGetir();
  let n = 0;
  (oneriler || []).filter(o => o.oneri).forEach(o => {
    let k = kalicilar.find(b => b.ad === o.ad && riskYili(b) === y);
    if (!k) { k = bolumOlustur({ ad: o.ad, yil: y }); kalicilar.push(k); }
    if (!(k.mudurluk || '').trim()) { k.mudurluk = o.oneri; n++; }
  });
  if (n) _bolumListesiKaydet(kalicilar);
  return n;
}