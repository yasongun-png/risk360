// İSG Kurulu üye atama yazısı (Word). Hem Üye Atamaları sekmesi hem toplantı
// detayındaki "Atama" düğmesi bunu kullanır. Görev ve sorumluluklar yazının
// parçasıdır (kullanıcı isteği: "görev ve sorumluluklar mutlaka belirt").

function _atmParagraf(metin, secenek = {}) {
  const { bold, size = 18, color, ...geri } = secenek;
  return new docx.Paragraph(Object.assign({ spacing: { after: 60 } }, geri, { children: [new docx.TextRun({ text: metin, bold, size, color, font: 'Calibri' })] }));
}
function _atmBaslik(metin) { return _atmParagraf(metin, { bold: true, size: 19, color: '1E3A5F', keepNext: true, spacing: { before: 110, after: 40 } }); }
function _atmMadde(metin, no) { return _atmParagraf(`${no}.\t${metin}`, { indent: { left: 340, hanging: 340 }, tabStops: [{ type: docx.TabStopType.LEFT, position: 340 }], spacing: { after: 16 } }); }

function _atmTablo(satirlar) {
  const hucre = (metin, baslik) => new docx.TableCell({
    width: { size: baslik ? 2900 : 6900, type: docx.WidthType.DXA },
    shading: baslik ? { fill: 'E8EEF5' } : undefined,
    margins: { top: 25, bottom: 25, left: 100, right: 100 },
    children: [_atmParagraf(metin || '-', { bold: baslik, spacing: { after: 0 } })]
  });
  return new docx.Table({
    width: { size: 9800, type: docx.WidthType.DXA }, columnWidths: [2900, 6900],
    rows: satirlar.map(([e, d]) => new docx.TableRow({ cantSplit: true, children: [hucre(e, true), hucre(d)] }))
  });
}

function _atmImzaTablosu(kutular) {
  return new docx.Table({
    width: { size: 9800, type: docx.WidthType.DXA }, columnWidths: [4900, 4900],
    rows: [new docx.TableRow({ cantSplit: true, height: { value: 1400, rule: docx.HeightRule.ATLEAST }, children: kutular.map(satirlar => new docx.TableCell({
      width: { size: 4900, type: docx.WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 },
      children: satirlar.map((s, i) => _atmParagraf(s, { bold: i < 2, alignment: docx.AlignmentType.CENTER, spacing: { after: 40 } }))
    })) })]
  });
}

