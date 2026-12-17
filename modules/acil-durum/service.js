// Acil Durum Yönetimi iş kuralları.

// ---- Ekipler ----

function _ekipZenginlestir(uye) {
  return Object.assign({}, uye, {
    durumGoruntu: uye.gecerlilikTarihi ? durumTuret(uye.gecerlilikTarihi, uye.durum, ['İptal']) : uye.durum
  });
}

function ekipUyeleriniGetir(aramaMetni) {
  let liste = ekipUyeleriTumunuGetir().map(_ekipZenginlestir);
  if (!aramaMetni) return liste;
  const kucuk = aramaMetni.trim().toLowerCase();
  return liste.filter(u =>
    u.personelAdi.toLowerCase().includes(kucuk) ||
    u.bolum.toLowerCase().includes(kucuk) ||
    u.ekipTuru.toLowerCase().includes(kucuk)
  );
}

function ekipUyesiEkle(veriler) {
  const dogrulama = ekipUyesiDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  const atamaNo = sonrakiNoUret('ACE', ekipUyeleriTumunuGetir(), 'atamaNo');
  const yeni = ekipUyesiOlustur(Object.assign({}, veriler, { atamaNo }));
  ekipUyesiEkleRepo(yeni);
  return { basarili: true, uye: yeni };
}

function ekipUyesiGuncelle(id, veriler) {
  const dogrulama = ekipUyesiDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  const egitimTarihi = veriler.egitimTarihi || '';
  const gecerlilikTarihi = veriler.gecerlilikTarihi || (egitimTarihi ? gunEkle(egitimTarihi, 365) : '');
  const guncellenen = ekipUyesiGuncelleRepo(id, {
    personelId: veriler.personelId || '',
    personelAdi: veriler.personelAdi.trim(),
    sicilNo: (veriler.sicilNo || '').trim(),
    bolum: (veriler.bolum || '').trim(),
    gorev: (veriler.gorev || '').trim(),
    ekipTuru: veriler.ekipTuru,
    rol: veriler.rol || 'Ekip Üyesi',
    vardiya: veriler.vardiya || 'Genel',
    telefon: (veriler.telefon || '').trim(),
    egitimTarihi,
    gecerlilikTarihi,
    durum: veriler.durum || 'Aktif',
    notlar: (veriler.notlar || '').trim()
  });
  return { basarili: true, uye: guncellenen };
}

function ekipUyesiSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  ekipUyesiSilRepo(id);
  return { basarili: true };
}

// ---- Uygunluk Değerlendirmesi ----

function uygunlukDegerlendirmesiHesapla(firma) {
  const tehlikeSinifi = (firma && firma.tehlikeSinifi) || 'Az Tehlikeli';
  const calisanSayisi = personelleriGetir('', false).length;
  const gereksinim = ekipGereksinimiHesapla(tehlikeSinifi, calisanSayisi);

  const aktifUyeler = ekipUyeleriTumunuGetir().filter(u => u.durum !== 'İptal');
  const atananSayilar = {};
  ['Söndürme', 'Kurtarma', 'Koruma', 'İlk Yardım'].forEach(tur => {
    atananSayilar[tur] = aktifUyeler.filter(u => _ekipTuruNormallestir(u.ekipTuru) === _ekipTuruNormallestir(tur)).length;
  });

  const genelDegerlendirme = ekipUygunlugunuDegerlendir(gereksinim, atananSayilar);
  const uyeListesi = aktifUyeler.map(u => ({ ekipTuru: u.ekipTuru, vardiya: u.vardiya, durum: u.durum }));
  const vardiyaDegerlendirme = vardiyaUygunlugunuDegerlendir(gereksinim, uyeListesi);

  const egitimiGecmisUyeler = ekipUyeleriniGetir('').filter(u => u.durumGoruntu === 'Gecikmiş');

  return { gereksinim, genelDegerlendirme, vardiyaDegerlendirme, egitimiGecmisUyeler };
}

// ---- Ekipman ----

function _ekipmanZenginlestir(ek) {
  // "Eksik" (fiziksel olarak hiç kurulu olmayan ekipman, bkz. ui.js) de
  // terminal durumlar arasında — sonrakiKontrol tarihine göre Gecikmiş/
  // Yaklaşıyor türetilmez, çünkü kurulu olmayan bir ekipmanın "kontrol
  // tarihi" anlamsızdır.
  // Kullanıcı isteği: "3 gün kala yaklaşıyor desin, daha önce değil" --
  // diğer modüllerden farklı olarak ekipman kontrolleri için eşik 3 gün
  // (bkz. model.js durumTuret esikGun parametresi).
  // Eski bir "sonraki kontrol" son kontrolden önce kalmışsa (form eski
  // tarihi taşımış) gecikmiş görünmesin: son kontrol + periyottan hesapla.
  const sonraki = (ek.sonKontrol && (!ek.sonrakiKontrol || ek.sonrakiKontrol <= ek.sonKontrol))
    ? gunEkle(ek.sonKontrol, Number(ek.periyotGun || 30))
    : ek.sonrakiKontrol;
  return Object.assign({}, ek, { sonrakiKontrol: sonraki, durumGoruntu: durumTuret(sonraki, ek.durum, ['İptal', 'Pasif', 'Eksik'], 3) });
}

function ekipmanlariGetir(aramaMetni) {
  let liste = ekipmanlariTumunuGetir().map(_ekipmanZenginlestir);
  if (!aramaMetni) return liste;
  const kucuk = aramaMetni.trim().toLowerCase();
  return liste.filter(e => e.ad.toLowerCase().includes(kucuk) || e.lokasyon.toLowerCase().includes(kucuk) || e.bolum.toLowerCase().includes(kucuk));
}

// Kullanıcı isteği: "tüm ekipmanlarda kontrol periyodiknu 30 gün yap mevcut
// ekipnlarda da bu süre değişsin yeniden hesaplansın kontrol tarihine göre"
// -- mevcut kayıtların periyotGun'u 30'a çekilir ve sonrakiKontrol, Son
// Kontrol tarihinden itibaren yeniden hesaplanır. Zaten 30 gün + doğru
// sonrakiKontrol'e sahip kayıtlar değiştirilmez, bu yüzden Ekipman
// sekmesine her girişte tek bir yazımla (gereksiz yere değil) çalıştırılabilir.
function ekipmanlarPeriyotMigrasyonuUygula() {
  const liste = ekipmanlariTumunuGetir();
  let degisenVarMi = false;
  const guncel = liste.map(e => {
    const dogruSonrakiKontrol = e.sonKontrol ? gunEkle(e.sonKontrol, 30) : (e.sonrakiKontrol || '');
    if (e.periyotGun === 30 && e.sonrakiKontrol === dogruSonrakiKontrol) return e;
    degisenVarMi = true;
    return Object.assign({}, e, { periyotGun: 30, sonrakiKontrol: dogruSonrakiKontrol });
  });
  if (degisenVarMi) ekipmanlariTumunuKaydetRepo(guncel);
  return degisenVarMi;
}

// Ekipman türüne göre kayıt öneki — bkz. model.js EKIPMAN_TUR_ONEKLERI.
function _ekipmanOnekAl(tur) {
  return EKIPMAN_TUR_ONEKLERI[tur] || 'DGR';
}

function ekipmanEkle(veriler) {
  const dogrulama = ekipmanDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  // Kullanıcı isteği: "acil durum ekipmanlarının türüne göre numaralandırma
  // olsun" — her tür kendi bağımsız sayacına sahip; numara üretirken yalnızca
  // AYNI öneki taşıyan (yani aynı türdeki) kayıtlara bakılır.
  const onEk = _ekipmanOnekAl(veriler.tur);
  const ayniTurdekiler = ekipmanlariTumunuGetir().filter(e => _ekipmanOnekAl(e.tur) === onEk);
  const ekipmanNo = veriler.ekipmanNo && veriler.ekipmanNo.trim()
    ? veriler.ekipmanNo.trim()
    : sonrakiNoUret(onEk, ayniTurdekiler, 'ekipmanNo');
  const yeni = ekipmanOlustur(Object.assign({}, veriler, { ekipmanNo }));
  ekipmanEkleRepo(yeni);
  return { basarili: true, ekipman: yeni };
}

// Kullanıcı isteği: "acil durum ekipmanlarına yangın tüpünü ekle ve oradan
// yangın tüpü sekmesinde aldığım listeye kontrol yapabileyim ... mevcut
// yangın tüpü listesiyle bağlantısı yok" -- Ekipman'daki "Yangın Tüpü"
// kayıtları Yangın Tüpü sekmesindeki listenin canlı yansımasıdır:
//  - Tüp listesi ANA kaynaktır: her tüpün bir ekipman kaydı vardır (Tüp No =
//    Ekipman No); no/tip/bölüm/lokasyon/sorumlu tüpten gelir.
//  - Kontrol Ekipman tarafında yapılır (form, barkod formu); cevaplar
//    (aynı YANGIN_TUPU_KONTROL_SORULARI) tüp kaydına geri yazılır, Yangın Tüpü
//    sekmesindeki "⚠️ Kontrol Eksik" uyarısı da buna göre çıkar.
//  - Tüp silinince bağlı ekipman da silinir (yanginTupuSil/Toplusil) -- burada
//    otomatik silme YAPILMAZ ki liste henüz yüklenmemişken kayıt kaybolmasın.
// Her iki sekmenin çiziminde çağrılır; değişiklik yoksa hiçbir şey yazmaz.
function _ytNoAnahtari(s) { return String(s || '').trim().toLocaleUpperCase('tr'); }

