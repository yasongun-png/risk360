// Olay / Kaza — Olay Araştırma Raporu Word çıktısı (PDF çıktısı kullanıcı
// isteğiyle kaldırıldı). Kullanıcının
// paylaştığı gerçek bir "İş Kazası Araştırma Raporu" örneğinin yapısını izler
// (modül artık iş kazasının yanında ramak kala/yangın/acil durum gibi genel
// olayları da kapsadığı için başlık "Olay Araştırma Raporu" olarak
// genelleştirildi — kullanıcı isteği): üst bilgi (Rapor No/
// Tarihi, Hazırlayan/Onaylayan, Kaza Sınıfı, Soruşturma Süresi), Genel
// Bilgiler, Olay Özeti, Olay Kronolojisi, Tanık İfadeleri, 5N1K Analizi,
// İlgili Mevzuat, Düzeltici/Önleyici Faaliyetler, Sonuç ve Değerlendirme,
// 3 imzalı kapanış. Sade/siyah-beyaz görünüm (uygunsuzluk modülüyle tutarlı)
// — kullanıcı isteği: "rapor siyah beyaz". Doldurulmamış opsiyonel bölümler
// başlıklarıyla birlikte hiç görünmez (kullanıcı isteği: "örn şahit
// eklemediysem o başlık hiç görünmesin") — bölüm numaraları buna göre
// dinamik üretilir, boş bölüm yüzünden numarada boşluk kalmaz.

