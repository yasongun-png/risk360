// İş kazası istatistikleri ve grafikleri — İSG Kurulu raporu (modules/kurul)
// ile Olay/Kaza modülünün Özet sekmesi AYNI hesabı ve AYNI grafikleri kullanır
// (kullanıcı isteği: "bu grafikleri ve istatistikleri olay araştırma modülüne
// de koy"). Eskiden kurul/service.js (toplantiDetayliKazaIstatistikleri) ve
// kurul/cikti.js (grafik çizimleri) içindeydi.

// ==================== BÖLÜM STANDARDI ====================
// Kullanıcı isteği: kurul raporundaki "Bölüm / Birim Dağılımı" tablosunda aynı
// bölüm farklı yazımlarla ayrı satırlara bölünüyordu ("Sülfürik asit tesisi",
// "Sülfürik asit", "Can/an tesisi" ~ "Canan"). Standart bölüm listesi Olay/Kaza
// ayarlarında (olay_kaza_ayarlari.bolumler) tutulur ve "Bölümleri
// Standartlaştır" penceresinden düzenlenir. Firma Yönetimi > Bölümler
// (müdürlükler) KULLANILMAZ — kullanıcı: "müdürlükler bölümlerle aynı şey
// değil, mesela sülfürik asitin müdürlüğü yok". Karşılaştırmada büyük/küçük
// harf, noktalama ve "tesisi / bölümü / birimi" gibi ekler fark etmez.
const _KAZA_BOLUM_EKLERI = new Set(['tesisi', 'tesis', 'bölümü', 'bölüm', 'birimi', 'birim', 'ünitesi', 'ünite', 'müdürlüğü', 'müdürlük']);

function kazaBolumAnahtari(ad) {
  const kelimeler = String(ad || '').toLocaleLowerCase('tr-TR').replace(/[^\p{L}\p{N}]+/gu, ' ').split(' ').filter(Boolean);
  const anlamli = kelimeler.filter(k => !_KAZA_BOLUM_EKLERI.has(k));
  return (anlamli.length ? anlamli : kelimeler).join('');
}

// Yer → bağlı olduğu bölüm (Olay/Kaza > Bölümleri Standartlaştır > 3). Örn.
// "Mekanik Bakım Atölyesi" → "Bakım ve Onarım": orada kaza geçiren Bakım ve
// Onarım çalışanı "Kendi çalışanı" sayılır.
function kazaBolumBaglantilari() {
  const ayarlar = oku(tenantAnahtar('olay_kaza_ayarlari'), {});
  return ayarlar.bolumBaglantilari && typeof ayarlar.bolumBaglantilari === 'object' ? ayarlar.bolumBaglantilari : {};
}

function kazaStandartBolumleri() {
  const ayarlar = oku(tenantAnahtar('olay_kaza_ayarlari'), {});
  return Array.isArray(ayarlar.bolumler) ? ayarlar.bolumler : [];
}

// Standartlaştırma aracı için öneri: birebir eşleşme yoksa, yazımın adında
// geçtiği tek bir standart bölüm varsa onu önerir ("Canan" → "Canan Üretim
// Tesisi"); birden fazla aday varsa öneri yapmaz. Ters yön ("Servis & liman"
// içinde "Liman") önerilmez — yanlış eşleşme riski yüksek.
function kazaBolumOnerisi(ad, standartListe) {
  const liste = standartListe || kazaStandartBolumleri();
  const anahtar = kazaBolumAnahtari(ad);
  if (!anahtar) return '';
  const birebir = liste.find(s => kazaBolumAnahtari(s) === anahtar);
  if (birebir) return birebir;
  if (anahtar.length < 4) return '';
  const adaylar = liste.filter(s => kazaBolumAnahtari(s).includes(anahtar));
  return adaylar.length === 1 ? adaylar[0] : '';
}

// Yazımı standart listedeki karşılığına çevirir; karşılığı yoksa olduğu gibi döner.
function kazaBolumStandartla(ad, standartListe) {
  const liste = standartListe || kazaStandartBolumleri();
  const anahtar = kazaBolumAnahtari(ad);
  if (!anahtar) return String(ad || '').trim();
  return liste.find(s => kazaBolumAnahtari(s) === anahtar) || String(ad || '').trim();
}

// Standart liste henüz yokken başlangıç önerisi: kayıtlardaki yazımlar
// kazaBolumAnahtari'na göre birleştirilir, her grup için en sık yazım (baş
// harfi büyük) alınır — "Sülfürik asit tesisi" / "Sülfürik asit" tek satır olur.
function kazaBolumOneriListesi(yazimlar) {
  const gruplar = new Map();
  yazimlar.forEach(y => {
    const ad = String(y || '').trim();
    const anahtar = kazaBolumAnahtari(ad);
    if (!anahtar) return;
    const g = gruplar.get(anahtar) || new Map();
    g.set(ad, (g.get(ad) || 0) + 1);
    gruplar.set(anahtar, g);
  });
  return Array.from(gruplar.values())
    .map(g => { const ad = Array.from(g.entries()).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0][0]; return ad.charAt(0).toLocaleUpperCase('tr-TR') + ad.slice(1); })
    .sort((a, b) => a.localeCompare(b, 'tr'));
}