function _ytBagliEkipmaniBul(ekipmanlar, t) {
  return ekipmanlar.find(e => e.tur === 'Yangın Tüpü' && e.yanginTupuId === t.id) ||
    ekipmanlar.find(e => e.tur === 'Yangın Tüpü' && !e.yanginTupuId && t.tupNo && _ytNoAnahtari(e.ekipmanNo) === _ytNoAnahtari(t.tupNo));
}

function _ytCevapVarMi(c) { return Object.values(c || {}).some(Boolean); }

function yanginTupuEkipmanEsitle() {
  const ekipmanlar = ekipmanlariTumunuGetir();
  const tupler = yanginTupleriTumunuGetir();
  let ekipmanDegisti = false, tupDegisti = false, eklenen = 0;
  tupler.forEach(t => {
    const bagli = _ytBagliEkipmaniBul(ekipmanlar, t);
    const kimlik = {
      yanginTupuId: t.id,
      ekipmanNo: t.tupNo || (bagli && bagli.ekipmanNo) || '',
      ad: ['Yangın Tüpü', t.tip, t.kapasite].filter(Boolean).join(' - '),
      bolum: t.bolum || '', lokasyon: t.lokasyon || '', sorumlu: t.sorumlu || ''
    };
    if (!bagli) {
      ekipmanlar.push(ekipmanOlustur(Object.assign({ tur: 'Yangın Tüpü', kontrolCevaplari: t.kontrolCevaplari,
        haritaTesisId: t.haritaTesisId, haritaX: t.haritaX, haritaY: t.haritaY }, kimlik)));
      ekipmanDegisti = true; eklenen++;
      return;
    }
    Object.keys(kimlik).forEach(k => { if (bagli[k] !== kimlik[k]) { bagli[k] = kimlik[k]; ekipmanDegisti = true; } });
    // Kontrol cevapları: ekipman tarafı (son kontrol) tüpe yazılır.
    if (_ytCevapVarMi(bagli.kontrolCevaplari) && JSON.stringify(bagli.kontrolCevaplari) !== JSON.stringify(t.kontrolCevaplari || {})) {
      t.kontrolCevaplari = Object.assign({}, bagli.kontrolCevaplari);
      tupDegisti = true;
    }
  });
  if (ekipmanDegisti) ekipmanlariTumunuKaydetRepo(ekipmanlar);
  if (tupDegisti) yanginTupuListesiKaydetRepo(tupler);
  return { eklenen, ekipmanDegisti, tupDegisti };
}

// Tüp formunda kontrol cevapları değiştirilirse bağlı ekipmana da yazılır
// (yoksa bir sonraki eşitlemede ekipmandaki eski cevaplar tüpü ezerdi).
function _ytEkipmanCevaplariniGuncelle(tupId, cevaplar) {
  const ekipmanlar = ekipmanlariTumunuGetir();
  const bagli = ekipmanlar.find(e => e.tur === 'Yangın Tüpü' && e.yanginTupuId === tupId);
  if (!bagli || JSON.stringify(bagli.kontrolCevaplari || {}) === JSON.stringify(cevaplar || {})) return;
  bagli.kontrolCevaplari = Object.assign({}, cevaplar);
  ekipmanlariTumunuKaydetRepo(ekipmanlar);
}

function _ytBagliEkipmanlariSil(tupIdleri) {
  const idSeti = new Set(tupIdleri);
  const ekipmanlar = ekipmanlariTumunuGetir();
  const kalan = ekipmanlar.filter(e => !(e.tur === 'Yangın Tüpü' && e.yanginTupuId && idSeti.has(e.yanginTupuId)));
  if (kalan.length !== ekipmanlar.length) ekipmanlariTumunuKaydetRepo(kalan);
}

function ekipmanGuncelle(id, veriler) {
  const dogrulama = ekipmanDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  // Kullanıcı isteği: "tüm ekipmanlarda kontrol periyodunu 30 gün yap" --
  // varsayılan periyot 90 günden 30 güne düşürüldü.
  const periyotGun = Number(veriler.periyotGun || 30);
  // Sonraki kontrol son kontrolden önce/aynı günse (eski tarih kalmış)
  // yeniden hesaplanır.
  const sonrakiKontrol = (veriler.sonrakiKontrol && !(veriler.sonKontrol && veriler.sonrakiKontrol <= veriler.sonKontrol))
    ? veriler.sonrakiKontrol
    : (veriler.sonKontrol ? gunEkle(veriler.sonKontrol, periyotGun) : (veriler.sonrakiKontrol || ''));
  const mevcut = ekipmanIdIleGetirRepo(id) || {};
  veriler = Object.assign({}, veriler, { tur: ekipmanTuruNormallestir(veriler.tur) });
  const sorular = ekipmanSorulariGetir(veriler.tur, veriler.bolum, null, true);
  const guncellenen = ekipmanGuncelleRepo(id, {
    // Kullanıcı isteği: "bu no ları istersem kendim de düzeltebileyim" —
    // boş bırakılırsa mevcut numara korunur, otomatik yeniden üretilmez.
    ekipmanNo: (veriler.ekipmanNo && veriler.ekipmanNo.trim()) || mevcut.ekipmanNo || '',
    tur: veriler.tur,
    ad: (veriler.ad || '').trim() || veriler.tur,
    bolum: (veriler.bolum || '').trim(),
    lokasyon: veriler.lokasyon.trim(),
    periyotGun,
    sonKontrol: veriler.sonKontrol || '',
    sonrakiKontrol,
    sorumlu: (veriler.sorumlu || '').trim(),
    durum: veriler.durum || 'Aktif',
    bulgular: (veriler.bulgular || '').trim(),
    // Kullanıcı isteği: "bakımcı yaptığı işi de barkod ile açılan forma
    // yazıp kayıt edebilsin" — bkz. model.js ekipmanOlustur aynı notu.
    yapilanIslem: (veriler.yapilanIslem || '').trim(),
    // Kullanıcı isteği: "yapılan işlemin hemen üstünde bakım yapanın adı
    // soyadı girilsin" — bkz. model.js ekipmanOlustur aynı notu.
    bakimYapan: (veriler.bakimYapan || '').trim(),
    kontrolCevaplari: sorular.reduce((acc, s) => {
      const cevap = (veriler.kontrolCevaplari || {})[s.id];
      acc[s.id] = EKIPMAN_KONTROL_CEVAP_SECENEKLERI.includes(cevap) ? cevap : '';
      return acc;
    }, {}),
    // Kullanıcı isteği: "acil durum malzeme dolaplarında kontrol yaparken
    // bir envanter listesi yapalım ... dolap içerisindeki malzemeler
    // girsin ilk etapta sonrasında liste oluşsun kontrollerde de bu
    // kontrol yapılır" — bkz. model.js ekipmanOlustur ile aynı sanitizasyon.
    malzemeListesi: Array.isArray(veriler.malzemeListesi)
      ? veriler.malzemeListesi
        .map(m => ({ id: (m && m.id) || rastgeleId(), ad: (m && m.ad || '').trim(), adet: Math.max(1, Number(m && m.adet) || 1) }))
        .filter(m => m.ad)
      : [],
    malzemeKontrolleri: (function () {
      const gecerliIdler = new Set((Array.isArray(veriler.malzemeListesi) ? veriler.malzemeListesi : []).map(m => m && m.id).filter(Boolean));
      const kaynak = veriler.malzemeKontrolleri || {};
      const sonuc = {};
      gecerliIdler.forEach(id => {
        if (EKIPMAN_KONTROL_CEVAP_SECENEKLERI.includes(kaynak[id])) sonuc[id] = kaynak[id];
      });
      return sonuc;
    })(),
    notlar: (veriler.notlar || '').trim(),
    fotoUrl: veriler.fotoUrl || '',
    fotoUrl2: veriler.fotoUrl2 || '',
    fotoUrl3: veriler.fotoUrl3 || '',
    kontrolEden: (veriler.kontrolEden || '').trim(),
    // Kullanıcı raporu bağlamında fark edildi: basincTestTarihi/basincDegeri
    // (Temiz Hava Solunum Seti) burada hiç geçmiyordu — bu yüzden mevcut bir
    // ekipmanı düzenlerken bu alanlara yapılan değişiklik hiç kaydedilmiyordu
    // (sadece yeni kayıt oluşturmada, bkz. model.js ekipmanOlustur, işliyordu).
    basincTestTarihi: (veriler.basincTestTarihi || '').trim(),
    basincDegeri: (veriler.basincDegeri || '').trim(),
    // Kullanıcı isteği: "yangın dolapları için barkod taratıp mobil form
    // açıldığında dolabın özellikleri de girilebilsin" — bkz. model.js
    // ekipmanOlustur aynı notu. AYNI nedenle burada da açıkça listelenmesi
    // gerekir, yoksa yukarıdaki basınç alanlarıyla aynı hataya düşer.
    dolapEni: (veriler.dolapEni || '').trim(),
    dolapBoyu: (veriler.dolapBoyu || '').trim(),
    dolapGozSayisi: (veriler.dolapGozSayisi || '').trim(),
    dolapYanginTupuVarMi: ['Var', 'Yok'].includes(veriler.dolapYanginTupuVarMi) ? veriler.dolapYanginTupuVarMi : '',
    dolapHortumSayisi: (veriler.dolapHortumSayisi || '').trim(),
    dolapHortumInc: (veriler.dolapHortumInc || '').trim(),
    dolapEksikHortumSayisi: (veriler.dolapEksikHortumSayisi || '').trim(),
    dolapDegisimGerekliMi: ['Evet', 'Hayır'].includes(veriler.dolapDegisimGerekliMi) ? veriler.dolapDegisimGerekliMi : '',
    dolapTipi: YANGIN_DOLABI_TIPLERI.includes(veriler.dolapTipi) ? veriler.dolapTipi : '',
    dolapKapak: ['Var', 'Yok', 'Hasarlı'].includes(veriler.dolapKapak) ? veriler.dolapKapak : '',
    dolapLans: ['Var', 'Yok'].includes(veriler.dolapLans) ? veriler.dolapLans : '',
    dolapVana: ['Çalışıyor', 'Arızalı'].includes(veriler.dolapVana) ? veriler.dolapVana : '',
    dolapPaslanma: ['Var', 'Yok'].includes(veriler.dolapPaslanma) ? veriler.dolapPaslanma : ''
  });
  return { basarili: true, ekipman: guncellenen };
}