function _okKacir(v) {
  return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

// Kullanıcı isteği: "tıbbi tedavi yazsa bile iş kazası olduğunda mutlaka
// belirtmesi lazım" — yaralanmalı olay tiplerinde (OLAY_KISI_ZORUNLU_TIPLERI)
// "Kaza Sınıfı" satırı sadece olay tipini (ör. "Tıbbi Tedavi") göstermek
// yerine önüne "İş Kazası —" ekler; kazaSinifi elle doldurulmuşsa ve zaten
// "iş kazası" geçiyorsa tekrar eklenmez.
function _okKazaSinifiMetni(k) {
  const temel = k.kazaSinifi || k.olayTipi;
  const isKazasiMi = OLAY_KISI_ZORUNLU_TIPLERI.includes(k.olayTipi);
  if (!isKazasiMi || /iş kazası/i.test(temel)) return temel;
  return 'İş Kazası — ' + temel;
}

// Kullanıcı isteği: "raporlamayı tüm konuları kapsayacak şekilde yapalım;
// tehlike bildiriminde bir kişi tehlikeyi görmüştür ama olay yoktur" — rapor
// başlığı, alan adları, bölüm başlıkları ve imza alanları olay türüne göre
// değişir. İş kazası raporu eskisi gibi kalır; ramak kala "olmadan atlatılan
// olay", tehlike bildirimi "olay yok, tespit edilen tehlike" diliyle yazılır.
function _okRaporProfili(k) {
  const tip = k.olayTipi;
  if (OLAY_KISI_ZORUNLU_TIPLERI.includes(tip)) {
    return {
      tur: 'is-kazasi', baslik: 'İŞ KAZASI ARAŞTIRMA RAPORU', dosya: 'Is_Kazasi_Raporu',
      sinifEtiket: 'Kaza Sınıfı', sureEtiket: 'Soruşturma Süresi',
      yer: 'Kaza Yeri', tarih: 'Kaza Tarihi / Saati', yerBolum: 'Kazanın Olduğu Bölüm',
      kisi: 'Kazazede', kisiGoster: true, yaralanmaGoster: true,
      ozet: 'Kazanın Oluş Şekli', potansiyel: 'Daha Ağır Olası Sonuç', foto: 'Kaza Yeri Fotoğrafları',
      kronoloji: 'Kaza Kronolojisi', analiz: 'Kök Neden Analizi (5N1K)', faaliyet: 'Düzeltici ve Önleyici Faaliyetler',
      ekip: 'Soruşturma Ekibi Üyesi', not: ''
    };
  }
  if (tip === 'Ramak Kala') {
    return {
      tur: 'ramak-kala', baslik: 'RAMAK KALA OLAY RAPORU', dosya: 'Ramak_Kala_Raporu',
      sinifEtiket: 'Olay Türü', sureEtiket: 'İnceleme Süresi',
      yer: 'Olay Yeri', tarih: 'Olay Tarihi / Saati', yerBolum: 'Olayın Olduğu Bölüm',
      kisi: 'Bildiren / Olayı Yaşayan', kisiGoster: false, yaralanmaGoster: false,
      ozet: 'Olayın Tanımı', potansiyel: 'Gerçekleşseydi Olası Sonuç', foto: 'Olay Yeri Fotoğrafları',
      kronoloji: 'Olay Kronolojisi', analiz: 'Neden Analizi (5N1K)', faaliyet: 'Alınacak Önlemler',
      ekip: 'İnceleme Ekibi Üyesi',
      not: 'Bu olayda yaralanma, meslek hastalığı veya maddi hasar meydana gelmemiştir. Olay, benzer koşullarda bir iş kazasına yol açabileceği için kayıt altına alınmış ve incelenmiştir.'
    };
  }
  if (tip === 'Tehlike Bildirimi') {
    return {
      tur: 'tehlike', baslik: 'TEHLİKE TESPİT VE BİLDİRİM RAPORU', dosya: 'Tehlike_Bildirimi_Raporu',
      sinifEtiket: 'Bildirim Türü', sureEtiket: 'Değerlendirme Süresi',
      yer: 'Tespit Yeri', tarih: 'Tespit Tarihi / Saati', yerBolum: 'Tehlikenin Bulunduğu Bölüm',
      kisi: 'Bildiren', kisiGoster: false, yaralanmaGoster: false,
      ozet: 'Tespit Edilen Tehlike', potansiyel: 'Önlem Alınmazsa Olası Sonuç', foto: 'Tespit Fotoğrafları',
      kronoloji: 'Yapılan İşlemler', analiz: 'Tehlikenin Kaynağı (5N1K)', faaliyet: 'Alınacak Önlemler',
      ekip: 'Değerlendirme Ekibi Üyesi',
      not: 'Bu kayıt bir olay değildir; herhangi bir olay meydana gelmeden çalışan tarafından fark edilip bildirilen bir tehlikedir. Amaç, tehlike bir olaya dönüşmeden gerekli önlemlerin alınmasıdır.'
    };
  }
  return {
    tur: 'diger', baslik: 'OLAY ARAŞTIRMA RAPORU', dosya: 'Olay_Raporu',
    sinifEtiket: 'Olay Türü', sureEtiket: 'İnceleme Süresi',
    yer: 'Olay Yeri', tarih: 'Olay Tarihi / Saati', yerBolum: 'Olayın Olduğu Bölüm',
    kisi: 'İlgili Kişi', kisiGoster: false, yaralanmaGoster: false,
    ozet: 'Olayın Tanımı', potansiyel: 'Olası Sonuç', foto: 'Olay Yeri Fotoğrafları',
    kronoloji: 'Olay Kronolojisi', analiz: 'Neden Analizi (5N1K)', faaliyet: 'Düzeltici ve Önleyici Faaliyetler',
    ekip: 'İnceleme Ekibi Üyesi', not: ''
  };
}

function _okRpRozet(rp) {
  if (rp == null) return '-';
  if (rp < 20) return `Düşük (${rp})`;
  if (rp < 70) return `Orta (${rp})`;
  if (rp < 200) return `Yüksek (${rp})`;
  if (rp < 400) return `Çok Yüksek (${rp})`;
  return `Tolere Edilemez (${rp})`;
}

// İşe giriş tarihinden kaza tarihine (veya bugüne) kadarki kıdemi "X yıl Y ay"
// olarak üretir — gerçek rapor örneğindeki "Görevi/Kıdemi: ... – 3 yıl 4 ay"
// biçimine uyar.
function _okKidemMetni(iseGirisTarihi, referansTarih) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iseGirisTarihi || '')) return '';
  const giris = new Date(iseGirisTarihi);
  const ref = /^\d{4}-\d{2}-\d{2}$/.test(referansTarih || '') ? new Date(referansTarih) : new Date();
  if (ref < giris) return '';
  let ay = (ref.getFullYear() - giris.getFullYear()) * 12 + (ref.getMonth() - giris.getMonth());
  if (ref.getDate() < giris.getDate()) ay--;
  if (ay < 0) return '';
  const yil = Math.floor(ay / 12);
  const kalanAy = ay % 12;
  const parcalar = [];
  if (yil > 0) parcalar.push(`${yil} yıl`);
  parcalar.push(`${kalanAy} ay`);
  return parcalar.join(' ');
}