// Firma logosu solda, firma adı ve yazı başlığı sağında (kullanıcı isteği:
// "kurul atamalarında logo da olsun"). Logo yoksa yalnızca metin basılır.
function _atmUstBaslik(logo, satirlar) {
  if (!logo) return satirlar;
  const yok = { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const kenar = { top: yok, bottom: yok, left: yok, right: yok };
  const hucre = (genislik, children) => new docx.TableCell({ width: { size: genislik, type: docx.WidthType.DXA }, borders: kenar, verticalAlign: docx.VerticalAlign.CENTER, margins: { left: 0, right: 120 }, children });
  return [new docx.Table({
    width: { size: 9800, type: docx.WidthType.DXA }, columnWidths: [1700, 8100], layout: docx.TableLayoutType.FIXED,
    borders: Object.assign({ insideHorizontal: yok, insideVertical: yok }, kenar),
    rows: [new docx.TableRow({ cantSplit: true, children: [
      hucre(1700, [new docx.Paragraph({ children: [new docx.ImageRun({ data: logo.veri, transformation: { width: logo.gen, height: logo.yuk } })] })]),
      hucre(8100, satirlar)
    ] })]
  }), _atmParagraf('', { size: 4, spacing: { after: 0 } })];
}

function _atamaYazisiBolumu(a, logo) {
  const kat = kurulUyeKategorisi(a.kuruldakiGorev);
  const yedek = kurulUyeYedekMi(a.kuruldakiGorev);
  const baskanMi = kat.kod === 'baskan';
  const noktali = '…… / …… / ………';
  const tarih = a.atamaTarihi ? gunAyYil(a.atamaTarihi) : noktali;
  const baskan = kurulAtamalariGetir(true).find(x => kurulUyeKategorisi(x.kuruldakiGorev).kod === 'baskan');
  // Başkanın kendi yazısını işveren imzalar; ad bilinmiyorsa boş bırakılır.
  const atayan = a.atayan || (baskanMi ? '' : (a.baskanAdi || (baskan && baskan.adSoyad) || ''));
  const secildi = a.belirlemeYontemi === 'Seçim';
  const yontemMetni = secildi
    ? `Seçim${a.secimTarihi ? ' (' + gunAyYil(a.secimTarihi) + ')' : ''}`
    : (a.belirlemeYontemi === 'Atama' ? 'İşveren / işveren vekili tarafından atama' : '');
  const sorumluluklar = (yedek ? [KURUL_YEDEK_SORUMLULUGU] : []).concat(KURUL_UYE_SORUMLULUKLARI);
  const bilgiler = [
    ['Adı Soyadı', a.adSoyad],
    ['Unvanı / Birimi', [a.unvan, a.birim].filter(Boolean).join(' / ')],
    ['Kuruldaki Görevi', a.kuruldakiGorev || 'Üye'],
    ['Yönetmelikteki Karşılığı', kat.bent ? `${kat.ad} — ${kat.bent}${yedek ? ', yedek üye (Madde 6/6)' : ''}` : kat.ad]
  ];
  if (yontemMetni) bilgiler.push(['Belirlenme Şekli', yontemMetni]);
  bilgiler.push(['Görev Başlangıç Tarihi', tarih]);

  return {
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 680, right: 1050, bottom: 560, left: 1050 } } },
    children: [
      // Başlık düzeni Acil Durum görevlendirme yazısıyla aynı (kullanıcı isteği).
      ..._atmUstBaslik(logo, [
      _atmParagraf(_atmFirmaAdi(), { bold: true, size: 26, spacing: { after: 20 } }),
      _atmParagraf('İş Sağlığı ve Güvenliği Birimi', { size: 20, spacing: { after: 20 } }),
      _atmParagraf('İŞ SAĞLIĞI VE GÜVENLİĞİ KURULU ÜYE ATAMA YAZISI', { bold: true, size: 24, spacing: { after: 80 } }),
      _atmParagraf(`Tarih: ${tarih}    |    Konu: İSG Kurulu Üye Ataması${a.atamaNo ? '    |    Atama No: ' + a.atamaNo : ''}    |    Revizyon: 00`, { size: 18, color: '475569', spacing: { after: logo ? 0 : 100 } })
      ]),
      _atmTablo(bilgiler),
      _atmParagraf(
        `Sayın ${a.adSoyad}, 6331 sayılı İş Sağlığı ve Güvenliği Kanunu'nun 22. maddesi ve İş Sağlığı ve Güvenliği Kurulları Hakkında Yönetmelik ` +
        `uyarınca işyerimiz İş Sağlığı ve Güvenliği Kurulu'nda "${a.kuruldakiGorev || 'Üye'}" olarak ${secildi ? 'seçilmiş bulunmaktasınız' : 'görevlendirilmiş bulunmaktasınız'}. ` +
        'Görev ve sorumluluklarınız aşağıda belirtilmiştir.',
        { alignment: docx.AlignmentType.JUSTIFIED, spacing: { before: 140, after: 60 } }),
      _atmBaslik('GÖREV TANIMI'),
      ...kurulAtamaGorevleri(a).map((g, i) => _atmMadde(g, i + 1)),
      _atmBaslik('KURULUN GÖREV VE YETKİLERİ (Yönetmelik Madde 8)'),
      _atmParagraf('Üye, kurulun aşağıdaki çalışmalarına katılır:', { spacing: { after: 30 }, keepNext: true }),
      ...KURUL_ORTAK_GOREVLER.map((g, i) => _atmMadde(g, i + 1)),
      _atmBaslik('ÜYENİN SORUMLULUK VE YÜKÜMLÜLÜKLERİ'),
      ...sorumluluklar.map((g, i) => _atmMadde(g, i + 1)),
      _atmBaslik('GÜVENCE'),
      _atmParagraf(KURUL_UYE_GUVENCESI, { alignment: docx.AlignmentType.JUSTIFIED }),
      _atmParagraf('Görev ve sorumluluklarımı okudum, anladım. Yazının bir nüshasını teslim aldım.', { bold: true, keepNext: true, spacing: { before: 140, after: 100 } }),
      _atmImzaTablosu([
        [baskanMi ? 'İŞVEREN' : 'İŞVEREN VEKİLİ', atayan || ' ', baskanMi || a.atayan ? ' ' : 'Kurul Başkanı', `Tarih: ${tarih}`, 'İmza:'],
        ['TEBELLÜĞ EDEN ÜYE', a.adSoyad, a.unvan || '', `Tarih: ${a.tebligTarihi ? gunAyYil(a.tebligTarihi) : noktali}`, 'İmza:']
      ])
    ]
  };
}

function _atmFirmaAdi() {
  const f = typeof aktifFirmaGetir === 'function' ? aktifFirmaGetir() : null;
  return ((f && f.ad) || '').toLocaleUpperCase('tr-TR');
}

async function kurulAtamaYazisiWordOlustur(atamalar, indir = true) {
  if (!atamalar.length) { alert('Atama yazısı üretilecek üye yok.'); return null; }
  const firma = aktifFirmaGetir();
  const logoRef = firma ? firmaLogoGetir(firma.id) : '';
  const logo = await _kfGorselSigdir(logoRef ? await fotoBuyukCoz(logoRef) : '', _kfPx(26), _kfPx(20)); // bkz. karar-formu.js
  const doc = new docx.Document({ sections: atamalar.map(a => _atamaYazisiBolumu(a, logo)) });
  const blob = await docx.Packer.toBlob(doc);
  const ad = atamalar.length === 1
    ? `Kurul_Atama_Yazisi_${(atamalar[0].adSoyad || 'kisi').replace(/[^\p{L}\p{N}]+/gu, '_')}.docx`
    : 'Kurul_Atama_Yazilari.docx';
  if (indir) saveAs(blob, ad);
  return blob;
}

// Toplantı detayındaki "Atama" düğmesi: kişinin atama kaydı varsa o, yoksa imza
// satırındaki bilgiler kullanılır; atayan toplantının kurul başkanıdır.
async function atamaYazisiWordOlustur(imzaId) {
  const imza = toplantiImzalariniGetir(_toplantiId).find(i => i.id === imzaId);
  if (!imza) return;
  const kayit = kurulAtamalariGetir(true).find(a => _atamaAdNormal(a.adSoyad) === _atamaAdNormal(imza.adSoyad));
  await kurulAtamaYazisiWordOlustur([Object.assign({}, kayit || kurulAtamaOlustur(imza), { baskanAdi: toplantiBaskanSekreterGetir(_toplantiId).baskan })]);
}