// Kullanıcı isteği: raporlarda İngilizce ifade (LTI, DART) görünmesin — olay tipinin Türkçe gösterimi.
// Kullanıcı bildirdi (2026-12-10): "knee İngilizce olmuş, Türkçe olsun" — bazı
// kayıtlarda yaralanan uzuv vücut haritası kodu olarak gelmiş ("front|right|knee").
// Bu biçim Türkçe'ye çevrilir: "Diz (sağ, ön)". Normal Türkçe metin aynen döner.
const _UZUV_SOZLUK = {
  head: 'Baş', skull: 'Kafa', face: 'Yüz', forehead: 'Alın', eye: 'Göz', eyes: 'Göz', ear: 'Kulak', nose: 'Burun', mouth: 'Ağız', lip: 'Dudak', teeth: 'Diş', tooth: 'Diş', jaw: 'Çene', chin: 'Çene', cheek: 'Elmacık bölgesi',
  neck: 'Boyun', throat: 'Boğaz', shoulder: 'Omuz', arm: 'Kol', upperarm: 'Üst kol', 'upper_arm': 'Üst kol', elbow: 'Dirsek', forearm: 'Ön kol', wrist: 'El bileği', hand: 'El', palm: 'Avuç içi',
  finger: 'Parmak', fingers: 'Parmaklar', thumb: 'Başparmak', chest: 'Göğüs', breast: 'Göğüs', abdomen: 'Karın', stomach: 'Karın', back: 'Sırt', upperback: 'Sırt', lowerback: 'Bel', 'lower_back': 'Bel', waist: 'Bel', spine: 'Omurga',
  hip: 'Kalça', pelvis: 'Leğen kemiği', groin: 'Kasık', buttock: 'Kalça', thigh: 'Uyluk', leg: 'Bacak', upperleg: 'Üst bacak', lowerleg: 'Alt bacak', knee: 'Diz', shin: 'Kaval kemiği', calf: 'Baldır',
  ankle: 'Ayak bileği', foot: 'Ayak', feet: 'Ayak', heel: 'Topuk', toe: 'Ayak parmağı', toes: 'Ayak parmakları', skin: 'Cilt', lung: 'Akciğer', lungs: 'Akciğer', body: 'Vücut', whole: 'Tüm vücut'
};
const _UZUV_YON = { right: 'sağ', left: 'sol', front: 'ön', back: 'arka', rear: 'arka', anterior: 'ön', posterior: 'arka', both: 'her iki' };
function kazaUzuvTurkce(deger) {
  const s = String(deger || '').trim();
  if (!s || !/[|]|^[a-z_ ]+$/i.test(s) || /[çğıöşüÇĞİÖŞÜ]/.test(s)) return s;
  const parcalar = s.split(/[|,;/]+/).map(p => p.trim().toLowerCase().replace(/\s+/g, '')).filter(Boolean);
  if (!parcalar.length) return s;
  // Son parça uzuv, öncekiler yön; "back" tek başına/sonda ise uzuv (sırt), başta ise yön (arka).
  const uzuvKod = parcalar[parcalar.length - 1];
  const uzuv = _UZUV_SOZLUK[uzuvKod];
  if (!uzuv) return s;
  const yonler = parcalar.slice(0, -1).map(p => _UZUV_YON[p] || _UZUV_SOZLUK[p] || p);
  const sirali = yonler.filter(y => y === 'sağ' || y === 'sol' || y === 'her iki').concat(yonler.filter(y => !(y === 'sağ' || y === 'sol' || y === 'her iki')));
  return sirali.length ? `${uzuv} (${sirali.join(', ')})` : uzuv;
}

// Kullanıcı isteği (2026-12-10): "tıbbi tedavi yazıyor veya ilk yardım ama iş
// kazası ise mutlaka iş kazası yazmalı" — yaralanmalı tiplerin hepsi (Olay/Kaza
// modülündeki "İş Kazası" grubu) "İş Kazası — <alt tür>" olarak gösterilir.
function kazaTipiGorunen(tip) {
  const t = String(tip || '');
  if (t === 'Kayıp Gün (LTI)') return 'İş Kazası — Kayıp Günlü';
  if (t === 'Kısıtlı İş / Transfer (DART)') return 'İş Kazası — Kısıtlı İş / Görev Değişikliği';
  if (t === 'Tıbbi Tedavi') return 'İş Kazası — Tıbbi Tedavi';
  if (t === 'İlk Yardım') return 'İş Kazası — İlk Yardım';
  if (t === 'Ölüm') return 'İş Kazası';
  return t || '-';
}

// Kayıp günlü kaza: olay tipi "Kayıp Gün (LTI)" YA DA kayıp günü > 0 olan kaza
// (ölüm ayrı sayılır). Kullanıcı bildirdi (2026-12-01): kayıp gün girilip Tıbbi
// Tedavi vb. tipte kaydedilen kazalar sayılmıyordu.
function kazaKayipGunluMu(k) {
  if (!k || k.olayTipi === 'Ölüm') return false;
  return k.olayTipi === 'Kayıp Gün (LTI)' || Number(k.kayipGun) > 0;
}