// Kullanıcı isteği (2026-11-18): "ekipman boş formu da doldurulup geri
// yüklenebilsin" — kontrol-formu-cikti.js ekipmanBosKontrolFormuExcel ile
// indirilen formun SheetJS satırları (header:1, A..G). Gizli G sütunundaki
// kodlar: AD-EKF-1 (form imzası), baslik (tarih/kontrol eden satırı),
// "<ekipmanId>|s|<soruId>", "<ekipmanId>|m|<malzemeId>", "<ekipmanId>|g",
// "<ekipmanId>|b" (Bulgular / Yapılan İşlem). Formda en az bir sonucu ya da
// bulgusu doldurulan her ekipman için yeni kontrol yazılır (barkodla kontrol
// gibi: Son Kontrol = formdaki tarih, cevaplar formdakiler); hiç
// doldurulmayan ekipmanlar değişmez.
function _ekFormSonuc(v) {
  const s = String(v ?? '').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim().replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/[./]/g, ' ').trim();
  if (!s) return '';
  if (/^(uygun degil|uygunsuz|ud|x|hayir|eksik)$/.test(s)) return 'Uygun Değil';
  if (/^(uygun|u|evet|ok|tamam|mevcut|var)$/.test(s)) return 'Uygun';
  if (/^(ilgili degil|uygulanamaz|u d|id|na|n a)$/.test(s)) return 'İlgili Değil';
  return null;
}

function ekipmanKontrolFormuMu(satirlar) {
  return (satirlar || []).some(r => String((r || [])[6] ?? '').trim() === 'AD-EKF-1');
}

function ekipmanKontrolFormuSatirlariniIsle(satirlar, varsayilanTarih) {
  const sonuc = { guncellenen: [], atlanan: [], hata: '' };
  if (!ekipmanKontrolFormuMu(satirlar)) { sonuc.hata = 'Bu sayfa uygulamadan indirilen ekipman kontrol formu değil.'; return sonuc; }
  const metin = (r, c) => {
    const v = (r || [])[c];
    return v instanceof Date ? v : String(v ?? '').trim();
  };
  const baslik = satirlar.find(r => metin(r, 6) === 'baslik');
  const tarihHam = baslik ? metin(baslik, 1) : '';
  let tarih = tarihHam ? (typeof excelTarihiNormallestir === 'function' ? excelTarihiNormallestir(tarihHam) : String(tarihHam)) : '';
  if (tarih && !/^\d{4}-\d{2}-\d{2}$/.test(tarih)) { sonuc.atlanan.push(`Kontrol tarihi "${tarihHam}" anlaşılmadı, bugünün tarihi kullanıldı`); tarih = ''; }
  tarih = tarih || varsayilanTarih;
  const kontrolEden = baslik ? String(metin(baslik, 4) || '') : '';

  // Ekipman bazında topla.
  const bloklar = new Map();
  const blok = id => { if (!bloklar.has(id)) bloklar.set(id, { cevap: {}, malzeme: {}, aciklama: [], bulgu: '', doluMu: false }); return bloklar.get(id); };
  satirlar.forEach((r, i) => {
    const kod = String(metin(r, 6) || '');
    const m = kod.match(/^([^|]+)\|([smgb])(?:\|(.+))?$/);
    if (!m) return;
    const [, eid, tip, altId] = m;
    const b = blok(eid);
    if (tip === 'b') {
      const v = String(metin(r, 4) || '');
      if (v) { b.bulgu = v; b.doluMu = true; }
      return;
    }
    const ham = String(metin(r, 4) || '');
    const deger = _ekFormSonuc(ham);
    const aciklama = String(metin(r, 5) || '');
    if (deger === null) { sonuc.atlanan.push(`Satır ${i + 1}: "${ham}" sonucu anlaşılmadı`); return; }
    if (deger || aciklama) b.doluMu = true;
    if (tip === 's' && deger) b.cevap[altId] = deger;
    if (tip === 'm' && deger) b.malzeme[altId] = deger;
    if (aciklama) b.aciklama.push(`${String(metin(r, 3) || '')}: ${aciklama}`);
  });

  bloklar.forEach((b, eid) => {
    if (!b.doluMu) return;
    const mevcut = ekipmanIdIleGetirRepo(eid);
    if (!mevcut) { sonuc.atlanan.push('Formdaki bir ekipman artık kayıtlı değil'); return; }
    const bulgular = [b.bulgu, ...b.aciklama].filter(Boolean).join('\n');
    const s = ekipmanGuncelle(eid, Object.assign({}, mevcut, {
      sonKontrol: tarih,
      sonrakiKontrol: '',
      kontrolEden: kontrolEden || mevcut.kontrolEden || '',
      kontrolCevaplari: b.cevap,
      malzemeKontrolleri: b.malzeme,
      bulgular: bulgular || (Object.values(b.cevap).concat(Object.values(b.malzeme)).some(v => v === 'Uygun Değil') ? '' : 'Uygun')
    }));
    if (s.basarili) sonuc.guncellenen.push(mevcut.ekipmanNo || eid);
    else sonuc.atlanan.push(`${mevcut.ekipmanNo || eid}: ${Object.values(s.hatalar || {}).join(' ')}`);
  });
  return sonuc;
}

function ekipmanSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  ekipmanSilRepo(id);
  return { basarili: true };
}

// ---- Yangın Tüpleri ----

function _yanginTupuZenginlestir(t) {
  const tarihler = [t.sonrakiYillikBakim, t.sonrakiHidrostatikTest].filter(Boolean);
  // En yakın (veya en gecikmiş) tarihe göre durum türetilir — iki ayrı süre
  // takip edildiği için (yıllık bakım + hidrostatik test), hangisi önce
  // gelirse görünür durumu o belirler.
  const enYakinTarih = tarihler.length
    ? tarihler.reduce((a, b) => (gunFarkiHesapla(a) <= gunFarkiHesapla(b) ? a : b))
    : '';
  return Object.assign({}, t, { durumGoruntu: durumTuret(enYakinTarih, t.durum, ['İptal', 'Pasif']) });
}

function yanginTupleriniGetir(aramaMetni) {
  let liste = yanginTupleriTumunuGetir().map(_yanginTupuZenginlestir);
  if (!aramaMetni) return liste;
  const kucuk = aramaMetni.trim().toLowerCase();
  return liste.filter(t =>
    t.tip.toLowerCase().includes(kucuk) ||
    t.lokasyon.toLowerCase().includes(kucuk) ||
    t.bolum.toLowerCase().includes(kucuk)
  );
}

function yanginTupuEkle(veriler) {
  const dogrulama = yanginTupuDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  // Kullanıcı isteği: "modalda yangın tüpü no olsun istersem değiştirebileyim"
  // — kullanıcı bir numara girdiyse onu kullan, boşsa sahadaki fiziksel tüp
  // etiketleriyle aynı biçimde ("YSC 1", "YSC 2"...) otomatik üret.
  const tupNo = (veriler.tupNo && veriler.tupNo.trim()) || yanginTupuSonrakiNoUret(yanginTupleriTumunuGetir());
  const yeni = yanginTupuOlustur(Object.assign({}, veriler, { tupNo }));
  yanginTupuEkleRepo(yeni);
  return { basarili: true, tup: yeni };
}

function yanginTupuGuncelle(id, veriler) {
  const dogrulama = yanginTupuDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  const sonrakiYillikBakim = veriler.sonrakiYillikBakim || (veriler.yillikBakimTarihi ? gunEkle(veriler.yillikBakimTarihi, YANGIN_TUPU_YILLIK_BAKIM_GUN) : '');
  const sonrakiHidrostatikTest = veriler.sonrakiHidrostatikTest || (veriler.hidrostatikTestTarihi ? gunEkle(veriler.hidrostatikTestTarihi, YANGIN_TUPU_HIDROSTATIK_TEST_GUN) : '');
  const mevcutTup = yanginTupuIdIleGetirRepo(id) || {};
  const guncellenen = yanginTupuGuncelleRepo(id, {
    tupNo: (veriler.tupNo && veriler.tupNo.trim()) || mevcutTup.tupNo || '',
    tip: veriler.tip,
    kapasite: (veriler.kapasite || '').trim(),
    bolum: (veriler.bolum || '').trim(),
    lokasyon: veriler.lokasyon.trim(),
    seriNumarasi: (veriler.seriNumarasi || '').trim(),
    barkodDegeri: (veriler.barkodDegeri || '').trim(),
    uretici: (veriler.uretici || '').trim(),
    uretimTarihi: (veriler.uretimTarihi || '').trim(),
    doluTarihi: veriler.doluTarihi || '',
    yillikBakimTarihi: veriler.yillikBakimTarihi || '',
    sonrakiYillikBakim,
    hidrostatikTestTarihi: veriler.hidrostatikTestTarihi || '',
    sonrakiHidrostatikTest,
    sorumlu: (veriler.sorumlu || '').trim(),
    durum: veriler.durum || 'Aktif',
    bulgular: (veriler.bulgular || '').trim(),
    kontrolCevaplari: YANGIN_TUPU_KONTROL_SORULARI.reduce((acc, s) => {
      const cevap = (veriler.kontrolCevaplari || {})[s.id];
      acc[s.id] = YANGIN_TUPU_KONTROL_CEVAP_SECENEKLERI.includes(cevap) ? cevap : '';
      return acc;
    }, {}),
    notlar: (veriler.notlar || '').trim()
  });
  if (guncellenen) _ytEkipmanCevaplariniGuncelle(id, guncellenen.kontrolCevaplari);
  return { basarili: true, tup: guncellenen };
}

function yanginTupuSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  yanginTupuSilRepo(id);
  _ytBagliEkipmanlariSil([id]);
  return { basarili: true };
}

// Kullanıcı isteği: "yangın tüplerini içe aktarıyorum 281 adet, sayfa
// yenilediğimde sayı azalıyor" — kök neden: Excel içe aktarma daha önce
// her satır için AYRI bir yanginTupuEkle/yanginTupuGuncelle çağırıyordu;
// bu da yüzlerce arka arkaya "fire-and-forget" Firestore yazımı demekti
// (her biri o ana kadarki TÜM diziyi yeniden gönderen ayrı bir yaz()
// çağrısı). Bunlardan biri (veya çoğu) sessizce başarısız olunca, sayfada
// 281 görünse de sunucuda daha az kayıt kalıyor, yenilemede bu ortaya
// çıkıyordu. yanginTupuToplusil'deki "N ayrı yazım yerine TEK oku+yaz"
// ilkesiyle AYNI çözüm, ama bu kez yazVeSonucuGetir ile gerçekten
// Firestore'a ulaştığından da emin olunuyor (bkz. repository.js
// yanginTupuListesiKaydetRepoVeBekle).
async function yanginTupuTopluIceAktar(satirlar) {
  const liste = yanginTupleriTumunuGetir();
  let basarili = 0;
  const hatalar = [];

  satirlar.forEach((satir, index) => {
    const dogrulama = yanginTupuDogrula(satir);
    if (!dogrulama.gecerli) {
      hatalar.push(`Satır ${index + 2}: ${Object.values(dogrulama.hatalar)[0]}`);
      return;
    }
    // _yanginTupuIceAktarSatiriUpsert (eski, ui.js) ile aynı eşleştirme
    // mantığı: Tüp No (yoksa Seri Numarası) envanterde zaten varsa GÜNCELLE,
    // yoksa YENİ ekle — ama artık her adımda BU ÇALIŞMA KOPYASI (liste)
    // üzerinde, henüz yazılmadan.
    const tupNo = (satir.tupNo || '').trim().toLowerCase();
    const seri = (satir.seriNumarasi || '').trim().toLowerCase();
    const mevcutIndex = liste.findIndex(t =>
      (tupNo && (t.tupNo || '').trim().toLowerCase() === tupNo) ||
      (seri && (t.seriNumarasi || '').trim().toLowerCase() === seri)
    );
    // Boş "Firma Barkodu" hücresi (ya da sütunu olmayan eski şablon) daha önce
    // bağlanmış barkodu silmesin.
    if (!satir.barkodDegeri) delete satir.barkodDegeri;
    if (mevcutIndex !== -1) {
      liste[mevcutIndex] = yanginTupuOlustur(Object.assign({}, liste[mevcutIndex], satir, { id: liste[mevcutIndex].id }));
    } else {
      const otoTupNo = (satir.tupNo && satir.tupNo.trim()) || yanginTupuSonrakiNoUret(liste);
      liste.push(yanginTupuOlustur(Object.assign({}, satir, { tupNo: otoTupNo })));
    }
    basarili++;
  });

  const yazimSonucu = await yanginTupuListesiKaydetRepoVeBekle(liste);
  return { basarili, basarisizSayisi: hatalar.length, hatalar, yazimBasarili: yazimSonucu.basarili, yazimHatasi: yazimSonucu.hata };
}

// Kullanıcı isteği: "yangın tüpü kontrollerinde toplu kontrol tarihi ekle
// buna göre sonraki kontrol tarihi görünsün girdiğim tarih tüm tüpleri için
// veya seçtiğim tüpler için geçerli olsun" — idler boş/null verilirse TÜM
// tüplere, doluysa yalnızca seçilenlere uygulanır. yanginTupuToplusil ile
// aynı "N ayrı yazım yerine tek oku+güncelle+yaz" ilkesi.
async function yanginTupuTopluKontrolTarihiUygula(tarih, idler) {
  if (!tarih) return { basarili: false, hata: 'Kontrol tarihi zorunludur.' };
  const idSeti = idler && idler.length ? new Set(idler) : null;
  const sonrakiYillikBakim = gunEkle(tarih, YANGIN_TUPU_YILLIK_BAKIM_GUN);
  const liste = yanginTupleriTumunuGetir();
  let guncellenen = 0;
  const yeniListe = liste.map(t => {
    if (idSeti && !idSeti.has(t.id)) return t;
    guncellenen++;
    return Object.assign({}, t, { yillikBakimTarihi: tarih, sonrakiYillikBakim });
  });
  const yazimSonucu = await yanginTupuListesiKaydetRepoVeBekle(yeniListe);
  return { basarili: yazimSonucu.basarili, hata: yazimSonucu.hata, guncellenen };
}

// Kullanıcı isteği: "toplu silme olması lazım" — bkz. modules/yuklenici/
// service.js yukleniciKayitlariToplusil ile aynı desen: N ayrı silme
// çağrısı yerine tek oku+filtrele+yaz.
function yanginTupuToplusil(idler) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  const idSeti = new Set(idler);
  const tumu = yanginTupleriTumunuGetir();
  const kalanlar = tumu.filter(t => !idSeti.has(t.id));
  yanginTupuListesiKaydetRepo(kalanlar);
  _ytBagliEkipmanlariSil(idler);
  return { basarili: true, silinen: tumu.length - kalanlar.length };
}

// ---- Yangın Tüpü Periyodik Kontrol Ziyaretleri ----
// Kullanıcı isteği: "yangın tüplerinin kontrol kayıtları listesi yapalım,
// yapan firma kim, hangi tarihte geldi kaç tane tüpte problem için
// alındı, yerlerine tüp konuldu mu gibi ... yangın tüpü periyodik
// kontrolleri olarak" — dış firmanın yaptığı periyodik bakım/kontrol
// ziyaretinin kendi kaydı (tüp envanterinden ayrı, bkz. model.js
// yanginTupuZiyaretOlustur).
function yanginTupuZiyaretleriGetir() {
  return yanginTupuZiyaretleriTumunuGetir().slice().sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''));
}

function yanginTupuZiyaretiEkle(veriler) {
  const dogrulama = yanginTupuZiyaretiDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  const yeni = yanginTupuZiyaretOlustur(veriler);
  yanginTupuZiyaretiEkleRepo(yeni);
  return { basarili: true, ziyaret: yeni };
}

function yanginTupuZiyaretiGuncelle(id, veriler) {
  const dogrulama = yanginTupuZiyaretiDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  const guncellenen = yanginTupuZiyaretiGuncelleRepo(id, {
    yapanFirma: (veriler.yapanFirma || '').trim(),
    tarih: veriler.tarih,
    alinanTupSayisi: Number(veriler.alinanTupSayisi || 0),
    // Kullanıcı isteği: "hangi cins ve ağırlıkta yangın tüpü alındı" —
    // bkz. model.js yanginTupuZiyaretOlustur aynı notu.
    alinanTupCinsi: (veriler.alinanTupCinsi || '').trim(),
    // Kullanıcı isteği: "teslim tutanağını foto olarak ekleyebilmeliyim"
    // — bkz. model.js yanginTupuZiyaretOlustur aynı notu.
    tutanakFotoUrl: veriler.tutanakFotoUrl || '',
    teslimDurumu: YANGIN_TUPU_ZIYARET_TESLIM_DURUMLARI.includes(veriler.teslimDurumu) ? veriler.teslimDurumu : 'Beklemede',
    teslimTarihi: veriler.teslimTarihi || '',
    notlar: (veriler.notlar || '').trim()
  });
  return { basarili: true, ziyaret: guncellenen };
}

function yanginTupuZiyaretiSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  yanginTupuZiyaretiSilRepo(id);
  return { basarili: true };
}

// Formdaki seri numarasıyla envanterde zaten kayıtlı bir tüp olup olmadığını
// arar — ui.js bu sonuca göre "zaten listede" uyarısı gösterir, tekrar kayıt
// oluşturmayı otomatik ENGELLEMEZ (kullanıcı isterse yine de yeni kayıt ekleyebilir).
function yanginTupuSeriNumarasiIleBul(seriNumarasi) {
  const aranan = (seriNumarasi || '').trim().toLowerCase();
  if (!aranan) return null;
  return yanginTupleriTumunuGetir().find(t => (t.seriNumarasi || '').trim().toLowerCase() === aranan) || null;
}

// ---- Tatbikatlar ----

function _tatbikatZenginlestir(t) {
  const durumGoruntu = t.gerceklesmeTarihi ? t.durum : durumTuret(t.planlananTarih, t.durum, ['Tamamlandı', 'İptal']);
  return Object.assign({}, t, { durumGoruntu });
}

function tatbikatlariGetir(aramaMetni) {
  let liste = tatbikatlariTumunuGetir().map(_tatbikatZenginlestir);
  if (!aramaMetni) return liste;
  const kucuk = aramaMetni.trim().toLowerCase();
  return liste.filter(t => t.baslik.toLowerCase().includes(kucuk) || t.lokasyon.toLowerCase().includes(kucuk));
}

function tatbikatEkle(veriler) {
  const dogrulama = tatbikatDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  const tatbikatNo = sonrakiNoUret('TAT', tatbikatlariTumunuGetir(), 'tatbikatNo');
  const yeni = tatbikatOlustur(Object.assign({}, veriler, { tatbikatNo }));
  tatbikatEkleRepo(yeni);
  return { basarili: true, tatbikat: yeni };
}

