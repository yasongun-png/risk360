// Olay / Kaza — Word raporu (PDF çıktısı kullanıcı isteğiyle kaldırıldı).
// Kullanıcının paylaştığı gerçek bir "İş Kazası Araştırma Raporu" örneğinin
// yapısını izler. Sade/siyah-beyaz görünüm (kullanıcı isteği: "rapor siyah
// beyaz"). Doldurulmamış opsiyonel bölümler başlıklarıyla birlikte hiç
// görünmez (kullanıcı isteği: "örn şahit eklemediysem o başlık hiç
// görünmesin") — bölüm numaraları dolu bölümlere göre verilir.
//
// 2026-12-09 — kullanıcı isteği: "raporlamayı tüm konuları kapsayacak şekilde
// yapalım" + "daha düzgün profesyonel bir rapor":
// - Başlık, alan adları ve imzalar olay türüne göre (bkz. _okRaporProfili).
// - Her sayfada firma logosu | rapor adı | Form Ayarları (Doküman No, Sürüm
//   Tarihi, Sürüm No, Sayfa) üst bilgisi.
// - Doğrudan nedenler (güvensiz davranış/durum) ve kök neden ayrı bölüm.
// - İş kazasında yasal bildirim (SGK, 3 iş günü) ve sağlık süreci.
// - Risk değerlendirmesiyle ilişki, önlem türü (kontrol hiyerarşisi) ve
//   etkinlik kontrolü, bildirene geri bildirim, dağıtım ve ekler.
// - Bölüm başlığı sayfa sonunda yalnız kalmaz; her kişiye ayrı imza kutusu.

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