// ==================== HESAP ====================
// Kullanıcı isteği: yıllık/aylık iş kazası istatistikleri — kaza türleri, iş günü
// kaybı ve önceki yıllarla kıyaslama. Karşılaştırma ADİL olsun diye geçmiş yıllar
// da aynı aya kadar (Ocak–sonAy) alınır; bu yılda ayrıca sinirTarih'e (ör.
// toplantı tarihi) kadarki kayıtlar sayılır. Oranlar (sıklık hızı/ağırlık oranı)
// aynı formül; önceki yılın aylık çalışma saati girilmemişse tahmin edilir.
function kazaIstatistikleriHesapla(yil, sonAy, sinirTarih) {
  if (!yil) return null;
  const AY_ADLARI = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  // Kullanıcı (2026-12-10): "iş kazaları 13 adet aslında olay kaza modülünde, burada niye 12" —
  // İlk Yardım da iş kazasıdır; Olay/Kaza modülündeki İş Kazaları sekmesiyle aynı küme.
  const KAZA_TIPLERI = ['Kayıp Gün (LTI)', 'Kısıtlı İş / Transfer (DART)', 'Tıbbi Tedavi', 'İlk Yardım', 'Ölüm'];
  const tumKayitlar = oku(tenantAnahtar('olay_kaza_kayitlari'), []);
  const ayarlar = oku(tenantAnahtar('olay_kaza_ayarlari'), {});

  const ayNo = k => Number(String(k.kazaTarihi || '').slice(5, 7));
  // Kullanıcı isteği: ramak kala sayıları şimdilik istatistiklerde yer almasın.
  const donemKayitlari = y => tumKayitlar.filter(k =>
    k.olayTipi !== 'Ramak Kala' &&
    String(k.kazaTarihi || '').slice(0, 4) === String(y) && ayNo(k) >= 1 && ayNo(k) <= sonAy &&
    (y !== yil || !sinirTarih || k.kazaTarihi <= sinirTarih));

  const kayitliSaat = y => {
    const aylikSaat = ayarlar.aylikCalismaSaatleri && ayarlar.aylikCalismaSaatleri[y];
    return aylikSaat
      ? Object.keys(aylikSaat).filter(a => Number(a) <= sonAy).reduce((t, a) => t + (Number((aylikSaat[a] && aylikSaat[a].saat) || 0)), 0)
      : (y === yil ? Number(ayarlar.yillikCalismaSaati || 0) : 0);
  };

  const yilOzeti = y => {
    const kayitlar = donemKayitlari(y);
    const sayac = tip => kayitlar.filter(k => k.olayTipi === tip).length;
    const kazalar = kayitlar.filter(k => KAZA_TIPLERI.includes(k.olayTipi));
    // Kullanıcı bildirdi (2026-12-01): "2026 yılında daha fazla iş günü kayıplı
    // kaza var" — bkz. kazaKayipGunluMu (Toplam İş Günü Kaybı ile çelişiyordu).
    const lti = kazalar.filter(kazaKayipGunluMu).length;
    const toplamKayipGun = kayitlar.reduce((t, k) => t + (Number(k.kayipGun) || 0), 0);
    let saat = kayitliSaat(y);
    // Kullanıcı isteği: önceki yılın çalışma saati girilmemişse tahmin et — bu yılın aynı
    // dönem saatinin 1/3 fazlası (x 4/3). Gerçek saat girilirse o kullanılır.
    let saatTahmini = false;
    if (!saat && y !== yil) {
      const buSaat = kayitliSaat(yil);
      if (buSaat) { saat = buSaat * 4 / 3; saatTahmini = true; }
    }
    const kayipGunluKaza = kazalar.filter(k => Number(k.kayipGun) > 0).length;
    return {
      yil: y, kayitlar,
      toplamOlay: kayitlar.length,
      kazaSayisi: kazalar.length,
      ilkYardim: sayac('İlk Yardım'),
      tehlikeBildirimi: sayac('Tehlike Bildirimi'),
      maddiHasar: sayac('Maddi Hasar'),
      lti, dart: sayac('Kısıtlı İş / Transfer (DART)'), tibbi: sayac('Tıbbi Tedavi'),
      toplamKayipGun,
      ortKayipGun: kayipGunluKaza ? toplamKayipGun / kayipGunluKaza : null,
      calismaSaati: saat, saatTahmini,
      siklikHizi: saat ? (lti * 1000000) / saat : null,
      agirlikOrani: saat ? (toplamKayipGun * 1000000) / saat : null
    };
  };

  const yillar = [yil - 2, yil - 1, yil].map(yilOzeti);
  // Kullanıcı isteği: basit 5 yıllık iş kazası karşılaştırması (aynı dönem: Ocak–sonAy).
  const besYil = [yil - 4, yil - 3, yil - 2, yil - 1, yil].map(y => y >= yil - 2 ? yillar[y - (yil - 2)] : yilOzeti(y));
  const bu = yillar[2], onceki = yillar[1];

  const aylik = (ozet, filtre) => AY_ADLARI.slice(0, sonAy).map((ad, i) => ozet.kayitlar.filter(k => ayNo(k) === i + 1 && filtre(k)).length);
  const kazaMi = k => KAZA_TIPLERI.includes(k.olayTipi);
  const aylar = AY_ADLARI.slice(0, sonAy);

  const dagilim = (anahtarFn, kayitlar, enFazla) => {
    const harita = new Map();
    kayitlar.forEach(k => {
      const a = String(anahtarFn(k) || '').trim();
      if (!a) return;
      const gorunen = a.charAt(0).toLocaleUpperCase('tr-TR') + a.slice(1).toLocaleLowerCase('tr-TR');
      harita.set(gorunen, (harita.get(gorunen) || 0) + 1);
    });
    return Array.from(harita.entries()).sort((a, b) => b[1] - a[1]).slice(0, enFazla || 8).map(([etiket, sayi]) => ({ etiket, sayi }));
  };

  // Bölümler yazım farkı gözetmeden (kazaBolumAnahtari) gruplanır; etiket standart
  // listedeki ad, listede yoksa en sık kullanılan yazım. Kazanın olduğu bölüm
  // girilmişse o, yoksa (eski kayıtlar) çalıştığı bölüm sayılır.
  const standartBolumler = kazaStandartBolumleri();
  const bolumAdi = k => kazaBolumStandartla(k.kazaBolumu || k.bolum || k.kazaYeri, standartBolumler);
  const bolumDagilimi = (kayitlar, enFazla) => {
    const gruplar = new Map();
    kayitlar.forEach(k => {
      const ad = bolumAdi(k);
      const anahtar = kazaBolumAnahtari(ad);
      if (!anahtar) return;
      const g = gruplar.get(anahtar) || { sayi: 0, yazimlar: new Map() };
      g.sayi++;
      g.yazimlar.set(ad, (g.yazimlar.get(ad) || 0) + 1);
      gruplar.set(anahtar, g);
    });
    return Array.from(gruplar.values()).map(g => {
      const yazim = Array.from(g.yazimlar.entries()).sort((a, b) => b[1] - a[1])[0][0];
      const etiket = standartBolumler.includes(yazim) ? yazim : yazim.charAt(0).toLocaleUpperCase('tr-TR') + yazim.slice(1);
      return { etiket, sayi: g.sayi };
    }).sort((a, b) => b.sayi - a.sayi).slice(0, enFazla || 8);
  };

  // Kullanıcı isteği (2026-12-10): "kaza yapılan bölüm dışında hangi bölümün
  // çalışanı o önemli". Her bölüm için iki sayı: kazanın o bölümde olduğu
  // (kazaBolumu, yoksa bolum/kazaYeri — bolumAdi ile aynı) ve kazalının o bölümün
  // çalışanı olduğu (bolum = Çalıştığı Bölüm). Ayrıca başka bölümde kaza geçiren
  // çalışanlar "Çalıştığı → Kazanın olduğu" çiftleri olarak döner.
  const bolumKarsilastirmasi = (kayitlar) => {
    const gruplar = new Map();
    const ekle = (ad, alan) => {
      const anahtar = kazaBolumAnahtari(ad);
      if (!anahtar) return null;
      const g = gruplar.get(anahtar) || { kazaYeri: 0, calisan: 0, yazimlar: new Map() };
      g[alan]++;
      g.yazimlar.set(ad, (g.yazimlar.get(ad) || 0) + 1);
      gruplar.set(anahtar, g);
      return anahtar;
    };
    const ciftler = new Map();
    // Kullanıcı (2026-12-10): "yandaki tablo tutarsız — limandaki kaza iş
    // makinaları çalışanı yaptı mesela" — satır = kazanın olduğu bölüm, yanında
    // o bölümdeki kazalıların kendi bölümleri (yerKazalilari).
    const yerKazalilari = new Map();
    let calisanBelirtilmemis = 0;
    // Yerin bağlı olduğu bölüm (anahtar) — o bölümün çalışanı "kendi çalışanı" sayılır.
    const baglantilar = kazaBolumBaglantilari();
    const ustAnahtar = new Map(Object.keys(baglantilar).map(y => [kazaBolumAnahtari(y), kazaBolumAnahtari(baglantilar[y])]));
    kayitlar.forEach(k => {
      const yer = bolumAdi(k);
      const calisan = kazaBolumStandartla(k.bolum, standartBolumler);
      const a1 = ekle(yer, 'kazaYeri');
      let a2 = ekle(calisan, 'calisan');
      if (!a2) calisanBelirtilmemis++;
      if (a1 && a2 && ustAnahtar.get(a1) === a2) a2 = a1;
      if (a1 && a2 && a1 !== a2) ciftler.set(a2 + '|' + a1, (ciftler.get(a2 + '|' + a1) || 0) + 1);
      if (a1) {
        const m = yerKazalilari.get(a1) || new Map();
        const anahtar = a2 || '';
        m.set(anahtar, (m.get(anahtar) || 0) + 1);
        yerKazalilari.set(a1, m);
      }
    });
    const etiket = anahtar => {
      const g = gruplar.get(anahtar);
      const yazim = Array.from(g.yazimlar.entries()).sort((a, b) => b[1] - a[1])[0][0];
      return standartBolumler.includes(yazim) ? yazim : yazim.charAt(0).toLocaleUpperCase('tr-TR') + yazim.slice(1);
    };
    const satirlar = Array.from(gruplar.keys()).map(a => ({ etiket: etiket(a), kazaYeri: gruplar.get(a).kazaYeri, calisan: gruplar.get(a).calisan }))
      .sort((a, b) => (b.kazaYeri + b.calisan) - (a.kazaYeri + a.calisan) || b.kazaYeri - a.kazaYeri || a.etiket.localeCompare(b.etiket, 'tr'));
    const baskaBolumde = Array.from(ciftler.entries()).map(([c, sayi]) => {
      const [cal, yer] = c.split('|');
      return { calisanBolum: etiket(cal), kazaBolum: etiket(yer), sayi };
    }).sort((a, b) => b.sayi - a.sayi);
    const yerler = Array.from(yerKazalilari.entries()).map(([a1, m]) => {
      const kazalilar = Array.from(m.entries())
        .map(([a2, sayi]) => ({ etiket: !a2 ? 'Bölümü girilmemiş' : a2 === a1 ? 'Kendi çalışanı' : etiket(a2) + ' çalışanı', sayi, kendi: a2 === a1, bos: !a2 }))
        .sort((x, y) => (y.kendi - x.kendi) || (x.bos - y.bos) || y.sayi - x.sayi);
      const sayi = kazalilar.reduce((t, x) => t + x.sayi, 0);
      return { etiket: etiket(a1), sayi, kazalilar, kazalilarMetni: kazalilar.map(x => kazalilar.length > 1 ? `${x.etiket} (${x.sayi})` : x.etiket).join(', ') };
    }).sort((x, y) => y.sayi - x.sayi || x.etiket.localeCompare(y.etiket, 'tr'));
    return { satirlar, yerler, baskaBolumde, calisanBelirtilmemis };
  };

  // Kullanıcı isteği: tüm kazaların açıklaması da olsun — bu yılın (Ocak–sonAy) TÜM iş kazaları,
  // tarih sırasıyla, oluş şekli açıklamasıyla.
  const kazalarTumu = bu.kayitlar
    .filter(k => KAZA_TIPLERI.includes(k.olayTipi))
    .slice()
    .sort((a, b) => String(a.kazaTarihi).localeCompare(String(b.kazaTarihi)))
    .map(k => ({
      tarih: k.kazaTarihi || '',
      tur: kazaTipiGorunen(k.olayTipi),
      yer: [(k.kazaBolumu || k.bolum) ? kazaBolumStandartla(k.kazaBolumu || k.bolum, standartBolumler) : '', k.kazaYeri].filter((v, i, a) => v && a.indexOf(v) === i).join(' / '),
      kayipGun: Number(k.kayipGun) || 0,
      aciklama: String((typeof olayAciklamaOnEkiTemizle === 'function' ? olayAciklamaOnEkiTemizle(k.aciklama) : k.aciklama) || k.olayOzeti || '').trim(),
      // Kurul PPTX'inde tek kaza tablosu + konuşmacı notları için (kazalı, yaralanma, kök neden, önlem).
      id: k.id || '',
      kayitNo: k.kayitNo || '',
      saat: k.kazaSaati || '',
      adSoyad: k.adSoyad || '',
      gorev: k.gorev || '',
      bolum: k.bolum || k.kazaBolumu || '',
      yaralanma: k.yaralanmaTuru || '',
      uzuv: kazaUzuvTurkce(k.yaralananUzuv) || '',
      kokNeden: k.analizNeden || '',
      onlemler: (k.aksiyonlar || []).map(a => a.duzelticiFaaliyet || a.baslik).filter(Boolean)
    }));

  // Kullanıcı isteği (2026-12-10): "benzer bir grafik daha yapıp geçmiş yıllarla
  // karşılaştır aylık bazda" — son 3 yılın her ayı için iş kazası sayısı ve iş
  // günü kaybı. Geçmiş yıllar 12 ayın tamamı; bu yıl sinirTarih'e kadar (sonraki
  // aylar null = henüz gelmedi).
  const aylikKarsilastirma = [yil - 2, yil - 1, yil].map(y => {
    const kazalarY = tumKayitlar.filter(k => KAZA_TIPLERI.includes(k.olayTipi) &&
      String(k.kazaTarihi || '').slice(0, 4) === String(y) && (y !== yil || !sinirTarih || k.kazaTarihi <= sinirTarih));
    const ayLimit = y === yil ? sonAy : 12;
    const ay = (i, fn) => (i + 1 > ayLimit ? null : fn(kazalarY.filter(k => ayNo(k) === i + 1)));
    return {
      yil: y,
      kaza: AY_ADLARI.map((_, i) => ay(i, l => l.length)),
      kayipGun: AY_ADLARI.map((_, i) => ay(i, l => l.reduce((t, k) => t + (Number(k.kayipGun) || 0), 0)))
    };
  });

  // Son kazadan bu yana geçen gün: sinirTarih'e kadarki en son iş kazası (tüm yıllar).
  let sonKazaTarihi = '';
  tumKayitlar.filter(k => KAZA_TIPLERI.includes(k.olayTipi) && k.kazaTarihi && (!sinirTarih || k.kazaTarihi <= sinirTarih))
    .forEach(k => { if (k.kazaTarihi > sonKazaTarihi) sonKazaTarihi = k.kazaTarihi; });
  const referans = sinirTarih ? new Date(sinirTarih + 'T00:00:00') : new Date();
  const kazasizGun = sonKazaTarihi ? Math.max(0, Math.round((referans - new Date(sonKazaTarihi + 'T00:00:00')) / 86400000)) : null;

  // Kullanıcı isteği (2026-12-11): "iş kazaları ısı haritası — bölüm bazında,
  // 2026 yılı kazaları için". Satır = kazanın olduğu bölüm (Bölüm Dağılımı ile
  // aynı gruplama), sütun = ay; hücre = iş kazası sayısı (+ iş günü kaybı).
  const isiHaritasi = (() => {
    const gruplar = new Map();
    bu.kayitlar.filter(kazaMi).forEach(k => {
      const ad = bolumAdi(k);
      const anahtar = kazaBolumAnahtari(ad) || '—';
      const g = gruplar.get(anahtar) || { yazimlar: new Map(), aylar: Array(sonAy).fill(0), gunler: Array(sonAy).fill(0), toplam: 0, kayipGun: 0 };
      const a = ayNo(k) - 1;
      if (a >= 0 && a < sonAy) { g.aylar[a]++; g.gunler[a] += Number(k.kayipGun) || 0; }
      g.toplam++; g.kayipGun += Number(k.kayipGun) || 0;
      if (ad) g.yazimlar.set(ad, (g.yazimlar.get(ad) || 0) + 1);
      gruplar.set(anahtar, g);
    });
    const satirlar = Array.from(gruplar.values()).map(g => {
      const yazim = g.yazimlar.size ? Array.from(g.yazimlar.entries()).sort((a, b) => b[1] - a[1])[0][0] : 'Bölüm belirtilmemiş';
      const etiket = standartBolumler.includes(yazim) ? yazim : yazim.charAt(0).toLocaleUpperCase('tr-TR') + yazim.slice(1);
      return { etiket, aylar: g.aylar, gunler: g.gunler, toplam: g.toplam, kayipGun: g.kayipGun };
    }).sort((a, b) => b.toplam - a.toplam || b.kayipGun - a.kayipGun || a.etiket.localeCompare(b.etiket, 'tr'));
    const ayToplam = Array(sonAy).fill(0).map((_, i) => satirlar.reduce((t, s) => t + s.aylar[i], 0));
    return {
      aylar: AY_ADLARI.slice(0, sonAy), satirlar, ayToplam,
      enBuyuk: Math.max(0, ...satirlar.flatMap(s => s.aylar)),
      toplam: satirlar.reduce((t, s) => t + s.toplam, 0)
    };
  })();

  return {
    yil, sonAy, sonAyAdi: AY_ADLARI[sonAy - 1], yillar, besYil, isiHaritasi,
    tahminiSaatYillari: yillar.filter(x => x.saatTahmini).map(x => x.yil),
    aylar, kazalarTumu, aylikKarsilastirma,
    aylikKaza: { bu: aylik(bu, kazaMi), onceki: aylik(onceki, kazaMi) },
    // Kullanıcı isteği: "ölüm" ifadesi hiçbir yerde geçmesin.
    olayTurleri: dagilim(k => (/ölüm/i.test(k.olayTipi || '') ? '' : kazaTipiGorunen(k.olayTipi)), bu.kayitlar, 10),
    // Kullanıcı sorusu (2026-12-01): "diğer olanlar neden diğer, yaralanma türü
    // yazılmamış mı?" — pastada ilk 6'dan sonrası "Diğer"de toplanır; artık tüm
    // türler döner (eskiden 8'den sonrası tamamen düşüyordu) ve türü/uzvu hiç
    // girilmemiş kaza sayısı ayrıca verilir (grafik altında gösterilir).
    // Kullanıcı bildirdi (2026-12-01): "kaza sayısı toplam 11 ama burada sayı daha
    // fazla" — dağılımlar ilk yardım / maddi hasar / tehlike bildirimi kayıtlarını
    // da sayıyordu; artık yalnızca iş kazaları (İş Kazası Sayısı ile aynı küme).
    yaralanmaTurleri: dagilim(k => (/ölüm/i.test(k.yaralanmaTuru || '') ? '' : k.yaralanmaTuru), bu.kayitlar.filter(kazaMi), 100),
    yaralananUzuvlar: dagilim(k => kazaUzuvTurkce(k.yaralananUzuv),bu.kayitlar.filter(kazaMi), 100),
    yaralanmaBelirtilmemis: bu.kayitlar.filter(k => kazaMi(k) && !String(k.yaralanmaTuru || '').trim()).length,
    uzuvBelirtilmemis: bu.kayitlar.filter(k => kazaMi(k) && !String(k.yaralananUzuv || '').trim()).length,
    bolumler: bolumDagilimi(bu.kayitlar.filter(kazaMi), 12),
    bolumKarsilastirma: bolumKarsilastirmasi(bu.kayitlar.filter(kazaMi)),
    sonKazaTarihi, kazasizGun
  };
}