function tatbikatGuncelle(id, veriler) {
  const dogrulama = tatbikatDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  const guncellenen = tatbikatGuncelleRepo(id, {
    baslik: veriler.baslik.trim(),
    tur: veriler.tur,
    planlananTarih: veriler.planlananTarih,
    gerceklesmeTarihi: veriler.gerceklesmeTarihi || '',
    lokasyon: (veriler.lokasyon || '').trim(),
    katilimciSayisi: Number(veriler.katilimciSayisi || 0),
    bulgular: (veriler.bulgular || '').trim(),
    aksiyonlar: (veriler.aksiyonlar || '').trim(),
    durum: veriler.durum || (veriler.gerceklesmeTarihi ? 'Tamamlandı' : 'Planlandı'),
    alarmVerilmeSuresi: (veriler.alarmVerilmeSuresi || '').trim(),
    ilkMudahaleSuresi: (veriler.ilkMudahaleSuresi || '').trim(),
    tahliyeSuresi: (veriler.tahliyeSuresi || '').trim(),
    toplanmaSuresi: (veriler.toplanmaSuresi || '').trim(),
    sayimSuresi: (veriler.sayimSuresi || '').trim(),
    eksikPersonelTespitSuresi: (veriler.eksikPersonelTespitSuresi || '').trim(),
    itfaiyeErisimSuresi: (veriler.itfaiyeErisimSuresi || '').trim(),
    haberlesmeSuresi: (veriler.haberlesmeSuresi || '').trim(),
    ekipUlasmaSuresi: (veriler.ekipUlasmaSuresi || '').trim()
  });
  return { basarili: true, tatbikat: guncellenen };
}

function tatbikatSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  tatbikatSilRepo(id);
  return { basarili: true };
}

// ---- Senaryolar ----

function _senaryoZenginlestir(s) {
  return Object.assign({}, s, { durumGoruntu: durumTuret(s.gozdenGecirmeTarihi, s.durum, ['İptal']) });
}

function senaryolariGetir(aramaMetni) {
  let liste = senaryolariTumunuGetir().map(_senaryoZenginlestir);
  if (!aramaMetni) return liste;
  const kucuk = aramaMetni.trim().toLowerCase();
  return liste.filter(s => s.baslik.toLowerCase().includes(kucuk) || s.bolum.toLowerCase().includes(kucuk));
}

function senaryoEkle(veriler) {
  const dogrulama = senaryoDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  const senaryoNo = sonrakiNoUret('SEN', senaryolariTumunuGetir(), 'senaryoNo');
  const yeni = senaryoOlustur(Object.assign({}, veriler, { senaryoNo }));
  senaryoEkleRepo(yeni);
  return { basarili: true, senaryo: yeni };
}

function senaryoGuncelle(id, veriler) {
  const dogrulama = senaryoDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  // Formun göndermediği (henüz Faz 2 UI'ı yazılmamış) genişletilmiş alanları
  // (senaryo kartı, risk matrisi, en kötü makul senaryo) KORUMAK için önce
  // mevcut kayıtla birleştirip sonra senaryoOlustur() ile aynı normalize/
  // varsayılan mantığından geçiriyoruz — aksi halde eski formla kaydetmek
  // hazır kütüphaneden eklenmiş zengin alanları sessizce sıfırlardı.
  const mevcut = senaryoIdIleGetirRepo(id) || {};
  const birlesik = Object.assign({}, mevcut, veriler, {
    id: mevcut.id,
    senaryoNo: mevcut.senaryoNo,
    olusturmaTarihi: mevcut.olusturmaTarihi,
    sablonKaynagiId: mevcut.sablonKaynagiId
  });
  const guncellenen = senaryoGuncelleRepo(id, senaryoOlustur(birlesik));
  return { basarili: true, senaryo: guncellenen };
}

function senaryoSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  senaryoSilRepo(id);
  return { basarili: true };
}

// ---- Acil Durum Planı ----

function planGetirVeyaOlustur(firma) {
  let plan = planGetirRepo();
  if (!plan) plan = bosPlanOlustur();

  const ekMerkezleri = ekipmanlariTumunuGetir().filter(e => e.tur === 'Toplanma Alanı').map(e => e.lokasyon).filter(Boolean);
  if (!plan.toplanmaYerleri.length && ekMerkezleri.length) plan.toplanmaYerleri = Array.from(new Set(ekMerkezleri));

  if (!plan.gecerlilikTarihi && firma) {
    const yenilemeYili = PLAN_YENILEME_YILI[firma.tehlikeSinifi] || 6;
    plan.gecerlilikTarihi = gunEkle(plan.hazirlanmaTarihi, yenilemeYili * 365);
  }

  planKaydetRepo(plan);
  return plan;
}

function planGuncelle(alan, deger) {
  const plan = planGetirRepo() || bosPlanOlustur();
  plan[alan] = deger;
  planKaydetRepo(plan);
  return plan;
}

function planGuncelleTumden(veriler) {
  const plan = Object.assign(bosPlanOlustur(), planGetirRepo() || {}, veriler);
  planKaydetRepo(plan);
  return plan;
}

function acilDurumPlanSablonlariniGetir() {
  return ACIL_DURUM_PLAN_SABLONLARI;
}

// Şablonun sadece serbest metin alanlarını (olasiAcilDurumlar/onleyiciTedbirler/
// tahliyePlani/uyariSistemleri/disKurumIletisim) mevcut planın üzerine yazar;
// tarih, hazırlayan/onaylayan, toplanma yerleri, özel risk bölgeleri ve notlar
// korunur (bkz. model.js ACIL_DURUM_PLAN_SABLONLARI).
function acilDurumPlanSablonUygula(sablonId) {
  const sablon = ACIL_DURUM_PLAN_SABLONLARI.find(s => s.id === sablonId);
  if (!sablon) return { basarili: false, hata: 'Şablon bulunamadı.' };
  const plan = planGuncelleTumden({
    olasiAcilDurumlar: sablon.olasiAcilDurumlar.slice(),
    onleyiciTedbirler: sablon.onleyiciTedbirler,
    tahliyePlani: sablon.tahliyePlani,
    uyariSistemleri: sablon.uyariSistemleri,
    disKurumIletisim: sablon.disKurumIletisim
  });
  return { basarili: true, plan };
}

// ---- Tesis Bilgi Formu ----

function tesisBilgiGetirVeyaOlustur() {
  const mevcut = tesisBilgiGetirRepo();
  if (mevcut) return mevcut;
  const yeni = bosTesisBilgiOlustur();
  tesisBilgiKaydetRepo(yeni);
  return yeni;
}

function tesisBilgiGuncelle(alan, deger) {
  const tesisBilgi = tesisBilgiGetirRepo() || bosTesisBilgiOlustur();
  tesisBilgi[alan] = deger;
  tesisBilgiKaydetRepo(tesisBilgi);
  return tesisBilgi;
}

function tesisBilgiGuncelleTumden(veriler) {
  const tesisBilgi = Object.assign(bosTesisBilgiOlustur(), tesisBilgiGetirRepo() || {}, veriler);
  tesisBilgiKaydetRepo(tesisBilgi);
  return tesisBilgi;
}

// ---- Hazır Acil Durum Senaryo Kütüphanesi ----

// modules/risk/service.js riskSablonlariGetir ile aynı desen: hazır kütüphane
// + oturumdaki kullanıcının kendi kaydettiği şablonlar (sahipId eşleşen)
// birleştirilip filtrelenir.
function acilDurumSenaryoSablonlariGetir(tesisTuruFiltresi, kategoriFiltresi) {
  const kullanici = oturumdakiKullanici();
  const kendi = kullanici
    ? acilDurumSenaryoSablonlariTumunuGetir().filter(s => s.kaynak === 'kullanici' && s.sahipId === kullanici.id)
    : [];
  let tumu = HAZIR_ACIL_DURUM_SENARYOLARI.concat(kendi);
  if (tesisTuruFiltresi) tumu = tumu.filter(s => s.tesisTuru === tesisTuruFiltresi);
  if (kategoriFiltresi) tumu = tumu.filter(s => s.kategori === kategoriFiltresi);
  return tumu;
}

// Seçilen şablon kartlarını gerçek senaryo kayıtlarına dönüştürür (kopyalar) —
// modules/risk/service.js riskSablonlardanEkle ile aynı "toplu ekle, başarısız
// olanları raporla" deseni. senaryoDogrula 'tetikleyici' alanını zorunlu
// kıldığından, şablonun olayinTanimi'i (yoksa başlığı) tetikleyici olarak kullanılır.
function acilDurumSenaryolariSablonlardanEkle(sablonIdleri) {
  const tumSablonlar = acilDurumSenaryoSablonlariGetir();
  const secilenler = (sablonIdleri || []).map(id => tumSablonlar.find(s => s.id === id)).filter(Boolean);
  const eklenenler = [];
  const hatalar = [];
  secilenler.forEach(sablon => {
    const sonuc = senaryoEkle({
      baslik: sablon.baslik,
      tur: sablon.tur,
      kategori: sablon.kategori,
      tetikleyici: sablon.olayinTanimi || sablon.baslik,
      olayinTanimi: sablon.olayinTanimi,
      muhtemelNedenler: sablon.muhtemelNedenler,
      ilkBelirtiTespit: sablon.ilkBelirtiTespit,
      tehlikeKaynaklari: sablon.tehlikeKaynaklari,
      etkilenecekAlanlar: sablon.etkilenecekAlanlar,
      etkiInsan: sablon.etkiInsan,
      etkiCevre: sablon.etkiCevre,
      etkiTesis: sablon.etkiTesis,
      ilk1Dk: sablon.ilk1Dk,
      ilk5Dk: sablon.ilk5Dk,
      ilk15Dk: sablon.ilk15Dk,
      alarmIhbarYontemi: sablon.alarmIhbarYontemi,
      tahliyeKarari: sablon.tahliyeKarari,
      toplanmaAlani: sablon.toplanmaAlani,
      guvenliDurdurmaNoktalari: sablon.guvenliDurdurmaNoktalari.slice(),
      kkd: sablon.kkd.slice(),
      mudahaleSiniri: sablon.mudahaleSiniri,
      disKurumBildirimi: sablon.disKurumBildirimi,
      sablonKaynagiId: sablon.id
    });
    if (sonuc.basarili) eklenenler.push(sonuc.senaryo);
    else hatalar.push(sablon.baslik);
  });
  return { basarili: true, eklenen: eklenenler.length, hatalar };
}