// Rapor başlığı, alan adları, bölüm başlıkları ve imza alanları olay türüne
// göre değişir. İş kazası raporu "kazazede/soruşturma" diliyle; ramak kala
// "olmadan atlatılan olay", tehlike bildirimi "olay yok, tespit edilen
// tehlike" diliyle yazılır.
function _okRaporProfili(k) {
  const tip = k.olayTipi;
  if (OLAY_KISI_ZORUNLU_TIPLERI.includes(tip)) {
    return {
      tur: 'is-kazasi', baslik: 'İŞ KAZASI ARAŞTIRMA RAPORU', dosya: 'Is_Kazasi_Raporu',
      sinifEtiket: 'Kaza Sınıfı', sureEtiket: 'Soruşturma Süresi',
      yer: 'Kaza Yeri', tarih: 'Kaza Tarihi / Saati', yerBolum: 'Kazanın Olduğu Bölüm',
      kisi: 'Kazazede', kisiGoster: true, yaralanmaGoster: true,
      ozet: 'Kazanın Oluş Şekli', potansiyel: 'Daha Ağır Olası Sonuç', foto: 'Kaza Yeri Fotoğrafları',
      kronoloji: 'Kaza Kronolojisi', analiz: '5N1K Analizi', faaliyet: 'Düzeltici ve Önleyici Faaliyetler',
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
      kronoloji: 'Olay Kronolojisi', analiz: '5N1K Analizi', faaliyet: 'Alınacak Önlemler',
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
      kronoloji: 'Yapılan İşlemler', analiz: '5N1K Analizi', faaliyet: 'Alınacak Önlemler',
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
    kronoloji: 'Olay Kronolojisi', analiz: '5N1K Analizi', faaliyet: 'Düzeltici ve Önleyici Faaliyetler',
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

// SGK bildirimi kazadan sonraki kaçıncı iş gününde yapıldı? Hafta sonları
// sayılmaz; resmî tatiller bilinmediği için hesaba katılmaz (metinde belirtilir).
function _okSgkBildirimMetni(kazaTarihi, bildirimTarihi) {
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  if (!iso.test(bildirimTarihi || '')) return '';
  const tarihMetni = gunAyYil(bildirimTarihi);
  if (!iso.test(kazaTarihi || '')) return tarihMetni;
  const kaza = new Date(kazaTarihi + 'T00:00:00');
  const bildirim = new Date(bildirimTarihi + 'T00:00:00');
  if (bildirim < kaza) return tarihMetni;
  let isGunu = 0;
  const g = new Date(kaza);
  while (g < bildirim) {
    g.setDate(g.getDate() + 1);
    const hg = g.getDay();
    if (hg !== 0 && hg !== 6) isGunu++;
  }
  if (isGunu === 0) return `${tarihMetni} (kaza günü bildirildi)`;
  const durum = isGunu <= 3 ? 'yasal süre içinde' : '3 iş günlük yasal süre aşılmış olabilir';
  return `${tarihMetni} — kazadan sonraki ${isGunu}. iş günü, ${durum} (hafta sonları sayılmadı, resmî tatiller hesaba katılmadı)`;
}

// ==================== WORD YARDIMCILARI ====================

const _OK_RENK = '111827';
const _okWordKenar = { style: docx.BorderStyle.SINGLE, size: 4, color: _OK_RENK };
const _okWordKalinKenar = { style: docx.BorderStyle.SINGLE, size: 10, color: _OK_RENK };
const _okWordKenarsiz = { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const _okWordKenarSet = { top: _okWordKenar, bottom: _okWordKenar, left: _okWordKenar, right: _okWordKenar };
const _okWordKenarsizSet = { top: _okWordKenarsiz, bottom: _okWordKenarsiz, left: _okWordKenarsiz, right: _okWordKenarsiz, insideHorizontal: _okWordKenarsiz, insideVertical: _okWordKenarsiz };
const _okWordGolge = { fill: 'E5E7EB', color: 'auto', type: docx.ShadingType.CLEAR };
const _okYuzde = n => ({ size: n, type: docx.WidthType.PERCENTAGE });

const _okWordHucre = (children, opts = {}) => new docx.TableCell({
  children: Array.isArray(children) ? children : [children],
  borders: _okWordKenarSet,
  margins: { top: 60, bottom: 60, left: 100, right: 100 },
  ...opts
});

// Çok satırlı metin satır satır korunur.
function _okSatirliParagraf(metin, runSecenek = {}) {
  const satirlar = String(metin ?? '').split('\n');
  return new docx.Paragraph({
    children: satirlar.map((s, i) => new docx.TextRun(Object.assign({ text: s, break: i ? 1 : 0 }, runSecenek)))
  });
}

function _okWordEtiketHucresi(etiket, genislik) {
  return _okWordHucre(new docx.Paragraph({ children: [new docx.TextRun({ text: etiket, bold: true, size: 16 })] }), { width: _okYuzde(genislik), shading: _okWordGolge });
}
function _okWordDegerHucresi(deger, genislik, opts = {}) {
  const metin = String(deger ?? '');
  return _okWordHucre(_okSatirliParagraf(metin || '-'), Object.assign({ width: _okYuzde(genislik) }, opts));
}
function _okWordIkiliSatir(etiket1, deger1, etiket2, deger2) {
  return new docx.TableRow({ cantSplit: true, children: [
    _okWordEtiketHucresi(etiket1, 18), _okWordDegerHucresi(deger1, 32),
    _okWordEtiketHucresi(etiket2, 18), _okWordDegerHucresi(deger2, 32)
  ]});
}
function _okWordTekliSatir(etiket, deger) {
  return new docx.TableRow({ cantSplit: true, children: [
    _okWordEtiketHucresi(etiket, 18),
    _okWordDegerHucresi(deger, 82, { columnSpan: 3 })
  ]});
}
// Bölümler dolu olup olmadığına bakılmadan önceden kurulur; satırsız tablo
// docx'te hata verdiği için boşsa yerine boş paragraf döner (bölüm zaten yazılmaz).
function _okWordTablo(rows) {
  if (!rows.length) return new docx.Paragraph('');
  return new docx.Table({ width: _okYuzde(100), rows });
}
function _okWordMetinKutusu(metin) {
  return _okWordTablo([new docx.TableRow({ cantSplit: true, children: [_okWordHucre(_okSatirliParagraf(String(metin || '') || '-'))] })]);
}
// Alt başlık (ör. "Daha Ağır Olası Sonuç") — kalın, altındaki kutuyla aynı sayfada.
function _okWordBaslik(t) {
  return new docx.Paragraph({ keepNext: true, spacing: { before: 120, after: 60 }, children: [new docx.TextRun({ text: t, bold: true, size: 20 })] });
}
// Kısa açıklama notu (italik).
function _okWordNot(t) {
  return new docx.Paragraph({ keepNext: true, spacing: { after: 100 }, children: [new docx.TextRun({ text: t, italics: true, size: 18 })] });
}

// Dolu bölümler numaralanır; başlık siyah, kalın, alt çizgili ve bir sonraki
// içerikle aynı sayfada tutulur (keepNext) — başlık sayfa sonunda yalnız kalmaz.
function _okWordBolumleriBirlestir(bolumler) {
  let sira = 0;
  const cocuklar = [];
  bolumler.filter(b => b.doluMu).forEach(b => {
    sira++;
    cocuklar.push(new docx.Paragraph({
      keepNext: true, keepLines: true,
      spacing: { before: 260, after: 120 },
      border: { bottom: { style: docx.BorderStyle.SINGLE, size: 6, color: _OK_RENK, space: 2 } },
      children: [new docx.TextRun({ text: `${sira}. ${b.baslik.toLocaleUpperCase('tr')}`, bold: true, size: 22, color: _OK_RENK })]
    }));
    cocuklar.push(...b.docx);
  });
  return cocuklar;
}

// Kullanıcı isteği: "olay ramak kala bildirimine fotoğraf ekledim ancak
// fotoğraf olay araştırma raporunda yok" — olayYeriFotograflari (fotoref:,
// data: ya da eski Storage URL'i) docx ImageRun'ın istediği ham byte +
// en/boy oranını koruyan ölçüye çevrilir. Çözülemeyen fotoğraf null döner,
// rapor onsuz üretilmeye devam eder.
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

// Firma logosu: kutuya (maksGen × maksYuk piksel) oranı korunarak sığdırılır,
// her biçimde (svg dahil) çalışsın diye PNG'ye çevrilir. Logo yoksa null.
async function _okLogoGetir(maksGen, maksYuk) {
  try {
    const firma = aktifFirmaGetir();
    const ref = firma && typeof firmaLogoGetir === 'function' ? firmaLogoGetir(firma.id) : '';
    if (!ref) return null;
    const url = await fotoBuyukCoz(ref);
    if (!url) return null;
    const img = await new Promise((coz, red) => {
      const i = new Image();
      i.crossOrigin = 'anonymous';
      i.onload = () => coz(i);
      i.onerror = red;
      i.src = url;
    });
    const oran = Math.min(maksGen / img.naturalWidth, maksYuk / img.naturalHeight, 1);
    const gen = Math.max(1, Math.round(img.naturalWidth * oran));
    const yuk = Math.max(1, Math.round(img.naturalHeight * oran));
    const tuval = document.createElement('canvas');
    tuval.width = gen * 3; tuval.height = yuk * 3;
    const c = tuval.getContext('2d');
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, tuval.width, tuval.height);
    c.drawImage(img, 0, 0, tuval.width, tuval.height);
    const blob = await new Promise(coz => tuval.toBlob(coz, 'image/png'));
    return { veri: new Uint8Array(await blob.arrayBuffer()), genislik: gen, yukseklik: yuk };
  } catch (e) {
    console.error('Firma logosu rapora eklenemedi:', e);
    return null;
  }
}

// Her sayfada: logo | rapor adı | doküman bilgisi (Form Ayarları).
function _okWordUstBilgi(baslik, logo, firmaAd) {
  const fa = typeof formAyarlariGetir === 'function' ? formAyarlariGetir('olay-kaza') : {};
  const kenar = { top: _okWordKalinKenar, bottom: _okWordKalinKenar, left: _okWordKalinKenar, right: _okWordKalinKenar };
  const faSatir = (etiket, deger) => new docx.Paragraph({
    tabStops: [{ type: docx.TabStopType.LEFT, position: 1100 }],
    children: [new docx.TextRun({ text: etiket, bold: true, size: 14 }), new docx.TextRun({ children: [new docx.Tab(), ...deger], size: 14 })]
  });
  return new docx.Header({ children: [
    new docx.Table({
      width: _okYuzde(100),
      rows: [new docx.TableRow({ children: [
        new docx.TableCell({
          width: _okYuzde(18), borders: kenar, verticalAlign: docx.VerticalAlign.CENTER,
          margins: { top: 60, bottom: 60, left: 60, right: 60 },
          children: [new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: logo
            ? [new docx.ImageRun({ data: logo.veri, transformation: { width: logo.genislik, height: logo.yukseklik } })]
            : [new docx.TextRun({ text: firmaAd || '', bold: true, size: 16 })] })]
        }),
        new docx.TableCell({
          width: _okYuzde(54), borders: kenar, verticalAlign: docx.VerticalAlign.CENTER,
          children: [new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: baslik, bold: true, size: 26 })] })]
        }),
        new docx.TableCell({
          width: _okYuzde(28), borders: kenar, verticalAlign: docx.VerticalAlign.CENTER,
          margins: { top: 40, bottom: 40, left: 80, right: 40 },
          children: [
            faSatir('Doküman No', [': ' + (fa.dokumanNo || '-')]),
            faSatir('Sürüm Tarihi', [': ' + (fa.surumTarihi || '-')]),
            faSatir('Sürüm No', [': ' + (fa.surumNo || '-')]),
            faSatir('Sayfa', [': ', docx.PageNumber.CURRENT, ' / ', docx.PageNumber.TOTAL_PAGES])
          ]
        })
      ] })]
    }),
    new docx.Paragraph({ text: '', spacing: { after: 80 } })
  ] });
}