// Kullanıcı isteği (2026-12-10): "bölümleri çalışan sayılarına oranlayarak
// müdürlük bazında değerlendir, çalışan başına kaza gibi bir oran". Kazalı,
// Personel kaydıyla eşleştirilir (personelId → sicil no → ad soyad); bölümü
// personel kaydından, yoksa kazadaki Çalıştığı Bölüm'den alınır. Bölüm →
// müdürlük: (1) Firma Yönetimi müdürlük listesinde birebir, (2) Risk modülünde
// tesisin bağlı olduğu müdürlük, (3) Olay/Kaza'daki "hangi yer hangi bölüme
// bağlı" eşlemesi üzerinden tekrar. Müdürlüğü bulunamayan bölüm kendi adıyla
// ayrı satır olur (mudurlukMu:false). Çalışan = yıl içinde (Ocak–sonAy) en az
// bir gün çalışmış personel.
// Firma Yönetimi müdürlük listesi + Risk modülünde tesislere seçilmiş müdürlükler.
function kazaMudurlukListesi() {
  const firma = typeof aktifFirmaGetir === 'function' ? aktifFirmaGetir() : null;
  const liste = ((firma && firma.bolumler) || []).slice();
  (oku(tenantAnahtar('risk_bolumleri'), []) || []).forEach(b => { if (b && b.mudurluk && !liste.includes(b.mudurluk)) liste.push(b.mudurluk); });
  return liste;
}