// ---- Ekip Tanımları ----

function ekipTanimlariGetir() {
  return ekipTanimlariTumunuGetir();
}

function ekipTanimiEkle(veriler) {
  const dogrulama = ekipTanimiDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  const yeni = ekipTanimiOlustur(veriler);
  ekipTanimiEkleRepo(yeni);
  return { basarili: true, ekipTanimi: yeni };
}

function ekipTanimiGuncelle(id, veriler) {
  const dogrulama = ekipTanimiDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  const mevcut = ekipTanimiIdIleGetirRepo(id) || {};
  const guncellenen = ekipTanimiGuncelleRepo(id, ekipTanimiOlustur(Object.assign({}, mevcut, veriler, { id: mevcut.id, olusturmaTarihi: mevcut.olusturmaTarihi })));
  return { basarili: true, ekipTanimi: guncellenen };
}

function ekipTanimiSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  ekipTanimiSilRepo(id);
  return { basarili: true };
}

// ---- Acil Durum Yönetim Yapısı ----

function komutaPozisyonlariGetir() {
  return komutaPozisyonlariTumunuGetir();
}

function komutaPozisyonuEkle(veriler) {
  const dogrulama = komutaPozisyonuDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  const yeni = komutaPozisyonuOlustur(veriler);
  komutaPozisyonuEkleRepo(yeni);
  return { basarili: true, pozisyon: yeni };
}

function komutaPozisyonuGuncelle(id, veriler) {
  const dogrulama = komutaPozisyonuDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  const mevcut = komutaPozisyonuIdIleGetirRepo(id) || {};
  const guncellenen = komutaPozisyonuGuncelleRepo(id, komutaPozisyonuOlustur(Object.assign({}, mevcut, veriler, { id: mevcut.id, olusturmaTarihi: mevcut.olusturmaTarihi })));
  return { basarili: true, pozisyon: guncellenen };
}

function komutaPozisyonuSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  // Alt pozisyonların üst referansı kopmasın diye önce onları köke (null) bağla.
  komutaPozisyonlariTumunuGetir().filter(p => p.ustPozisyonId === id).forEach(p => komutaPozisyonuGuncelleRepo(p.id, { ustPozisyonId: null }));
  komutaPozisyonuSilRepo(id);
  return { basarili: true };
}

// Madde 11'deki standart komuta ağacını (KOMUTA_POZISYON_SABLONU) tek
// tıkla oluşturur — hiç pozisyon yoksa çalışır, mevcut pozisyonlara dokunmaz.
function komutaYapisiStandartOlustur() {
  const mevcut = komutaPozisyonlariTumunuGetir();
  if (mevcut.length) return { basarili: false, hata: 'Acil durum yönetim yapısında zaten pozisyon var. Önce mevcutları silin veya manuel ekleyin.' };
  const adIdEslesmesi = {};
  KOMUTA_POZISYON_SABLONU.forEach(p => {
    const yeni = komutaPozisyonuOlustur({
      pozisyonAdi: p.pozisyonAdi,
      ustPozisyonId: p.ustPozisyonAdi ? adIdEslesmesi[p.ustPozisyonAdi] : null
    });
    komutaPozisyonuEkleRepo(yeni);
    adIdEslesmesi[p.pozisyonAdi] = yeni.id;
  });
  return { basarili: true, pozisyonlar: komutaPozisyonlariTumunuGetir() };
}

// ---- Tahliye Planları ----

function tahliyeAlanlariGetir() {
  return tahliyeAlanlariTumunuGetir();
}

function tahliyeAlaniEkle(veriler) {
  const dogrulama = tahliyeAlaniDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  const tahliyeNo = sonrakiNoUret('TP', tahliyeAlanlariTumunuGetir(), 'tahliyeNo');
  const yeni = tahliyeAlaniOlustur(Object.assign({}, veriler, { tahliyeNo }));
  tahliyeAlaniEkleRepo(yeni);
  return { basarili: true, tahliyeAlani: yeni };
}

function tahliyeAlaniGuncelle(id, veriler) {
  const dogrulama = tahliyeAlaniDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  const mevcut = tahliyeAlaniIdIleGetirRepo(id) || {};
  const birlesik = Object.assign({}, mevcut, veriler, { id: mevcut.id, tahliyeNo: mevcut.tahliyeNo, olusturmaTarihi: mevcut.olusturmaTarihi });
  const guncellenen = tahliyeAlaniGuncelleRepo(id, tahliyeAlaniOlustur(birlesik));
  return { basarili: true, tahliyeAlani: guncellenen };
}

// Harita köprüsünden gelen sadece-konum güncellemeleri için — diğer alanlara
// dokunmadan yazımın gerçekten bitmesini bekler (bkz. repository.js
// tahliyeAlaniGuncelleRepoVeBekle, modules/harita/ui.js HARITA_DIS_KAYNAKLAR.acilDurumTahliye).
function tahliyeAlaniKonumGuncelle(id, tesisId, x, y) {
  return tahliyeAlaniGuncelleRepoVeBekle(id, { haritaTesisId: tesisId, haritaX: x, haritaY: y });
}

function tahliyeAlaniSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  tahliyeAlaniSilRepo(id);
  return { basarili: true };
}

// ---- Kimyasal Ekleri ----

// kimyasalAdiOnbellek'i her okumada güncel kimyasal envanterinden tazeler —
// kimyasal kaydı adı değişmiş/silinmişse liste anlamsız kalmasın diye
// (bkz. model.js kimyasalEkiOlustur yorumu).
function _kimyasalEkiZenginlestir(ek) {
  const kimyasal = kimyasalTumunuGetir().find(k => k.id === ek.kimyasalId);
  return Object.assign({}, ek, { kimyasalAdiOnbellek: kimyasal ? kimyasal.ad : (ek.kimyasalAdiOnbellek || '(silinmiş kimyasal)'), kimyasalBulunamadi: !kimyasal });
}

function kimyasalEkleriGetir() {
  return kimyasalEkleriTumunuGetir().map(_kimyasalEkiZenginlestir);
}

function kimyasalEnvanteriSecenekleriGetir() {
  return kimyasalTumunuGetir();
}

function kimyasalEkiEkle(veriler) {
  const dogrulama = kimyasalEkiDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  const kimyasal = kimyasalTumunuGetir().find(k => k.id === veriler.kimyasalId);
  const yeni = kimyasalEkiOlustur(Object.assign({}, veriler, { kimyasalAdiOnbellek: kimyasal ? kimyasal.ad : '' }));
  kimyasalEkiEkleRepo(yeni);
  return { basarili: true, kimyasalEki: yeni };
}

function kimyasalEkiGuncelle(id, veriler) {
  const dogrulama = kimyasalEkiDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  const mevcut = kimyasalEkiIdIleGetirRepo(id) || {};
  const kimyasal = kimyasalTumunuGetir().find(k => k.id === veriler.kimyasalId);
  const birlesik = Object.assign({}, mevcut, veriler, { id: mevcut.id, olusturmaTarihi: mevcut.olusturmaTarihi, kimyasalAdiOnbellek: kimyasal ? kimyasal.ad : mevcut.kimyasalAdiOnbellek });
  const guncellenen = kimyasalEkiGuncelleRepo(id, kimyasalEkiOlustur(birlesik));
  return { basarili: true, kimyasalEki: guncellenen };
}

function kimyasalEkiSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  kimyasalEkiSilRepo(id);
  return { basarili: true };
}

// ---- Kroki Kontrolü ----

function krokiKontrolleriGetir() {
  return krokiKontrolleriTumunuGetir();
}

function krokiKontrolMaddesiEkle(veriler) {
  const dogrulama = krokiKontrolMaddesiDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  const yeni = krokiKontrolMaddesiOlustur(veriler);
  krokiKontrolMaddesiEkleRepo(yeni);
  return { basarili: true, madde: yeni };
}

function krokiKontrolMaddesiGuncelle(id, veriler) {
  const dogrulama = krokiKontrolMaddesiDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  const mevcut = krokiKontrolMaddesiIdIleGetirRepo(id) || {};
  const guncellenen = krokiKontrolMaddesiGuncelleRepo(id, krokiKontrolMaddesiOlustur(Object.assign({}, mevcut, veriler, { id: mevcut.id, olusturmaTarihi: mevcut.olusturmaTarihi })));
  return { basarili: true, madde: guncellenen };
}

function krokiKontrolMaddesiSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  krokiKontrolMaddesiSilRepo(id);
  return { basarili: true };
}

// ---- Dış Kurumlar ----

function disKurumlariGetir() {
  return disKurumlariTumunuGetir();
}

function disKurumEkle(veriler) {
  const dogrulama = disKurumDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  const yeni = disKurumOlustur(veriler);
  disKurumEkleRepo(yeni);
  return { basarili: true, disKurum: yeni };
}