// ==================== RAPOR (WORD) ====================

async function kazaRaporuWordOlustur(id) {
  const k = olayKaydiIdIleGetirRepo(id);
  if (!k) return;

  const p = _okRaporProfili(k);
  const firma = aktifFirmaGetir();
  const bugun = gunAyYil(bugunIso());
  const fkRP = fineKinneyPuaniHesapla(k);
  const kidem = _okKidemMetni(k.iseGirisTarihi, k.kazaTarihi);
  const gorevKidem = [k.gorev, kidem].filter(Boolean).join(' – ');
  const magdur = [k.adSoyad, k.magdurYasi != null ? k.magdurYasi + ' yaş' : ''].filter(Boolean).join(', ');
  const bildirimMi = p.tur === 'ramak-kala' || p.tur === 'tehlike';

  // ---- Kronoloji ----
  const kronoloji = Array.isArray(k.kronoloji) ? k.kronoloji.filter(s => s.gelisme) : [];
  const kronolojiDocx = [_okWordTablo([
    new docx.TableRow({ tableHeader: true, children: [_okWordEtiketHucresi('Saat', 14), _okWordEtiketHucresi('Gelişme', 86)] }),
    ...kronoloji.map(s => new docx.TableRow({ cantSplit: true, children: [_okWordDegerHucresi(s.saat, 14), _okWordDegerHucresi(s.gelisme, 86)] }))
  ])];

  // ---- Tanıklar ----
  const tanikIfadeleri = Array.isArray(k.tanikIfadeleri) ? k.tanikIfadeleri.filter(t => t.adSoyad || t.ifade) : [];
  const tanikDocx = tanikIfadeleri.flatMap((t, i) => [
    new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: `Tanık ${i + 1} – ${t.adSoyad}${t.unvan ? ', ' + t.unvan : ''}`, bold: true, size: 20 })], spacing: { before: 80 } }),
    new docx.Paragraph({ children: [new docx.TextRun({ text: `"${t.ifade || ''}"`, italics: true, size: 19 })], spacing: { after: 80 } })
  ]);

  // ---- 5N1K ----
  const analiz5n1kDoluMu = [k.analizNe, k.analizNerede, k.analizNeZaman, k.analizKim, k.analizNasil, k.analizNeden].some(Boolean);
  const analiz5n1kDocx = [_okWordTablo([
    ['Ne', k.analizNe], ['Nerede', k.analizNerede], ['Ne Zaman', k.analizNeZaman],
    ['Kim', k.analizKim], ['Nasıl', k.analizNasil], ['Neden', k.analizNeden]
  ].filter(([, d]) => d).map(([e, d]) => _okWordTekliSatir(e, d)))];

  // ---- Doğrudan / kök nedenler ----
  const nedenDoluMu = [k.guvensizDavranis, k.guvensizDurum, k.kokNeden].some(Boolean);
  const nedenDocx = [_okWordTablo([
    ['Doğrudan Neden — Güvensiz Davranış', k.guvensizDavranis],
    ['Doğrudan Neden — Güvensiz Durum', k.guvensizDurum],
    ['Kök Neden (Yönetim Sistemi Eksikliği)', k.kokNeden]
  ].filter(([, d]) => d).map(([e, d]) => _okWordTekliSatir(e, d)))];

  // ---- Yasal bildirim ve sağlık süreci (iş kazası) ----
  const sgkMetni = _okSgkBildirimMetni(k.kazaTarihi, k.sgkBildirimTarihi);
  const yasalSatirlar = [
    ['SGK Bildirimi', sgkMetni],
    ['Sevk Edilen Sağlık Kuruluşu', k.saglikKurulusu],
    ['İşe Dönüş Tarihi', k.iseDonusTarihi ? gunAyYil(k.iseDonusTarihi) : '']
  ].filter(([, d]) => d);
  const yasalDoluMu = yasalSatirlar.length > 0;
  const yasalDocx = [
    ...(p.tur === 'is-kazasi' && !k.sgkBildirimTarihi ? [_okWordNot('SGK bildirim tarihi girilmemiştir. İş kazası, kazadan sonraki 3 iş günü içinde SGK\'ya bildirilmelidir.')] : []),
    _okWordTablo(yasalSatirlar.map(([e, d]) => _okWordTekliSatir(e, d)))
  ];

  // ---- Risk değerlendirmesiyle ilişki ----
  const aktarilanRiskNo = typeof riskeAktarilanRiskNo === 'function' ? riskeAktarilanRiskNo('olay-kaza', k.id) : null;
  const riskNo = k.riskNoBaglanti || (aktarilanRiskNo && aktarilanRiskNo !== '✓' ? aktarilanRiskNo : '');
  const riskDoluMu = !!(k.riskIliskisi || riskNo);
  const riskDocx = [_okWordTablo([
    ...(k.riskIliskisi ? [_okWordTekliSatir('Değerlendirme', k.riskIliskisi)] : []),
    ...(riskNo ? [_okWordTekliSatir('İlgili Risk No', riskNo)] : [])
  ])];

  // ---- Mevzuat ----
  const mevzuatSatirlari = (k.ilgiliMevzuat || '').split('\n').map(s => s.trim()).filter(Boolean);
  const mevzuatDocx = mevzuatSatirlari.map(m => new docx.Paragraph({ text: m, bullet: { level: 0 } }));

  // ---- Faaliyetler ----
  const aksiyonlar = Array.isArray(k.aksiyonlar) ? k.aksiyonlar.filter(a => a.baslik || a.duzelticiFaaliyet) : [];
  // Kullanıcı isteği: kanıt (metin) ve kanıt fotoğrafı formda da görünsün.
  const aksiyonFotolari = await Promise.all(aksiyonlar.map(a => _okFotoVerisiGetir(a.kanitFoto, 130)));
  const AG = [17, 20, 12, 11, 10, 10, 20];
  const aksiyonDocx = [
    ...(aksiyonlar.some(a => a.onlemTuru) ? [_okWordNot('Önlem türü kontrol hiyerarşisine göredir (en etkiliden en aza): Ortadan Kaldırma → İkame → Mühendislik Önlemi → İdari Önlem → KKD.')] : []),
    _okWordTablo([
      new docx.TableRow({ tableHeader: true, children: [bildirimMi ? 'Tespit' : 'Uygunsuzluk Tanımı', 'Düzeltici / Önleyici Faaliyet', 'Önlem Türü', 'Sorumlu', 'Termin', 'Durum', 'Kanıt / Etkinlik Kontrolü'].map((b, i) => _okWordEtiketHucresi(b, AG[i])) }),
      ...aksiyonlar.map((a, i) => new docx.TableRow({ cantSplit: true, children: [
        _okWordDegerHucresi(a.baslik, AG[0]), _okWordDegerHucresi(a.duzelticiFaaliyet, AG[1]),
        _okWordDegerHucresi(a.onlemTuru, AG[2]),
        _okWordDegerHucresi(a.sorumlu, AG[3]), _okWordDegerHucresi(gunAyYil(a.termin), AG[4]), _okWordDegerHucresi(a.durum, AG[5]),
        _okWordHucre([
          _okSatirliParagraf([a.kanit, a.etkinlikKontrolTarihi ? 'Etkinlik kontrolü: ' + gunAyYil(a.etkinlikKontrolTarihi) : ''].filter(Boolean).join('\n') || (aksiyonFotolari[i] ? '' : '-')),
          ...(aksiyonFotolari[i] ? [new docx.Paragraph({ children: [new docx.ImageRun({ data: aksiyonFotolari[i].veri, transformation: { width: aksiyonFotolari[i].genislik, height: aksiyonFotolari[i].yukseklik } })] })] : [])
        ], { width: _okYuzde(AG[6]) })
      ]}))
    ])
  ];

  // ---- Fotoğraflar: sayıya göre genişlik (1 büyük, 2/3 yan yana) ----
  const fotoKayitlari = (Array.isArray(k.olayYeriFotograflari) ? k.olayYeriFotograflari : []).filter(f => f && f.url).slice(0, 3);
  const fotoGenislik = { 1: 400, 2: 310, 3: 205 }[fotoKayitlari.length] || 205;
  const fotolar = (await Promise.all(fotoKayitlari.map(async f => {
    const veri = await _okFotoVerisiGetir(f.url, fotoGenislik);
    return veri && Object.assign({}, veri, { aciklama: (f.aciklama || '').trim() });
  }))).filter(Boolean);
  const fotoDocx = fotolar.length ? [new docx.Table({
    width: _okYuzde(100),
    borders: _okWordKenarsizSet,
    rows: [new docx.TableRow({ cantSplit: true, children: fotolar.map(f => new docx.TableCell({
      width: _okYuzde(Math.floor(100 / fotolar.length)),
      borders: { top: _okWordKenarsiz, bottom: _okWordKenarsiz, left: _okWordKenarsiz, right: _okWordKenarsiz },
      children: [
        new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.ImageRun({ data: f.veri, transformation: { width: f.genislik, height: f.yukseklik } })] }),
        ...(f.aciklama ? [new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, spacing: { before: 60 }, children: [new docx.TextRun({ text: f.aciklama, size: 18 })] })] : [])
      ]
    })) })]
  })] : [];

  // ---- Bildirene geri bildirim ----
  const geriDoluMu = !!(k.geriBildirimTarihi || k.geriBildirimNotu);
  const geriDocx = [_okWordTablo([
    ...(k.geriBildirimTarihi ? [_okWordTekliSatir('Geri Bildirim Tarihi', gunAyYil(k.geriBildirimTarihi))] : []),
    ...(k.geriBildirimNotu ? [_okWordTekliSatir('Bildirene Söylenen', k.geriBildirimNotu)] : [])
  ])];

  // ---- Dağıtım ve ekler ----
  const dagitim = String(k.dagitim || '').split('\n').map(s => s.trim()).filter(Boolean);
  const ekler = [
    ...(fotolar.length ? [`${p.foto} (${fotolar.length} adet)`] : []),
    ...(tanikIfadeleri.length ? [`Tanık ifadeleri (${tanikIfadeleri.length} kişi)`] : []),
    ...(k.imzaliBelgeUrl ? ['İmzalı rapor (taranmış)'] : []),
    ...String(k.ekler || '').split('\n').map(s => s.trim()).filter(Boolean)
  ];
  const listeHucresi = (baslik, liste) => _okWordHucre([
    new docx.Paragraph({ children: [new docx.TextRun({ text: baslik, bold: true, size: 18 })], spacing: { after: 60 } }),
    ...(liste.length ? liste.map(s => new docx.Paragraph({ text: s, bullet: { level: 0 } })) : [new docx.Paragraph('-')])
  ], { width: _okYuzde(50) });
  const dagitimDoluMu = dagitim.length > 0 || ekler.length > 0;
  const dagitimDocx = [_okWordTablo([new docx.TableRow({ cantSplit: true, children: [listeHucresi('Dağıtım', dagitim), listeHucresi('Ekler', ekler)] })])];

  // ---- Genel bilgiler ----
  // Yaralanmasız türlerde kişi/yaralanma satırları yalnızca doluysa yazılır.
  const kisiSatiri = p.kisiGoster
    ? [_okWordIkiliSatir(p.kisi, magdur, 'Görevi / Kıdemi', gorevKidem)]
    : (k.adSoyad || k.gorev ? [_okWordIkiliSatir(p.kisi, k.adSoyad, 'Görevi', k.gorev)] : []);
  const yaralanmaSatiri = (p.yaralanmaGoster || k.yaralanmaTuru || k.yaralananUzuv)
    ? [_okWordIkiliSatir('Yaralanma Türü', k.yaralanmaTuru, 'Yaralanan Bölge', typeof kazaUzuvTurkce === 'function' ? kazaUzuvTurkce(k.yaralananUzuv) : k.yaralananUzuv)] : [];
  const kayipGunSatiri = (p.yaralanmaGoster || k.kayipGun || k.dartGun)
    ? [k.dartGun ? _okWordIkiliSatir('Kayıp Gün', k.kayipGun ?? '', 'Kısıtlı İş (DART) Gün', k.dartGun) : _okWordTekliSatir('Kayıp Gün', k.kayipGun ?? '')] : [];
  const tehlikeliMaddeSatiri = (k.tehlikeliMadde || k.tanikSayisi != null)
    ? [_okWordIkiliSatir('Tehlikeli Madde / Ekipman', k.tehlikeliMadde, 'Tanık Sayısı', k.tanikSayisi ?? '')] : [];

  const bolumler = [
    { baslik: 'Genel Bilgiler', doluMu: true, docx: [_okWordTablo([
      _okWordTekliSatir('İşyeri', firma ? firma.ad : ''),
      _okWordIkiliSatir(p.yer, k.kazaYeri, p.tarih, [gunAyYil(k.kazaTarihi), k.kazaSaati].filter(Boolean).join(' – ')),
      _okWordIkiliSatir(p.kisiGoster ? 'Çalıştığı Bölüm' : 'Bölüm', k.bolum, p.yerBolum, k.kazaBolumu),
      ...(k.isTanimi ? [_okWordTekliSatir('Yapılan İş', k.isTanimi)] : []),
      ...kisiSatiri,
      ...tehlikeliMaddeSatiri,
      ...yaralanmaSatiri,
      ...kayipGunSatiri,
      ...((k.fkO && k.fkF && k.fkS) ? [_okWordTekliSatir('Fine-Kinney (O/F/Ş/RP)', `O: ${k.fkO}  F: ${k.fkF}  Ş: ${k.fkS}  RP: ${_okRpRozet(fkRP)}`)] : [])
    ])] },
    { baslik: p.ozet, doluMu: true, docx: [
      ...(p.not ? [_okWordNot(p.not)] : []),
      _okWordMetinKutusu(k.aciklama),
      ...(k.potansiyelSonuc ? [_okWordBaslik(p.potansiyel), _okWordMetinKutusu(k.potansiyelSonuc)] : [])
    ] },
    { baslik: p.foto, doluMu: fotolar.length > 0, docx: fotoDocx },
    { baslik: 'Yasal Bildirim ve Sağlık Süreci', doluMu: p.tur === 'is-kazasi' || yasalDoluMu, docx: yasalDoluMu ? yasalDocx : [_okWordNot('SGK bildirim tarihi girilmemiştir. İş kazası, kazadan sonraki 3 iş günü içinde SGK\'ya bildirilmelidir.')] },
    { baslik: p.kronoloji, doluMu: kronoloji.length > 0, docx: kronolojiDocx },
    { baslik: 'Tanık İfadeleri', doluMu: tanikIfadeleri.length > 0, docx: tanikDocx },
    { baslik: p.analiz, doluMu: analiz5n1kDoluMu, docx: analiz5n1kDocx },
    { baslik: 'Doğrudan ve Kök Nedenler', doluMu: nedenDoluMu, docx: nedenDocx },
    { baslik: 'Risk Değerlendirmesiyle İlişki', doluMu: riskDoluMu, docx: riskDocx },
    { baslik: 'İlgili Mevzuat', doluMu: mevzuatSatirlari.length > 0, docx: mevzuatDocx },
    { baslik: p.faaliyet, doluMu: aksiyonlar.length > 0, docx: aksiyonDocx },
    { baslik: 'Bildirene Geri Bildirim', doluMu: geriDoluMu, docx: geriDocx },
    { baslik: 'Sonuç ve Değerlendirme', doluMu: !!k.sonucDegerlendirme, docx: [_okWordMetinKutusu(k.sonucDegerlendirme)] },
    { baslik: 'Dağıtım ve Ekler', doluMu: dagitimDoluMu, docx: dagitimDocx }
  ];

  // ---- Üst bilgi tablosu (gövdenin başı) ----
  const sure = [gunAyYil(k.sorusturmaBaslangic), gunAyYil(k.sorusturmaBitis)].filter(Boolean).join(' – ');
  const durumMetni = k.durum === 'Kapalı' ? ('Kapalı' + (k.kapanisTarihi ? ' (' + gunAyYil(k.kapanisTarihi) + ')' : '')) : (k.durum || 'Açık');
  const ustBilgiTablosu = _okWordTablo([
    _okWordIkiliSatir('Rapor No', k.kayitNo, 'Rapor Tarihi', bugun),
    _okWordIkiliSatir('Hazırlayan', [k.hazirlayanAdi, k.hazirlayanUnvan].filter(Boolean).join(' – '), 'Kayıt Durumu', durumMetni),
    _okWordIkiliSatir(p.sinifEtiket, p.tur === 'is-kazasi' ? _okKazaSinifiMetni(k) : (k.kazaSinifi || k.olayTipi), p.sureEtiket, sure)
  ]);

  // ---- İmzalar: her kişiye ayrı kutu (ad, unvan, imza ve tarih alanı) ----
  // İş kazasında ekip yoksa boş bir ekip kutusu bırakılır (soruşturma ekip
  // işidir); bildirimlerde boş ekip kutusu yerine bildiren kişinin imzası gelir.
  const ekipUyeleri = olayEkipUyeleriniGetir(k);
  const ekipImzalari = ekipUyeleri.length
    ? ekipUyeleri.map(u => [u.adSoyad, u.unvan || p.ekip])
    : (p.tur === 'is-kazasi' ? [['', p.ekip]] : []);
  const bildirenImzasi = bildirimMi && k.adSoyad && !/^İsimsiz/i.test(k.adSoyad) ? [[k.adSoyad, 'Bildiren']] : [];
  const imzalar = [
    ...bildirenImzasi,
    [k.hazirlayanAdi, k.hazirlayanUnvan || (p.tur === 'tehlike' ? 'Değerlendiren' : 'Hazırlayan')],
    ...ekipImzalari,
    [k.onaylayanAdi, k.onaylayanUnvan || 'Bölüm Yöneticisi']
  ];
  const imzaHucresi = ([ad, unvan]) => new docx.TableCell({
    width: _okYuzde(33), borders: _okWordKenarSet, margins: { top: 80, bottom: 80, left: 100, right: 100 },
    children: [
      new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: ad || '................................', bold: true, size: 19 })] }),
      new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: unvan, size: 17 })] }),
      new docx.Paragraph({ spacing: { before: 420 }, children: [new docx.TextRun({ text: 'İmza:', size: 16, color: '4B5563' })] }),
      new docx.Paragraph({ spacing: { before: 60 }, children: [new docx.TextRun({ text: 'Tarih:  ....... / ....... / ...........', size: 16, color: '4B5563' })] })
    ]
  });
  const bosImzaHucresi = () => new docx.TableCell({ width: _okYuzde(33), borders: { top: _okWordKenarsiz, bottom: _okWordKenarsiz, left: _okWordKenarsiz, right: _okWordKenarsiz }, children: [new docx.Paragraph('')] });
  const imzaSatirlari = [];
  for (let i = 0; i < imzalar.length; i += 3) {
    const dilim = imzalar.slice(i, i + 3);
    imzaSatirlari.push(new docx.TableRow({ cantSplit: true, children: [...dilim.map(imzaHucresi), ...Array.from({ length: 3 - dilim.length }, bosImzaHucresi)] }));
  }
  const imzaTablosu = new docx.Table({ width: _okYuzde(100), borders: _okWordKenarsizSet, rows: imzaSatirlari });

  const logo = await _okLogoGetir(110, 48);
  const cocuklar = [
    ustBilgiTablosu,
    ..._okWordBolumleriBirlestir(bolumler),
    new docx.Paragraph({
      keepNext: true, spacing: { before: 320, after: 120 },
      border: { bottom: { style: docx.BorderStyle.SINGLE, size: 6, color: _OK_RENK, space: 2 } },
      children: [new docx.TextRun({ text: 'ONAY VE İMZALAR', bold: true, size: 22 })]
    }),
    imzaTablosu
  ];

  const doc = new docx.Document({
    styles: { default: { document: { run: { font: 'Calibri', size: 20, color: _OK_RENK } } } },
    sections: [{
      properties: { page: { size: { orientation: docx.PageOrientation.PORTRAIT }, margin: { top: 600, right: 720, bottom: 720, left: 720, header: 300 } } },
      headers: { default: _okWordUstBilgi(p.baslik, logo, firma ? firma.ad : '') },
      footers: {
        default: new docx.Footer({
          children: [new docx.Paragraph({
            alignment: docx.AlignmentType.CENTER,
            children: [new docx.TextRun({ text: [firma ? firma.ad : '', k.kayitNo].filter(Boolean).join(' • '), size: 15, color: '64748B' })]
          })]
        })
      },
      children: cocuklar
    }]
  });

  const blob = await docx.Packer.toBlob(doc);
  saveAs(blob, `${p.dosya}_${(k.kayitNo || id).replace(/[\\/]/g, '-')}.docx`);
}