// Bölüm adı → müdürlük. Sıra: (0) Olay/Kaza > Bölümleri Standartlaştır >
// "Bölüm → Müdürlük" elle eşleme (kullanıcı: "servis, liman insan kaynaklarına
// dahil olsun", "nitrik asit canan tarafında"), (1) adı zaten müdürlük listesinde,
// (2) Risk modülünde tesisin müdürlüğü, (3) yer→bölüm bağlantısı üzerinden tekrar.
function kazaMudurlukBulucu() {
  const ayarlar = oku(tenantAnahtar('olay_kaza_ayarlari'), {});
  const elle = ayarlar.mudurlukEslesmeleri && typeof ayarlar.mudurlukEslesmeleri === 'object' ? ayarlar.mudurlukEslesmeleri : {};
  // Kullanıcı: "müdürlük olarak yazsan daha iyi" — elle yazılan ad "Müdürlüğü" ile bitmiyorsa eklenir.
  const mudurlukAdi = v => /müdürlü/i.test(String(v).toLocaleLowerCase('tr-TR')) ? v : v + ' Müdürlüğü';
  const elleMap = new Map(Object.keys(elle).filter(b => elle[b]).map(b => [kazaBolumAnahtari(b), mudurlukAdi(String(elle[b]).trim())]));
  const firma = typeof aktifFirmaGetir === 'function' ? aktifFirmaGetir() : null;
  const mudurlukler = new Map(((firma && firma.bolumler) || []).map(m => [kazaBolumAnahtari(m), m]));
  const tesisMudurluk = new Map((oku(tenantAnahtar('risk_bolumleri'), []) || [])
    .filter(b => b && b.ad && b.mudurluk).map(b => [kazaBolumAnahtari(b.ad), b.mudurluk]));
  const bag = kazaBolumBaglantilari();
  const bagMap = new Map(Object.keys(bag).map(y => [kazaBolumAnahtari(y), bag[y]]));
  const bul = (ham, derinlik) => {
    const a = kazaBolumAnahtari(ham);
    if (!a) return '';
    if (elleMap.has(a)) return elleMap.get(a);
    if (mudurlukler.has(a)) return mudurlukler.get(a);
    if (tesisMudurluk.has(a)) return tesisMudurluk.get(a);
    if (bagMap.has(a) && !derinlik) return bul(bagMap.get(a), 1);
    return '';
  };
  return bul;
}