function disKurumGuncelle(id, veriler) {
  const dogrulama = disKurumDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  const mevcut = disKurumIdIleGetirRepo(id) || {};
  const guncellenen = disKurumGuncelleRepo(id, disKurumOlustur(Object.assign({}, mevcut, veriler, { id: mevcut.id, olusturmaTarihi: mevcut.olusturmaTarihi })));
  return { basarili: true, disKurum: guncellenen };
}

function disKurumSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  disKurumSilRepo(id);
  return { basarili: true };
}

// ---- Öz Denetim ----

function ozDenetimGetirVeyaOlustur() {
  const mevcut = ozDenetimGetirRepo();
  if (mevcut) return ozDenetimOlustur(mevcut);
  const yeni = ozDenetimOlustur({});
  ozDenetimKaydetRepo(yeni);
  return yeni;
}

// Tek bir soruyu günceller (cevap + not), diğerlerine dokunmaz.
function ozDenetimCevabiGuncelle(soruId, cevap, not) {
  const mevcut = ozDenetimGetirVeyaOlustur();
  mevcut.cevaplar[soruId] = { cevap: cevap || '', not: (not || '').trim() };
  mevcut.guncellemeTarihi = new Date().toISOString();
  ozDenetimKaydetRepo(mevcut);
  return { basarili: true, ozDenetim: mevcut };
}

// ---- Eylem Planı ----

function eylemPlaniGetir() {
  return eylemPlaniTumunuGetir();
}

function eylemPlaniMaddesiEkle(veriler) {
  const dogrulama = eylemPlaniMaddesiDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  const eylemNo = sonrakiNoUret('EYL', eylemPlaniTumunuGetir(), 'eylemNo');
  const yeni = eylemPlaniMaddesiOlustur(Object.assign({}, veriler, { eylemNo }));
  eylemPlaniMaddesiEkleRepo(yeni);
  return { basarili: true, eylem: yeni };
}

function eylemPlaniMaddesiGuncelle(id, veriler) {
  const dogrulama = eylemPlaniMaddesiDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  const mevcut = eylemPlaniMaddesiIdIleGetirRepo(id) || {};
  const guncellenen = eylemPlaniMaddesiGuncelleRepo(id, eylemPlaniMaddesiOlustur(Object.assign({}, mevcut, veriler, { id: mevcut.id, eylemNo: mevcut.eylemNo, olusturmaTarihi: mevcut.olusturmaTarihi })));
  return { basarili: true, eylem: guncellenen };
}

function eylemPlaniMaddesiSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  eylemPlaniMaddesiSilRepo(id);
  return { basarili: true };
}

// Öz denetimde "Hayır"/"Kısmen" cevaplanan sorular için otomatik eylem
// maddesi oluşturur. Aynı soru için zaten açık bir eylem varsa (referans
// eşleşmesiyle) tekrar oluşturmaz — tekrar tıklansa bile kayıt çoğalmaz.
function ozDenetimindenEylemleriOlustur() {
  const ozDenetim = ozDenetimGetirVeyaOlustur();
  const mevcutEylemler = eylemPlaniTumunuGetir();
  let olusturulan = 0;
  ACIL_DURUM_OZ_DENETIM_SORULARI.forEach(soru => {
    const cevap = ozDenetim.cevaplar[soru.id];
    if (!cevap || (cevap.cevap !== 'Hayır' && cevap.cevap !== 'Kısmen')) return;
    const zatenVar = mevcutEylemler.some(e => e.kaynak === 'Öz Denetim' && e.referans === soru.id);
    if (zatenVar) return;
    const eylemNo = sonrakiNoUret('EYL', eylemPlaniTumunuGetir(), 'eylemNo');
    const yeni = eylemPlaniMaddesiOlustur({
      eylemNo,
      kaynak: 'Öz Denetim',
      referans: soru.id,
      eksiklik: soru.soru + (cevap.not ? ' — ' + cevap.not : ''),
      oncelik: cevap.cevap === 'Hayır' ? 'Yüksek' : 'Orta'
    });
    eylemPlaniMaddesiEkleRepo(yeni);
    olusturulan++;
  });
  return { basarili: true, olusturulan };
}

// ---- Mevzuat Uygunluk ----

// İlk açılışta standart referans seti otomatik yüklenir (bkz. model.js
// ACIL_DURUM_MEVZUAT_REFERANSLARI) — modules/risk/sablon-repository.js'teki
// hazır kütüphane deseninden farklı olarak burada firma bazlı (tenantAnahtar)
// bir kopyaya yazılır, çünkü her firma kendi "mevcut durum/uygunluk"
// değerlendirmesini bu kayıt üzerinde tutar.
function mevzuatUygunlukGetirVeyaOlustur() {
  let liste = mevzuatUygunlukTumunuGetir();
  if (!liste.length) {
    liste = ACIL_DURUM_MEVZUAT_REFERANSLARI.map(r => mevzuatUygunlukMaddesiOlustur(Object.assign({}, r, { standartMi: true })));
    mevzuatUygunlukListesiKaydetRepo(liste);
  }
  return liste;
}

function mevzuatUygunlukMaddesiEkle(veriler) {
  const dogrulama = mevzuatUygunlukMaddesiDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  const yeni = mevzuatUygunlukMaddesiOlustur(veriler);
  mevzuatUygunlukMaddesiEkleRepo(yeni);
  return { basarili: true, madde: yeni };
}

function mevzuatUygunlukMaddesiGuncelle(id, veriler) {
  const dogrulama = mevzuatUygunlukMaddesiDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  const mevcut = mevzuatUygunlukMaddesiIdIleGetirRepo(id) || {};
  const guncellenen = mevzuatUygunlukMaddesiGuncelleRepo(id, mevzuatUygunlukMaddesiOlustur(Object.assign({}, mevcut, veriler, { id: mevcut.id, standartMi: mevcut.standartMi, olusturmaTarihi: mevcut.olusturmaTarihi })));
  return { basarili: true, madde: guncellenen };
}

function mevzuatUygunlukMaddesiSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  mevzuatUygunlukMaddesiSilRepo(id);
  return { basarili: true };
}

// Öz denetimindenEylemleriOlustur ile aynı desen — mevzuat uygunluk
// listesinde "Uygun Değil"/"Kısmen Uygun" işaretlenen maddeler için eylem
// planına otomatik madde ekler, aynı maddeden zaten açık eylem varsa tekrar eklemez.
function mevzuatUygunlugundanEylemleriOlustur() {
  const liste = mevzuatUygunlukGetirVeyaOlustur();
  const mevcutEylemler = eylemPlaniTumunuGetir();
  let olusturulan = 0;
  liste.forEach(madde => {
    if (madde.uygunluk !== 'Uygun Değil' && madde.uygunluk !== 'Kısmen Uygun') return;
    const zatenVar = mevcutEylemler.some(e => e.kaynak === 'Mevzuat Uygunluk' && e.referans === madde.id);
    if (zatenVar) return;
    const eylemNo = sonrakiNoUret('EYL', eylemPlaniTumunuGetir(), 'eylemNo');
    const yeni = eylemPlaniMaddesiOlustur({
      eylemNo,
      kaynak: 'Mevzuat Uygunluk',
      referans: madde.id,
      eksiklik: madde.gereklilik + (madde.eksiklik ? ' — ' + madde.eksiklik : ''),
      risk: madde.mevzuatStandart,
      oncelik: madde.uygunluk === 'Uygun Değil' ? 'Yüksek' : 'Orta'
    });
    eylemPlaniMaddesiEkleRepo(yeni);
    olusturulan++;
  });
  return { basarili: true, olusturulan };
}

// ---- Doküman Kontrol / Revizyon Geçmişi ----

function revizyonleriGetir() {
  const plan = planGetirRepo() || bosPlanOlustur();
  return (plan.revizyonGecmisi || []).slice().sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''));
}

function revizyonEkle(veriler) {
  const dogrulama = revizyonKaydiDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  const plan = planGetirRepo() || bosPlanOlustur();
  const gecmis = plan.revizyonGecmisi || [];
  const revizyonNo = 'R' + String(gecmis.length + 1).padStart(2, '0');
  const yeni = revizyonKaydiOlustur(Object.assign({}, veriler, { revizyonNo }));
  plan.revizyonGecmisi = gecmis.concat([yeni]);
  planKaydetRepo(plan);
  return { basarili: true, revizyon: yeni };
}

function revizyonSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  const plan = planGetirRepo() || bosPlanOlustur();
  plan.revizyonGecmisi = (plan.revizyonGecmisi || []).filter(r => r.id !== id);
  planKaydetRepo(plan);
  return { basarili: true };
}

// ---- Belge Üretimi ----

// Word/PDF/PPTX çıktısının tamamının okuduğu tek "belge veri objesi" — salt
// okunur, modules/acil-durum/plan-cikti.js tarafından kullanılır. Firma
// başına tek plan objesi (bosPlanOlustur) ile çoklu-kayıt varlıkların
// (senaryolar, ekip tanımları vb.) tümü tek noktada toplanır ki çıktı
// dosyaları birbirinden bağımsız yeniden veri çekmesin.
function acilDurumBelgeVerisiTopla(firma) {
  return {
    firma,
    plan: planGetirVeyaOlustur(firma),
    tesisBilgi: tesisBilgiGetirVeyaOlustur(),
    senaryolar: senaryolariGetir(''),
    ekipTanimlari: ekipTanimlariGetir(),
    komutaPozisyonlari: komutaPozisyonlariGetir(),
    tahliyeAlanlari: tahliyeAlanlariGetir(),
    kimyasalEkleri: kimyasalEkleriGetir(),
    krokiKontrolleri: krokiKontrolleriGetir(),
    disKurumlar: disKurumlariGetir(),
    ozDenetim: ozDenetimGetirVeyaOlustur(),
    eylemPlani: eylemPlaniGetir(),
    mevzuatUygunluk: mevzuatUygunlukGetirVeyaOlustur(),
    revizyonGecmisi: revizyonleriGetir()
  };
}