// ==================== OLAY ARAŞTIRMA RAPORU (WORD) ====================
// Kullanıcı isteği: "rapor pdf'i tamamen kaldır" — bu modülde artık yalnızca
// Word çıktısı üretiliyor (bkz. ui.js: "Rapor PDF" butonu ve kazaRaporuPdfOlustur
// çağrısı da kaldırıldı).
// PDF çıktısıyla aynı içerik/bölüm sırası — kullanıcı isteği: "pdf raporunun
// aynısını word raporunu yap". Kurul modülündeki kart-tablosu deseniyle aynı
// yaklaşım (kenarlıklı/gölgeli tablo hücreleri), modüller arası script
// paylaşımı olmadığı için burada yerel olarak yeniden tanımlandı.

const _okWordKenar = { style: docx.BorderStyle.SINGLE, size: 4, color: '111827' };
const _okWordKenarsiz = { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const _okWordKenarSet = { top: _okWordKenar, bottom: _okWordKenar, left: _okWordKenar, right: _okWordKenar };
const _okWordGolge = { fill: 'E5E7EB', color: 'auto', type: docx.ShadingType.CLEAR };
const _okWordHucre = (children, opts = {}) => new docx.TableCell({
  children: Array.isArray(children) ? children : [children],
  borders: _okWordKenarSet,
  margins: { top: 60, bottom: 60, left: 100, right: 100 },
  ...opts
});

function _okWordEtiketHucresi(etiket, genislik) {
  return _okWordHucre(new docx.Paragraph({ children: [new docx.TextRun({ text: etiket, bold: true, size: 15 })] }), { width: { size: genislik, type: docx.WidthType.PERCENTAGE }, shading: _okWordGolge });
}
function _okWordDegerHucresi(deger, genislik, opts = {}) {
  return _okWordHucre(new docx.Paragraph(String(deger ?? '') || '-'), Object.assign({ width: { size: genislik, type: docx.WidthType.PERCENTAGE } }, opts));
}
function _okWordIkiliSatir(etiket1, deger1, etiket2, deger2) {
  return new docx.TableRow({ children: [
    _okWordEtiketHucresi(etiket1, 18), _okWordDegerHucresi(deger1, 32),
    _okWordEtiketHucresi(etiket2, 18), _okWordDegerHucresi(deger2, 32)
  ]});
}
function _okWordTekliSatir(etiket, deger) {
  return new docx.TableRow({ children: [
    _okWordEtiketHucresi(etiket, 18),
    _okWordDegerHucresi(deger, 82, { columnSpan: 3 })
  ]});
}
function _okWordMetinKutusu(metin) {
  return new docx.Table({
    width: { size: 100, type: docx.WidthType.PERCENTAGE },
    rows: [new docx.TableRow({ children: [_okWordHucre(new docx.Paragraph(String(metin || '') || '-'))] })]
  });
}
function _okWordBaslik(t) {
  return new docx.Paragraph({ text: t, bold: true, spacing: { before: 100, after: 60 } });
}

// PDF'teki _okBolumleriBirlestir ile aynı mantık — boş bölüm başlığıyla
// birlikte hiç görünmez, numaralar dolu bölümlere göre otomatik verilir.
function _okWordBolumleriBirlestir(bolumler) {
  let sira = 0;
  const cocuklar = [];
  bolumler.filter(b => b.doluMu).forEach(b => {
    sira++;
    cocuklar.push(new docx.Paragraph({ text: `${sira}. ${b.baslik}`, heading: docx.HeadingLevel.HEADING_2, spacing: { before: 300, after: 150 } }));
    cocuklar.push(...b.docx);
    cocuklar.push(new docx.Paragraph({ text: '', spacing: { after: 100 } }));
  });
  return cocuklar;
}

// Kullanıcı isteği: "olay ramak kala bildirimine fotoğraf ekledim ancak
// fotoğraf olay araştırma raporunda yok" — olayYeriFotograflari (fotoref:,
// data: ya da eski Storage URL'i) docx ImageRun'ın istediği ham byte +
// en/boy oranını koruyan ölçüye çevrilir. Bkz. modules/acil-durum/
// kontrol-formu-cikti.js _kfFotoVerisiGetir ile aynı desen. Çözülemeyen
// fotoğraf null döner, rapor onsuz üretilmeye devam eder.
async function _okFotoVerisiGetir(url, maksGenislik) {
  if (!url) return null;
  try {
    const cozulmus = await fotoBuyukCoz(url);
    if (!cozulmus) return null;
    const blob = await (await fetch(cozulmus)).blob();
    const olcu = await new Promise((coz, red) => {
      const img = new Image();
      img.onload = () => coz({ genislik: img.naturalWidth, yukseklik: img.naturalHeight });
      img.onerror = red;
      img.src = URL.createObjectURL(blob);
    });
    const oran = olcu.genislik > maksGenislik ? maksGenislik / olcu.genislik : 1;
    return {
      veri: new Uint8Array(await blob.arrayBuffer()),
      genislik: Math.round(olcu.genislik * oran),
      yukseklik: Math.round(olcu.yukseklik * oran)
    };
  } catch (e) {
    console.error('Olay fotoğrafı Word raporuna eklenemedi:', e);
    return null;
  }
}

async function kazaRaporuWordOlustur(id) {
  const k = olayKaydiIdIleGetirRepo(id);
  if (!k) return;

  const firma = aktifFirmaGetir();
  const bugun = gunAyYil(bugunIso());
  const fkRP = fineKinneyPuaniHesapla(k);
  const kidem = _okKidemMetni(k.iseGirisTarihi, k.kazaTarihi);
  const gorevKidem = [k.gorev, kidem].filter(Boolean).join(' – ');
  const magdur = [k.adSoyad, k.magdurYasi != null ? k.magdurYasi + ' yaş' : ''].filter(Boolean).join(', ');

  const kronoloji = Array.isArray(k.kronoloji) ? k.kronoloji.filter(s => s.gelisme) : [];
  const kronolojiDocx = [new docx.Table({
    width: { size: 100, type: docx.WidthType.PERCENTAGE },
    rows: [
      new docx.TableRow({ children: [_okWordEtiketHucresi('Saat', 16), _okWordEtiketHucresi('Gelişme', 84)] }),
      ...kronoloji.map(s => new docx.TableRow({ children: [_okWordDegerHucresi(s.saat, 16), _okWordDegerHucresi(s.gelisme, 84)] }))
    ]
  })];

  const tanikIfadeleri = Array.isArray(k.tanikIfadeleri) ? k.tanikIfadeleri.filter(t => t.adSoyad || t.ifade) : [];
  const tanikDocx = tanikIfadeleri.flatMap((t, i) => [
    new docx.Paragraph({ children: [new docx.TextRun({ text: `Tanık ${i + 1} – ${t.adSoyad}${t.unvan ? ', ' + t.unvan : ''}`, bold: true, size: 20 })], spacing: { before: 80 } }),
    new docx.Paragraph({ children: [new docx.TextRun({ text: `"${t.ifade || ''}"`, italics: true, size: 18 })], spacing: { after: 80 } })
  ]);

  const analiz5n1kDoluMu = [k.analizNe, k.analizNerede, k.analizNeZaman, k.analizKim, k.analizNasil, k.analizNeden].some(Boolean);
  const analiz5n1kDocx = [new docx.Table({
    width: { size: 100, type: docx.WidthType.PERCENTAGE },
    rows: [
      _okWordTekliSatir('Ne', k.analizNe), _okWordTekliSatir('Nerede', k.analizNerede),
      _okWordTekliSatir('Ne Zaman', k.analizNeZaman), _okWordTekliSatir('Kim', k.analizKim),
      _okWordTekliSatir('Nasıl', k.analizNasil), _okWordTekliSatir('Neden', k.analizNeden)
    ]
  })];

  const mevzuatSatirlari = (k.ilgiliMevzuat || '').split('\n').map(s => s.trim()).filter(Boolean);
  const mevzuatDocx = mevzuatSatirlari.map(m => new docx.Paragraph({ text: m, bullet: { level: 0 } }));

  const aksiyonlar = Array.isArray(k.aksiyonlar) ? k.aksiyonlar.filter(a => a.baslik || a.duzelticiFaaliyet) : [];
  // Kullanıcı isteği: kanıt (metin) ve kanıt fotoğrafı formda da görünsün.
  const aksiyonFotolari = await Promise.all(aksiyonlar.map(a => _okFotoVerisiGetir(a.kanitFoto, 150)));
  const aksiyonGenislikleri = [19, 19, 12, 10, 10, 30];
  const aksiyonDocx = [new docx.Table({
    width: { size: 100, type: docx.WidthType.PERCENTAGE },
    rows: [
      new docx.TableRow({ children: ['Uygunsuzluk Tanımı', 'Düzeltici Faaliyet', 'Sorumlu', 'Termin', 'Durum', 'Kanıt'].map((b, i) => _okWordEtiketHucresi(b, aksiyonGenislikleri[i])) }),
      ...aksiyonlar.map((a, i) => new docx.TableRow({ cantSplit: true, children: [
        _okWordDegerHucresi(a.baslik, 19), _okWordDegerHucresi(a.duzelticiFaaliyet, 19),
        _okWordDegerHucresi(a.sorumlu, 12), _okWordDegerHucresi(gunAyYil(a.termin), 10), _okWordDegerHucresi(a.durum, 10),
        _okWordHucre([
          new docx.Paragraph(String(a.kanit || '') || (aksiyonFotolari[i] ? '' : '-')),
          ...(aksiyonFotolari[i] ? [new docx.Paragraph({ children: [new docx.ImageRun({ data: aksiyonFotolari[i].veri, transformation: { width: aksiyonFotolari[i].genislik, height: aksiyonFotolari[i].yukseklik } })] })] : [])
        ], { width: { size: aksiyonGenislikleri[5], type: docx.WidthType.PERCENTAGE } })
      ]}))
    ]
  })];

  // Fotoğraf sayısına göre genişlik: 1'de büyük, 2/3'te yan yana sığacak
  // şekilde küçülür (dikey A4, 0,5" kenar boşluğu).
  const fotoKayitlari = (Array.isArray(k.olayYeriFotograflari) ? k.olayYeriFotograflari : []).filter(f => f && f.url).slice(0, 3);
  const fotoGenislik = { 1: 420, 2: 320, 3: 215 }[fotoKayitlari.length] || 215;
  const fotolar = (await Promise.all(fotoKayitlari.map(async f => {
    const veri = await _okFotoVerisiGetir(f.url, fotoGenislik);
    return veri && Object.assign({}, veri, { aciklama: (f.aciklama || '').trim() });
  }))).filter(Boolean);
  // Açıklama fotoğrafın tam altında kalsın diye her fotoğraf kendi hücresinde.
  const fotoDocx = fotolar.length ? [new docx.Table({
    width: { size: 100, type: docx.WidthType.PERCENTAGE },
    borders: { top: _okWordKenarsiz, bottom: _okWordKenarsiz, left: _okWordKenarsiz, right: _okWordKenarsiz, insideHorizontal: _okWordKenarsiz, insideVertical: _okWordKenarsiz },
    rows: [new docx.TableRow({ children: fotolar.map(f => new docx.TableCell({
      width: { size: Math.floor(100 / fotolar.length), type: docx.WidthType.PERCENTAGE },
      children: [
        new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.ImageRun({ data: f.veri, transformation: { width: f.genislik, height: f.yukseklik } })] }),
        ...(f.aciklama ? [new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, spacing: { before: 60 }, children: [new docx.TextRun({ text: f.aciklama, size: 18 })] })] : [])
      ]
    })) })]
  })] : [];

  const p = _okRaporProfili(k);
  // Yaralanmasız türlerde kişi/yaralanma satırları yalnızca doluysa yazılır
  // (ör. ramak kalada bildiren kişi; tehlike bildiriminde mağdur olmaz).
  const kisiSatiri = p.kisiGoster
    ? [_okWordIkiliSatir(p.kisi, magdur, 'Görevi / Kıdemi', gorevKidem)]
    : (k.adSoyad || k.gorev ? [_okWordIkiliSatir(p.kisi, k.adSoyad, 'Görevi', k.gorev)] : []);
  const yaralanmaSatiri = (p.yaralanmaGoster || k.yaralanmaTuru || k.yaralananUzuv)
    ? [_okWordIkiliSatir('Yaralanma Türü', k.yaralanmaTuru, 'Yaralanan Bölge', k.yaralananUzuv)] : [];
  const kayipGunSatiri = (p.yaralanmaGoster || k.kayipGun) ? [_okWordTekliSatir('Kayıp Gün', k.kayipGun ?? '')] : [];
  const tehlikeliMaddeSatiri = (k.tehlikeliMadde || k.tanikSayisi != null)
    ? [_okWordIkiliSatir('Tehlikeli Madde / Ekipman', k.tehlikeliMadde, 'Tanık Sayısı', k.tanikSayisi ?? '')] : [];

  const bolumler = [
    { baslik: 'Genel Bilgiler', doluMu: true, docx: [new docx.Table({
      width: { size: 100, type: docx.WidthType.PERCENTAGE },
      rows: [
        _okWordTekliSatir('İşyeri', firma ? firma.ad : ''),
        _okWordIkiliSatir(p.yer, k.kazaYeri, p.tarih, [gunAyYil(k.kazaTarihi), k.kazaSaati].filter(Boolean).join(' – ')),
        _okWordIkiliSatir(p.kisiGoster ? 'Çalıştığı Bölüm' : 'Bölüm', k.bolum, p.yerBolum, k.kazaBolumu),
        ...(k.isTanimi ? [_okWordTekliSatir('Yapılan İş', k.isTanimi)] : []),
        ...kisiSatiri,
        ...tehlikeliMaddeSatiri,
        ...yaralanmaSatiri,
        ...kayipGunSatiri,
        ...((k.fkO && k.fkF && k.fkS) ? [_okWordTekliSatir('Fine-Kinney (O/F/Ş/RP)', `O: ${k.fkO}  F: ${k.fkF}  Ş: ${k.fkS}  RP: ${_okRpRozet(fkRP)}`)] : [])
      ]
    })] },
    { baslik: p.ozet, doluMu: true, docx: [
      ...(p.not ? [new docx.Paragraph({ children: [new docx.TextRun({ text: p.not, italics: true, size: 18 })], spacing: { after: 120 } })] : []),
      _okWordMetinKutusu(k.aciklama),
      ...(k.potansiyelSonuc ? [_okWordBaslik(p.potansiyel), _okWordMetinKutusu(k.potansiyelSonuc)] : [])
    ] },
    { baslik: p.foto, doluMu: fotolar.length > 0, docx: fotoDocx },
    { baslik: p.kronoloji, doluMu: kronoloji.length > 0, docx: kronolojiDocx },
    { baslik: 'Tanık İfadeleri', doluMu: tanikIfadeleri.length > 0, docx: tanikDocx },
    { baslik: p.analiz, doluMu: analiz5n1kDoluMu, docx: analiz5n1kDocx },
    { baslik: 'İlgili Mevzuat', doluMu: mevzuatSatirlari.length > 0, docx: mevzuatDocx },
    { baslik: p.faaliyet, doluMu: aksiyonlar.length > 0, docx: aksiyonDocx },
    { baslik: 'Sonuç ve Değerlendirme', doluMu: !!k.sonucDegerlendirme, docx: [_okWordMetinKutusu(k.sonucDegerlendirme)] }
  ];

  const sure = [gunAyYil(k.sorusturmaBaslangic), gunAyYil(k.sorusturmaBitis)].filter(Boolean).join(' – ');
  const durumMetni = k.durum === 'Kapalı' ? ('Kapalı' + (k.kapanisTarihi ? ' (' + gunAyYil(k.kapanisTarihi) + ')' : '')) : (k.durum || 'Açık');
  const ustBilgiTablosu = new docx.Table({
    width: { size: 100, type: docx.WidthType.PERCENTAGE },
    rows: [
      _okWordIkiliSatir('Rapor No', k.kayitNo, 'Rapor Tarihi', bugun),
      _okWordIkiliSatir('Hazırlayan', [k.hazirlayanAdi, k.hazirlayanUnvan].filter(Boolean).join(' – '), 'Kayıt Durumu', durumMetni),
      _okWordIkiliSatir(p.sinifEtiket, p.tur === 'is-kazasi' ? _okKazaSinifiMetni(k) : (k.kazaSinifi || k.olayTipi), p.sureEtiket, sure)
    ]
  });

  // Her ekip üyesine ayrı imza alanı; satır başına 3 imza, sığmayan alt satıra iner.
  // İş kazasında ekip yoksa boş bir ekip imzası bırakılır (soruşturma ekip
  // işidir); bildirimlerde boş ekip alanı yerine bildiren kişinin imzası gelir.
  const ekipUyeleri = olayEkipUyeleriniGetir(k);
  const ekipImzalari = ekipUyeleri.length
    ? ekipUyeleri.map(u => [u.adSoyad, u.unvan || p.ekip])
    : (p.tur === 'is-kazasi' ? [['', p.ekip]] : []);
  const bildirenImzasi = (p.tur === 'ramak-kala' || p.tur === 'tehlike') && k.adSoyad && !/^İsimsiz/i.test(k.adSoyad)
    ? [[k.adSoyad, 'Bildiren']] : [];
  const imzalar = [
    ...bildirenImzasi,
    [k.hazirlayanAdi, k.hazirlayanUnvan || (p.tur === 'tehlike' ? 'Değerlendiren' : 'Hazırlayan')],
    ...ekipImzalari,
    [k.onaylayanAdi, k.onaylayanUnvan || 'Bölüm Yöneticisi']
  ];
  const imzaHucreGenisligi = { size: 33, type: docx.WidthType.PERCENTAGE };
  const imzaHucresi = ([ad, unvan]) => new docx.TableCell({ width: imzaHucreGenisligi, borders: { top: _okWordKenar }, margins: { top: 100 }, children: [
    new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: ad || '-', bold: true })] }),
    new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: unvan, size: 18 })] })
  ] });
  const bosImzaHucresi = () => new docx.TableCell({ width: imzaHucreGenisligi, children: [new docx.Paragraph({ text: '' })] });
  const imzaSatirlari = [];
  for (let i = 0; i < imzalar.length; i += 3) {
    const dilim = imzalar.slice(i, i + 3);
    // Satırlar arasında elle imzaya yer kalsın.
    if (i > 0) imzaSatirlari.push(new docx.TableRow({ height: { value: 700, rule: docx.HeightRule.ATLEAST }, children: [bosImzaHucresi(), bosImzaHucresi(), bosImzaHucresi()] }));
    imzaSatirlari.push(new docx.TableRow({ children: [...dilim.map(imzaHucresi), ...Array.from({ length: 3 - dilim.length }, bosImzaHucresi)] }));
  }
  const imzaTablosu = new docx.Table({
    width: { size: 100, type: docx.WidthType.PERCENTAGE },
    borders: { top: _okWordKenarsiz, bottom: _okWordKenarsiz, left: _okWordKenarsiz, right: _okWordKenarsiz, insideHorizontal: _okWordKenarsiz, insideVertical: _okWordKenarsiz },
    rows: imzaSatirlari
  });

  const cocuklar = [
    new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: p.baslik, bold: true, size: 32 })], spacing: { after: 300 } }),
    ustBilgiTablosu,
    new docx.Paragraph({ text: '', spacing: { after: 200 } }),
    ..._okWordBolumleriBirlestir(bolumler),
    new docx.Paragraph({ text: '', spacing: { before: 400 } }),
    imzaTablosu
  ];

  const doc = new docx.Document({
    sections: [{
      properties: { page: { size: { orientation: docx.PageOrientation.PORTRAIT }, margin: { top: 720, right: 720, bottom: 720, left: 720 } } },
      footers: {
        default: new docx.Footer({
          children: [new docx.Paragraph({
            alignment: docx.AlignmentType.CENTER,
            children: [new docx.TextRun({ children: ['Sayfa ', docx.PageNumber.CURRENT, ' / ', docx.PageNumber.TOTAL_PAGES], size: 16, color: '64748B' })]
          })]
        })
      },
      children: cocuklar
    }]
  });

  const blob = await docx.Packer.toBlob(doc);
  saveAs(blob, `${p.dosya}_${(k.kayitNo || id).replace(/[\\/]/g, '-')}.docx`);
}