function kazaMudurlukDegerlendirmesi(yil, sonAy, sinirTarih) {
  if (!yil) return null;
  const KAZA = ['Kayıp Gün (LTI)', 'Kısıtlı İş / Transfer (DART)', 'Tıbbi Tedavi', 'İlk Yardım', 'Ölüm'];
  const ayNo = k => Number(String(k.kazaTarihi || '').slice(5, 7));
  const kazalar = oku(tenantAnahtar('olay_kaza_kayitlari'), []).filter(k => KAZA.includes(k.olayTipi) &&
    String(k.kazaTarihi || '').slice(0, 4) === String(yil) && ayNo(k) <= sonAy && (!sinirTarih || k.kazaTarihi <= sinirTarih));
  const personelTumu = oku(tenantAnahtar('personel'), []) || [];
  // Kullanıcı (2026-12-10): "niye fazla çalışan çıkıyor" — yıl içinde ayrılanlar da
  // sayılıyordu. Artık Personel modülündeki aktif sayıyla aynı: rapor tarihinde
  // (toplantı tarihi, yoksa dönem sonu) işte olanlar; çıkış günü aktif sayılmaz.
  const donemSonu = `${yil}-${String(sonAy).padStart(2, '0')}-${String(new Date(yil, sonAy, 0).getDate()).padStart(2, '0')}`;
  const tarih = sinirTarih && sinirTarih < donemSonu ? sinirTarih : donemSonu;
  const calisanlar = personelTumu.filter(p => (!p.iseGirisTarihi || p.iseGirisTarihi <= tarih) && (!p.istenCikisTarihi || p.istenCikisTarihi > tarih));

  const std = kazaStandartBolumleri();
  const mudurlukBul = kazaMudurlukBulucu();
  const grupAdi = ham => {
    const m = mudurlukBul(ham);
    if (m) return { ad: m, mudurlukMu: true };
    const b = kazaBolumStandartla(ham, std);
    return b ? { ad: b.charAt(0).toLocaleUpperCase('tr-TR') + b.slice(1), mudurlukMu: false } : null;
  };

  const kucuk = s => String(s || '').trim().toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ');
  const personelBul = k => personelTumu.find(p => k.personelId && p.id === k.personelId)
    || personelTumu.find(p => k.sicilNo && p.sicilNo && String(p.sicilNo).trim() === String(k.sicilNo).trim())
    || personelTumu.find(p => k.adSoyad && kucuk(p.adSoyad) === kucuk(k.adSoyad));

  const gruplar = new Map();
  const grup = g => {
    const anahtar = kazaBolumAnahtari(g.ad);
    if (!gruplar.has(anahtar)) gruplar.set(anahtar, { etiket: g.ad, mudurlukMu: g.mudurlukMu, calisan: 0, kaza: 0, kayipGun: 0 });
    return gruplar.get(anahtar);
  };
  let personelsiz = 0;
  calisanlar.forEach(p => { const g = grupAdi(p.bolum); if (g) grup(g).calisan++; else personelsiz++; });
  let belirsizKaza = 0;
  kazalar.forEach(k => {
    const p = personelBul(k);
    // Kullanıcı: "bu yılki kazalarda vardiya amiri diye bölüm yok ki" — önce kaza
    // kaydındaki Çalıştığı Bölüm; yalnız boşsa personel kaydındaki bölüm.
    const g = grupAdi(k.bolum || (p && p.bolum));
    if (!g) { belirsizKaza++; return; }
    const s = grup(g);
    s.kaza++;
    s.kayipGun += Number(k.kayipGun) || 0;
  });
  const satirlar = Array.from(gruplar.values())
    .filter(s => s.kaza || s.calisan)
    .map(s => Object.assign(s, { oran: s.calisan ? s.kaza * 100 / s.calisan : null, gunOran: s.calisan ? s.kayipGun * 100 / s.calisan : null }))
    .sort((a, b) => (b.oran == null ? -1 : b.oran) - (a.oran == null ? -1 : a.oran) || b.kaza - a.kaza || b.calisan - a.calisan);
  const toplamCalisan = calisanlar.length;
  return {
    yil, sonAy, satirlar, calisanTarihi: tarih,
    mudurlukVarMi: satirlar.some(s => s.mudurlukMu),
    toplamCalisan, toplamKaza: kazalar.length,
    genelOran: toplamCalisan ? kazalar.length * 100 / toplamCalisan : null,
    // Kullanıcı: "iş günü kaybına göre de yapsak" — 100 çalışan başına iş günü kaybı.
    toplamKayipGun: kazalar.reduce((t, k) => t + (Number(k.kayipGun) || 0), 0),
    genelGunOran: toplamCalisan ? kazalar.reduce((t, k) => t + (Number(k.kayipGun) || 0), 0) * 100 / toplamCalisan : null,
    belirsizKaza, personelsiz
  };
}