// Öz denetim sorularından boş bırakılmış zorunlu alanları tarar — çıktının
// başında "Gerekli Bilgiler / Eksik Veriler" bölümü için kullanılır, denetime
// hazır olup olmadığını belge üretmeden önce görmek için.
function acilDurumEksikVerileriTespitEt(veri) {
  const eksikler = [];
  if (!veri.tesisBilgi.adres) eksikler.push('Tesis Bilgi Formu — Adres');
  if (!veri.tesisBilgi.tesisTurleri.length) eksikler.push('Tesis Bilgi Formu — Tesis Sınıflandırması');
  if (!veri.senaryolar.length) eksikler.push('Tehlike & Senaryo Kartları — hiç senaryo eklenmemiş');
  if (!veri.ekipTanimlari.length) eksikler.push('Ekip Tanımları — hiç ekip tanımı eklenmemiş');
  if (!veri.komutaPozisyonlari.length) eksikler.push('Acil Durum Yönetim Yapısı — hiç pozisyon eklenmemiş');
  if (!veri.tahliyeAlanlari.length) eksikler.push('Tahliye Planları — hiç tahliye planı eklenmemiş');
  if (!veri.disKurumlar.length) eksikler.push('Dış Kurumlar — hiç kayıt eklenmemiş');
  const ozDenetimBos = Object.values(veri.ozDenetim.cevaplar).every(c => !c.cevap);
  if (ozDenetimBos) eksikler.push('Öz Denetim — hiçbir soru cevaplanmamış');
  if (!veri.plan.hazirlayan || !veri.plan.onaylayan) eksikler.push('Doküman Kontrol — hazırlayan/onaylayan bilgisi eksik');
  return eksikler;
}


// ---------------------------------------------------------------------------
// Kullanıcı isteği (2026-11-19): "acil durum ekipman kontrollerinden
// uygunsuzluğa aktarma yapalım". Bir ekipmanın SON kontrolündeki "Uygun
// Değil" maddeleri (kontrol soruları + dolap malzemeleri) ve serbest
// "Bulgular" metni aktarılabilir bulgu olarak listelenir. Aktarılan her
// bulgu ekipman kaydında uygAktarimlari[anahtar] = {uygId, uygNo, kontrol,
// tarih} olarak işaretlenir. Aynı bulgu, bağlı uygunsuzluk hâlâ açıkken ya
// da aynı kontrol tarihinde tekrar aktarılmaz; uygunsuzluk kapatıldıktan
// sonraki bir kontrolde madde yine "Uygun Değil" çıkarsa tekrar aktarılabilir.
// anahtar: "s:<soruId>" | "m:<malzemeId>" | "g" (serbest bulgular metni).
function _ekUygKaydi(uygId) {
  if (!uygId || typeof uygunsuzlukTumunuGetir !== 'function') return null;
  return uygunsuzlukTumunuGetir().find(k => k.id === uygId) || null;
}

function _ekBulguAktarimi(e, anahtar) {
  const a = (e.uygAktarimlari || {})[anahtar];
  if (!a || !a.uygId) return null;
  const uyg = _ekUygKaydi(a.uygId);
  if (!uyg) return null; // uygunsuzluk silinmiş → tekrar aktarılabilir
  const kapali = uyg.durum === 'Kapalı' || uyg.durum === 'İptal';
  if (kapali && (a.kontrol || '') !== (e.sonKontrol || '')) return null;
  return Object.assign({}, a, { uygNo: uyg.aksiyonNo || a.uygNo || '', durum: uyg.durum });
}

function _ekEtiket(e) {
  return [e.ekipmanNo, e.tur].filter(Boolean).join(' ') || e.ad || 'Ekipman';
}

function ekipmanUygunsuzBulgulari(e) {
  if (!e) return [];
  const etiket = _ekEtiket(e);
  const yer = [e.bolum, e.lokasyon].filter(Boolean).join(' — ');
  const liste = [];
  ekipmanSorulariGetir(e).forEach(s => {
    if ((e.kontrolCevaplari || {})[s.id] !== 'Uygun Değil') return;
    liste.push({ anahtar: 's:' + s.id, kriter: s.soru,
      tespit: `${etiket}${yer ? ' (' + yer + ')' : ''}: "${s.soru}" şartı sağlanmıyor.` });
  });
  (e.malzemeListesi || []).forEach(m => {
    if ((e.malzemeKontrolleri || {})[m.id] !== 'Uygun Değil') return;
    liste.push({ anahtar: 'm:' + m.id, kriter: `Dolapta ${m.adet > 1 ? m.adet + ' adet ' : ''}${m.ad} bulunmalı ve kullanılabilir durumda olmalı.`,
      tespit: `${etiket}${yer ? ' (' + yer + ')' : ''}: dolaptaki "${m.ad}" eksik / uygun değil.` });
  });
  const bulgu = (e.bulgular || '').trim();
  if (bulgu && !/^(uygun|-|yok|uygunsuzluk yok)\.?$/i.test(bulgu)) {
    liste.push({ anahtar: 'g', kriter: '', tespit: `${etiket}${yer ? ' (' + yer + ')' : ''}: ${bulgu}` });
  }
  return liste.map(b => Object.assign(b, { aktarim: _ekBulguAktarimi(e, b.anahtar) }));
}

function ekipmanBekleyenBulguSayisi(e) {
  return ekipmanUygunsuzBulgulari(e).filter(b => !b.aktarim).length;
}

// secimler: [{anahtar, tespit}] — tekKayit true ise hepsi TEK uygunsuzlukta
// birleştirilir. ek: {sorumlu, termin, riskSeviyesi}.
function ekipmanBulgulariniUygunsuzlugaAktar(ekipmanId, secimler, ek) {
  if (typeof uygunsuzlukEkle !== 'function') return { basarili: false, hata: 'Uygunsuzluk modülü yüklenemedi.' };
  const e = ekipmanIdIleGetirRepo(ekipmanId);
  if (!e) return { basarili: false, hata: 'Ekipman bulunamadı.' };
  const bulgular = ekipmanUygunsuzBulgulari(e);
  const secilen = (secimler || []).map(s => {
    const b = bulgular.find(x => x.anahtar === s.anahtar);
    return b && !b.aktarim ? Object.assign({}, b, { tespit: (s.tespit || '').trim() || b.tespit }) : null;
  }).filter(Boolean);
  if (!secilen.length) return { basarili: false, hata: 'Aktarılacak bulgu yok.' };

  const ekBilgi = ek || {};
  const fotolar = [e.fotoUrl, e.fotoUrl2, e.fotoUrl3].filter(Boolean);
  const ortakAciklama = [
    `Acil durum ekipman kontrolü tespiti${e.sonKontrol ? ' (' + e.sonKontrol.split('-').reverse().join('.') + ')' : ''}.`,
    `Ekipman: ${_ekEtiket(e)}${e.ad && e.ad !== e.tur ? ' — ' + e.ad : ''}`,
    [e.bolum, e.lokasyon].filter(Boolean).length ? `Yer: ${[e.bolum, e.lokasyon].filter(Boolean).join(' — ')}` : '',
    e.kontrolEden ? `Kontrol eden: ${e.kontrolEden}` : ''
  ].filter(Boolean);
  const gruplar = ekBilgi.tekKayit ? [secilen] : secilen.map(b => [b]);
  const olusan = [];
  const hatalar = [];
  gruplar.forEach(grup => {
    const kriterler = grup.map(b => b.kriter).filter(Boolean);
    const sonuc = uygunsuzlukEkle({
      baslik: grup.length === 1 ? grup[0].tespit : `${_ekEtiket(e)}: ${grup.length} kontrol maddesi uygun değil`,
      aciklama: ortakAciklama.concat(
        grup.length > 1 ? ['Tespitler:'].concat(grup.map((b, i) => `${i + 1}. ${b.tespit}`)) : [],
        kriterler.length ? [`Olması gereken: ${kriterler.join(' / ')}`] : []
      ).join('\n'),
      bolum: e.bolum || '',
      lokasyon: e.lokasyon || '',
      kaynakTuru: 'Saha Denetimi',
      riskSeviyesi: ekBilgi.riskSeviyesi || (typeof UYG_VARSAYILAN_RISK !== 'undefined' ? UYG_VARSAYILAN_RISK : ''),
      sorumlu: ekBilgi.sorumlu || e.sorumlu || '',
      atayan: e.kontrolEden || '',
      bildirimTarihi: e.sonKontrol || bugunIso(),
      termin: ekBilgi.termin || '',
      onayGerekliMi: true,
      fotoOncesi: fotolar[0] || '', fotoOncesi2: fotolar[1] || '', fotoOncesi3: fotolar[2] || ''
    });
    if (!sonuc.basarili) { hatalar.push(Object.values(sonuc.hatalar || {}).join(' ') || 'Kaydedilemedi.'); return; }
    olusan.push({ kayit: sonuc.kayit, anahtarlar: grup.map(b => b.anahtar) });
  });
  if (olusan.length) {
    const guncel = ekipmanIdIleGetirRepo(ekipmanId) || e;
    const aktarimlar = Object.assign({}, guncel.uygAktarimlari || {});
    const simdi = new Date().toISOString();
    olusan.forEach(o => o.anahtarlar.forEach(a => {
      aktarimlar[a] = { uygId: o.kayit.id, uygNo: o.kayit.aksiyonNo || '', kontrol: e.sonKontrol || '', tarih: simdi };
    }));
    ekipmanGuncelleRepo(ekipmanId, { uygAktarimlari: aktarimlar });
  }
  return { basarili: olusan.length > 0, kayitlar: olusan.map(o => o.kayit), hatalar, hata: hatalar[0] || '' };
}