// Isı haritası renk ölçeği: 0 = beyaz, az = sarı, orta = turuncu, en çok = koyu kırmızı.
// Hex (# yok) döner; PPTX ve ekran aynı renkleri kullanır.
function kazaIsiRengi(deger, enBuyuk) {
  if (!deger || !enBuyuk) return { zemin: 'FFFFFF', yazi: '94A3B8' };
  const duraklar = [[254, 240, 138], [251, 146, 60], [220, 38, 38], [127, 29, 29]];
  const t = enBuyuk === 1 ? 0.55 : (deger - 1) / (enBuyuk - 1);
  const k = t * (duraklar.length - 1);
  const i = Math.min(duraklar.length - 2, Math.floor(k));
  const f = k - i;
  const rgb = duraklar[i].map((c, j) => Math.round(c + (duraklar[i + 1][j] - c) * f));
  return { zemin: rgb.map(c => c.toString(16).padStart(2, '0')).join('').toUpperCase(), yazi: t > 0.45 ? 'FFFFFF' : '1E293B' };
}

// Pasta grafiklerinde ilk 6 dilim ayrı, kalanı "Diğer"; "Diğer" etiketinde
// içindeki türler yazılır (sığmazsa tür sayısı) — kullanıcı "Diğer neden diğer"
// diye sordu. Word (aşağıda) ve kurul PPTX'i aynı gruplamayı kullanır.
function kazaPastaGrupla(liste, enFazlaDilim) {
  const n = enFazlaDilim || 6;
  const ilk = (liste || []).slice(0, n);
  const kalanlar = (liste || []).slice(n);
  if (!kalanlar.length) return ilk;
  const sayi = kalanlar.reduce((t, k) => t + k.sayi, 0);
  const adlar = kalanlar.map(k => k.sayi > 1 ? `${k.etiket} (${k.sayi})` : k.etiket).join(', ');
  const etiket = adlar.length <= 60 ? `Diğer: ${adlar}` : `Diğer (${kalanlar.length} tür: ${kalanlar.slice(0, 2).map(k => k.etiket).join(', ')}…)`;
  return ilk.concat([{ etiket, sayi }]);
}

// ==================== GRAFİKLER ====================

// Yıllık karşılaştırma grafiği (5 yıl): geçmiş yıllar soluk, güncel yıl vurgulu sütun; değer etiketleri
// sütun üstünde, yıllar arası eğilim çizgisi. Kullanıcı isteği: önceki grafik beğenilmedi, daha sade/okunur.
function _yillikTrendGrafikCiz(baslik, etiketler, degerler, renk, soluk) {
  const G = 1400, Y = 620;
  const tuval = document.createElement('canvas');
  tuval.width = G; tuval.height = Y;
  const c = tuval.getContext('2d');
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, G, Y);
  const sol = 70, sag = 70, ust = 120, alt = 90;
  const cizimG = G - sol - sag, cizimY = Y - ust - alt;
  const enYuksek = Math.max(4, ...degerler);
  const tavan = Math.ceil(enYuksek * 1.2);

  c.fillStyle = '#0f172a'; c.font = 'bold 38px Arial'; c.textAlign = 'left';
  c.fillText(baslik, sol, 62);
  c.fillStyle = '#94a3b8'; c.fillRect(sol, 84, 70, 5);

  // Yatay ince kılavuz çizgileri (değer ekseni etiketsiz: değerler sütunların üstünde)
  c.strokeStyle = '#eef2f7'; c.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    const y = ust + cizimY - (i / 4) * cizimY;
    c.beginPath(); c.moveTo(sol, y); c.lineTo(G - sag, y); c.stroke();
  }

  const kolonG = cizimG / etiketler.length;
  const noktalar = [];
  etiketler.forEach((et, i) => {
    const w = kolonG * 0.5;
    const x = sol + i * kolonG + (kolonG - w) / 2;
    const h = Math.max(4, (degerler[i] / tavan) * cizimY);
    const guncel = i === etiketler.length - 1;
    c.fillStyle = guncel ? renk : soluk;
    c.fillRect(x, ust + cizimY - h, w, h);
    c.textAlign = 'center';
    c.fillStyle = guncel ? renk : '#475569'; c.font = 'bold 40px Arial';
    c.fillText(String(degerler[i]), x + w / 2, ust + cizimY - h - 16);
    c.fillStyle = guncel ? '#0f172a' : '#64748b'; c.font = (guncel ? 'bold ' : '') + '32px Arial';
    c.fillText(et, x + w / 2, ust + cizimY + 52);
    noktalar.push([x + w / 2, ust + cizimY - h]);
  });

  // Eğilim çizgisi
  c.strokeStyle = '#334155'; c.lineWidth = 4; c.setLineDash([12, 10]);
  c.beginPath(); noktalar.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  c.setLineDash([]);
  noktalar.forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 8, 0, Math.PI * 2); c.fillStyle = '#334155'; c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.stroke(); });

  c.strokeStyle = '#94a3b8'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(sol, ust + cizimY); c.lineTo(G - sag, ust + cizimY); c.stroke();

  const dataUrl = tuval.toDataURL('image/png');
  const ikili = atob(dataUrl.split(',')[1]);
  const veri = new Uint8Array(ikili.length);
  for (let i = 0; i < ikili.length; i++) veri[i] = ikili.charCodeAt(i);
  return { dataUrl, veri, genislik: 600, yukseklik: Math.round(600 * Y / G) };
}

// İki dağılım grafiği yan yana tek görselde (Word + Olay/Kaza Özet). Adı eski
// (pasta) kaldı, çağıranlar değişmesin diye. Kullanıcı geri bildirimi
// (2026-12-10): "tek tek bakmak zor, anlaşılmıyor, daha basit olmalı, pasta
// olmayabilir" — artık büyükten küçüğe sıralı yatay çubuk: ad solda, adet
// çubuğun ucunda; renk-gösterge eşlemesi yok. Tuval yüksekliği satır sayısına göre.
function _ikiPastaGrafikCiz(baslikSol, kayitSol, baslikSag, kayitSag) {
  const G = 1400;
  const satirSayisi = Math.max(1, (kayitSol || []).length, (kayitSag || []).length);
  const SATIR = 46;
  const Y = Math.max(300, 120 + satirSayisi * SATIR + 30);
  const tuval = document.createElement('canvas');
  tuval.width = G; tuval.height = Y;
  const c = tuval.getContext('2d');
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, G, Y);
  const ciz = (x0, baslik, liste) => {
    c.textAlign = 'left'; c.fillStyle = '#0f172a'; c.font = 'bold 34px Arial';
    c.fillText(baslik, x0 + 20, 56);
    c.fillStyle = '#94a3b8'; c.fillRect(x0 + 20, 76, 60, 5);
    const kayitlar = (liste || []).slice().sort((a, b) => b.sayi - a.sayi);
    if (!kayitlar.length) { c.fillStyle = '#6b7280'; c.font = '26px Arial'; c.fillText('Kayıt bulunmamaktadır.', x0 + 20, 160); return; }
    const enCok = Math.max(...kayitlar.map(k => k.sayi));
    const etiketG = 290, cubukX = x0 + 20 + etiketG + 14, cubukMaxG = 700 - 20 - etiketG - 14 - 70;
    kayitlar.forEach((k, i) => {
      const y = 110 + i * SATIR;
      c.font = '24px Arial'; c.fillStyle = '#334155'; c.textAlign = 'right';
      let etiket = k.etiket;
      while (c.measureText(etiket).width > etiketG - 20 && etiket.length > 4) etiket = etiket.slice(0, -2);
      if (etiket !== k.etiket) etiket = etiket.trimEnd() + '…';
      c.fillText(etiket, x0 + 20 + etiketG, y + 27);
      const w = Math.max(6, (k.sayi / enCok) * cubukMaxG);
      c.fillStyle = '#1d4ed8'; c.fillRect(cubukX, y + 6, w, SATIR - 14);
      c.textAlign = 'left'; c.fillStyle = '#1d4ed8'; c.font = 'bold 26px Arial';
      c.fillText(String(k.sayi), cubukX + w + 10, y + 29);
    });
    c.textAlign = 'left';
  };
  ciz(0, baslikSol, kayitSol);
  ciz(700, baslikSag, kayitSag);
  c.strokeStyle = '#e2e8f0'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(700, 30); c.lineTo(700, Y - 30); c.stroke();
  const dataUrl = tuval.toDataURL('image/png');
  const ikili = atob(dataUrl.split(',')[1]);
  const veri = new Uint8Array(ikili.length);
  for (let i = 0; i < ikili.length; i++) veri[i] = ikili.charCodeAt(i);
  return { dataUrl, veri, genislik: 600, yukseklik: Math.round(600 * Y / G) };
}
