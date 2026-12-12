// İSG Kurulu çıktıları: Toplantı Daveti (Word), Kurul Raporu (Word/PDF),
// Konu Başlıkları (Word), PPTX. Eski üretim uygulamasındaki (isg-kurul-standalone-*.html)
// docx.js / pptxgenjs / html2pdf.js kütüphaneleriyle aynı çıktı türleri üretilir;
// içerik risk360'ın kendi (daha sade) toplantı/karar/olay/imza veri
// modeline uyarlanmıştır (BAĞFAŞ'a özel logo/marka içeriği taşınmadı — çok
// kiracılı yapı gereği, bkz. [[risk360-architecture]]).

function _ciktiKacir(v) {
  return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function _ciktiDonemMetni(toplanti) {
  const kaynak = toplanti.donem ? toplanti.donem + '-01' : toplanti.tarih;
  if (!kaynak) return '—';
  const d = new Date(kaynak + 'T00:00:00');
  if (isNaN(d)) return '—';
  return d.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }).toUpperCase();
}

function _ciktiTarihSaat(toplanti) {
  if (!toplanti.tarih) return '—';
  const tarih = new Date(toplanti.tarih + 'T00:00:00').toLocaleDateString('tr-TR');
  return toplanti.saat ? `${tarih} ${toplanti.saat}` : tarih;
}

function _ciktiKararVerisi(toplantiId) {
  // Raporlar salt okunur olmalı: devredenTamamlandiGosterildi bayrağını
  // işaretlemeyen saf sürüm kullanılır (bkz. service.js).
  return toplantiKararGruplariniGetir(toplantiId);
}

// Boş bırakılmış rapor alanları için KURUL_RAPOR_VARSAYILANLARI'ndan hazır
// metin kullanır (bkz. model.js) — böylece hiçbir alan doldurulmasa bile
// rapor boş/amatör görünmez (eski üretim uygulamasındaki ISG_RAPOR_CONFIG
// davranışıyla aynı).
function _varsayilanliMetin(deger, anahtar) {
  const temiz = (deger || '').trim();
  return temiz || KURUL_RAPOR_VARSAYILANLARI[anahtar] || '';
}

// Çalışanların Görüş ve Önerileri serbest metindir; her satır bir maddedir (baştaki "-", "•", "1." gibi
// işaretler atılır). Satırda "|" varsa solu konu (görüş/öneri), sağı konuşulanlar, kararlar ve takip yöntemidir; yoksa ikinci
// sütun boş kalır. Çıktılarda iki sütunlu tablo olarak gösterilir: [{ gorus, konusulacak }].
function _gorusMaddeleri(metin) {
  const maddeler = String(metin || '').split('\n')
    .map(satir => satir.trim().replace(/^([-–—•*·]|\d+\s*[.)])\s*/, '').trim())
    .filter(Boolean)
    .map(satir => {
      const i = satir.indexOf('|');
      return i === -1 ? { gorus: satir, konusulacak: '' } : { gorus: satir.slice(0, i).trim(), konusulacak: satir.slice(i + 1).trim() };
    });
  return maddeler.length ? maddeler : [{ gorus: _varsayilanliMetin('', 'gorusler'), konusulacak: '' }];
}

const GORUS_TABLO_BASLIKLARI = ['Konu', 'Konuşulanlar, Kararlar, Takip Yöntemi'];
const _gorusSatirlari = metin => _gorusMaddeleri(metin).map((g, i) => [`${i + 1}. ${g.gorus}`, g.konusulacak]);

// ==================== 1) TOPLANTI DAVETİ (WORD) ====================

// indir=false: dosyayı indirmez, { blob, dosyaAdi } döner — "Toplantı Daveti
// Mail Gönder" Word'ü buluta yükleyip mailde link olarak paylaşır
// (bkz. toplanti-ui.js davetMailGonder).
async function toplantiDavetiWordOlustur(indir = true) {
  const toplanti = toplantiIdIleGetirRepo(_toplantiId);
  if (!toplanti) return null;

  const katilimcilar = toplantiImzalariniGetir(_toplantiId);
  const gundem = toplanti.gundem || [];

  const doc = new docx.Document({
    sections: [{
      // Kullanıcı isteği: davet tek sayfaya sığmalı (imza satırları
      // genişletildikçe taştı) — kenar boşlukları daraltıldı (0.5in) ve
      // boş paragraf ayraçları küçük "spacing.after" değerleriyle
      // değiştirildi ki yer kazanılsın, imza satırı yüksekliği yine de
      // genişletilmiş kalsın.
      properties: { page: { margin: { top: 720, right: 720, bottom: 720, left: 720 } } },
      children: [
        new docx.Paragraph({
          alignment: docx.AlignmentType.CENTER,
          spacing: { after: 200 },
          children: [new docx.TextRun({ text: 'TOPLANTI DAVETİ', bold: true, size: 32 })]
        }),
        new docx.Paragraph({
          spacing: { after: 200 },
          children: [new docx.TextRun({
            text: `İş Sağlığı ve Güvenliği Kurulumuzun ${_ciktiDonemMetni(toplanti)} toplantısı, ${_ciktiTarihSaat(toplanti)} tarihinde ${toplanti.yer || ''} yapılacaktır. Bilgilerinize sunar, toplantıya tüm kurul üyelerinin katılımını rica ederiz.`
          })]
        }),
        new docx.Paragraph({ spacing: { after: 100 }, children: [new docx.TextRun({ text: 'GÜNDEM', bold: true })] }),
        // Not (2026-08-04): burada eskiden 2 sabit (hardcoded) gündem maddesi
        // ("Bir önceki toplantıda alınan kararların gözden geçirilmesi" ve
        // "...ramak kala, iş kazalarının... görüşülmesi") toplantı.gundem'in
        // ÖNÜNE ekleniyordu — ama VARSAYILAN_GUNDEM_MADDELERI (bkz. ui.js)
        // zaten neredeyse birebir aynı iki maddeyle başlıyor, bu da davette
        // her zaman madde tekrarına yol açıyordu (kullanıcı tespiti). Artık
        // toplantının gerçek gündem listesi tek kaynak, 1'den başlar.
        // "Olaylar" maddesinin altına, toplantı tarihine kadar olan olayların
        // kısa dökümü eklenir (kullanıcı isteği: "toplantı tarihine kadar
        // olan olayları da gündeme ekleyelim") — bkz. service.js
        // toplantiOlaylarGundemMetni.
        ...gundem.flatMap((g, i) => {
          const satirlar = [new docx.Paragraph({ spacing: { after: 60 }, children: [new docx.TextRun({ text: `${i + 1}) ${g.baslik}`, bold: true })] })];
          if (/^olaylar/i.test(g.baslik.trim())) {
            const olaylarMetni = toplantiOlaylarGundemMetni(toplanti.id);
            if (olaylarMetni) {
              satirlar.push(new docx.Paragraph({
                indent: { left: 300 },
                spacing: { after: 60 },
                children: [new docx.TextRun({ text: olaylarMetni, italics: true, size: 18 })]
              }));
            }
          }
          return satirlar;
        }),
        new docx.Paragraph({ text: '', spacing: { after: 140 } }),
        new docx.Table({
          width: { size: 100, type: docx.WidthType.PERCENTAGE },
          rows: [
            // Kullanıcı isteği (3. düzeltme): GÖREVİ biraz genişletildi, İMZA
            // daraltıldı. 19 katılımcılık listede 600 twip taban satır
            // yüksekliği (önceki tur) sayfa sınırına tam denk gelip taşmaya
            // devam ediyordu — güvenli pay bırakmak için 400 twip'e indirildi
            // (yine de eski varsayılan 350'den biraz daha ferah, ve GÖREVİ
            // genişlediği için 2 satıra taşma da daha az olacak).
            new docx.TableRow({ cantSplit: true,
              children: [
                ['ADI VE SOYADI', 30], ['GÖREVİ', 38], ['İMZA', 32]
              ].map(([baslik, genislik]) =>
                new docx.TableCell({ width: { size: genislik, type: docx.WidthType.PERCENTAGE }, children: [new docx.Paragraph({ keepNext: true, spacing: { before: 120, after: 120 }, children: [new docx.TextRun({ text: baslik, bold: true })] })] })
              )
            }),
            ...katilimcilar.map((k, i) => new docx.TableRow({ cantSplit: true,
              height: { value: 400, rule: docx.HeightRule.ATLEAST },
              children: [
                new docx.TableCell({ children: [new docx.Paragraph({ keepNext: true, text: `${i + 1}) ${k.adSoyad}`, spacing: { before: 60, after: 60 } })] }),
                new docx.TableCell({ children: [new docx.Paragraph({ keepNext: true, text: k.unvan || '', spacing: { before: 60, after: 60 } })] }),
                new docx.TableCell({ children: [new docx.Paragraph({ keepNext: true, text: '', spacing: { before: 60, after: 60 } })] })
              ]
            }))
          ]
        })
      ]
    }]
  });

  const blob = await docx.Packer.toBlob(doc);
  const dosyaAdi = `Toplanti_Daveti_${toplanti.toplantiNo}.docx`;
  if (indir) saveAs(blob, dosyaAdi);
  return { blob, dosyaAdi };
}

// ==================== 1) TOPLANTI TAKVİM DAVETİ (.ics) ====================

// Kullanıcı isteği: Outlook'taki "Toplantı" (toplantı talebi) penceresinin
// gerekli katılımcılar/başlık/tarih-saat/konum/açıklama alanlarıyla hazır
// açılması — statik uygulama Outlook'a doğrudan bağlanamadığından, aynı
// bilgileri taşıyan bir takvim dosyası (.ics, METHOD:REQUEST) üretilir; Outlook'ta
// açılınca katılımcılar "Gerekli" satırında dolu bir toplantı olarak gelir ve
// "Gönder" ile gerçek toplantı talebi olarak iletilir.
function _icsMetinKacir(m) {
  return String(m || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

function _icsSatirKatla(satir) {
  const parcalar = [];
  let kalan = satir;
  while (kalan.length > 70) { parcalar.push(kalan.slice(0, 70)); kalan = ' ' + kalan.slice(70); }
  parcalar.push(kalan);
  return parcalar.join('\r\n');
}

function toplantiTakvimDavetiOlustur(organizatorEposta) {
  const toplanti = toplantiIdIleGetirRepo(_toplantiId);
  if (!toplanti || !toplanti.tarih) { alert('Toplantı tarihi girilmemiş.'); return; }

  const [ss, dd] = (toplanti.saat || '14:00').split(':').map(Number);
  const baslangic = new Date(`${toplanti.tarih}T${String(ss || 0).padStart(2, '0')}:${String(dd || 0).padStart(2, '0')}:00`);
  const bitis = new Date(baslangic.getTime() + 60 * 60000);
  const bicim = d => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`;

  const gundem = (kurulGundemSirala(toplanti.gundem || [])).map((g, i) => `${i + 1}) ${g.baslik}`).join('\n');
  const aciklama = `İş Sağlığı ve Güvenliği Kurulu toplantısı (${_ciktiDonemMetni(toplanti)}).\n\nGÜNDEM\n${gundem || '-'}`;
  const katilimcilar = toplantiImzalariniGetir(_toplantiId).filter(i => i.eposta);

  const satirlar = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Risk360//Kurul Toplanti Daveti//TR', 'CALSCALE:GREGORIAN', 'METHOD:REQUEST',
    'BEGIN:VEVENT',
    `UID:kurul-${toplanti.id}@risk360`,
    `DTSTAMP:${bicim(new Date())}`,
    `DTSTART:${bicim(baslangic)}`,
    `DTEND:${bicim(bitis)}`,
    `SUMMARY:${_icsMetinKacir(toplanti.baslik || ('İSG Kurulu Toplantısı - ' + toplanti.toplantiNo))}`,
    `LOCATION:${_icsMetinKacir(toplanti.yer || '')}`,
    `DESCRIPTION:${_icsMetinKacir(aciklama)}`,
    organizatorEposta ? `ORGANIZER:mailto:${organizatorEposta}` : null,
    ...katilimcilar.map(k => `ATTENDEE;CN="${String(k.adSoyad).replace(/"/g, '')}";ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:${k.eposta}`),
    'STATUS:CONFIRMED', 'SEQUENCE:0', 'TRANSP:OPAQUE',
    'END:VEVENT', 'END:VCALENDAR'
  ].filter(Boolean).map(_icsSatirKatla);

  const blob = new Blob([satirlar.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
  saveAs(blob, `Toplanti_Daveti_${toplanti.toplantiNo}.ics`);
  return katilimcilar.length;
}

// Bu toplantının kararlarında VEYA devreden kararlarda oy dökümü (Kabul/Ret/
// Çekimser) boş olan varsa rapor oluşturmadan önce kullanıcıyı uyarır —
// kullanıcı isteği: "oy kısmı doldurulmadı ise rapor yazdırırken beni uyarsın".
// Onaylarsa true döner (rapor devam eder), iptal ederse false (çağıran fonksiyon
// hiçbir dosya üretmeden çıkar). Word/PDF/PPTX üçünde de ortak kullanılır.
async function _oyEksikKontrolVeUyar(yeni, devreden) {
  const eksikYeni = yeni.filter(k => !kararOyDokumMetni(k));
  const eksikDevreden = devreden.filter(k => !kararOyDokumMetni(k));
  if (!eksikYeni.length && !eksikDevreden.length) return true;
  const satirlar = [];
  if (eksikYeni.length) satirlar.push(`Bu toplantının kararları: ${eksikYeni.map(k => k.kararNo).join(', ')}`);
  if (eksikDevreden.length) satirlar.push(`Devreden kararlar: ${eksikDevreden.map(k => k.kararNo).join(', ')}`);
  return onayModali(`Aşağıdaki kararlarda oy dökümü (Kabul/Ret/Çekimser) girilmemiş:\n\n${satirlar.join('\n')}\n\nYine de rapor oluşturulsun mu?`, 'Yine de Oluştur');
}

// ==================== TARANMIŞ BELGE SAYFALARI (Word raporu) ====================
// Kullanıcı isteği: imzalı toplantı daveti ve imza listesi taranıp yüklenir; raporda
// "Yasal Düzenleme"den hemen önce her biri bir sayfa olarak yer alır. PDF ise tüm
// sayfaları pdf.js ile görüntüye çevrilir; fotoğraf ise tek sayfadır.
async function _taramaSayfalari(referans) {
  if (!referans) return [];
  // Çok sayfalı tarama "fotoref:a|fotoref:b" biçiminde saklanır (bkz. toplanti-ui.js _ktTaramaDosyasiIsle).
  if (String(referans).includes('|')) {
    const sonuc = [];
    for (const r of String(referans).split('|')) sonuc.push(...await _taramaSayfalari(r));
    return sonuc;
  }
  const dataUrl = await fotoBuyukCoz(referans);
  if (!dataUrl) return [];
  const pngBayt = tuval => new Promise(coz => tuval.toBlob(b => b.arrayBuffer().then(buf => coz(new Uint8Array(buf))), 'image/png'));
  if (dataUrl.startsWith('data:application/pdf')) {
    if (typeof pdfjsLib === 'undefined') throw new Error('PDF görüntüleyici yüklenemedi (internet bağlantısını kontrol edin).');
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const ikili = atob(dataUrl.split(',')[1]);
    const veri = new Uint8Array(ikili.length);
    for (let i = 0; i < ikili.length; i++) veri[i] = ikili.charCodeAt(i);
    const pdf = await pdfjsLib.getDocument({ data: veri }).promise;
    const sayfalar = [];
    for (let no = 1; no <= pdf.numPages; no++) {
      const sayfa = await pdf.getPage(no);
      const gorunum = sayfa.getViewport({ scale: 1.6 });
      const tuval = document.createElement('canvas');
      tuval.width = gorunum.width; tuval.height = gorunum.height;
      await sayfa.render({ canvasContext: tuval.getContext('2d'), viewport: gorunum }).promise;
      sayfalar.push({ bytes: await pngBayt(tuval), w: gorunum.width, h: gorunum.height });
    }
    return sayfalar;
  }
  const olcu = await _fotoOlcuOku(dataUrl);
  const bytes = await _wordGorselBaytlari(dataUrl);
  return bytes && olcu ? [{ bytes, w: olcu.w, h: olcu.h }] : [];
}

// Tek bir taranmış belgenin sayfaları (hata olursa kullanıcı uyarılır, boş döner).
async function _taramaSayfalariGuvenli(referans) {
  try { return await _taramaSayfalari(referans); }
  catch (hata) { console.error('Taranmış belge eklenemedi:', hata); alert('Taranmış belge rapora eklenemedi: ' + (hata.message || hata)); return []; }
}

// Kullanıcı isteği (2026-12-12): "imzalı toplantı daveti ve imza listesini
// eklediğimde mevcut imza listesi sayfasını, boş olanı bu imzalı ile
// değiştirsin, toplantı davetini de en sona koysun". Her belge kendi
// numarasız bölümünde (section) yer alır: imza listesi boş imza sayfasının
// yerinde, davet raporun en sonunda. Her sayfa tam sayfa, oran korunarak.
// baslik verilirse (2026-12-12: "imza listesi eklense bile 13) İmza Listesi –
// Toplantı Tarihi başlığı mavi renkte üstte kalsın") ilk sayfanın üstüne aynı
// HEADING_2 başlığı konur ve o sayfadaki görüntü başlığa yer kalacak kadar küçültülür.
function _taramaBolumu(sayfalar, baslik) {
  if (!sayfalar || !sayfalar.length) return null;
  const baslikParagrafi = baslik ? [new docx.Paragraph({ text: baslik, heading: docx.HeadingLevel.HEADING_2 })] : [];
  return {
    properties: { type: docx.SectionType.NEXT_PAGE, page: { size: { orientation: docx.PageOrientation.PORTRAIT }, margin: { ...KURUL_WORD_SAYFA_KENARLARI, footer: 200 } } },
    footers: { default: new docx.Footer({ children: [new docx.Paragraph({ children: [new docx.TextRun({ text: '', size: 2 })] })] }) },
    // Sayfa sonu boş paragrafla değil pageBreakBefore ile verilir (boş sayfa oluşmasın);
    // bölümün ilk sayfası zaten yeni sayfada başlar.
    children: [...baslikParagrafi, ...sayfalar.map((s, i) => {
      const oran = Math.min(690 / s.w, (i === 0 && baslik ? 890 : 940) / s.h);
      return new docx.Paragraph({
        pageBreakBefore: i > 0,
        alignment: docx.AlignmentType.CENTER,
        children: [new docx.ImageRun({ data: s.bytes, transformation: { width: Math.round(s.w * oran), height: Math.round(s.h * oran) } })]
      });
    })]
  };
}

// PDF (html2pdf) için taranmış sayfaları data URL olarak verir.
async function _taramaDataUrlleri(referans) {
  const sayfalar = await _taramaSayfalariGuvenli(referans);
  return Promise.all(sayfalar.map(s => new Promise(coz => {
    const okuyucu = new FileReader();
    okuyucu.onload = () => coz(okuyucu.result);
    okuyucu.readAsDataURL(new Blob([s.bytes], { type: 'image/png' }));
  })));
}

// ==================== 2) KURUL RAPORU (WORD) ====================

// Kullanıcı isteği: "iş kazası verilerinde sıklık hızı, LTR vb. yerine aylık
// kaza sayıları grafiği koyabiliriz, bir sayfa" — Word raporunda docx.js yerel
// grafik üretemediğinden, aylık kaza sayıları sütun grafiği canvas ile çizilip
// PNG olarak eklenir (PPTX'te yerel grafik kullanılır).
function _kazaAylikGrafikPngOlustur(aylikDagilim, yil) {
  // Kullanıcı isteği (2026-12-10): aylık iş günü kaybı da gösterilsin — alt alta
  // iki panel (kaza sayısı / kayıp gün), ölçekler farklı olduğu için ayrı.
  const G = 1400, Y = 1150;
  const tuval = document.createElement('canvas');
  tuval.width = G; tuval.height = Y;
  const c = tuval.getContext('2d');
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, G, Y);

  c.fillStyle = '#111827'; c.font = 'bold 34px Arial'; c.textAlign = 'center';
  c.fillText(`${yil} Yılı Aylık İş Kazası Sayıları ve İş Günü Kaybı`, G / 2, 52);

  const sol = 40, sag = 40;
  const cizimG = G - sol - sag;
  const kolonG = cizimG / aylikDagilim.length;
  const panel = (ust, cizimY, baslik, alan, renk) => {
    c.textAlign = 'left'; c.fillStyle = '#111827'; c.font = 'bold 28px Arial';
    c.fillText(baslik, sol, ust - 40);
    const degerler = aylikDagilim.map(a => Number(a[alan]) || 0);
    const tavan = Math.max(1, ...degerler) * 1.2;
    aylikDagilim.forEach((a, i) => {
      const deger = Number(a[alan]) || 0;
      const x = sol + i * kolonG + kolonG * 0.2;
      const w = kolonG * 0.6;
      const h = (deger / tavan) * cizimY;
      c.fillStyle = renk;
      c.fillRect(x, ust + cizimY - h, w, h);
      c.textAlign = 'center';
      if (deger) { c.fillStyle = renk; c.font = 'bold 26px Arial'; c.fillText(String(deger), x + w / 2, ust + cizimY - h - 10); }
      c.fillStyle = '#374151'; c.font = '22px Arial';
      c.fillText(a.ay, x + w / 2, ust + cizimY + 34);
    });
    c.strokeStyle = '#9ca3af'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(sol, ust + cizimY); c.lineTo(G - sag, ust + cizimY); c.stroke();
  };
  panel(160, 330, 'Aylık İş Kazası Sayısı', 'kazaSayisi', '#1d4ed8');
  panel(680, 330, 'Aylık İş Günü Kaybı (gün)', 'kayipGun', '#c2410c');

  return new Promise(coz => tuval.toBlob(blob => blob.arrayBuffer().then(buf => coz({ veri: new Uint8Array(buf), genislik: 600, yukseklik: Math.round(600 * Y / G) })), 'image/png'));
}

// Kullanıcı isteği: kurulda uygunsuzlukların değerlendirmesi (açılan/kapatılan,
// tamamlama oranı). Aylık AÇILAN ve KAPATILAN uygunsuzluk sayıları gruplu sütun
// grafiği olarak canvas ile çizilir; senkron çalışır (PDF şablonu da kullanır).
function _aylikGrupluGrafikCiz(baslik, aylar, seriler) {
  const G = 1400, Y = 700;
  const tuval = document.createElement('canvas');
  tuval.width = G; tuval.height = Y;
  const c = tuval.getContext('2d');
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, G, Y);

  const sol = 90, sag = 40, ust = 110, alt = 110;
  const cizimG = G - sol - sag, cizimY = Y - ust - alt;
  const enYuksek = Math.max(4, ...seriler.flatMap(se => se.degerler));
  const adim = Math.max(1, Math.ceil(enYuksek / 6));
  const tavan = Math.ceil(enYuksek / adim) * adim;

  c.fillStyle = '#111827'; c.font = 'bold 34px Arial'; c.textAlign = 'center';
  c.fillText(baslik, G / 2, 48);

  // Gösterge
  c.font = '22px Arial'; c.textAlign = 'left';
  let gx = G / 2 - seriler.length * 110;
  seriler.forEach(se => {
    c.fillStyle = se.renk; c.fillRect(gx, 66, 26, 26);
    c.fillStyle = '#374151'; c.fillText(se.ad, gx + 36, 88);
    gx += 240;
  });

  c.textAlign = 'right'; c.strokeStyle = '#e5e7eb'; c.lineWidth = 1;
  for (let v = 0; v <= tavan; v += adim) {
    const y = ust + cizimY - (v / tavan) * cizimY;
    c.beginPath(); c.moveTo(sol, y); c.lineTo(G - sag, y); c.stroke();
    c.fillStyle = '#6b7280'; c.fillText(String(v), sol - 12, y + 8);
  }

  const kolonG = cizimG / aylar.length;
  aylar.forEach((ay, i) => {
    const grupG = kolonG * 0.76;
    const cubukG = grupG / seriler.length;
    seriler.forEach((se, j) => {
      const x = sol + i * kolonG + kolonG * 0.12 + j * cubukG;
      const h = (se.degerler[i] / tavan) * cizimY;
      c.fillStyle = se.renk;
      c.fillRect(x, ust + cizimY - h, cubukG - 4, h);
      c.textAlign = 'center'; c.fillStyle = '#111827'; c.font = 'bold 22px Arial';
      c.fillText(String(se.degerler[i]), x + (cubukG - 4) / 2, ust + cizimY - h - 8);
    });
    c.fillStyle = '#374151'; c.font = '22px Arial'; c.textAlign = 'center';
    c.fillText(ay, sol + i * kolonG + kolonG / 2, ust + cizimY + 36);
  });

  c.strokeStyle = '#9ca3af'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(sol, ust + cizimY); c.lineTo(G - sag, ust + cizimY); c.stroke();

  const dataUrl = tuval.toDataURL('image/png');
  const ikili = atob(dataUrl.split(',')[1]);
  const veri = new Uint8Array(ikili.length);
  for (let i = 0; i < ikili.length; i++) veri[i] = ikili.charCodeAt(i);
  return { dataUrl, veri, genislik: 600, yukseklik: 300 };
}

// ==================== DETAYLI İSG İSTATİSTİKLERİ (iş kazası) ====================
// Kullanıcı isteği: yıllık ve aylık iş kazası, ramak kala kayıtlarıyla ilgili ilk
// sayfalarda detaylı, profesyonel istatistikler (kaza türleri, iş günü kaybı,
// önceki yıllarla kıyaslama). Veri: service.js toplantiDetayliKazaIstatistikleri.
function _istSayi(n, ondalik) {
  if (n == null || Number.isNaN(n)) return '-';
  return Number.isInteger(n) && !ondalik ? String(n) : n.toFixed(ondalik == null ? 2 : ondalik).replace('.', ',');
}

function _istDegisim(bu, onceki) {
  if (bu == null || onceki == null) return '-';
  const fark = bu - onceki;
  if (Math.abs(fark) < 1e-9) return '= 0';
  const yuzde = onceki ? ' (%' + Math.abs((fark / onceki) * 100).toFixed(0) + ')' : '';
  return (fark > 0 ? '▲ +' : '▼ -') + _istSayi(Math.abs(fark)) + yuzde;
}

// [etiket, önceki-2, önceki-1, bu yıl, değişim] satırları — Word ve PPTX tablosu ortak kullanır.
function _istKarsilastirmaSatirlari(kd) {
  const [y2, y1, y0] = kd.yillar;
  const satir = (etiket, alan, ondalik) => [etiket, _istSayi(y2[alan], ondalik), _istSayi(y1[alan], ondalik), _istSayi(y0[alan], ondalik), _istDegisim(y0[alan], y1[alan])];
  return [
    satir('Toplam Olay Bildirimi', 'toplamOlay'),
    satir('İş Kazası Sayısı (Kayıp Günlü + Kısıtlı İş + Tıbbi Tedavi + İlk Yardım)', 'kazaSayisi'),
    satir('   · Kayıp Günlü Kaza', 'lti'),
    satir('   · Kısıtlı İş / Görev Değişikliği', 'dart'),
    satir('   · Tıbbi Tedavi', 'tibbi'),
    satir('   · İlk Yardım', 'ilkYardim'),
    satir('Tehlike Bildirimi', 'tehlikeBildirimi'),
    satir('Maddi Hasar', 'maddiHasar'),
    satir('Toplam İş Günü Kaybı', 'toplamKayipGun'),
    satir('Kayıp Günlü Kaza Başına Ort. Kayıp Gün', 'ortKayipGun', 1),
    satir('Çalışma Saati', 'calismaSaati'),
    satir('Kaza Sıklık Hızı (kayıp günlü kaza x 1.000.000 / çalışma saati)', 'siklikHizi', 2),
    satir('Kaza Ağırlık Oranı (kayıp gün x 1.000.000 / saat)', 'agirlikOrani', 2)
  ];
}

// Pasta (daire) grafik — canvas, senkron. Sol: daire, sağ: açıklamalı gösterge (adet ve yüzde).
function _pastaGrafikCiz(baslik, kayitlar) {
  const G = 1400, Y = 760;
  const RENKLER = ['#1d4ed8', '#dc2626', '#16a34a', '#f59e0b', '#7c3aed', '#0891b2', '#db2777', '#65a30d', '#ea580c', '#475569'];
  const tuval = document.createElement('canvas');
  tuval.width = G; tuval.height = Y;
  const c = tuval.getContext('2d');
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, G, Y);
  c.fillStyle = '#111827'; c.font = 'bold 34px Arial'; c.textAlign = 'center';
  c.fillText(baslik, G / 2, 56);
  const toplam = kayitlar.reduce((t, k) => t + k.sayi, 0);
  if (!toplam) {
    c.fillStyle = '#6b7280'; c.font = '26px Arial'; c.fillText('Kayıt bulunmamaktadır.', G / 2, 300);
  } else {
    const cx = 380, cy = 420, r = 270;
    let aci = -Math.PI / 2;
    kayitlar.forEach((k, i) => {
      const dilim = (k.sayi / toplam) * Math.PI * 2;
      c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r, aci, aci + dilim); c.closePath();
      c.fillStyle = RENKLER[i % RENKLER.length]; c.fill();
      c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.stroke();
      if (k.sayi / toplam >= 0.06) {
        const orta = aci + dilim / 2;
        c.fillStyle = '#ffffff'; c.font = 'bold 28px Arial'; c.textAlign = 'center';
        c.fillText('%' + Math.round((k.sayi / toplam) * 100), cx + Math.cos(orta) * r * 0.66, cy + Math.sin(orta) * r * 0.66 + 10);
      }
      aci += dilim;
    });
    c.textAlign = 'left';
    kayitlar.forEach((k, i) => {
      const y = 160 + i * 62;
      c.fillStyle = RENKLER[i % RENKLER.length]; c.fillRect(760, y, 34, 34);
      c.fillStyle = '#374151'; c.font = '28px Arial';
      let etiket = k.etiket;
      while (c.measureText(etiket).width > 380 && etiket.length > 4) etiket = etiket.slice(0, -2);
      if (etiket !== k.etiket) etiket = etiket.trimEnd() + '…';
      c.fillText(etiket, 812, y + 28);
      c.fillStyle = '#111827'; c.font = 'bold 28px Arial'; c.textAlign = 'right';
      c.fillText(`${k.sayi}  (%${Math.round((k.sayi / toplam) * 100)})`, G - 60, y + 28);
      c.textAlign = 'left';
    });
  }
  const dataUrl = tuval.toDataURL('image/png');
  const ikili = atob(dataUrl.split(',')[1]);
  const veri = new Uint8Array(ikili.length);
  for (let i = 0; i < ikili.length; i++) veri[i] = ikili.charCodeAt(i);
  return { dataUrl, veri, genislik: 600, yukseklik: Math.round(600 * Y / G) };
}

// _yillikTrendGrafikCiz ve _ikiPastaGrafikCiz core/kaza-istatistik.js'e taşındı
// (Olay/Kaza modülünün Özet sekmesi de aynı grafikleri çizer).

// Yatay çubuk grafik (dağılımlar için) — canvas, senkron.
function _yatayCubukGrafikCiz(baslik, kayitlar, renk) {
  const G = 1400, SATIR = 62, UST = 100, ALT = 30, SOL = 560, SAG = 140;
  const Y = UST + ALT + Math.max(1, kayitlar.length) * SATIR;
  const tuval = document.createElement('canvas');
  tuval.width = G; tuval.height = Y;
  const c = tuval.getContext('2d');
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, G, Y);
  c.fillStyle = '#111827'; c.font = 'bold 34px Arial'; c.textAlign = 'center';
  c.fillText(baslik, G / 2, 56);
  const enYuksek = Math.max(1, ...kayitlar.map(k => k.sayi));
  const toplam = kayitlar.reduce((t, k) => t + k.sayi, 0) || 1;
  const cizimG = G - SOL - SAG;
  if (!kayitlar.length) {
    c.fillStyle = '#6b7280'; c.font = '26px Arial'; c.fillText('Kayıt bulunmamaktadır.', G / 2, UST + 40);
  }
  kayitlar.forEach((k, i) => {
    const y = UST + i * SATIR;
    let etiket = k.etiket;
    c.font = '26px Arial';
    while (c.measureText(etiket).width > SOL - 40 && etiket.length > 4) etiket = etiket.slice(0, -2);
    if (etiket !== k.etiket) etiket = etiket.trimEnd() + '…';
    c.textAlign = 'right'; c.fillStyle = '#374151'; c.fillText(etiket, SOL - 18, y + 36);
    const w = (k.sayi / enYuksek) * cizimG;
    c.fillStyle = renk; c.fillRect(SOL, y + 8, Math.max(4, w), SATIR - 20);
    c.textAlign = 'left'; c.fillStyle = '#111827'; c.font = 'bold 26px Arial';
    c.fillText(`${k.sayi}  (%${Math.round((k.sayi / toplam) * 100)})`, SOL + Math.max(4, w) + 14, y + 36);
  });
  c.strokeStyle = '#9ca3af'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(SOL, UST); c.lineTo(SOL, Y - ALT); c.stroke();
  const dataUrl = tuval.toDataURL('image/png');
  const ikili = atob(dataUrl.split(',')[1]);
  const veri = new Uint8Array(ikili.length);
  for (let i = 0; i < ikili.length; i++) veri[i] = ikili.charCodeAt(i);
  return { dataUrl, veri, genislik: 600, yukseklik: Math.round(600 * Y / G) };
}

function _uygunsuzlukDegerlendirmeVerisi(toplanti) {
  const ist = toplantiUygunsuzlukIstatistikleriHesapla(toplanti);
  if (!ist) return null;
  const oran = ist.tamamlamaOrani == null ? '-' : '%' + Math.round(ist.tamamlamaOrani);
  const grafik = _aylikGrupluGrafikCiz(`${ist.yil} Yılı Aylık Açılan / Kapatılan Saha Uygunsuzlukları`, ist.aylik.map(a => a.ay), [
    { ad: 'Açılan', renk: '#dc2626', degerler: ist.aylik.map(a => a.acilan) },
    { ad: 'Kapatılan', renk: '#16a34a', degerler: ist.aylik.map(a => a.kapatilan) }
  ]);
  return { ist, oran, grafik };
}



// dataURL/uzak URL -> ImageRun'a verilebilecek ham bayt dizisi. file://
// altında fotoğraflar hep base64 data URL olarak geldiği için asıl yol odur
// (bkz. core/data.js fotoYukle IS_FILE_PROTOCOL); uzak Storage URL'i için
// fetch ile yedekleme eklendi ama CORS'a bağımlı, çalışmazsa foto sessizce atlanır.
async function _wordGorselBaytlari(url) {
  if (!url) return null;
  try {
    if (url.startsWith('data:')) {
      const b64 = url.slice(url.indexOf(',') + 1);
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return bytes;
    }
    const res = await fetch(url);
    return new Uint8Array(await res.arrayBuffer());
  } catch (e) {
    return null;
  }
}

// PDF çıktısındaki karar/uygunsuzluk fotoğraf listesini ({url, etiket}) ImageRun
// paragrafına çevirir — kart tablosunun ALTINA (içine değil) eklenir.
async function _wordFotoParagraflari(fotoListesi) {
  const baytli = await Promise.all(fotoListesi.map(async f => ({ etiket: f.etiket, bytes: await _wordGorselBaytlari(f.url) })));
  const gecerli = baytli.filter(f => f.bytes);
  if (!gecerli.length) return [];
  // Kullanıcı isteği: fotoğraflar arasında küçük boşluk — her fotoğraf (altında kendi
  // etiketiyle) kenarlıksız bir tablonun ayrı hücresine konur; hücre genişliği
  // fotoğraftan geniş olduğu için aralarında ~0,3" boşluk kalır.
  const yok = { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const kenarsiz = { top: yok, bottom: yok, left: yok, right: yok };
  // Kullanıcı isteği: fotoğraflar 1/3 oranında büyütüldü (85 -> 113 px); bir satıra 4 fotoğraf sayfa eni kadar yer kaplar (sayfa içi genişlik 10466 twip).
  const HUCRE = 2616, FOTO = 160, SATIRDA = 4;
  const satirlar = [];
  for (let i = 0; i < gecerli.length; i += SATIRDA) satirlar.push(gecerli.slice(i, i + SATIRDA));
  return [
    new docx.Table({
      width: { size: HUCRE * Math.min(SATIRDA, gecerli.length), type: docx.WidthType.DXA },
      columnWidths: Array.from({ length: Math.min(SATIRDA, gecerli.length) }, () => HUCRE),
      layout: docx.TableLayoutType.FIXED,
      borders: { top: yok, bottom: yok, left: yok, right: yok, insideHorizontal: yok, insideVertical: yok },
      rows: satirlar.map(grup => new docx.TableRow({
        cantSplit: true,
        children: grup.map(f => new docx.TableCell({
          width: { size: HUCRE, type: docx.WidthType.DXA },
          borders: kenarsiz,
          margins: { top: 60, bottom: 20, left: 0, right: 0 },
          children: [
            new docx.Paragraph({ children: [new docx.ImageRun({ data: f.bytes, transformation: { width: FOTO, height: FOTO } })] }),
            new docx.Paragraph({ children: [new docx.TextRun({ text: f.etiket, size: 16, italics: true, color: '64748B' })] })
          ]
        }))
      }))
    }),
    new docx.Paragraph({ children: [], spacing: { after: 120 } })
  ];
}

const _wordKenar = { style: docx.BorderStyle.SINGLE, size: 4, color: '94A3B8' };
const _wordKenarSet = { top: _wordKenar, bottom: _wordKenar, left: _wordKenar, right: _wordKenar };
const _wordGolge = { fill: 'E5E7EB', color: 'auto', type: docx.ShadingType.CLEAR };
// Kullanıcı isteği: "yazı karakterleri arasında boyutlarında farklılıklar
// var, görüntüyü bozuyor" — kurulRaporuWordOlustur'daki (kapak hariç) TÜM
// gövde metni artık bu TEK boyutu kullanıyor; vurgu boyutla değil sadece
// bold ile yapılıyor (bkz. aşağıdaki _wordEtiketDeger, table(), P()).
const KURUL_WORD_METIN_BOYUT = 18;
const _wordHucre = (children, opts = {}) => new docx.TableCell({
  children: Array.isArray(children) ? children : [children],
  borders: _wordKenarSet,
  margins: { top: 60, bottom: 60, left: 100, right: 100 },
  ...opts
});
// Kullanıcı isteği (2026-12-12): "raporda açıklar kırmızı, devam edenler
// turuncu, tamamlandı/kapandı vb. yeşil olsun". Tanınmayan durum (ör. İptal) renksiz.
function _kurulDurumRengi(durum) {
  const d = String(durum || '').toLocaleLowerCase('tr');
  if (!d || d === '-') return null;
  if (/iptal/.test(d)) return null;
  if (/tamam|kapa|kapalı|giderildi|yapıldı|çözüldü/.test(d)) return '15803D';
  if (/devam|bekli|sürüyor|planla/.test(d)) return 'EA580C';
  if (/açık|gecik/.test(d)) return 'DC2626';
  return null;
}

const _wordEtiketDeger = (etiket, deger, renk) => [
  new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: etiket, bold: true, size: KURUL_WORD_METIN_BOYUT, color: '111827' })] }),
  new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: String(deger ?? '') || '-', size: KURUL_WORD_METIN_BOYUT, ...(renk ? { color: renk, bold: true } : {}) })] })
];
const _wordDurumDeger = (deger) => _wordEtiketDeger('Durum', deger, _kurulDurumRengi(deger));
// PDF (HTML) için durum yazısı stili.
const _pdfDurumStil = (deger) => { const r = _kurulDurumRengi(deger); return r ? ` style="color:#${r}; font-weight:700;"` : ''; };

// Olayın Karar Metni/Sorumlu/Termin/Öncelik/Durum/Oy alanları (bkz. model.js
// kurulOlayiOlustur) doluysa, karar kartlarındaki notSatirlari ile aynı
// mantıkla ek satırlar üretir (2 sütunlu olay tablosuna uysun diye columnSpan:2).
function _wordOlayKararTakibiSatirlari(o) {
  const satirlar = [];
  if (!(o.kararMetni || o.sorumlu || o.termin)) return satirlar;
  if (o.kararMetni) satirlar.push(new docx.TableRow({ cantSplit: true, children: [_wordHucre(_wordEtiketDeger('Karar Metni', o.kararMetni), { columnSpan: 2 })] }));
  satirlar.push(new docx.TableRow({ cantSplit: true, children: [
    _wordHucre(_wordEtiketDeger('Sorumlu', o.sorumlu)),
    _wordHucre(_wordEtiketDeger('Termin', gunAyYil(o.termin)))
  ]}));
  satirlar.push(new docx.TableRow({ cantSplit: true, children: [
    _wordHucre(_wordEtiketDeger('Öncelik', o.oncelik)),
    _wordHucre(_wordDurumDeger(kurulOlayTakibiGetir(o).durumMetni || o.durum))
  ]}));
  const oyDokumu = kararOyDokumMetni(o);
  if (o.oySonucu || oyDokumu) {
    satirlar.push(new docx.TableRow({ cantSplit: true, children: [_wordHucre(_wordEtiketDeger('Oy Sonucu', [[o.oy, o.oySonucu].filter(Boolean).join(' — '), oyDokumu && `(${oyDokumu})`].filter(Boolean).join('  ')), { columnSpan: 2 })] }));
  }
  return satirlar;
}

// Olaylar için PDF'teki "info-card" görünümünün Word karşılığı: başlık satırı
// (Tür | Tarih) + 2 sütunlu etiket/değer ızgarası (bkz. cikti.js _pdfInfoCardGrid).
// Olay/Kaza modülünden otomatik çekilen kayıtlarda varsa "Olay Yeri
// Fotoğrafları" tablonun altına eklenir (kararlar/uygunsuzluklarla aynı desen).
// 2026-12-10: Olay/Kaza kaydından gelen alınan önlemler ve güncel durum.
function _wordOlayTakipSatirlari(o) {
  const tk = kurulOlayTakibiGetir(o);
  if (!tk.kaynakli) return [];
  const satirlar = [];
  const yapilan = kurulOlayYapilanSatirlari(tk);
  satirlar.push(new docx.TableRow({ cantSplit: true, children: [_wordHucre([
    new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: 'Sonrasında Yapılanlar / Alınan Önlemler', bold: true, size: KURUL_WORD_METIN_BOYUT, color: '111827' })] }),
    ...(yapilan.length ? yapilan : ['Olay/Kaza kaydında önlem girilmemiştir.']).map(s => new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: (yapilan.length ? '• ' : '') + s, size: KURUL_WORD_METIN_BOYUT })] })),
    ...(tk.sonuc ? [new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: 'Sonuç: ', bold: true, size: KURUL_WORD_METIN_BOYUT }), new docx.TextRun({ text: tk.sonuc, size: KURUL_WORD_METIN_BOYUT })] })] : [])
  ], { columnSpan: 2 })] }));
  // Karar takibi satırlarında zaten Durum varsa tekrar edilmez.
  if (!(o.kararMetni || o.sorumlu || o.termin)) {
    satirlar.push(new docx.TableRow({ cantSplit: true, children: [_wordHucre(_wordEtiketDeger('Güncel Durum', tk.durumMetni), { columnSpan: 2 })] }));
  }
  return satirlar;
}

async function _wordOlayKarti(o) {
  const tablo = new docx.Table({
    width: { size: 100, type: docx.WidthType.PERCENTAGE },
    rows: [
      new docx.TableRow({ cantSplit: true, children: [
        _wordHucre(new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: o.tur || '-', bold: true, size: KURUL_WORD_METIN_BOYUT })] }), { width: { size: 50, type: docx.WidthType.PERCENTAGE }, shading: _wordGolge }),
        _wordHucre(new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: gunAyYil(o.tarih) || '-', bold: true, size: KURUL_WORD_METIN_BOYUT })] }), { width: { size: 50, type: docx.WidthType.PERCENTAGE }, shading: _wordGolge })
      ]}),
      new docx.TableRow({ cantSplit: true, children: [
        _wordHucre(_wordEtiketDeger('Yer', o.yer)),
        _wordHucre(_wordEtiketDeger('Birim', o.birim))
      ]}),
      new docx.TableRow({ cantSplit: true, children: [ _wordHucre(_wordEtiketDeger('Oluş Şekli', o.olusSekli), { columnSpan: 2 }) ] }),
      new docx.TableRow({ cantSplit: true, children: [
        _wordHucre(_wordEtiketDeger('Kök Neden', o.kokNeden)),
        _wordHucre(_wordEtiketDeger('İş Günü Kaybı', o.isGunuKaybi))
      ]}),
      ..._wordOlayKararTakibiSatirlari(o),
      ..._wordOlayTakipSatirlari(o)
    ]
  });

  const fotoParagraflari = await _wordFotoParagraflari((o.fotograflar || []).map((f, i) => ({ url: f.url, etiket: 'Olay Yeri ' + (i + 1) })));
  return [tablo, ...fotoParagraflari, new docx.Paragraph({ text: '', spacing: { after: fotoParagraflari.length ? 0 : 200 } })];
}

// Kararlar için PDF'teki "decision-card" görünümünün Word karşılığı (bkz.
// cikti.js _pdfKararKarti) — başlık, karar metni, 4 sütunlu meta ızgarası,
// varsa aksiyon/oy/kapanış notları; fotoğraflar tablonun altına ayrı eklenir.
// Kararın toplantı bazlı "Konuşulanlar" satırları (gg.aa: not), bu toplantıya kadar.
const _kurulKonusulanlar = (k) => (k && !k.olayKaynakli && typeof kararNotSatirlari === 'function')
  ? kararNotSatirlari(k, typeof _toplantiId !== 'undefined' ? _toplantiId : '')
  : (k && k.aksiyonNotu ? [k.aksiyonNotu] : []);

async function _wordKararKarti(k) {
  const notSatirlari = [];
  const konusulanlar = _kurulKonusulanlar(k);
  if (konusulanlar.length) notSatirlari.push(new docx.TableRow({ cantSplit: true, children: [_wordHucre([
    new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: 'Konuşulanlar', bold: true, size: KURUL_WORD_METIN_BOYUT, color: '111827' })] }),
    ...konusulanlar.map(s => new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: s, size: KURUL_WORD_METIN_BOYUT })] }))
  ], { columnSpan: 4 })] }));
  const oyDokumu = kararOyDokumMetni(k);
  if (k.oySonucu || oyDokumu) notSatirlari.push(new docx.TableRow({ cantSplit: true, children: [_wordHucre(_wordEtiketDeger('Oy Sonucu', [[k.oy, k.oySonucu].filter(Boolean).join(' — '), oyDokumu && `(${oyDokumu})`].filter(Boolean).join('  ')), { columnSpan: 4 })] }));
  if (k.kaynakTakip) notSatirlari.push(new docx.TableRow({ cantSplit: true, children: [_wordHucre([
    new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: k.kaynakTakip.kaynak + ' Kaydındaki Durum ve Yapılanlar', bold: true, size: KURUL_WORD_METIN_BOYUT, color: '111827' })] }),
    ...[k.kaynakTakip.durumMetni, ...k.kaynakTakip.yapilanlar.map(s => '• ' + s)].map(s => new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: s, size: KURUL_WORD_METIN_BOYUT })] }))
  ], { columnSpan: 4 })] }));
  if (k.kanit || k.kapanisTarihi) notSatirlari.push(new docx.TableRow({ cantSplit: true, children: [_wordHucre(_wordEtiketDeger('Kapanış / Kanıt', [gunAyYil(k.kapanisTarihi), k.kanit].filter(Boolean).join(' / ')), { columnSpan: 4 })] }));

  const tablo = new docx.Table({
    width: { size: 100, type: docx.WidthType.PERCENTAGE },
    rows: [
      new docx.TableRow({ cantSplit: true, children: [
        _wordHucre(new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: k.kararNo || '-', bold: true, size: KURUL_WORD_METIN_BOYUT })] }), { width: { size: 25, type: docx.WidthType.PERCENTAGE }, shading: _wordGolge, columnSpan: 1 }),
        _wordHucre(new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: k.kaynakGundem || '', bold: true, size: KURUL_WORD_METIN_BOYUT })] }), { width: { size: 75, type: docx.WidthType.PERCENTAGE }, shading: _wordGolge, columnSpan: 3 })
      ]}),
      new docx.TableRow({ cantSplit: true, children: [ _wordHucre(new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: k.kararMetni || '', size: KURUL_WORD_METIN_BOYUT })] }), { columnSpan: 4 }) ] }),
      new docx.TableRow({ cantSplit: true, children: [
        _wordHucre(_wordEtiketDeger('Sorumlu', k.sorumlu)),
        _wordHucre(_wordEtiketDeger('Termin', gunAyYil(k.termin))),
        _wordHucre(_wordEtiketDeger('Öncelik', k.oncelik)),
        _wordHucre(_wordDurumDeger(k.durumGoruntu || k.durum))
      ]}),
      ...notSatirlari
    ]
  });

  const fotoParagraflari = await _wordFotoParagraflari(_pdfKararFotograflari(k));
  return [tablo, ...fotoParagraflari, new docx.Paragraph({ text: '', spacing: { after: fotoParagraflari.length ? 0 : 200 } })];
}

// Uygunsuzluklar için PDF'teki "decision-card" görünümünün Word karşılığı
// (bkz. cikti.js _pdfUygunsuzlukKarti) — Kararlarla aynı kart mantığı, farklı alanlar.
async function _wordUygunsuzlukKarti(k) {
  const onlemSatiri = k.alinanOnlem ? [new docx.TableRow({ cantSplit: true, children: [_wordHucre(_wordEtiketDeger('Alınan Önlem', k.alinanOnlem), { columnSpan: 4 })] })] : [];

  const tablo = new docx.Table({
    width: { size: 100, type: docx.WidthType.PERCENTAGE },
    rows: [
      new docx.TableRow({ cantSplit: true, children: [
        _wordHucre(new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: k.bolum || '-', bold: true, size: KURUL_WORD_METIN_BOYUT })] }), { width: { size: 25, type: docx.WidthType.PERCENTAGE }, shading: _wordGolge, columnSpan: 1 }),
        _wordHucre(new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: k.konuBasligi || '', bold: true, size: KURUL_WORD_METIN_BOYUT })] }), { width: { size: 75, type: docx.WidthType.PERCENTAGE }, shading: _wordGolge, columnSpan: 3 })
      ]}),
      new docx.TableRow({ cantSplit: true, children: [ _wordHucre(new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: k.uygunsuzluk || '', size: KURUL_WORD_METIN_BOYUT })] }), { columnSpan: 4 }) ] }),
      new docx.TableRow({ cantSplit: true, children: [
        _wordHucre(_wordEtiketDeger('Tespit', gunAyYil(k.tespitTarihi))),
        _wordHucre(_wordEtiketDeger('Kapanış', gunAyYil(k.kapanisTarihi))),
        _wordHucre(_wordEtiketDeger('Sorumlu', k.sorumlu)),
        _wordHucre(_wordDurumDeger(k.durum))
      ]}),
      ...onlemSatiri
    ]
  });

  const fotograflar = [];
  if (k.fotoOncesi) fotograflar.push({ url: k.fotoOncesi, etiket: 'Öncesi' });
  if (k.fotoSonrasi) fotograflar.push({ url: k.fotoSonrasi, etiket: 'Sonrası' });
  const fotoParagraflari = await _wordFotoParagraflari(fotograflar);
  return [tablo, ...fotoParagraflari, new docx.Paragraph({ text: '', spacing: { after: fotoParagraflari.length ? 0 : 200 } })];
}

async function kurulRaporuWordOlustur() {
  const toplanti = toplantiIdIleGetirRepo(_toplantiId);
  if (!toplanti) return;

  const gundem = kurulGundemSirala(toplanti.gundem || []);
  const olaylarHam = toplantiOlaylariniGetir(_toplantiId);
  const { devreden: devredenHam, yeni: yeniHam } = _ciktiKararVerisi(_toplantiId);
  if (!(await _oyEksikKontrolVeUyar(yeniHam, devredenHam))) return;
  const tespitEdilenUygunsuzluklarHam = toplantiTespitEdilenUygunsuzluklariGetir(toplanti);
  const kapananUygunsuzluklarHam = toplantiKapananUygunsuzluklariGetir(toplanti);
  const aylikEgitimler = toplantiAylikEgitimleriGetir(toplanti);
  const ayIciFaaliyetler = toplantiAyIciFaaliyetleriniGetir(_toplantiId);
  const imzalar = toplantiImzalariniGetir(_toplantiId);
  const katilanlar = imzalar.filter(i => i.katildiMi);
  const bsRapor = toplantiBaskanSekreterGetir(_toplantiId);
  const firma = aktifFirmaGetir();

  // PDF çıktısıyla aynı: kararlar/uygunsuzluklar/olaylar önce foto referansları
  // çözülür (bkz. kurulRaporuPdfOlustur), sonra kart tablolarına dönüştürülür.
  const logoUrl = firma ? await fotoBuyukCoz(firmaLogoGetir(firma.id)) : '';
  const [logoBytes, devreden, yeni, tespitEdilenUygunsuzluklar, kapananUygunsuzluklar, olaylar] = await Promise.all([
    _wordGorselBaytlari(logoUrl),
    _pdfKararlariFotoCoz(devredenHam),
    _pdfKararlariFotoCoz(yeniHam),
    _pdfUygunsuzluklariFotoCoz(tespitEdilenUygunsuzluklarHam),
    _pdfUygunsuzluklariFotoCoz(kapananUygunsuzluklarHam),
    _pdfOlaylarFotoCoz(olaylarHam)
  ]);

  const [yeniKartlari, devredenKartlari, tespitKartlari, kapananKartlari, olayKartlari] = await Promise.all([
    Promise.all(yeni.map(_wordKararKarti)),
    Promise.all(devreden.map(_wordKararKarti)),
    Promise.all(tespitEdilenUygunsuzluklar.map(_wordUygunsuzlukKarti)),
    Promise.all(kapananUygunsuzluklar.map(_wordUygunsuzlukKarti)),
    Promise.all(olaylar.map(_wordOlayKarti))
  ]);

  const P = (t, opts = {}) => new docx.Paragraph({ children: [new docx.TextRun({ text: String(t), size: KURUL_WORD_METIN_BOYUT, ...opts })] });
  const H = (t) => new docx.Paragraph({ text: t, heading: docx.HeadingLevel.HEADING_2 });
  const BR = () => new docx.Paragraph({ children: [new docx.PageBreak()] });
  // Genel Değerlendirme'nin alt başlıkları için ("Etiket: değer", etiket kalın) —
  // kullanıcı isteği: "planlanan faaliyetlerin gerçekleşme durumları, tespit
  // edilen hususlar, çalışanların bildirimleri gibi şeyler ekleyelim".
  const PL = (etiket, deger) => new docx.Paragraph({
    children: [new docx.TextRun({ text: etiket + ': ', bold: true, size: KURUL_WORD_METIN_BOYUT }), new docx.TextRun({ text: String(deger), size: KURUL_WORD_METIN_BOYUT })],
    spacing: { after: 120 }
  });
  // "İSG Kurulları İle İlgili Yasal Düzenleme" bölümü için (bkz. model.js
  // YONETMELIK_MADDELERI) — kullanıcı isteği: "yasal düzenleme referansı
  // raporlarda olmalı".
  const maddeParagraflari = (m) => [
    new docx.Paragraph({ children: [new docx.TextRun({ text: `${m.madde} – ${m.baslik}`, bold: true, size: KURUL_WORD_METIN_BOYUT })], spacing: { before: 200, after: 80 } }),
    ...m.fikralar.flatMap(f => [
      P(f.giris, { spacing: { after: 60 } }),
      ...f.bentler.map(b => new docx.Paragraph({ children: [new docx.TextRun({ text: b, size: KURUL_WORD_METIN_BOYUT })], indent: { left: 360 }, spacing: { after: 60 } }))
    ])
  ];

  // genislikler (isteğe bağlı): sütun yüzdeleri, ör. [8, 92]
  const table = (headers, rows, genislikler) => new docx.Table({
    width: { size: 100, type: docx.WidthType.PERCENTAGE },
    rows: [
      new docx.TableRow({ cantSplit: true,
        tableHeader: true,
        children: headers.map((h, ci) => new docx.TableCell({ ...(genislikler ? { width: { size: genislikler[ci], type: docx.WidthType.PERCENTAGE } } : {}), children: [new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: h, bold: true, size: KURUL_WORD_METIN_BOYUT })] })] }))
      }),
      ...rows.map(r => new docx.TableRow({ cantSplit: true,
        children: r.map((c, ci) => new docx.TableCell({ ...(genislikler ? { width: { size: genislikler[ci], type: docx.WidthType.PERCENTAGE } } : {}), children: [new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: String(c ?? ''), size: KURUL_WORD_METIN_BOYUT })] })] }))
      }))
    ]
  });

  // "Toplantı Bilgileri" PDF'te ayrı bir kutu (meeting-info) — Word'de aynı
  // 6 satırı bir tablo olarak kapak sonrası, "1) Gündem"'den önce basar.
  const bilgiTablosu = new docx.Table({
    width: { size: 100, type: docx.WidthType.PERCENTAGE },
    rows: [
      ['Toplantı No', toplanti.toplantiNo],
      ['Tarih / Saat', _ciktiTarihSaat(toplanti)],
      ['Yer', toplanti.yer || '-'],
      ['Kurul Başkanı', bsRapor.baskan || '-'],
      ['Kurul Sekreteri', bsRapor.yazman || '-'],
      ['Katılımcı Sayısı', katilanlar.length || '-']
    ].map(([etiket, deger]) => new docx.TableRow({ cantSplit: true, children: [
      _wordHucre(new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: etiket, bold: true, size: KURUL_WORD_METIN_BOYUT })] }), { width: { size: 30, type: docx.WidthType.PERCENTAGE }, shading: _wordGolge }),
      _wordHucre(new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: String(deger), size: KURUL_WORD_METIN_BOYUT })] }), { width: { size: 70, type: docx.WidthType.PERCENTAGE } })
    ]}))
  });

  // Yıl bazlı iş kazası istatistikleri (bkz. service.js
  // toplantiKazaIstatistikleriHesapla) — kullanıcı isteği: "word raporda
  // ilk konularda [yıl] içinde gerçekleşen iş kazası sayısı, toplam iş
  // günü kaybı, kaza sıklık ağırlık oranı ve kaza sıklık hızı yer alsın".
  const kazaIst = toplantiKazaIstatistikleriHesapla(toplanti);
  const kazaIstatistikTablosu = kazaIst ? new docx.Table({
    width: { size: 100, type: docx.WidthType.PERCENTAGE },
    rows: [
      ['İş Kazası Sayısı (Kayıp Günlü + Kısıtlı İş + Tıbbi Tedavi + İlk Yardım)', String(kazaIst.kazaSayisi)],
      ['Toplam İş Günü Kaybı', String(kazaIst.toplamKayipGun)]
    ].map(([etiket, deger]) => new docx.TableRow({ cantSplit: true, children: [
      _wordHucre(new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: etiket, bold: true, size: KURUL_WORD_METIN_BOYUT })] }), { width: { size: 50, type: docx.WidthType.PERCENTAGE }, shading: _wordGolge }),
      _wordHucre(new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: String(deger), size: KURUL_WORD_METIN_BOYUT })] }), { width: { size: 50, type: docx.WidthType.PERCENTAGE } })
    ]}))
  }) : null;
  const kazaGrafikResmi = kazaIst ? await _kazaAylikGrafikPngOlustur(kazaIst.aylikDagilim, kazaIst.yil) : null;

  // Uygunsuzlukların değerlendirmesi: bu yıl açılan / kapatılan / açık sayıları,
  // tamamlama oranı ve aylık grafik (kullanıcı isteği).
  const usVeri = _uygunsuzlukDegerlendirmeVerisi(toplanti);
  const usTablo = usVeri ? new docx.Table({
    width: { size: 100, type: docx.WidthType.PERCENTAGE },
    rows: [
      [`${usVeri.ist.yil} Yılında Açılan Saha Uygunsuzluğu`, String(usVeri.ist.acilan)],
      ['Kapatılan Saha Uygunsuzlukları', String(usVeri.ist.kapatilan)],
      ['Hâlen Açık', String(usVeri.ist.acik)],
      ['Tamamlama Oranı', usVeri.oran]
    ].map(([etiket, deger]) => new docx.TableRow({ cantSplit: true, children: [
      _wordHucre(new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: etiket, bold: true, size: KURUL_WORD_METIN_BOYUT })] }), { width: { size: 50, type: docx.WidthType.PERCENTAGE }, shading: _wordGolge }),
      _wordHucre(new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: String(deger), size: KURUL_WORD_METIN_BOYUT })] }), { width: { size: 50, type: docx.WidthType.PERCENTAGE } })
    ]}))
  }) : null;

  // Kullanıcı isteği: kapak sayfasındaki logo/yazılar sayfaya düşeyde
  // ortalansın. docx.js'te paragraf listesi kendiliğinden dikeyde
  // ortalanmaz — tam sayfa yüksekliğinde, kenarlıksız TEK hücreli bir
  // tabloya sarılıp o hücrenin verticalAlign:CENTER özelliği kullanılır
  // (Word'de dikey ortalamanın standart yolu budur).
  const _kapakKenarYok = { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const kapakTablosu = new docx.Table({
    width: { size: 100, type: docx.WidthType.PERCENTAGE },
    borders: { top: _kapakKenarYok, bottom: _kapakKenarYok, left: _kapakKenarYok, right: _kapakKenarYok, insideHorizontal: _kapakKenarYok, insideVertical: _kapakKenarYok },
    rows: [
      new docx.TableRow({ cantSplit: true,
        // Sayfa içi yükseklik ~15400 twip; kapak tablosundan sonraki sayfa sonu paragrafı da aynı sayfaya sığsın diye düşük tutuldu (aksi halde boş 2. sayfa oluşuyordu).
          height: { value: 14300, rule: docx.HeightRule.EXACT },
        children: [
          new docx.TableCell({
            verticalAlign: docx.VerticalAlign.CENTER,
            borders: { top: _kapakKenarYok, bottom: _kapakKenarYok, left: _kapakKenarYok, right: _kapakKenarYok },
            children: [
              ...(logoBytes ? [new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.ImageRun({ data: logoBytes, transformation: { width: 110, height: 110 } })], spacing: { after: 200 } })] : []),
              new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: _denetimAktifFirmaAdi(), bold: true, size: 32 })], spacing: { after: 200 } }),
              new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: 'İŞ SAĞLIĞI VE GÜVENLİĞİ KURULU', bold: true, size: 24 })], spacing: { after: 800 } }),
              new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: 'İSG KURULU TOPLANTI RAPORU', bold: true, size: 30 })], spacing: { after: 400 } }),
              new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: _ciktiDonemMetni(toplanti), bold: true, size: 24 })], spacing: { after: 1200 } }),
              new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: '6331 Sayılı İş Sağlığı ve Güvenliği Kanunu', italics: true, size: 20 })] }),
              new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: 'MADDE 22 – Elli ve daha fazla çalışanın bulunduğu işyerlerinde işveren, iş sağlığı ve güvenliği kurulu oluşturur.', size: 18 })] }),
              new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: 'İSG Kurulları Hakkında Yönetmelik (Madde 4)', size: 18 })] })
            ]
          })
        ]
      })
    ]
  });

  // Detaylı iş kazası istatistik bölümü (Word).
  const kazaDetayElemanlari = (() => {
    const kd = toplantiDetayliKazaIstatistikleri(toplanti);
    if (!kd) return [];
    const [y2, y1, y0] = kd.yillar;
    const resim = (g) => new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, spacing: { after: 160 }, children: [new docx.ImageRun({ data: g.veri, transformation: { width: g.genislik, height: g.yukseklik } })] });
    const donemNotu = `Yıllar, toplantı dönemine uygun olarak aynı aralık (Ocak–${kd.sonAyAdi}) için karşılaştırılmıştır. İş kazası = kayıp günlü kaza + kısıtlı iş / görev değişikliği + tıbbi tedavi + ilk yardım.`;
    const kazasiz = kd.kazasizGun == null ? 'Kayıtlı iş kazası bulunmamaktadır.' : `Son iş kazası: ${gunAyYil(kd.sonKazaTarihi)} — kazasız geçen gün: ${kd.kazasizGun}`;
    const yilEtiketleri = kd.besYil.map(y => String(y.yil));
    const grafikKaza = _yillikTrendGrafikCiz(`Yıllara Göre İş Kazası Sayısı (Ocak–${kd.sonAyAdi})`, yilEtiketleri, kd.besYil.map(y => y.kazaSayisi), '#1d4ed8', '#c7d2e5');
    const dagilimResmi = _ikiPastaGrafikCiz(`${y0.yil} Kaza / Yaralanma Türleri`, kd.yaralanmaTurleri, `${y0.yil} Yaralanan Uzuv`, kd.yaralananUzuvlar);
    return [
      H(`11) İş Kazası İstatistikleri — 5 Yıllık Karşılaştırma (Ocak–${kd.sonAyAdi})`),
      P(donemNotu, { italics: true }),
      P(' ', { spacing: { after: 100 } }),
      table(['Gösterge', ...yilEtiketleri], [
        ['İş Kazası Sayısı', ...kd.besYil.map(y => String(y.kazaSayisi))],
        ['Kayıp Günlü Kaza', ...kd.besYil.map(y => String(y.lti))],
        ['Toplam İş Günü Kaybı', ...kd.besYil.map(y => String(y.toplamKayipGun))]
      ]),
      P(' ', { spacing: { after: 160 } }),
      P(kazasiz, { bold: true }),
      P(' ', { spacing: { after: 100 } }),
      resim(grafikKaza),
      BR(),
      H('Kaza Dağılımı'),
      resim(dagilimResmi),
      ...((kd.yaralanmaBelirtilmemis || kd.uzuvBelirtilmemis) ? [P([
        kd.yaralanmaBelirtilmemis ? `${kd.yaralanmaBelirtilmemis} kazada yaralanma türü` : '',
        kd.uzuvBelirtilmemis ? `${kd.uzuvBelirtilmemis} kazada yaralanan uzuv` : ''
      ].filter(Boolean).join(', ') + ' girilmemiştir (grafiklere dahil değildir).', { italics: true })] : []),
      ...(kd.bolumKarsilastirma && kd.bolumKarsilastirma.yerler && kd.bolumKarsilastirma.yerler.length ? [
        P('Bölüm / Birim Dağılımı', { bold: true }),
        table(['Kazanın Olduğu Bölüm', 'Adet', 'Kazalı Kimin Çalışanı'], kd.bolumKarsilastirma.yerler.map(b => [b.etiket, String(b.sayi), b.kazalilarMetni]))
      ] : kd.bolumler.length ? [
        P('Bölüm / Birim Dağılımı', { bold: true }),
        table(['Bölüm / Birim', 'Adet'], kd.bolumler.map(b => [b.etiket, String(b.sayi)]))
      ] : []),
      ...(kd.kazalarTumu.length ? [
        P(' ', { spacing: { after: 120 } }),
        P(`${kd.yil} Yılı İş Kazaları ve Açıklamaları (Ocak–${kd.sonAyAdi})`, { bold: true }),
        table(['Tarih', 'Tür', 'Yer / Birim', 'Kayıp Gün', 'Açıklama'], kd.kazalarTumu.map(k => [gunAyYil(k.tarih) || '-', k.tur, k.yer || '-', String(k.kayipGun), k.aciklama || 'Açıklama girilmemiş.']))
      ] : []),
      BR()
    ];
  })();

  // Karar çalışma istatistikleri (Word) — bkz. service.js toplantiKararIstatistikleriHesapla.
  const kararIstatistikElemanlari = (() => {
    const ki = toplantiKararIstatistikleriHesapla(toplanti);
    if (!ki) return [];
    const oran = ki.oran == null ? '-' : '%' + Math.round(ki.oran);
    return [
      H(`Karar Çalışma İstatistikleri (${ki.yil} Yılı)`),
      table(['Gösterge', 'Sayı'], [
        [`${ki.yil} yılında alınan karar`, String(ki.alinan)],
        ['Bu toplantıda alınan karar', String(ki.buToplantiAlinan)],
        ['Önceki toplantılardan devreden (açık) karar', String(ki.devreden)],
        ['Tamamlanan karar', String(ki.tamamlanan)],
        ['Açık (devam eden) karar', String(ki.acik)],
        // Geciken karar yoksa satır yazılmaz (kullanıcı Word'de 0 satırını siliyordu).
        ...(ki.geciken ? [['Geciken karar', String(ki.geciken)]] : []),
        ['Tamamlanma oranı', oran]
      ], [75, 25]),
      P(' ', { spacing: { after: 120 } }),
      ...(ki.toplantilar.length > 1 ? [
        P('Toplantı bazında kararlar', { bold: true }),
        table(['Toplantı', 'Alınan Karar', 'Tamamlanan', 'Açık'], ki.toplantilar.map(t => [t.toplantiNo, String(t.alinan), String(t.tamamlanan), String(t.acik)]))
      ] : []),
      P(' ', { spacing: { after: 300 } })
    ];
  })();

  const imzaTaramaBolumu = _taramaBolumu(await _taramaSayfalariGuvenli(toplanti.imzaliImzaListesiUrl),
    `13) İmza Listesi${toplanti.tarih ? ' – Toplantı Tarihi: ' + gunAyYil(toplanti.tarih) : ''}`);
  const davetTaramaBolumu = _taramaBolumu(await _taramaSayfalariGuvenli(toplanti.imzaliDavetUrl));

  const kapakCocuklari = [
    kapakTablosu,
    BR(),

    H('Toplantı Bilgileri'),
    bilgiTablosu,
    P(' ', { spacing: { after: 400 } }),

    // Kullanıcı isteği: karar çalışma istatistikleri Gündem'in üstünde yer alsın.
    ...kararIstatistikElemanlari,

    H('1) Gündem'),
    ...(gundem.length ? gundem.flatMap((g, i) => {
      const satirlar = [P(`${i + 1}. ${g.baslik}${g.not ? ' — ' + g.not : ''}`)];
      if (/^olaylar/i.test(g.baslik.trim())) {
        const olaylarMetni = toplantiOlaylarGundemMetni(toplanti.id);
        if (olaylarMetni) satirlar.push(new docx.Paragraph({ indent: { left: 300 }, children: [new docx.TextRun({ text: olaylarMetni, italics: true, size: 18 })] }));
      }
      return satirlar;
    }) : [P('Gündem maddesi bulunmamaktadır.')]),
    P(' ', { spacing: { after: 600 } }),

    BR(),
    H('2) Olaylar'),
    ...(olayKartlari.length ? olayKartlari.flat() : [P(_varsayilanliMetin('', 'olaylar'))]),

    H('3) Çalışanların Görüş ve Önerileri'),
    table(GORUS_TABLO_BASLIKLARI, _gorusSatirlari(toplanti.calisanTemsilcisiGorusleri), [50, 50]),
    P(' ', { spacing: { after: 400 } }),

    H('4) Bu Toplantıda Konuşulan Konular ve Alınan Kararlar'),
    ...(yeniKartlari.length ? yeniKartlari.flat() : [P('Karar alınmamıştır.')]),
    ...(yeni.some(k => kararOyDokumMetni(k)) ? [P(KARAR_OY_DOKUM_DIPNOTU, { italics: true })] : []),

    H('5) Önceki Toplantılardan Devreden Kararlar'),
    ...(devredenKartlari.length ? devredenKartlari.flat() : [P(_varsayilanliMetin('', 'devredenKararlar'))]),
    ...(devreden.some(k => kararOyDokumMetni(k)) ? [P(KARAR_OY_DOKUM_DIPNOTU, { italics: true })] : []),
    BR(),

    H('6) Ay İçinde Yapılan Eğitimler'),
    aylikEgitimler.length ? table(['Eğitim Adı', 'Tarih', 'Katılımcı Sayısı', 'Birim'], aylikEgitimler.map(k => [k.egitimAdi, gunAyYil(k.egitimTarihi), k.katilimciSayisi, k.birim])) : P('Bu dönemde verilen eğitim bulunmamaktadır.'),
    P(' ', { spacing: { after: 400 } }),

    H('7) Ay İçi İSG Çalışmaları'),
    P(_varsayilanliMetin(toplanti.faaliyetMetni, 'ayIciCalismalar')),
    ayIciFaaliyetler.length ? table(['Faaliyet', 'Adet', 'Açıklama'], ayIciFaaliyetler.map(f => [f.faaliyet, f.adet, f.aciklama])) : P(' '),
    toplanti.metrikler ? P('Metrikler: ' + toplanti.metrikler) : P(' '),

    BR(),

    H('8) Ay İçinde Tespit Edilen Uygunsuzluklar'),
    ...(tespitKartlari.length ? tespitKartlari.flat() : [P('Bu dönemde tespit edilen uygunsuzluk bulunmamaktadır.')]),

    H('9) Ay İçinde Kapatılan Uygunsuzluklar'),
    ...(kapananKartlari.length ? kapananKartlari.flat() : [P('Bu dönemde kapatılan uygunsuzluk bulunmamaktadır.')]),
    BR(),

    ...(usTablo ? [
      H('10) Uygunsuzlukların Değerlendirmesi'),
      usTablo,
      P(' ', { spacing: { after: 200 } }),
      new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.ImageRun({ data: usVeri.grafik.veri, transformation: { width: 600, height: 300 } })] }),
      BR()
    ] : []),

    // Kullanıcı isteği: iş kazası istatistikleri yasal düzenlemeden önce, raporun son bölümlerinde yer alsın.
    ...kazaDetayElemanlari,

    H('12) İSG Kurulları İle İlgili Yasal Düzenleme'),
    ...YONETMELIK_MADDELERI.flatMap(maddeParagraflari)
  ];

  // Sıra: içerik (numaralı) → imza listesi (taranmış imzalı varsa o, yoksa
  // boş imza sayfası) → taranmış imzalı toplantı daveti (en sonda).
  const ekBolumler = [imzaTaramaBolumu || _kurulImzaSayfasiBolumu(toplanti, katilanlar), davetTaramaBolumu].filter(Boolean);

  const doc = new docx.Document({
    sections: [{
      properties: { page: { size: { orientation: docx.PageOrientation.PORTRAIT }, margin: KURUL_WORD_SAYFA_KENARLARI } },
      // Kullanıcı isteği: her sayfa "Sayfa X / Y" olarak numaralandırılsın —
      // PDF çıktısında bu zaten jsPDF son-işleme döngüsüyle var (bkz.
      // kurulRaporuPdfOlustur), Word'de docx.PageNumber alanlarıyla eklendi;
      // Word içinde otomatik güncellenir (sabit metin değil, gerçek alan).
      // Numarasız imza sayfası toplama girmesin diye Y bu bölümün sayfa sayısıdır.
      footers: {
        default: new docx.Footer({
          children: [new docx.Paragraph({
            alignment: docx.AlignmentType.CENTER,
            children: [new docx.TextRun({ children: ['Sayfa ', docx.PageNumber.CURRENT, ' / ', docx.PageNumber.TOTAL_PAGES_IN_SECTION], size: 16, color: '64748B' })]
          })]
        })
      },
      children: kapakCocuklari
    }, ...ekBolumler]
  });

  const blob = await docx.Packer.toBlob(doc);
  saveAs(blob, `Kurul_Raporu_${toplanti.toplantiNo}.docx`);
}

const KURUL_WORD_SAYFA_KENARLARI = { top: 720, right: 720, bottom: 720, left: 720 };

// Kullanıcı isteği: imza listesi satırları sayfayı dolduracak şekilde genişlesin,
// bu sayfada sayfa numarası olmasın — bu yüzden ayrı bir bölüm (section). Kurul
// Raporu ve tek başına "İmza Listesi" Word çıktısı aynı sayfayı buradan alır.
// A4 yüksekliği 16838 twip; kenar boşlukları, başlık, üst satır ve tablodan
// sonraki zorunlu paragraf payı düşülür. Çok kalabalık listede satır en az
// 450 twip kalır, liste ikinci sayfaya taşar.
function _kurulImzaSayfasiBolumu(toplanti, katilanlar) {
  const satirYuksekligi = Math.max(450, Math.floor((16838 - 1440 - 1400) / Math.max(katilanlar.length, 1)));
  const sutunlar = [8, 30, 30, 32];
  const hucre = (metin, genislik, opts = {}) => new docx.TableCell({
    width: { size: genislik, type: docx.WidthType.PERCENTAGE },
    verticalAlign: docx.VerticalAlign.CENTER,
    children: [new docx.Paragraph({ children: [new docx.TextRun({ text: String(metin ?? ''), size: KURUL_WORD_METIN_BOYUT, ...opts })] })]
  });
  return {
    properties: { type: docx.SectionType.NEXT_PAGE, page: { size: { orientation: docx.PageOrientation.PORTRAIT }, margin: { ...KURUL_WORD_SAYFA_KENARLARI, footer: 200 } } },
    // Boş alt bilgi şart: verilmezse önceki bölümün numaralı alt bilgisi devralınır.
    footers: { default: new docx.Footer({ children: [new docx.Paragraph({ children: [new docx.TextRun({ text: '', size: 2 })] })] }) },
    children: [
      new docx.Paragraph({ text: `13) İmza Listesi${toplanti.tarih ? ' – Toplantı Tarihi: ' + gunAyYil(toplanti.tarih) : ''}`, heading: docx.HeadingLevel.HEADING_2 }),
      katilanlar.length ? new docx.Table({
        width: { size: 100, type: docx.WidthType.PERCENTAGE },
        rows: [
          new docx.TableRow({ cantSplit: true, tableHeader: true, height: { value: 500, rule: docx.HeightRule.ATLEAST },
            children: ['Sıra', 'Ad Soyad', 'Ünvan', 'İmza'].map((b, i) => hucre(b, sutunlar[i], { bold: true })) }),
          ...katilanlar.map(k => new docx.TableRow({ cantSplit: true, height: { value: satirYuksekligi, rule: docx.HeightRule.ATLEAST },
            children: [k.siraNo, k.adSoyad, k.unvan, ''].map((d, i) => hucre(d, sutunlar[i])) }))
        ]
      }) : new docx.Paragraph({ children: [new docx.TextRun({ text: 'Toplantıya katılan bulunmamaktadır.', size: KURUL_WORD_METIN_BOYUT })] }),
      new docx.Paragraph({ spacing: { before: 0, after: 0 }, children: [new docx.TextRun({ text: '', size: 2 })] })
    ]
  };
}

function _denetimAktifFirmaAdi() {
  const firma = aktifFirmaGetir();
  return firma ? firma.ad : '';
}

// ==================== 3) KONU BAŞLIKLARI (WORD) ====================

// kararMetni "{no}/{no} - {Kısa Başlık}: {Tam Metin}" biçimindeyse kısa başlığı
// ve gövdeyi ayırır (eski üretim uygulamasından taşınan kararlarda bu biçim
// kullanılır); biçime uymayan kararlarda tüm metin başlık olur.
function _kararBasligiVeMetni(kararMetni) {
  const metin = String(kararMetni || '');
  const ikiNoktaIndex = metin.indexOf(':');
  if (ikiNoktaIndex === -1) return { baslik: metin, govde: '' };
  let baslik = metin.slice(0, ikiNoktaIndex).trim();
  const govde = metin.slice(ikiNoktaIndex + 1).trim();
  const onekEslesme = baslik.match(/^[\d.]+\/?\d*\s*-\s*(.+)$/);
  if (onekEslesme) baslik = onekEslesme[1].trim();
  return { baslik: baslik || metin, govde };
}

// notFormu=true: aynı içerik, ama her maddenin altında elle 'Alınan karar' yazmak için çizgili boşluk bırakır
// (kullanıcı isteği: Konu Başlıkları'nın aynısı, her maddenin altında karar notu alanı).
async function konuBasliklariWordOlustur(notFormu = false) {
  const toplanti = toplantiIdIleGetirRepo(_toplantiId);
  if (!toplanti) return;

  const gundem = kurulGundemSirala(toplanti.gundem || []);
  const olaylar = toplantiOlaylariniGetir(_toplantiId);
  const { devreden, yeni } = _ciktiKararVerisi(_toplantiId);

  // Kullanıcı isteği: "yazı karakterini küçült, yerden tasarruf et, boşlukları
  // değerlendir, başlıklar dışında koyu (bold) renk kullanma" — tek yerden
  // ayarlanabilen boyut/aralık sabitleri; bold sadece ana başlık ve bölüm
  // başlıklarında (bolumBasligi), madde metinlerinde kullanılmaz.
  const ANA_BASLIK_BOYUT = 26;
  const BOLUM_BASLIK_BOYUT = 20;
  const METIN_BOYUT = 17;
  const MADDE_ARASI_BOSLUK = 60;

  const baslikParagrafi = new docx.Paragraph({
    alignment: docx.AlignmentType.CENTER,
    children: [new docx.TextRun({ text: `${_ciktiDonemMetni(toplanti)} İSG KURUL TOPLANTI ${notFormu ? 'KARAR NOT FORMU' : 'KONU BAŞLIKLARI'}`, bold: true, size: ANA_BASLIK_BOYUT })],
    spacing: { after: 150 }
  });

  // Kullanıcı isteği: "mümkün mertebe yerden tasarruf et, gerekirse sayfayı
  // ikiye bölüp yap" — başlık tek sütun genişliğinde ortalanabilsin diye
  // ayrı (tek sütunlu) bir bölümde, geri kalan tüm liste ise aynı sayfada
  // (SectionType.CONTINUOUS — yeni sayfaya geçmeden) 2 sütunlu akar.
  const children = [];

  const notAlani = (satir = 3) => {
    if (!notFormu) return;
    const cizgi = { bottom: { style: docx.BorderStyle.SINGLE, size: 4, color: '94A3B8', space: 1 } };
    children.push(new docx.Paragraph({ border: cizgi, spacing: { before: 40 }, children: [new docx.TextRun({ text: 'Alınan karar:', size: 15, italics: true, color: '64748B' })] }));
    for (let i = 1; i < satir; i++) children.push(new docx.Paragraph({ border: cizgi, spacing: { before: 280 }, children: [] }));
    children.push(new docx.Paragraph({ spacing: { after: 100 }, children: [] }));
  };

  // Kullanıcı isteği: "neden D'den F'e atlıyor" — harfler artık sabit
  // yazılmıyor, yalnızca fiilen görünen (dolu) bölümlere göre otomatik
  // sırayla verilir (bkz. _okBolumHarfSayaci) — bir bölüm o toplantı için
  // boşsa (ör. Çalışan Temsilcisi Görüşü girilmemişse) hiç görünmez VE
  // harf de atlanmadan sıradaki bölüme geçer.
  let _bolumHarfSayaci = 0;
  const bolumBasligi = (baslikMetni) => {
    const harf = String.fromCharCode('A'.charCodeAt(0) + _bolumHarfSayaci++);
    children.push(new docx.Paragraph({ children: [new docx.TextRun({ text: `${harf}) ${baslikMetni}`, bold: true, size: BOLUM_BASLIK_BOYUT })], spacing: { before: 160, after: 90 } }));
  };

  // Gündem — düz madde listesi.
  if (gundem.length) {
    bolumBasligi('GÜNDEM');
    gundem.forEach((g, i) => {
      children.push(new docx.Paragraph({ children: [new docx.TextRun({ text: `${i + 1}. ${g.baslik}${g.not ? ' — ' + g.not : ''}`, size: METIN_BOYUT })] }));
      notAlani(3);
    });
  }

  // Olaylar — her olay için başlık satırı + varsa "Kazalı: Ad Soyad | Tür | Açıklama".
  if (olaylar.length) {
    bolumBasligi('OLAYLAR');
    olaylar.forEach((o, i) => {
      children.push(new docx.Paragraph({ children: [new docx.TextRun({ text: `${i + 1}. ${o.tarih || '—'} – ${o.yer || '—'}`, size: METIN_BOYUT })] }));
      const detay = o.adSoyad
        ? `Kazalı: ${o.adSoyad} | ${o.tur || '-'} | ${o.olusSekli || '-'}`
        : (o.olusSekli || o.tur || '-');
      children.push(new docx.Paragraph({ children: [new docx.TextRun({ text: detay, size: METIN_BOYUT })], spacing: { after: MADDE_ARASI_BOSLUK } }));
      notAlani(3);
    });
  }

  // (Sıra: Olaylardan hemen sonra — kullanıcı isteği.) Kullanıcı isteği: "çalışan temsilcisi görüşü girilmemiş olsa da başlığı
  // yaz mutlaka" — diğer bölümlerin aksine bu başlık boş olsa da HER ZAMAN
  // görünür (girilmemişse "-" yazılır).
  bolumBasligi('ÇALIŞANLARIN GÖRÜŞ VE ÖNERİLERİ');
  children.push(new docx.Paragraph({ children: [new docx.TextRun({ text: (toplanti.calisanTemsilcisiGorusleri || '').trim() || '-', size: METIN_BOYUT })], spacing: { after: MADDE_ARASI_BOSLUK } }));
  notAlani(5);

  // Kararlar — kısa başlık + tam metin + varsa Aksiyon + Sorumlu/Durum/Termin.
  const kararBolumuEkle = (baslikMetni, kararlar) => {
    if (!kararlar.length) return;
    bolumBasligi(baslikMetni);
    kararlar.forEach((k, i) => {
      const { baslik: kBaslik, govde } = _kararBasligiVeMetni(k.kararMetni);
      children.push(new docx.Paragraph({ children: [new docx.TextRun({ text: `${i + 1}. ${kBaslik}`, size: METIN_BOYUT })] }));
      if (govde) children.push(new docx.Paragraph({ children: [new docx.TextRun({ text: govde, size: METIN_BOYUT })] }));
      const konusulanlar = _kurulKonusulanlar(k);
      if (konusulanlar.length) {
        children.push(new docx.Paragraph({ children: [new docx.TextRun({ text: 'Konuşulanlar:', bold: true, size: METIN_BOYUT })] }));
        konusulanlar.forEach(s => children.push(new docx.Paragraph({ children: [new docx.TextRun({ text: s, size: METIN_BOYUT })] })));
      }
      children.push(new docx.Paragraph({ children: [new docx.TextRun({ text: `Sorumlu: ${k.sorumlu || '-'}`, size: METIN_BOYUT })] }));
      children.push(new docx.Paragraph({ children: [new docx.TextRun({ text: 'Durum: ', size: METIN_BOYUT }), new docx.TextRun({ text: k.durumGoruntu || k.durum || '-', size: METIN_BOYUT, ...(_kurulDurumRengi(k.durumGoruntu || k.durum) ? { color: _kurulDurumRengi(k.durumGoruntu || k.durum), bold: true } : {}) })] }));
      children.push(new docx.Paragraph({ children: [new docx.TextRun({ text: `Termin: ${gunAyYil(k.termin) || '-'}`, size: METIN_BOYUT })], spacing: { after: MADDE_ARASI_BOSLUK } }));
      notAlani(3);
    });
  };

  // Kullanıcı isteği: bu toplantının kararları toplantıdan önce yazıldığı için
  // aslında yeni gündem maddesidir — Konu Başlıkları ve PPTX'te "karar" denmez;
  // toplantı raporunda (Bu Toplantıda Alınan Kararlar) karar olarak kalır.
  kararBolumuEkle('YENİ GÜNDEM MADDELERİ', yeni);
  kararBolumuEkle('ÖNCEKİ TOPLANTIDAN DEVREDEN KARARLAR', devreden);

  // Kullanıcı isteği (Ekim 2026): Kapatılan / Yeni Açılan Uygunsuzluklar
  // listeleri Konu Başlıkları ve Karar Not Formu'ndan çıkarıldı; yalnızca
  // aşağıdaki sayısal değerlendirme kalır. (Kurul raporu ve PPTX'te duruyor.)

  // Uygunsuzlukların değerlendirmesi: yıl içinde açılan / kapatılan / tamamlama oranı.
  const usIstKb = toplantiUygunsuzlukIstatistikleriHesapla(toplanti);
  if (usIstKb) {
    bolumBasligi('UYGUNSUZLUKLARIN DEĞERLENDİRMESİ');
    const oranKb = usIstKb.tamamlamaOrani == null ? '-' : '%' + Math.round(usIstKb.tamamlamaOrani);
    [
      `${usIstKb.yil} yılında açılan saha uygunsuzluğu: ${usIstKb.acilan}`,
      `Kapatılan uygunsuzluk: ${usIstKb.kapatilan}`,
      `Hâlen açık: ${usIstKb.acik}`,
      `Tamamlama oranı: ${oranKb}`
    ].forEach(satir => children.push(new docx.Paragraph({ children: [new docx.TextRun({ text: satir, size: METIN_BOYUT })] })));
    notAlani(3);
  }

  if (notFormu) {
    bolumBasligi('DİLEK VE TEMENNİLER / DİĞER KONULAR');
    notAlani(6);
  }

  const darKenar = { top: 720, right: 560, bottom: 720, left: 560 };
  const doc = new docx.Document({
    sections: [
      { properties: { page: { margin: darKenar } }, children: [baslikParagrafi] },
      { properties: { type: docx.SectionType.CONTINUOUS, page: { margin: darKenar }, column: { count: notFormu ? 1 : 2, space: 360 } }, children }
    ]
  });
  const blob = await docx.Packer.toBlob(doc);
  saveAs(blob, `${notFormu ? 'Kurul_Karar_Not_Formu' : 'Konu_Basliklari'}_${toplanti.toplantiNo}.docx`);
}

// ==================== 4) KURUL RAPORU (PDF) ====================

// html2canvas tabanlı PDF üretimi bir tablonun <thead>'ini her sayfada
// otomatik tekrar edemez (bkz. uygunsuzluk/cikti.js'teki aynı gerekçe) — bu
// yüzden uzun tablolar (ör. imza listesi) sabit boyutlu gruplara bölünüp HER
// GRUP KENDİ <thead>'İYLE ayrı bir <table> olarak, aralarında zorla sayfa
// kırılımıyla basılır.
const PDF_TABLO_SAYFA_BASINA_SATIR = 20;

function _pdfTablo(basliklar, satirlar, ekSinif, genislikler) {
  if (!satirlar.length) return '<p class="empty">Kayıt bulunmamaktadır.</p>';
  const colgroup = genislikler ? `<colgroup>${genislikler.map(w => `<col style="width:${w}%">`).join('')}</colgroup>` : '';
  const thead = `<thead><tr>${basliklar.map(h => `<th>${_ciktiKacir(h)}</th>`).join('')}</tr></thead>`;

  const parcalar = [];
  for (let i = 0; i < satirlar.length; i += PDF_TABLO_SAYFA_BASINA_SATIR) parcalar.push(satirlar.slice(i, i + PDF_TABLO_SAYFA_BASINA_SATIR));

  return parcalar.map((parca, i) => `
    <table class="pdf-table${ekSinif ? ' ' + ekSinif : ''}" style="${i === parcalar.length - 1 ? '' : 'page-break-after:always;'}">
      ${colgroup}
      ${thead}
      <tbody>${parca.map(r => `<tr>${r.map(c => `<td>${_ciktiKacir(c ?? '-')}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>
  `).join('');
}

// Gündem/olay maddesi için "info-card": eski üretim uygulamasındaki başlıklı kutu görünümü.
function _pdfInfoCardTek(no, baslik, icerik) {
  return `
    <div class="info-card">
      <div class="info-head"><div>${_ciktiKacir(no)}</div><div>${_ciktiKacir(baslik)}</div></div>
      <div class="info-content">${_ciktiKacir(icerik || '-')}</div>
    </div>`;
}

function _pdfInfoCardGrid(no, baslik, alanlar) {
  return `
    <div class="info-card">
      <div class="info-head"><div>${_ciktiKacir(no)}</div><div>${_ciktiKacir(baslik)}</div></div>
      <div class="info-grid">${alanlar.map(([e, d]) => `<div><b>${_ciktiKacir(e)}</b><span>${_ciktiKacir(d || '-')}</span></div>`).join('')}</div>
    </div>`;
}

// Karar kartı: eski üretim uygulamasındaki "decision-card" görünümü; varsa
// kararın ilk fotoğrafı (öncesi/sonrası/ek sırasıyla) küçük resim olarak eklenir.
function _pdfKararFotograflari(k) {
  const parcalar = [];
  if (k.fotoOncesi) parcalar.push({ url: k.fotoOncesi, etiket: 'Öncesi' });
  if (k.fotoSonrasi) parcalar.push({ url: k.fotoSonrasi, etiket: 'Sonrası' });
  (k.fotografEk || []).forEach((f, i) => { if (f && f.url) parcalar.push({ url: f.url, etiket: 'Ek ' + (i + 1) }); });
  return parcalar;
}

async function _pdfKararlariFotoCoz(kararlar) {
  return Promise.all(kararlar.map(async k => {
    const [fotoOncesi, fotoSonrasi, fotografEk] = await Promise.all([
      fotoBuyukCoz(k.fotoOncesi),
      fotoBuyukCoz(k.fotoSonrasi),
      Promise.all((k.fotografEk || []).map(async f => Object.assign({}, f, { url: await fotoBuyukCoz(f.url) })))
    ]);
    return Object.assign({}, k, { fotoOncesi, fotoSonrasi, fotografEk });
  }));
}

// Uygunsuzluk kartı: eski üretim uygulamasındaki "nc-card"/"nc-photos"
// görünümü (satır ~5979) — konu/tarih/sorumlu bilgisi solda, öncesi/sonrası
// fotoğrafları sağda. Karar kartından farklı olarak öncelik/durum yerine
// tespit/kapanış tarihi ve alınan önlem gösterilir.
async function _pdfUygunsuzluklariFotoCoz(liste) {
  return Promise.all(liste.map(async k => Object.assign({}, k, {
    fotoOncesi: await fotoBuyukCoz(k.fotoOncesi),
    fotoSonrasi: await fotoBuyukCoz(k.fotoSonrasi)
  })));
}

// Olaylar bölümündeki "otomatik" (Olay/Kaza modülünden çekilen) satırların
// "Olay Yeri Fotoğrafları" alanını çözer — manuel eklenen kurul olayları bu
// alana hiç sahip olmadığından ([] gelir) etkilenmez.
async function _pdfOlaylarFotoCoz(olaylar) {
  return Promise.all(olaylar.map(async o => Object.assign({}, o, {
    fotograflar: await Promise.all((o.fotograflar || []).map(async f => Object.assign({}, f, { url: await fotoBuyukCoz(f.url) })))
  })));
}

// Olaylar kartına, varsa Olay/Kaza modülünden gelen fotoğrafları ekler (karar/
// uygunsuzluk kartlarındaki "decision-photo" ile aynı görünüm).
// Olayın Karar Metni/Sorumlu/Termin/Öncelik/Durum/Oy alanları doluysa, karar
// kartlarındaki "decision-action" satırlarıyla aynı görünümde eklenir (bkz.
// _wordOlayKararTakibiSatirlari — Word karşılığı).
function _pdfOlayKararTakibiBlogu(o) {
  if (!(o.kararMetni || o.sorumlu || o.termin)) return '';
  const parcalar = [];
  if (o.kararMetni) parcalar.push(`<div class="decision-text">${_ciktiKacir(o.kararMetni)}</div>`);
  parcalar.push(`
    <div class="decision-meta">
      <div><b>Sorumlu</b><span>${_ciktiKacir(o.sorumlu)}</span></div>
      <div><b>Termin</b><span>${_ciktiKacir(gunAyYil(o.termin))}</span></div>
      <div><b>Öncelik</b><span>${_ciktiKacir(o.oncelik)}</span></div>
      <div><b>Durum</b><span${_pdfDurumStil(kurulOlayTakibiGetir(o).durumMetni || o.durum)}>${_ciktiKacir(kurulOlayTakibiGetir(o).durumMetni || o.durum)}</span></div>
    </div>`);
  const oyDokumu = kararOyDokumMetni(o);
  if (o.oySonucu || oyDokumu) {
    parcalar.push(`<div class="decision-action"><b>Oy Sonucu</b><span>${_ciktiKacir([[o.oy, o.oySonucu].filter(Boolean).join(' — '), oyDokumu && `(${oyDokumu})`].filter(Boolean).join('  '))}</span></div>`);
  }
  return parcalar.join('');
}

// 2026-12-10: Olay/Kaza kaydından alınan önlemler + güncel durum (Word: _wordOlayTakipSatirlari).
function _pdfOlayTakipBlogu(o) {
  const tk = kurulOlayTakibiGetir(o);
  if (!tk.kaynakli) return '';
  const yapilan = kurulOlayYapilanSatirlari(tk);
  return `<div class="decision-action"><b>Sonrasında Yapılanlar / Alınan Önlemler</b><span>${yapilan.length ? yapilan.map(s => '• ' + _ciktiKacir(s)).join('<br>') : 'Olay/Kaza kaydında önlem girilmemiştir.'}${tk.sonuc ? '<br><b>Sonuç:</b> ' + _ciktiKacir(tk.sonuc) : ''}</span></div>`
    + (o.kararMetni || o.sorumlu || o.termin ? '' : `<div class="decision-action"><b>Güncel Durum</b><span>${_ciktiKacir(tk.durumMetni)}</span></div>`);
}
function _pdfOlayFotoBlogu(o) {
  const gecerli = (o.fotograflar || []).filter(f => f && f.url);
  if (!gecerli.length) return '';
  return `<div class="decision-photo">${gecerli.map((f, i) => `<span style="display:inline-block; margin:0 4mm 2mm 0; text-align:center;"><img src="${f.url}"><br><small>Olay Yeri ${i + 1}</small></span>`).join('')}</div>`;
}

function _pdfUygunsuzlukKarti(k) {
  const fotograflar = [];
  if (k.fotoOncesi) fotograflar.push({ url: k.fotoOncesi, etiket: 'Öncesi' });
  if (k.fotoSonrasi) fotograflar.push({ url: k.fotoSonrasi, etiket: 'Sonrası' });
  return `
    <div class="decision-card">
      <div class="decision-head"><div class="decision-no">${_ciktiKacir(k.bolum || '-')}</div><div class="decision-title">${_ciktiKacir(k.konuBasligi || '')}</div></div>
      <div class="decision-text">${_ciktiKacir(k.uygunsuzluk)}</div>
      <div class="decision-meta">
        <div><b>Tespit</b><span>${_ciktiKacir(gunAyYil(k.tespitTarihi))}</span></div>
        <div><b>Kapanış</b><span>${_ciktiKacir(gunAyYil(k.kapanisTarihi))}</span></div>
        <div><b>Sorumlu</b><span>${_ciktiKacir(k.sorumlu)}</span></div>
        <div><b>Durum</b><span${_pdfDurumStil(k.durum)}>${_ciktiKacir(k.durum)}</span></div>
      </div>
      ${k.alinanOnlem ? `<div class="decision-action"><b>Alınan Önlem</b><span>${_ciktiKacir(k.alinanOnlem)}</span></div>` : ''}
      ${fotograflar.length ? `<div class="decision-photo">${fotograflar.map(f => `<span style="display:inline-block; margin:0 4mm 2mm 0; text-align:center;"><img src="${f.url}"><br><small>${_ciktiKacir(f.etiket)}</small></span>`).join('')}</div>` : ''}
    </div>`;
}

function _pdfKararKarti(k) {
  const fotograflar = _pdfKararFotograflari(k);
  return `
    <div class="decision-card">
      <div class="decision-head"><div class="decision-no">${_ciktiKacir(k.kararNo)}</div><div class="decision-title">${_ciktiKacir(k.kaynakGundem || '')}</div></div>
      <div class="decision-text">${_ciktiKacir(k.kararMetni)}</div>
      <div class="decision-meta">
        <div><b>Sorumlu</b><span>${_ciktiKacir(k.sorumlu)}</span></div>
        <div><b>Termin</b><span>${_ciktiKacir(gunAyYil(k.termin))}</span></div>
        <div><b>Öncelik</b><span>${_ciktiKacir(k.oncelik)}</span></div>
        <div><b>Durum</b><span${_pdfDurumStil(k.durumGoruntu || k.durum)}>${_ciktiKacir(k.durumGoruntu || k.durum)}</span></div>
      </div>
      ${_kurulKonusulanlar(k).length ? `<div class="decision-action"><b>Konuşulanlar</b><span>${_kurulKonusulanlar(k).map(_ciktiKacir).join('<br>')}</span></div>` : ''}
      ${(k.oySonucu || kararOyDokumMetni(k)) ? `<div class="decision-action"><b>Oy Sonucu</b><span>${_ciktiKacir([[k.oy, k.oySonucu].filter(Boolean).join(' — '), kararOyDokumMetni(k) && `(${kararOyDokumMetni(k)})`].filter(Boolean).join('  '))}</span></div>` : ''}
      ${k.kaynakTakip ? `<div class="decision-action"><b>${_ciktiKacir(k.kaynakTakip.kaynak)} Kaydındaki Durum ve Yapılanlar</b><span>${[k.kaynakTakip.durumMetni, ...k.kaynakTakip.yapilanlar.map(s => '• ' + s)].map(_ciktiKacir).join('<br>')}</span></div>` : ''}
      ${(k.kanit || k.kapanisTarihi) ? `<div class="decision-action"><b>Kapanış / Kanıt</b><span>${_ciktiKacir([gunAyYil(k.kapanisTarihi), k.kanit].filter(Boolean).join(' / '))}</span></div>` : ''}
      ${fotograflar.length ? `<div class="decision-photo">${fotograflar.map(f => `<span style="display:inline-block; margin:0 4mm 2mm 0; text-align:center;"><img src="${f.url}"><br><small>${_ciktiKacir(f.etiket)}</small></span>`).join('')}</div>` : ''}
    </div>`;
}

async function kurulRaporuPdfOlustur() {
  const toplanti = toplantiIdIleGetirRepo(_toplantiId);
  if (!toplanti) return;
  // Taranmış imzalı imza listesi boş imza tablosunun yerine, imzalı davet en sona (bkz. _taramaBolumu).
  const imzaTaramaPdf = await _taramaDataUrlleri(toplanti.imzaliImzaListesiUrl);
  const davetTaramaPdf = await _taramaDataUrlleri(toplanti.imzaliDavetUrl);
  const taramaSayfaHtml = (urller, baslik) => urller.map((u, i) => `<div class="html2pdf__page-break"></div>${i === 0 && baslik ? `<h2>${_ciktiKacir(baslik)}</h2>` : ''}<div style="text-align:center;"><img src="${u}" style="max-width:100%; max-height:${i === 0 && baslik ? 250 : 265}mm; display:block; margin:0 auto;"></div>`).join('');

  const gundem = kurulGundemSirala(toplanti.gundem || []);
  const olaylarHam = toplantiOlaylariniGetir(_toplantiId);
  const { devreden: devredenHam, yeni: yeniHam } = _ciktiKararVerisi(_toplantiId);
  if (!(await _oyEksikKontrolVeUyar(yeniHam, devredenHam))) return;
  const tespitEdilenUygunsuzluklarHam = toplantiTespitEdilenUygunsuzluklariGetir(toplanti);
  const kapananUygunsuzluklarHam = toplantiKapananUygunsuzluklariGetir(toplanti);
  const aylikEgitimler = toplantiAylikEgitimleriGetir(toplanti);
  const ayIciFaaliyetler = toplantiAyIciFaaliyetleriniGetir(_toplantiId);
  const imzalar = toplantiImzalariniGetir(_toplantiId);
  const katilanlar = imzalar.filter(i => i.katildiMi);
  const bsPdf = toplantiBaskanSekreterGetir(_toplantiId);
  const firma = aktifFirmaGetir();
  const [logoUrl, devreden, yeni, tespitEdilenUygunsuzluklar, kapananUygunsuzluklar, olaylar] = await Promise.all([
    fotoBuyukCoz(firma ? firmaLogoGetir(firma.id) : ''),
    _pdfKararlariFotoCoz(devredenHam),
    _pdfKararlariFotoCoz(yeniHam),
    _pdfUygunsuzluklariFotoCoz(tespitEdilenUygunsuzluklarHam),
    _pdfUygunsuzluklariFotoCoz(kapananUygunsuzluklarHam),
    _pdfOlaylarFotoCoz(olaylarHam)
  ]);

  const html = `
  <div id="kurulPdfReport">
    <style>
      #kurulPdfReport{ font-family: Arial, Helvetica, sans-serif; color:#111827; background:#fff; font-size:9.5pt; line-height:1.32; box-sizing:border-box; width:100%; max-width:194mm; overflow:hidden; }
      #kurulPdfReport *{ box-sizing:border-box; }

      #kurulPdfReport .cover{ min-height:250mm; position:relative; padding:28mm 22mm; text-align:center; page-break-after:always; background:#fff; overflow:hidden; }
      #kurulPdfReport .cover-logo{ display:block; margin:0 auto 8mm; max-width:34mm; max-height:34mm; object-fit:contain; }
      #kurulPdfReport .cover-brand{ text-align:center; }
      #kurulPdfReport .cover-brand .company{ font-size:18pt; font-weight:800; color:#111827; line-height:1.25; letter-spacing:.2px; }
      #kurulPdfReport .cover-brand .dept{ margin-top:3mm; font-size:11pt; color:#64748b; letter-spacing:.5px; text-transform:uppercase; }
      #kurulPdfReport .cover-main{ margin-top:42mm; }
      #kurulPdfReport .cover-main h1{ font-size:26pt; font-weight:800; color:#111827; line-height:1.25; margin:0; }
      #kurulPdfReport .period{ margin-top:14mm; font-size:15pt; font-weight:700; color:#111827; letter-spacing:.4px; }
      #kurulPdfReport .cover-law{ position:absolute; left:24mm; right:24mm; bottom:24mm; border-top:1px solid #d1d5db; padding-top:5mm; text-align:center; font-size:8.8pt; color:#4b5563; line-height:1.45; }
      #kurulPdfReport .cover-law div{ margin:1mm 0; }

      #kurulPdfReport .body{ width:100%; padding:9mm 7mm; overflow:hidden; }
      #kurulPdfReport .section{ margin:0 0 9mm; }
      #kurulPdfReport .section.keep{ page-break-inside:avoid; }
      #kurulPdfReport .page-break{ page-break-before:always; break-before:page; }
      #kurulPdfReport .signature-section{ page-break-before:always; break-before:page; }
      #kurulPdfReport h2{ font-size:14pt; color:#111827; border-bottom:2px solid #111827; padding-bottom:4px; margin:0 0 5mm; }
      #kurulPdfReport .gundem-satir{ margin:0 0 2mm; padding:0; font-size:9.5pt; color:#111827; line-height:1.4; }

      #kurulPdfReport table.pdf-table{ width:100%; max-width:100%; border-collapse:collapse; table-layout:fixed; margin-bottom:4mm; }
      #kurulPdfReport th{ background:#e5e7eb; color:#111827; font-weight:700; border:1px solid #94a3b8; padding:4px 5px; font-size:8.2pt; line-height:1.2; overflow-wrap:anywhere; white-space:normal; }
      #kurulPdfReport td{ border:1px solid #cbd5e1; padding:4px 5px; vertical-align:top; overflow-wrap:anywhere; white-space:normal; font-size:9pt; }
      #kurulPdfReport tr{ page-break-inside:avoid; }
      #kurulPdfReport thead{ display:table-header-group; }

      #kurulPdfReport .meeting-info{ width:100%; border:1px solid #dbe3ef; padding:6mm 7mm; margin-bottom:8mm; page-break-inside:avoid; }
      #kurulPdfReport .meeting-row{ display:flex; gap:6mm; padding:1.5mm 0; font-size:9.5pt; }
      #kurulPdfReport .meeting-row b{ width:38mm; flex:0 0 38mm; color:#111827; }

      #kurulPdfReport .note, #kurulPdfReport .empty{ color:#475569; font-style:italic; }
      #kurulPdfReport p{ page-break-inside:avoid; break-inside:avoid; orphans:3; widows:3; }
      #kurulPdfReport h2{ page-break-after:avoid; break-after:avoid; page-break-inside:avoid; break-inside:avoid; }
      #kurulPdfReport li{ page-break-inside:avoid; break-inside:avoid; }

      #kurulPdfReport .info-card{ page-break-inside:avoid; border:1px solid #cbd5e1; margin:0 0 3.5mm; width:100%; }
      #kurulPdfReport .info-head{ display:grid; grid-template-columns:20mm 1fr; background:#e5e7eb; color:#111827; font-weight:700; }
      #kurulPdfReport .info-head div{ padding:5px 6px; overflow-wrap:anywhere; }
      #kurulPdfReport .info-head div:first-child{ border-right:1px solid #94a3b8; }
      #kurulPdfReport .info-content{ padding:7px 8px; line-height:1.42; min-height:9mm; overflow-wrap:anywhere; white-space:normal; }
      #kurulPdfReport .info-grid{ display:grid; grid-template-columns:1fr 1fr; }
      #kurulPdfReport .info-grid div{ border-top:1px solid #cbd5e1; min-height:9mm; padding:5px 6px; overflow-wrap:anywhere; }
      #kurulPdfReport .info-grid div:nth-child(odd){ border-right:1px solid #cbd5e1; }
      #kurulPdfReport .info-card b{ display:block; font-size:8pt; margin-bottom:2px; }
      #kurulPdfReport .info-grid b{ color:#111827; }

      #kurulPdfReport .decision-card{ page-break-inside:avoid; border:1px solid #cbd5e1; margin:0 0 4mm; width:100%; }
      #kurulPdfReport .decision-head{ display:grid; grid-template-columns:24mm 1fr; background:#e5e7eb; color:#111827; font-weight:700; }
      #kurulPdfReport .decision-no, #kurulPdfReport .decision-title{ padding:5px 6px; overflow-wrap:anywhere; }
      #kurulPdfReport .decision-no{ border-right:1px solid #94a3b8; }
      #kurulPdfReport .decision-text{ padding:6px; border-bottom:1px solid #cbd5e1; min-height:10mm; overflow-wrap:anywhere; }
      #kurulPdfReport .decision-meta{ display:grid; grid-template-columns:25% 25% 25% 25%; }
      #kurulPdfReport .decision-meta div{ border-right:1px solid #cbd5e1; border-top:1px solid #cbd5e1; padding:5px 6px; min-height:10mm; overflow-wrap:anywhere; }
      #kurulPdfReport .decision-meta div:last-child{ border-right:0; }
      #kurulPdfReport .decision-meta b, #kurulPdfReport .decision-action b{ display:block; color:#111827; font-size:8pt; margin-bottom:2px; }
      #kurulPdfReport .decision-action{ border-top:1px solid #cbd5e1; padding:5px 6px; overflow-wrap:anywhere; }
      #kurulPdfReport .decision-photo{ border-top:1px solid #cbd5e1; padding:5px 6px; display:flex; flex-wrap:wrap; gap:3mm; }
      #kurulPdfReport .decision-photo img{ max-width:37mm; max-height:37mm; object-fit:cover; border:1px solid #cbd5e1; }
      #kurulPdfReport .decision-photo small{ font-size:7pt; color:#64748b; }

      #kurulPdfReport .sign-table td{ height:12mm; vertical-align:middle; font-size:8.3pt; }
      #kurulPdfReport .sign-table th{ vertical-align:middle; }
    </style>

    <div class="cover">
      <div class="cover-brand">
        ${logoUrl ? `<img class="cover-logo" src="${logoUrl}">` : ''}
        <div class="company">${_ciktiKacir(_denetimAktifFirmaAdi())}</div>
        <div class="dept">İş Sağlığı ve Güvenliği Kurulu</div>
      </div>
      <div class="cover-main">
        <h1>İSG KURULU<br>TOPLANTI RAPORU</h1>
        <div class="period">${_ciktiKacir(_ciktiDonemMetni(toplanti))}</div>
      </div>
      <div class="cover-law">
        <div><b>6331 Sayılı İş Sağlığı ve Güvenliği Kanunu</b></div>
        <div><b>İş Sağlığı ve Güvenliği Kurulu</b></div>
        <div><b>MADDE 22</b> – Elli ve daha fazla çalışanın bulunduğu işyerlerinde işveren, iş sağlığı ve güvenliği kurulu oluşturur.</div>
        <div><b>İSG Kurulları Hakkında Yönetmelik (Madde 4)</b></div>
      </div>
    </div>

    <div class="body">
      <div class="section keep">
        <h2>Toplantı Bilgileri</h2>
        <div class="meeting-info">
          <div class="meeting-row"><b>Toplantı No</b><span>${_ciktiKacir(toplanti.toplantiNo)}</span></div>
          <div class="meeting-row"><b>Tarih / Saat</b><span>${_ciktiKacir(_ciktiTarihSaat(toplanti))}</span></div>
          <div class="meeting-row"><b>Yer</b><span>${_ciktiKacir(toplanti.yer)}</span></div>
          <div class="meeting-row"><b>Kurul Başkanı</b><span>${_ciktiKacir(bsPdf.baskan)}</span></div>
          <div class="meeting-row"><b>Kurul Sekreteri</b><span>${_ciktiKacir(bsPdf.yazman)}</span></div>
          <div class="meeting-row"><b>Katılımcı Sayısı</b><span>${katilanlar.length || '-'}</span></div>
        </div>
      </div>

      <div class="section">
        <h2>1) Gündem</h2>
        ${gundem.length ? gundem.map((g, i) => {
          const olaylarMetni = /^olaylar/i.test(g.baslik.trim()) ? toplantiOlaylarGundemMetni(toplanti.id) : '';
          return `<p class="gundem-satir">${i + 1}. ${_ciktiKacir(g.baslik)}${g.not ? ' — ' + _ciktiKacir(g.not) : ''}</p>` +
            (olaylarMetni ? `<p class="gundem-satir" style="margin-left:6mm; font-style:italic; color:#475569;">${_ciktiKacir(olaylarMetni)}</p>` : '');
        }).join('') : '<p class="empty">Gündem maddesi bulunmamaktadır.</p>'}
      </div>

      <div class="section">
        <div class="page-break"></div>
        <h2>2) Olaylar</h2>
        ${olaylar.length ? olaylar.map(o => _pdfInfoCardGrid(o.tur, gunAyYil(o.tarih), [['Yer', o.yer], ['Birim', o.birim], ['Oluş Şekli', o.olusSekli], ['Kök Neden', o.kokNeden], ['İş Günü Kaybı', o.isGunuKaybi]]) + _pdfOlayKararTakibiBlogu(o) + _pdfOlayTakipBlogu(o) + _pdfOlayFotoBlogu(o)).join('') : `<p class="empty">${_ciktiKacir(_varsayilanliMetin('', 'olaylar'))}</p>`}
      </div>

      <div class="section keep">
        <h2>3) Çalışanların Görüş ve Önerileri</h2>
        ${_pdfTablo(GORUS_TABLO_BASLIKLARI, _gorusSatirlari(toplanti.calisanTemsilcisiGorusleri), '', [50, 50])}
      </div>

      <div class="section">
        <h2>4) Bu Toplantıda Konuşulan Konular ve Alınan Kararlar</h2>
        ${yeni.length ? yeni.map(_pdfKararKarti).join('') : '<p class="empty">Karar bulunmamaktadır.</p>'}
        ${yeni.some(k => kararOyDokumMetni(k)) ? `<p class="note">${_ciktiKacir(KARAR_OY_DOKUM_DIPNOTU)}</p>` : ''}
      </div>

      <div class="section">
        <h2>5) Önceki Toplantılardan Devreden Kararlar</h2>
        ${devreden.length ? devreden.map(_pdfKararKarti).join('') : `<p class="empty">${_ciktiKacir(_varsayilanliMetin('', 'devredenKararlar'))}</p>`}
        ${devreden.some(k => kararOyDokumMetni(k)) ? `<p class="note">${_ciktiKacir(KARAR_OY_DOKUM_DIPNOTU)}</p>` : ''}
      </div>

      <div class="section">
        <h2>6) Ay İçinde Yapılan Eğitimler</h2>
        ${_pdfTablo(['Eğitim Adı', 'Tarih', 'Katılımcı Sayısı', 'Birim'], aylikEgitimler.map(k => [k.egitimAdi, gunAyYil(k.egitimTarihi), k.katilimciSayisi, k.birim]))}
      </div>

      <div class="section">
        <h2>7) Ay İçi İSG Çalışmaları</h2>
        <p>${_ciktiKacir(_varsayilanliMetin(toplanti.faaliyetMetni, 'ayIciCalismalar'))}</p>
        ${ayIciFaaliyetler.length ? _pdfTablo(['Faaliyet', 'Adet', 'Açıklama'], ayIciFaaliyetler.map(f => [f.faaliyet, f.adet, f.aciklama])) : ''}
        ${toplanti.metrikler ? `<p><b>Metrikler:</b> ${_ciktiKacir(toplanti.metrikler)}</p>` : ''}
      </div>

      <div class="section">
        <h2>8) Ay İçinde Tespit Edilen Uygunsuzluklar</h2>
        ${tespitEdilenUygunsuzluklar.length ? tespitEdilenUygunsuzluklar.map(_pdfUygunsuzlukKarti).join('') : '<p class="empty">Bu dönemde tespit edilen uygunsuzluk bulunmamaktadır.</p>'}
      </div>

      <div class="section">
        <h2>9) Ay İçinde Kapatılan Uygunsuzluklar</h2>
        ${kapananUygunsuzluklar.length ? kapananUygunsuzluklar.map(_pdfUygunsuzlukKarti).join('') : '<p class="empty">Bu dönemde kapatılan uygunsuzluk bulunmamaktadır.</p>'}
      </div>

      ${(() => {
        const v = _uygunsuzlukDegerlendirmeVerisi(toplanti);
        if (!v) return '';
        return `<div class="section keep">
        <h2>10) Uygunsuzlukların Değerlendirmesi</h2>
        ${_pdfTablo(['Gösterge', 'Değer'], [
          [`${v.ist.yil} Yılında Açılan Saha Uygunsuzluğu`, String(v.ist.acilan)],
          ['Kapatılan Saha Uygunsuzlukları', String(v.ist.kapatilan)],
          ['Hâlen Açık', String(v.ist.acik)],
          ['Tamamlama Oranı', v.oran]
        ])}
        <img src="${v.grafik.dataUrl}" style="width:100%; max-width:170mm; display:block; margin:4mm auto 0;">
      </div>`;
      })()}

      <div class="section">
        <h2>11) İSG Kurulları İle İlgili Yasal Düzenleme</h2>
        ${_yonetmelikMaddeleriGoruntuUret()}
      </div>

      ${imzaTaramaPdf.length ? taramaSayfaHtml(imzaTaramaPdf, `12) İmza Listesi${toplanti.tarih ? ' – Toplantı Tarihi: ' + gunAyYil(toplanti.tarih) : ''}`) : `<div class="section signature-section">
        <h2>12) İmza Listesi</h2>
        ${_pdfTablo(['Sıra', 'Ad Soyad', 'Ünvan', 'İmza'], katilanlar.map(k => [k.siraNo, k.adSoyad, k.unvan, '']), 'sign-table', [6, 22, 47, 25])}
      </div>`}
      ${taramaSayfaHtml(davetTaramaPdf)}
    </div>
  </div>`;

  const mount = document.getElementById('yazdirmaAlani');
  mount.innerHTML = html;
  mount.style.display = 'block';

  const worker = html2pdf()
    .set({
      margin: [7, 7, 10, 7],
      filename: `Kurul_Raporu_${toplanti.toplantiNo}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff', scrollX: 0, scrollY: 0 },
      jsPDF: { orientation: 'portrait', unit: 'mm', format: 'a4', compress: true },
      pagebreak: { mode: ['css', 'legacy'], avoid: ['tr', '.decision-card', '.info-card', '.meeting-info', 'p', 'h2', 'li'] }
    })
    .from(mount)
    .toPdf();

  const pdf = await worker.get('pdf');
  const totalPages = pdf.internal.getNumberOfPages();
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  for (let i = 1; i <= totalPages; i++) {
    pdf.setPage(i);
    pdf.setFontSize(8);
    pdf.setTextColor(100);
    pdf.text(`Sayfa ${i} / ${totalPages}`, pageWidth / 2, pageHeight - 5, { align: 'center' });
  }
  await worker.save();

  mount.innerHTML = '';
  mount.style.display = 'none';
}

// ==================== 5) PPTX OLUŞTUR ====================

// ==================== PPTX FOTOĞRAF YERLEŞİMİ ====================
// Kullanıcı isteği: dik (portre) çekilmiş fotoğraflar slayta yayılıyordu.
// pptxgenjs'in sizing:contain seçeneği gerçek en-boy oranını bilmediği için
// bozuyordu; bu yüzden fotoğrafın gerçek ölçüsü okunur ve kutuya oran bozulmadan
// (ortalanarak) yerleştirilir.
const _fotoOlcuOnbellek = new Map();

function _fotoOlcuOku(url) {
  return new Promise(coz => {
    if (!url) return coz(null);
    const im = new Image();
    im.onload = () => coz({ w: im.naturalWidth, h: im.naturalHeight });
    im.onerror = () => coz(null);
    im.src = url;
  });
}

function _fotoUrlleriniTopla(nesne, sonuc = new Set(), derinlik = 0) {
  if (derinlik > 6 || nesne == null) return sonuc;
  if (typeof nesne === 'string') { if (/^(data:image|https?:)/i.test(nesne)) sonuc.add(nesne); return sonuc; }
  if (Array.isArray(nesne)) { nesne.forEach(n => _fotoUrlleriniTopla(n, sonuc, derinlik + 1)); return sonuc; }
  if (typeof nesne === 'object') Object.keys(nesne).forEach(a => _fotoUrlleriniTopla(nesne[a], sonuc, derinlik + 1));
  return sonuc;
}

async function fotoOlculeriniHazirla(...kaynaklar) {
  const urller = Array.from(_fotoUrlleriniTopla(kaynaklar)).filter(u => !_fotoOlcuOnbellek.has(u));
  await Promise.all(urller.map(async u => _fotoOlcuOnbellek.set(u, await _fotoOlcuOku(u))));
}

// x,y,w,h kutusuna sığan, ortalanmış addImage seçeneklerini döner (ölçü okunamadıysa sizing:contain'e düşer).
function fotoSigdirNesnesi(url, x, y, w, h) {
  const kaynak = /^https?:\/\//i.test(url) ? { path: url } : { data: url };
  const o = _fotoOlcuOnbellek.get(url);
  if (!o || !o.w || !o.h) return Object.assign(kaynak, { x, y, w, h, sizing: { type: 'contain', w, h } });
  const oran = Math.min(w / o.w, h / o.h);
  const iw = o.w * oran, ih = o.h * oran;
  return Object.assign(kaynak, { x: x + (w - iw) / 2, y: y + (h - ih) / 2, w: iw, h: ih });
}
// ==================== SUNUM NOTLARI (kullanıcı notu → konuşmacı notu) ====================
// Kullanıcı isteği (2026-12-11): "isg kurulu pptx'de kullanıcı notlarını
// ekleyebileceğim bir altyapı; oraya yazdıklarım sunumda kullanıcı notu olsun".
// Her slayt üretilirken başlığından kararlı bir anahtar alır (sıra sayaçları
// "· 1 / 17" atılır; aynı anahtar tekrar ederse "#2"). Notlar toplantı kaydında
// sunumNotlari = { anahtar: metin } olarak durur; PPTX'te konuşmacı notu =
// kullanıcı notu + (otomatik not varsa) "— Veri notu —" + otomatik not.
const _SUNUM_VERI_NOTU_AYRACI = '— Veri notu —';

function _sunumNotuNormal(metin) {
  return String(metin || '').replace(/\s+·\s+\d+\s*\/\s*\d+/g, '').replace(/\s+/g, ' ').trim();
}

// Slaydın ilk iki metninden imza — notlu PPTX içe aktarılırken slaytları eşlemek için.
function _sunumSlaytImzasi(metinler) {
  return (metinler || []).filter(m => String(m || '').trim()).slice(0, 2).map(m => String(m).replace(/\s+/g, ' ').trim()).join(' | ');
}

// Kayıtlı sıraya göre diz: sırada olanlar o sırayla; sırada olmayan (sonradan
// eklenen) slayt, üretimde kendinden önce gelen slaydın hemen arkasına konur.
function _sunumDuzeniUygula(kayitlar, sira) {
  if (!sira || !sira.length) return kayitlar.slice();
  const anahtarla = new Map(kayitlar.map(k => [k.anahtar, k]));
  const sonuc = sira.filter(a => anahtarla.has(a)).map(a => anahtarla.get(a));
  const yerlesik = new Set(sonuc);
  kayitlar.forEach((k, i) => {
    if (yerlesik.has(k)) return;
    let j = i - 1;
    while (j >= 0 && !yerlesik.has(kayitlar[j])) j--;
    const konum = j < 0 ? 0 : sonuc.indexOf(kayitlar[j]) + 1;
    sonuc.splice(konum, 0, k);
    yerlesik.add(k);
  });
  return sonuc;
}

// pptxgenjs slayt nesnesinden yaklaşık görünüm (HTML, 1280×720 px = 13.33×7.5 inç).
// Sunum Notları penceresinde slaydın küçük resmi için; yazı tipi/kırpma birebir değildir.
function _sunumSlaytOnizlemeHtml(sl) {
  if (!sl) return '';
  const PX = 96, SWI = 13.333, SHI = 7.5;
  const k = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const olcu = (v, tam) => {
    if (v == null) return 0;
    if (typeof v === 'string' && v.trim().endsWith('%')) return parseFloat(v) / 100 * tam * PX;
    const n = Number(v) || 0;
    return (Math.abs(n) > 500 ? n / 914400 : n) * PX;
  };
  const kutu = o => `left:${olcu(o.x, SWI)}px;top:${olcu(o.y, SHI)}px;width:${olcu(o.w, SWI)}px;height:${o.h == null ? 'auto' : olcu(o.h, SHI) + 'px'};`;
  const renk = c => (c && typeof c === 'object' ? c.color : c) || '';
  const yaziStil = (op, varsayilan = {}) => {
    const o = Object.assign({}, varsayilan, op || {});
    let s = '';
    if (o.fontSize) s += `font-size:${o.fontSize * PX / 72}px;`;
    if (o.color) s += `color:#${renk(o.color)};`;
    if (o.bold) s += 'font-weight:700;';
    if (o.italic) s += 'font-style:italic;';
    return s;
  };
  const metinHtml = (metin, op) => {
    if (metin == null) return '';
    if (!Array.isArray(metin)) return k(metin);
    return metin.map(r => `<span style="${yaziStil(r && r.options)}">${k(r && r.text)}</span>${r && r.options && r.options.breakLine ? '\n' : ''}`).join('');
  };
  const nesne = o => {
    const op = o.options || {};
    if (o._type === 'image') {
      const m = (sl._relsMedia || []).find(r => r.rId === o.imageRid) || {};
      const src = m.data && /^(data:)?image\//.test(m.data) ? (m.data.startsWith('data:') ? m.data : 'data:' + m.data) : (m.path || o.image || '');
      const sigdir = op.sizing && op.sizing.type === 'cover' ? 'cover' : 'contain';
      return src ? `<img src="${k(src)}" style="position:absolute;${kutu(op)}object-fit:${sigdir};" loading="lazy">` : '';
    }
    if (o._type === 'table') {
      const colW = (op.colW || []).map(w => olcu(w, SWI));
      const satirlar = (o.arrTabRows || []).map(row => '<tr>' + row.filter(c => !(c && (c._hmerge || c._vmerge))).map(c => {
        const co = (c && c.options) || {};
        const dolgu = renk(co.fill);
        const yazi = c && typeof c === 'object' && 'text' in c ? c.text : c;
        return `<td${co.colspan ? ` colspan="${co.colspan}"` : ''}${co.rowspan ? ` rowspan="${co.rowspan}"` : ''} style="border:1px solid #cbd5e1;padding:2px 4px;vertical-align:middle;${dolgu ? `background:#${dolgu};` : ''}${yaziStil(co, { fontSize: op.fontSize, color: op.color })}${co.align ? `text-align:${co.align};` : ''}">${metinHtml(yazi)}</td>`;
      }).join('') + '</tr>').join('');
      return `<table style="position:absolute;${kutu(Object.assign({}, op, { h: null }))}border-collapse:collapse;table-layout:fixed;font-size:${(op.fontSize || 12) * PX / 72}px;white-space:pre-wrap;">${colW.length ? '<colgroup>' + colW.map(w => `<col style="width:${w}px">`).join('') + '</colgroup>' : ''}${satirlar}</table>`;
    }
    if (o._type === 'chart') {
      const g = (sl._relsChart || []).find(r => r.rId === o.chartRid) || {};
      const seri = (g.data && g.data[0]) || {};
      const degerler = (seri.values || []).map(Number);
      const enb = Math.max(1, ...degerler);
      const yatay = (g.opts || op).barDir === 'bar';
      const renkler = ((g.opts || op).chartColors || ['1D4ED8']);
      const cubuk = degerler.map((v, i) => yatay
        ? `<div style="display:flex;align-items:center;gap:4px;flex:1;font-size:13px;"><span style="width:28%;text-align:right;overflow:hidden;white-space:nowrap;">${k((seri.labels || [])[i])}</span><span style="height:60%;width:${v / enb * 60}%;background:#${renkler[0]};"></span><span>${v}</span></div>`
        : `<div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;font-size:12px;"><span>${v}</span><span style="width:70%;height:${v / enb * 80}%;background:#${renkler[i % renkler.length] || renkler[0]};"></span><span style="white-space:nowrap;overflow:hidden;max-width:100%;">${k((seri.labels || [])[i])}</span></div>`).join('');
      return `<div style="position:absolute;${kutu(op)}display:flex;${yatay ? 'flex-direction:column;' : 'align-items:stretch;'}gap:2px;padding:6px;box-sizing:border-box;background:rgba(255,255,255,.6);">${cubuk}</div>`;
    }
    // metin / şekil
    const dolgu = renk(op.fill);
    const cizgi = op.line && op.line.type !== 'none' && renk(op.line) ? `border:${Math.max(1, (op.line.width || 1) * PX / 72)}px solid #${renk(op.line)};` : '';
    const sekil = o.shape === 'ellipse' ? 'border-radius:50%;' : (o.shape === 'roundRect' ? `border-radius:${(op.rectRadius || 0.1) * PX}px;` : '');
    const dikey = { top: 'flex-start', bottom: 'flex-end' }[op.valign] || 'center';
    const yatayH = { center: 'center', right: 'right', ctr: 'center' }[op.align] || 'left';
    const saydam = op.fill && op.fill.transparency ? `opacity:${1 - op.fill.transparency / 100};` : '';
    return `<div style="position:absolute;${kutu(op)}box-sizing:border-box;overflow:hidden;display:flex;flex-direction:column;justify-content:${dikey};text-align:${yatayH};white-space:pre-wrap;line-height:1.15;padding:${o.text ? '4px 7px' : 0};${dolgu ? `background:#${dolgu};` : ''}${saydam}${cizgi}${sekil}${yaziStil(op, { fontSize: 18, color: '000000' })}"><div>${metinHtml(o.text)}</div></div>`;
  };
  const yer = sl._slideLayout || {};
  const arka = renk(sl._background) || renk(yer._background) || 'FFFFFF';
  const icerik = [].concat(yer._slideObjects || [], sl._slideObjects || []).map(o => { try { return nesne(o); } catch (e) { return ''; } }).join('');
  return `<div style="position:relative;width:${SWI * PX}px;height:${SHI * PX}px;overflow:hidden;background:#${arka};font-family:Calibri,Arial,sans-serif;">${icerik}</div>`;
}

async function pptxOlustur(secenek = {}) {
  const slaytListesiModu = !!secenek.slaytListesi;
  const toplanti = toplantiIdIleGetirRepo(_toplantiId);
  if (!toplanti) return;

  const gundem = kurulGundemSirala(toplanti.gundem || []);
  const olaylarHam = toplantiOlaylariniGetir(_toplantiId);
  const { devreden: devredenHam, yeni: yeniHam } = _ciktiKararVerisi(_toplantiId);
  if (!slaytListesiModu && !(await _oyEksikKontrolVeUyar(yeniHam, devredenHam))) return;
  const tespitEdilenUygunsuzluklarHam = toplantiTespitEdilenUygunsuzluklariGetir(toplanti);
  const kapananUygunsuzluklarHam = toplantiKapananUygunsuzluklariGetir(toplanti);
  const aylikEgitimler = toplantiAylikEgitimleriGetir(toplanti);
  const ayIciFaaliyetler = toplantiAyIciFaaliyetleriniGetir(_toplantiId);
  const firma = aktifFirmaGetir();
  // Kullanıcı isteği: "ay içinde tespit edilen uygunsuzluklar kapatılan
  // uygunsuzluklar pptx de fotoları da olsun" — PDF/Word'de zaten kullanılan
  // öncesi/sonrası foto çözücü (bkz. _pdfUygunsuzluklariFotoCoz) burada da
  // kullanılıp tam ekran foto slaytları eklenir.
  const [devreden, yeni, olaylar, tespitEdilenUygunsuzluklar, kapananUygunsuzluklar, logoUrl] = await Promise.all([
    _pdfKararlariFotoCoz(devredenHam),
    _pdfKararlariFotoCoz(yeniHam),
    _pdfOlaylarFotoCoz(olaylarHam),
    _pdfUygunsuzluklariFotoCoz(tespitEdilenUygunsuzluklarHam),
    _pdfUygunsuzluklariFotoCoz(kapananUygunsuzluklarHam),
    fotoBuyukCoz(firma ? firmaLogoGetir(firma.id) : '')
  ]);
  if (!slaytListesiModu) await fotoOlculeriniHazirla(devreden, yeni, olaylar, tespitEdilenUygunsuzluklar, kapananUygunsuzluklar, logoUrl);

  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';

  // Her slayt kaydedilir: ilk metinleri (anahtar/imza), otomatik notları.
  // addNotes burada toplanır, en sonda kullanıcı notuyla birlikte bir kez yazılır.
  const _slaytKayitlari = [];
  const _asilAddSlide = pptx.addSlide.bind(pptx);
  pptx.addSlide = (...argumanlar) => {
    const sl = _asilAddSlide(...argumanlar);
    const kayit = { anahtar: '', metinler: [], notlar: [], asilNot: sl.addNotes.bind(sl), slayt: sl };
    _slaytKayitlari.push(kayit);
    const asilMetin = sl.addText.bind(sl);
    sl.addText = (metin, ayar) => {
      const duz = Array.isArray(metin) ? metin.map(p => (p && p.text) || '').join('') : String(metin == null ? '' : metin);
      if (duz.trim() && kayit.metinler.length < 3) kayit.metinler.push(duz);
      return asilMetin(metin, ayar);
    };
    sl.addNotes = not => { if (String(not || '').trim()) kayit.notlar.push(String(not)); return sl; };
    sl.__sunumKaydi = kayit;
    return sl;
  };
  const _slaytAnahtariVer = (sl, anahtar) => { if (sl && sl.__sunumKaydi && !sl.__sunumKaydi.anahtar) sl.__sunumKaydi.anahtar = anahtar; };

  // ---- Kurumsal tasarım sistemi (kullanıcı isteği: "daha modern ve etkin",
  // "bütün müdürlerin olduğu toplantıda kullanıyorum" -- yönetim kurulu
  // sunumu görünümü olsun). Veri/sıra AYNI kaldı, sadece görsel tasarım
  // baştan yapıldı: tutarlı üst/alt şerit + sayfa no taşıyan bir slayt
  // master'ı, durum/öncelik renk kodlu rozetler, kart görünümlü metin/foto
  // slaytları, bölüm ara slaytları ve gerçek "fotoğraf çekiştirilmesin"
  // isteği için HER görselde sizing:contain (en-boy oranı bozulmadan,
  // kutuya sığdırılarak yerleştirilir).
  const R = { bg: 'F1F5F9', kart: 'FFFFFF', baslik: '0F172A', soluk: '64748B', cizgi: 'E2E8F0', birincil: '1D4ED8', birincilKoyu: '15316B', birincilAcik: 'DBEAFE' };
  const DURUM_RENK = {
    'Açık': { fg: 'B45309', bg: 'FEF3C7' },
    'Devam Ediyor': { fg: '1D4ED8', bg: 'DBEAFE' },
    'Onay Bekliyor': { fg: '7C3AED', bg: 'EDE9FE' },
    'Kapalı': { fg: '15803D', bg: 'DCFCE7' },
    'Tamamlandı': { fg: '15803D', bg: 'DCFCE7' },
    'İptal': { fg: '64748B', bg: 'E2E8F0' }
  };
  const ONCELIK_RENK = {
    'Düşük': { fg: '15803D', bg: 'DCFCE7' },
    'Normal': { fg: '1D4ED8', bg: 'DBEAFE' },
    'Yüksek': { fg: 'B45309', bg: 'FEF3C7' },
    'Acil': { fg: 'B91C1C', bg: 'FEE2E2' }
  };
  const _renkGetir = (harita, deger) => {
    // Durum rozetleri raporla aynı kuralı kullanır (bkz. _kurulDurumRengi):
    // açık/gecikmiş kırmızı, devam eden turuncu, tamamlandı/kapandı yeşil.
    if (harita === DURUM_RENK) {
      const r = _kurulDurumRengi(deger);
      if (r) return { fg: r, bg: { DC2626: 'FEE2E2', EA580C: 'FFEDD5', '15803D': 'DCFCE7' }[r] };
    }
    return harita[deger] || { fg: R.soluk, bg: R.cizgi };
  };
  const M = 0.55;
  const SW = 13.33, SH = 7.5;

  // ---- Slayt master'ı: tüm içerik slaytlarında tekrar eden üst/alt şerit,
  // firma adı, dönem ve otomatik sayfa numarası (sayfa başına elle yazmak
  // yerine pptxgenjs'in slideNumber alanı kullanılır, tutarlı ve otomatik).
  const MASTER = 'ISG_MASTER';
  const masterNesneleri = [
    { rect: { x: 0, y: 0, w: '100%', h: 0.09, fill: { color: R.birincil } } },
    { rect: { x: 0, y: SH - 0.4, w: '100%', h: 0.4, fill: { color: R.baslik } } },
    { text: { text: _denetimAktifFirmaAdi(), options: { x: 0.4, y: SH - 0.4, w: 7.5, h: 0.4, fontSize: 10, color: 'CBD5E1', valign: 'middle', fontFace: 'Calibri' } } },
    { text: { text: 'İSG Kurul Toplantısı  ·  ' + _ciktiDonemMetni(toplanti), options: { x: 7.6, y: SH - 0.4, w: 5.2, h: 0.4, fontSize: 10, color: 'CBD5E1', align: 'right', valign: 'middle', fontFace: 'Calibri' } } }
  ];
  pptx.defineSlideMaster({
    title: MASTER,
    background: { color: R.bg },
    objects: masterNesneleri,
    slideNumber: { x: SW - 0.7, y: SH - 0.4, w: 0.4, h: 0.4, fontSize: 10, color: 'CBD5E1', align: 'right', valign: 'middle' }
  });

  // ---- Kapak: koyu kurumsal mavi, tam ekran vurgulu.
  let s = pptx.addSlide();
  s.background = { color: R.birincilKoyu };
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: SW, h: 0.16, fill: { color: R.birincil } });
  s.addShape(pptx.ShapeType.rect, { x: 0, y: SH - 0.16, w: SW, h: 0.16, fill: { color: R.birincil } });
  if (logoUrl) {
    s.addImage(fotoSigdirNesnesi(logoUrl, SW / 2 - 0.75, 0.85, 1.5, 1.5));
  }
  s.addText('İŞ SAĞLIĞI VE GÜVENLİĞİ\nKURUL TOPLANTISI', { x: 1, y: 2.75, w: SW - 2, h: 1.6, fontSize: 38, bold: true, color: 'FFFFFF', align: 'center', fontFace: 'Calibri', lineSpacingMultiple: 1.08 });
  s.addText(_denetimAktifFirmaAdi(), { x: 1, y: 4.35, w: SW - 2, fontSize: 19, color: 'BFDBFE', align: 'center', fontFace: 'Calibri' });
  const donemMetni = _ciktiDonemMetni(toplanti);
  const cipW = Math.max(2.6, 0.135 * donemMetni.length);
  s.addShape(pptx.ShapeType.roundRect, { x: SW / 2 - cipW / 2, y: 4.95, w: cipW, h: 0.55, rectRadius: 0.28, fill: { color: R.birincil } });
  s.addText(donemMetni, { x: SW / 2 - cipW / 2, y: 4.95, w: cipW, h: 0.55, fontSize: 16, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle' });
  const kapakBilgi = [
    toplanti.tarih ? `📅 ${gunAyYil(toplanti.tarih)}${toplanti.saat ? ', ' + toplanti.saat : ''}` : '',
    toplanti.yer ? `📍 ${toplanti.yer}` : '',
    toplanti.baskan ? `👤 Başkan: ${toplanti.baskan}` : ''
  ].filter(Boolean).join('      ');
  if (kapakBilgi) s.addText(kapakBilgi, { x: 1, y: 5.85, w: SW - 2, fontSize: 13, color: '93C5FD', align: 'center' });

  const yeniSlayt = () => pptx.addSlide({ masterName: MASTER });

  // ---- Bölüm ara slaydı: kalın renkli zemin + büyük numara/başlık —
  // uzun bir sunumda gözü dinlendirip yönetim kurulunun akışı takip
  // etmesini kolaylaştırır (kart yığını yerine belirgin duraklar).
  let _bolumNo = 0;
  const bolumAraSlaydi = (baslik, altBaslik) => {
    _bolumNo++;
    const sl = pptx.addSlide();
    _slaytAnahtariVer(sl, 'BÖLÜM|' + _sunumNotuNormal(baslik));
    sl.background = { color: R.birincilKoyu };
    sl.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: SW, h: 0.16, fill: { color: R.birincil } });
    sl.addShape(pptx.ShapeType.rect, { x: 0, y: SH - 0.16, w: SW, h: 0.16, fill: { color: R.birincil } });
    sl.addText(String(_bolumNo).padStart(2, '0'), { x: 0.9, y: 2.5, w: 3.6, h: 2.2, fontSize: 110, bold: true, color: R.birincil, fontFace: 'Calibri' });
    sl.addShape(pptx.ShapeType.rect, { x: 4.5, y: 3.0, w: 0.05, h: 1.5, fill: { color: R.birincil } });
    sl.addText(baslik, { x: 4.85, y: 2.85, w: 7.8, h: 1.0, fontSize: 30, bold: true, color: 'FFFFFF', valign: 'top', fontFace: 'Calibri' });
    if (altBaslik) sl.addText(altBaslik, { x: 4.85, y: 3.75, w: 7.8, h: 0.7, fontSize: 14, color: '93C5FD', valign: 'top' });
  };

  // ---- Durum/öncelik rozeti (renkli hap) — modern yönetim sunumlarındaki
  // durum etiketi görünümü.
  const rozetEkle = (sl, metin, x, y, renk) => {
    if (!metin) return;
    const w = Math.max(0.9, 0.1 * metin.length + 0.35);
    sl.addShape(pptx.ShapeType.roundRect, { x, y, w, h: 0.34, rectRadius: 0.17, fill: { color: renk.bg }, line: { type: 'none' } });
    sl.addText(metin, { x, y, w, h: 0.34, fontSize: 11, bold: true, color: renk.fg, align: 'center', valign: 'middle' });
    return w;
  };

  // Kullanıcı isteği: "normal açık bu en altta köşede olsun, yazıların üzerine
  // binmesin" — rozetler sağ alt köşede, alt şeridin hemen üstünde yan yana.
  const rozetleriKoseyeEkle = (sl, rozetler) => {
    const dolu = rozetler.filter(r => r.metin);
    const genislik = r => Math.max(0.9, 0.1 * r.metin.length + 0.35);
    let x = SW - M - dolu.reduce((t, r) => t + genislik(r) + 0.15, -0.15);
    dolu.forEach(r => { x += rozetEkle(sl, r.metin, x, SH - 0.84, r.renk) + 0.15; });
  };

  // Kart slaytlarının metin kutusu: yükseklik yazının uzunluğuna göre hesaplanır
  // ki metin kutudan taşıp altındaki tabloya binmesin. Tablo sığmayacaksa yazı
  // küçülür. Dönüş: tablonun başlayacağı y.
  const metinKutusuEkle = (sl, metin, w, satirSayisi) => {
    const YAZI_BOYUTLARI = [13.5, 12, 11, 10];
    const enFazlaKutu = SH - 0.95 - 1.35 - 0.2 - satirSayisi * 0.36;
    const kutuYuksekligi = boyut => {
      const satirKarakter = Math.floor((w - 0.5) / (0.09 * boyut / 13.5));
      const satir = String(metin).split('\n').reduce((t, s) => t + Math.max(1, Math.ceil(s.length / satirKarakter)), 0);
      return satir * (boyut * 1.25 / 72) + 0.35;
    };
    const boyut = YAZI_BOYUTLARI.find(b => kutuYuksekligi(b) <= enFazlaKutu) || YAZI_BOYUTLARI[YAZI_BOYUTLARI.length - 1];
    const h = Math.max(1.2, Math.min(kutuYuksekligi(boyut), Math.max(enFazlaKutu, 1.2)));
    sl.addShape(pptx.ShapeType.roundRect, { x: M, y: 1.35, w, h, rectRadius: 0.06, fill: { color: 'FFFFFF' }, line: { color: R.cizgi, width: 1 } });
    sl.addText(metin, { x: M + 0.25, y: 1.42, w: w - 0.5, h: h - 0.14, margin: 0, fontSize: boyut, color: R.baslik, valign: 'top', fit: 'shrink' });
    return 1.35 + h + 0.2;
  };

  // Küçük, en-boy oranı bozulmayan "çerçeveli" fotoğraf — kart slaytlarının
  // sağında kullanılır (kullanıcı isteği: "fotoğraflar gereksiz
  // çekiştirilmesin" -- sizing:contain ile kutuya sığdırılır, kırpılıp
  // deforme edilmez).
  const kucukFotoEkle = (sl, url, x, y, boyut) => {
    if (!url) return;
    sl.addShape(pptx.ShapeType.roundRect, { x: x - 0.06, y: y - 0.06, w: boyut + 0.12, h: boyut + 0.12, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: R.cizgi, width: 1 } });
    sl.addImage(fotoSigdirNesnesi(url, x, y, boyut, boyut));
  };

  // Başlık şeridi: sol renkli çubuk + üst bilgi satırı (sıra/toplam) — tüm
  // "kart" slaytlarında (olay/karar/uygunsuzluk) ortak.
  const kartBasligi = (sl, ustEtiket, baslik) => {
    _slaytAnahtariVer(sl, 'KART|' + _sunumNotuNormal(ustEtiket) + '|' + _sunumNotuNormal(baslik));
    sl.addShape(pptx.ShapeType.rect, { x: 0.22, y: 0.5, w: 0.07, h: 0.62, fill: { color: R.birincil } });
    sl.addText(ustEtiket, { x: M, y: 0.42, w: 11.8, h: 0.28, fontSize: 11, bold: true, color: R.birincil, charSpacing: 1 });
    // Uzun başlık (ör. uygunsuzluk konusu cümle uzunluğunda) üst etiketin ve kutunun üstüne taşmasın: tek satıra sığacak şekilde küçült/kısalt.
    // Uzun başlık kesilmez: iki satıra yayılır (çok uzunsa yazı küçülür), üst etiketin ve kutunun üstüne taşmaz.
    const kisa = baslik.length > 170 ? baslik.slice(0, 167).trimEnd() + '...' : baslik;
    sl.addText(kisa, { x: M, y: 0.68, w: 12.2, h: 0.64, fontSize: kisa.length <= 60 ? 21 : (kisa.length <= 110 ? 17 : 14), bold: true, color: R.baslik, fontFace: 'Calibri', valign: 'top', fit: 'shrink' });
  };

  // Meta bilgi tablosu: etiket/değer satırları, ince ayraç çizgili, açık
  // kurumsal görünüm (eskiden çıplak addTable idi).
  const metaTablosuEkle = (sl, satirlar, x, y, w) => {
    sl.addTable(satirlar.map(([e, d]) => [
      { text: e, options: { bold: true, color: R.soluk, fill: { color: R.bg } } },
      { text: d, options: { color: R.baslik, fill: { color: 'FFFFFF' } } }
    ]), { x, y, w, colW: [1.9, w - 1.9], fontSize: 11.5, border: { type: 'solid', color: R.cizgi, pt: 0.75 }, autoPage: false });
  };

  const tabloSlaydi = (baslik, basliklar, satirlar, colW, ustEtiket = 'GÜNDEM MADDESİ') => {
    const sl = yeniSlayt();
    kartBasligi(sl, ustEtiket, baslik);
    if (satirlar.length) {
      const govde = satirlar.map((satir, i) => satir.map(deger => ({
        text: String(deger ?? ''),
        options: { fill: { color: i % 2 ? R.bg : 'FFFFFF' }, color: R.baslik }
      })));
      sl.addTable([
        basliklar.map(h => ({ text: h, options: { bold: true, color: 'FFFFFF', fill: { color: R.birincil } } })),
        ...govde
      ], { x: M, y: 1.35, w: SW - 2 * M, colW, fontSize: 11, border: { type: 'solid', color: R.cizgi, pt: 0.75 }, autoPage: false });
    } else {
      sl.addShape(pptx.ShapeType.roundRect, { x: M, y: 1.5, w: SW - 2 * M, h: 0.9, rectRadius: 0.06, fill: { color: 'FFFFFF' }, line: { color: R.cizgi, width: 1 } });
      sl.addText('Bu dönem için kayıt bulunmamaktadır.', { x: M, y: 1.5, w: SW - 2 * M, h: 0.9, fontSize: 14, color: R.soluk, align: 'center', valign: 'middle' });
    }
  };

  // Kullanıcı isteği: Sunum Özeti girilmişse olay/karar slaydının üstteki metin
  // kutusunda oluş şekli / karar metni yerine özet gösterilir (ayrı ÖZET slaydı
  // yok); tam oluş şekli / karar metni konuşmacı notlarına yazılır.
  const _sunumMetni = (ozet, tamMetin, etiket, sl) => {
    const oz = String(ozet || '').trim();
    if (!oz) return tamMetin || '-';
    if (tamMetin) sl.addNotes(etiket + ': ' + tamMetin);
    return oz;
  };

  const metinSlaydi = (baslik, metin) => {
    const sl = yeniSlayt();
    kartBasligi(sl, 'DEĞERLENDİRME', baslik);
    sl.addShape(pptx.ShapeType.roundRect, { x: M, y: 1.35, w: SW - 2 * M, h: 5.4, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: R.cizgi, width: 1 } });
    sl.addText(metin || 'Bu dönem için kayıt bulunmamaktadır.', { x: M + 0.3, y: 1.6, w: SW - 2 * M - 0.6, h: 4.9, fontSize: 15, color: R.baslik, valign: 'top' });
  };

  // Kullanıcı isteği: karar çalışma istatistikleri (kaç karar alındı, kaçı tamamlandı) Gündem'in üstünde.
  const kiPptx = toplantiKararIstatistikleriHesapla(toplanti);
  if (kiPptx) {
    const sl = yeniSlayt();
    kartBasligi(sl, 'ÇALIŞMA İSTATİSTİKLERİ', `${kiPptx.yil} Yılı Karar İstatistikleri`);
    const oranKi = kiPptx.oran == null ? '-' : '%' + Math.round(kiPptx.oran);
    const kutularKi = [
      { etiket: `${kiPptx.yil} Yılında Alınan Karar`, deger: String(kiPptx.alinan), renk: R.birincil },
      { etiket: 'Tamamlanan', deger: String(kiPptx.tamamlanan), renk: '15803D' },
      // Kullanıcı isteği: sunumda "Geciken" ayrı kutu olmasın, açık kısmına
      // eklensin — gecikenler zaten açık sayısının içinde (açık = alınan − tamamlanan).
      { etiket: 'Açık (Devam Eden)', deger: String(kiPptx.acik), renk: 'B45309' },
      { etiket: 'Tamamlanma Oranı', deger: oranKi, renk: R.birincil }
    ];
    const aralikKi = 0.25, kutuWKi = (SW - 2 * M - (kutularKi.length - 1) * aralikKi) / kutularKi.length;
    kutularKi.forEach((k, i) => {
      const x = M + i * (kutuWKi + aralikKi), y = 1.4;
      sl.addShape(pptx.ShapeType.roundRect, { x, y, w: kutuWKi, h: 1.9, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: R.cizgi, width: 1 } });
      sl.addShape(pptx.ShapeType.rect, { x, y, w: kutuWKi, h: 0.08, fill: { color: k.renk } });
      sl.addText(k.deger, { x, y: y + 0.2, w: kutuWKi, h: 0.95, fontSize: 40, bold: true, color: k.renk, align: 'center', valign: 'middle' });
      sl.addText(k.etiket, { x: x + 0.08, y: y + 1.2, w: kutuWKi - 0.16, h: 0.6, fontSize: 12, color: R.soluk, align: 'center', valign: 'top' });
    });
    if (kiPptx.toplantilar.length) {
      const tabloWKi = SW - 2 * M;
      const bas = (t, hiza) => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: R.birincil }, align: hiza || 'center' } });
      sl.addText('Toplantı bazında kararlar', { x: M, y: 3.55, w: tabloWKi, h: 0.32, fontSize: 13, bold: true, color: R.baslik });
      // Kullanıcı raporu: "burada bizim eklediğimiz 2026 yılı toplantıları yok"
      // -- tablo sığsın diye yalnızca son 8 toplantı gösteriliyordu, geriye
      // dönük eklenen Ocak–Mart düşüyordu. Yılın bütün toplantıları gösterilir;
      // 6'dan fazlaysa iki yan yana tabloya bölünür (en fazla 12 aylık toplantı).
      const tumToplantilar = kiPptx.toplantilar;
      const sutunSayisi = tumToplantilar.length > 6 ? 2 : 1;
      const satirBasina = Math.ceil(tumToplantilar.length / sutunSayisi);
      const sutunAralik = 0.3;
      const tekW = (tabloWKi - (sutunSayisi - 1) * sutunAralik) / sutunSayisi;
      const satirH = satirBasina > 6 ? Math.max(0.22, 2.75 / (satirBasina + 1)) : 0.34;
      for (let s = 0; s < sutunSayisi; s++) {
        const parca = tumToplantilar.slice(s * satirBasina, (s + 1) * satirBasina);
        if (!parca.length) continue;
        sl.addTable([
          [bas('Toplantı', 'left'), bas('Alınan Karar'), bas('Tamamlanan'), bas('Açık')],
          ...parca.map((t, i) => {
            const zemin = { fill: { color: i % 2 ? R.bg : 'FFFFFF' } };
            return [
              { text: t.toplantiNo, options: Object.assign({ color: R.baslik }, zemin) },
              { text: String(t.alinan), options: Object.assign({ color: R.baslik, align: 'center' }, zemin) },
              { text: String(t.tamamlanan), options: Object.assign({ color: '15803D', bold: true, align: 'center' }, zemin) },
              { text: String(t.acik), options: Object.assign({ color: 'B45309', bold: true, align: 'center' }, zemin) }
            ];
          })
        ], { x: M + s * (tekW + sutunAralik), y: 3.9, w: tekW, colW: [tekW * 0.34, tekW * 0.22, tekW * 0.22, tekW * 0.22], fontSize: satirH < 0.3 ? 11 : 12, rowH: satirH, border: { type: 'solid', color: R.cizgi, pt: 0.75 }, autoPage: false });
      }
    }
  }

  bolumAraSlaydi('GÜNDEM', 'Toplantı gündem maddeleri');
  tabloSlaydi('GÜNDEM', ['No', 'Konu', 'Not'], gundem.map((g, i) => {
    const olaylarMetni = /^olaylar/i.test(g.baslik.trim()) ? toplantiOlaylarGundemMetni(toplanti.id) : '';
    return [String(i + 1), g.baslik, [g.not, olaylarMetni].filter(Boolean).join(' — ')];
  }), [1, 5, 5.5]);
  // Kullanıcı isteği: gündem maddelerinin özetleri PPTX'e geçmesin (yalnızca
  // toplantı sayfasında görünür); olay ve karar özetleri slayt olarak kalır.

  // Tam ekran fotoğraf slaydı — hem kararlar hem olaylar için ortak (kullanıcı
  // isteği: "fotoğraflar slaytta olsun sonraki slaytta büyük tam ekran
  // olsun"). Alt kısımda yarı saydam bir başlık şeridi + sizing:contain ile
  // fotoğraf hiçbir zaman kırpılıp deforme edilmeden (en-boy oranı korunarak)
  // kutuya sığdırılır.
  const fotoTamEkranSlaydiEkle = (baslik, url) => {
    if (!url) return;
    const sl = pptx.addSlide();
    sl.background = { color: '0B1220' };
    sl.addImage(fotoSigdirNesnesi(url, 0.5, 0.5, SW - 1, SH - 1.3));
    sl.addShape(pptx.ShapeType.rect, { x: 0, y: SH - 0.7, w: SW, h: 0.7, fill: { color: R.baslik, transparency: 15 } });
    sl.addText(baslik, { x: 0.5, y: SH - 0.7, w: SW - 1, h: 0.7, fontSize: 14, bold: true, color: 'FFFFFF', valign: 'middle' });
  };

  // Her olay kendi slaydında (karar deseniyle aynı) — varsa ilk fotoğrafı
  // sağda küçük, tüm fotoğrafları da hemen ardından birer tam ekran slaytta.
  // Kullanıcı isteği: iş kazalarında slayt başlığı "İş Kazası - Kazazede - Bölüm".
  // Kaza mı değil mi ve kazazede/bölüm, bağlı Olay/Kaza kaydından (varsa) okunur;
  // elle girilen olaylarda tür metni ve formdaki Kazazede alanı kullanılır.
  const _kazaKayitlari = oku(tenantAnahtar('olay_kaza_kayitlari'), []);
  const _KAZA_OLAY_TIPLERI = ['Kayıp Gün (LTI)', 'Kısıtlı İş / Transfer (DART)', 'Tıbbi Tedavi', 'İlk Yardım', 'Ölüm'];
  const olayBasligi = o => {
    const kazaId = o.kaynakKazaId || (o.otomatik ? String(o.id || '').replace(/^oto-/, '') : '');
    const kaynak = kazaId ? _kazaKayitlari.find(k => k.id === kazaId) : null;
    const isKazasi = kaynak ? _KAZA_OLAY_TIPLERI.includes(kaynak.olayTipi)
      : /iş kazası|kayıp gün|tıbbi tedavi|kısıtlı iş|ölüm/.test(String(o.tur || '').toLocaleLowerCase('tr'));
    const adSoyad = String(o.adSoyad || (kaynak && kaynak.adSoyad) || '').trim();
    if (!isKazasi || !adSoyad) return o.tur || '-';
    const bolum = String(o.birim || (kaynak && (kaynak.bolum || kaynak.kazaBolumu)) || '').trim();
    return ['İş Kazası', adSoyad, bolum].filter(Boolean).join(' - ');
  };
  const olaySlaydi = (o, sira, toplam) => {
    const sl = yeniSlayt();
    const foto = o.fotograflar && o.fotograflar[0] && o.fotograflar[0].url;
    const metinGenislik = foto ? 7.3 : SW - 2 * M;
    kartBasligi(sl, `OLAY  ·  ${sira} / ${toplam}${o.otomatik ? '  ·  Olay/Kaza modülünden' : ''}`, olayBasligi(o));
    const metaSatirlari = [
      ['Tarih', gunAyYil(o.tarih) || '-'],
      ['Yer', o.yer || '-'],
      ['Birim', o.birim || '-'],
      ['Kök Neden', o.kokNeden || '-'],
      ['İş Günü Kaybı', o.isGunuKaybi || '-']
    ];
    if (o.kararMetni || o.sorumlu || o.termin) {
      metaSatirlari.push(
        ['Karar Metni', o.kararMetni || '-'],
        ['Sorumlu', o.sorumlu || '-'],
        ['Termin', gunAyYil(o.termin) || '-'],
        ['Oy Sonucu', [o.oySonucu, kararOyDokumMetni(o) && `(${kararOyDokumMetni(o)})`].filter(Boolean).join('  ') || '-']
      );
    }
    // 2026-12-10: Olay/Kaza kaydından sonrasında yapılanlar + güncel durum (tamamı konuşmacı notunda).
    const olayTakip = kurulOlayTakibiGetir(o);
    if (olayTakip.kaynakli) {
      const yapilan = kurulOlayYapilanSatirlari(olayTakip);
      const kisa = yapilan.slice(0, 3).map(s => s.length > 110 ? s.slice(0, 107).trimEnd() + '...' : s).join('\n') + (yapilan.length > 3 ? `\n+${yapilan.length - 3} önlem daha` : '');
      metaSatirlari.push(['Yapılanlar', kisa || 'Önlem girilmemiş'], ['Güncel Durum', olayTakip.durumMetni]);
      if (yapilan.length) sl.addNotes('Sonrasında yapılanlar:\n' + yapilan.map(s => '- ' + s).join('\n') + (olayTakip.sonuc ? '\nSonuç: ' + olayTakip.sonuc : '') + '\nGüncel durum: ' + olayTakip.durumMetni);
    }
    metaTablosuEkle(sl, metaSatirlari, M, metinKutusuEkle(sl, _sunumMetni(o.ozet, o.olusSekli, 'Oluş şekli', sl), metinGenislik, metaSatirlari.length), metinGenislik);
    rozetleriKoseyeEkle(sl, [{ metin: o.oncelik, renk: _renkGetir(ONCELIK_RENK, o.oncelik) }, { metin: kararDurumGoster(olayTakip.durum || o.durum), renk: _renkGetir(DURUM_RENK, kararDurumGoster(olayTakip.durum || o.durum)) }]);
    if (foto) kucukFotoEkle(sl, foto, 8.55, 1.35, 3.5);
  };

  if (olaylar.length) {
    olaylar.forEach((o, i) => {
      olaySlaydi(o, i + 1, olaylar.length);
      // İlk fotoğraf olay slaydında zaten görünüyor; tam ekran yalnızca diğerleri (kullanıcı isteği 2026-12-10).
      (o.fotograflar || []).forEach((f, fi) => { if (fi > 0) fotoTamEkranSlaydiEkle(`${olayBasligi(o)} — Olay Yeri ${fi + 1}`, f.url); });
    });
  } else {
    tabloSlaydi('OLAYLAR', ['Bilgi'], [], []);
  }

  // Kullanıcı isteği: iş kazası istatistikleri sunumda olaylar bittikten sonra gelsin
  // (önceden aylık kısım kapaktan sonra, 5 yıllık kısım yasal dayanaktan önceydi).
  if (toplantiKazaIstatistikleriHesapla(toplanti) || toplantiDetayliKazaIstatistikleri(toplanti)) bolumAraSlaydi('İŞ KAZASI İSTATİSTİKLERİ', 'Aylık ve yıllık iş kazası verileri');
  // Yıl bazlı iş kazası istatistikleri (bkz. service.js
  // toplantiKazaIstatistikleriHesapla) -- kullanıcı isteği: "ilk slaytta
  // [yıl] içinde gerçekleşen iş kazası sayısı, toplam iş günü kaybı, kaza
  // sıklık ağırlık oranı ve kaza sıklık hızı yer alsın". Kapaktan hemen
  // sonra, kurumsal stat-kartı görünümünde tek bir slaytta gösterilir.
  const kazaIst = toplantiKazaIstatistikleriHesapla(toplanti);
  if (kazaIst) {
    const sl = yeniSlayt();
    kartBasligi(sl, 'İSG PERFORMANSI', `${kazaIst.yil} Yılı Aylık İş Kazası Sayıları`);
    // Kullanıcı isteği: sıklık hızı/ağırlık oranı yerine aylık kaza sayıları grafiği.
    const kutular = [
      { etiket: 'İş Kazası Sayısı', deger: String(kazaIst.kazaSayisi) },
      { etiket: 'Toplam İş Günü Kaybı', deger: String(kazaIst.toplamKayipGun) }
    ];
    const kutuW = 2.6;
    kutular.forEach((k, i) => {
      const y = 1.4 + i * 1.75;
      sl.addShape(pptx.ShapeType.roundRect, { x: M, y, w: kutuW, h: 1.55, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: R.cizgi, width: 1 } });
      sl.addShape(pptx.ShapeType.rect, { x: M, y, w: kutuW, h: 0.08, fill: { color: R.birincil } });
      sl.addText(k.deger, { x: M, y: y + 0.2, w: kutuW, h: 0.8, fontSize: 30, bold: true, color: R.birincil, align: 'center' });
      sl.addText(k.etiket, { x: M + 0.1, y: y + 0.95, w: kutuW - 0.2, h: 0.5, fontSize: 11, color: R.soluk, align: 'center', valign: 'top' });
    });
    const grafikX = M + kutuW + 0.3;
    const grafikW = SW - grafikX - M;
    // Kullanıcı isteği (2026-12-10): "bu grafikte aylık gün kaybı toplamını da
    // göster". Ölçekler çok farklı (kaza 1-3, gün onlarca) — tek grafikte ikinci
    // eksen okunaksız olur; aynı aylarla alt alta iki sade sütun grafik.
    const aylikGrafik = (baslik, alan, renk, y, h) => {
      sl.addText(baslik, { x: grafikX, y, w: grafikW, h: 0.3, fontSize: 12, bold: true, color: R.baslik, margin: 0 });
      const degerler = kazaIst.aylikDagilim.map(a => a[alan]);
      sl.addChart(pptx.charts.BAR, [{ name: baslik, labels: kazaIst.aylikDagilim.map(a => a.ay), values: degerler }], {
        x: grafikX, y: y + 0.3, w: grafikW, h,
        barDir: 'col', chartColors: [renk], barGapWidthPct: 60,
        showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 11, dataLabelFontBold: true, dataLabelColor: renk, dataLabelFormatCode: '0;;""',
        catAxisLabelFontSize: 10, valAxisHidden: true, valAxisMinVal: 0,
        valAxisMaxVal: Math.max(1, ...degerler) * 1.25,
        valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
        showLegend: false
      });
    };
    aylikGrafik('Aylık İş Kazası Sayısı', 'kazaSayisi', R.birincil, 1.3, 2.35);
    aylikGrafik('Aylık İş Günü Kaybı (gün)', 'kayipGun', 'C2410C', 4.0, 2.35);
    sl.addText('(*) İş kazası sayısı = Kayıp günlü kaza + kısıtlı iş + tıbbi tedavi + ilk yardım. İş günü kaybı, kazanın olduğu aya yazılır. Toplantı tarihine kadar kayıtlı kazalar gösterilir.', { x: M, y: 6.75, w: SW - 2 * M, h: 0.4, fontSize: 9, italic: true, color: R.soluk });
  }

  // Kullanıcı isteği (2026-12-10): "benzer bir grafik daha yapıp geçmiş yıllarla
  // karşılaştır aylık bazda" — son 3 yıl, her ay için gruplu sütun; üstte kaza
  // sayısı, altta iş günü kaybı. Geçmiş yıllar soluk, bu yıl koyu renk; yanda
  // yıl toplamları (bu yıl toplantı tarihine kadar).
  const kdAylik = toplantiDetayliKazaIstatistikleri(toplanti);
  if (kdAylik && kdAylik.aylikKarsilastirma && kdAylik.aylikKarsilastirma.some(y => y.kaza.some(v => v))) {
    const sl = yeniSlayt();
    const ak = kdAylik.aylikKarsilastirma;
    kartBasligi(sl, 'İSG PERFORMANSI', `Aylık İş Kazası ve İş Günü Kaybı — ${ak[0].yil}–${ak[2].yil} Karşılaştırması`);
    const AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
    const MAVI = ['C7D2E5', '8FA8D8', R.birincil];
    const TURUNCU = ['F5D0B5', 'EDA06E', 'C2410C'];
    const toplam = d => d.reduce((t, v) => t + (v || 0), 0);
    const tabloW = 2.3;
    const grafikW = SW - 2 * M - tabloW - 0.25;
    const panel = (baslik, alan, renkler, y) => {
      sl.addText(baslik, { x: M, y, w: grafikW, h: 0.3, fontSize: 12, bold: true, color: R.baslik, margin: 0 });
      const degerler = ak.flatMap(s => s[alan].map(v => v || 0));
      sl.addChart(pptx.charts.BAR, ak.map(s => ({ name: String(s.yil), labels: AYLAR, values: s[alan].map(v => v == null ? 0 : v) })), {
        x: M, y: y + 0.3, w: grafikW, h: 2.4,
        barDir: 'col', barGrouping: 'clustered', chartColors: renkler, barGapWidthPct: 55,
        showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 8, dataLabelColor: R.baslik, dataLabelFormatCode: '0;;""',
        catAxisLabelFontSize: 10, valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: Math.max(1, ...degerler) * 1.2,
        valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
        showLegend: true, legendPos: 't', legendFontSize: 10
      });
      // Yıl toplamları
      const tx = M + grafikW + 0.25;
      sl.addTable([
        [{ text: 'Yıl', options: { bold: true, color: 'FFFFFF', fill: { color: renkler[2] } } }, { text: 'Toplam', options: { bold: true, color: 'FFFFFF', fill: { color: renkler[2] }, align: 'center' } }],
        ...ak.map((s, i) => [
          { text: String(s.yil) + (i === 2 ? ` (Oca–${AYLAR[kdAylik.sonAy - 1]})` : ''), options: { color: R.baslik, bold: i === 2 } },
          { text: String(toplam(s[alan])), options: { color: i === 2 ? renkler[2] : R.baslik, bold: true, align: 'center' } }
        ])
      ], { x: tx, y: y + 0.75, w: tabloW, colW: [tabloW * 0.62, tabloW * 0.38], fontSize: 10, rowH: 0.32, border: { type: 'solid', color: R.cizgi, pt: 0.75 }, fill: { color: 'FFFFFF' }, autoPage: false });
    };
    panel('Aylık İş Kazası Sayısı', 'kaza', MAVI, 1.3);
    panel('Aylık İş Günü Kaybı (gün)', 'kayipGun', TURUNCU, 4.0);
    sl.addText(`(*) Geçmiş yıllar 12 ayın tamamı; ${ak[2].yil} toplantı tarihine kadar. İş kazası = kayıp günlü + kısıtlı iş + tıbbi tedavi + ilk yardım.`, { x: M, y: 6.75, w: SW - 2 * M, h: 0.4, fontSize: 9, italic: true, color: R.soluk });
  }

  // Kullanıcı isteği (2026-12-10): "tekrarlayan slaytlar gereksiz, iş kazası bilgileri" —
  // önceki kayıp gün dağılımı tablosu, en ağır 3 kaza kartı, kayıp günlü kaza ayrıntı
  // tablosu ve kaza başına ayrıntı slaytları kaldırıldı; tüm kazalar aşağıdaki TEK
  // "İş Kazaları" tablosunda, ayrıntılar (kazalı, kök neden, önlem) konuşmacı notlarında.

  // Kullanıcı isteği: iş kazası istatistikleri sunumda yasal dayanak bölümünden önce yer alsın (yıllık/aylık iş kazası istatistikleri,
  // kaza türleri, iş günü kaybı ve önceki yıllarla kıyaslama (ilk slaytlarda).
  const kdPptx = toplantiDetayliKazaIstatistikleri(toplanti);
  if (kdPptx) {
    const [y2, y1, y0] = kdPptx.yillar;
    const baslikHucre = (t, hiza) => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: R.birincil }, align: hiza || 'center', valign: 'middle' } });

    // 1) Basit 5 yıllık iş kazası karşılaştırması: üstte küçük tablo, altta iki grafik (kullanıcı isteği)
    {
      const sl = yeniSlayt();
      kartBasligi(sl, 'İSG İSTATİSTİKLERİ', `İş Kazaları — 5 Yıllık Karşılaştırma (Ocak–${kdPptx.sonAyAdi})`);
      const yillarPptx = kdPptx.besYil.map(y => String(y.yil));
      const tabloW = SW - 2 * M;
      const hucre = (t, secenek) => ({ text: t, options: Object.assign({ color: R.baslik, align: 'center', fill: { color: 'FFFFFF' } }, secenek || {}) });
      sl.addTable([
        [baslikHucre('Gösterge', 'left'), ...yillarPptx.map(y => baslikHucre(y))],
        [hucre('İş Kazası Sayısı', { align: 'left', bold: true }), ...kdPptx.besYil.map((y, i) => hucre(String(y.kazaSayisi), { bold: i === 4, color: i === 4 ? R.birincil : R.baslik }))],
        [hucre('Kayıp Günlü Kaza', { align: 'left', bold: true, fill: { color: R.bg } }), ...kdPptx.besYil.map((y, i) => hucre(String(y.lti), { fill: { color: R.bg }, bold: i === 4 }))],
        [hucre('Toplam İş Günü Kaybı', { align: 'left', bold: true }), ...kdPptx.besYil.map((y, i) => hucre(String(y.toplamKayipGun), { bold: i === 4, color: i === 4 ? 'DC2626' : R.baslik }))]
      ], { x: M, y: 1.35, w: tabloW, colW: [tabloW * 0.25, ...yillarPptx.map(() => tabloW * 0.15)], fontSize: 12, rowH: 0.36, border: { type: 'solid', color: R.cizgi, pt: 0.75 }, autoPage: false });
      const baslikGrafik = `Yıllara Göre İş Kazası Sayısı (Ocak–${kdPptx.sonAyAdi})`;
      sl.addText(baslikGrafik, { x: M, y: 3.0, w: SW - 2 * M, h: 0.32, fontSize: 13, bold: true, color: R.baslik, align: 'center' });
      sl.addChart(pptx.charts.BAR, [{ name: baslikGrafik, labels: yillarPptx, values: kdPptx.besYil.map(y => y.kazaSayisi) }], {
        x: M + 1.5, y: 3.3, w: SW - 2 * M - 3, h: 3.35,
        barDir: 'col', barGapWidthPct: 70,
        chartColors: ['C7D2E5', 'C7D2E5', 'C7D2E5', 'C7D2E5', R.birincil],
        showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 16, dataLabelFontBold: true, dataLabelColor: '334155', dataLabelFormatCode: '0',
        catAxisLabelFontSize: 13, valAxisHidden: true, valAxisMinVal: 0,
        valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, showLegend: false
      });
      const kazasizMetni = kdPptx.kazasizGun == null ? 'Kayıtlı iş kazası bulunmamaktadır.' : `Son iş kazası: ${gunAyYil(kdPptx.sonKazaTarihi)}  ·  Kazasız geçen gün: ${kdPptx.kazasizGun}`;
      sl.addText(kazasizMetni, { x: M, y: 6.72, w: 7.2, h: 0.35, fontSize: 12, bold: true, color: R.birincil });
      sl.addText('Yıllar aynı dönem (Ocak–' + kdPptx.sonAyAdi + ') için karşılaştırılmıştır.', { x: 7.4, y: 6.72, w: SW - 7.4 - M, h: 0.35, fontSize: 9, italic: true, color: R.soluk, align: 'right' });
    }

    // 2) Dağılım: kaza/yaralanma türü ve yaralanan uzuv (pasta) + bölüm/birim listesi — tek slayt
    {
      const sl = yeniSlayt();
      kartBasligi(sl, 'İSG İSTATİSTİKLERİ', `${kdPptx.yil} Yılı Kaza Dağılımı (Ocak–${kdPptx.sonAyAdi})`);
      // Kullanıcı geri bildirimi (2026-12-01): "Diğer" dilimi göstergede görünmüyor,
      // pasta küçülüyordu; sonra "diğer olmasa". Artık TÜM türler ayrı dilim, "Diğer"
      // yok; PowerPoint'in kendi göstergesi yerine pastanın altında adet ve yüzdeli liste.
      const PASTA_RENKLERI = ['1D4ED8', 'DC2626', '16A34A', 'F59E0B', '7C3AED', '0891B2', 'DB2777', '65A30D', 'EA580C', '475569', '0EA5E9', 'A16207', '9333EA', '15803D', 'BE123C', '94A3B8'];
      const kolonW = (SW - 2 * M - 0.6) / 3;
      // Türü/uzvu girilmemiş kaza sayısı grafiğin altında gösterilir.
      const pastaGrup = (liste) => liste || [];
      [[M, 'Kaza / Yaralanma Türleri', kdPptx.yaralanmaTurleri, kdPptx.yaralanmaBelirtilmemis, 'yaralanma türü'], [M + kolonW + 0.3, 'Yaralanan Uzuv', kdPptx.yaralananUzuvlar, kdPptx.uzuvBelirtilmemis, 'yaralanan uzuv']].forEach(([x, baslik, ham, eksik, eksikAd]) => {
        sl.addText(baslik, { x, y: 1.3, w: kolonW, h: 0.35, fontSize: 13, bold: true, color: R.baslik, align: 'center' });
        if (eksik) sl.addText(`${eksik} kazada ${eksikAd} girilmemiş (grafiğe dahil değil).`, { x, y: 6.6, w: kolonW, h: 0.3, fontSize: 9, italic: true, color: R.soluk, align: 'center' });
        const veri = pastaGrup(ham);
        if (!veri.length) {
          sl.addText('Kayıt bulunmamaktadır.', { x, y: 1.8, w: kolonW, h: 0.6, fontSize: 12, color: R.soluk, align: 'center' });
          return;
        }
        // Kullanıcı geri bildirimi (2026-12-10): "bu grafikte tek tek bakmak zor" —
        // 9-11 dilimli pastada dilimler hep %8 görünüyordu, renk-gösterge eşlemesi
        // gerekiyordu. Artık büyükten küçüğe sıralı yatay çubuk: ad eksende, adet
        // çubuğun ucunda; ayrı gösterge listesine gerek yok.
        const cubukH = Math.min(4.9, 0.4 + veri.length * 0.36);
        sl.addChart(pptx.charts.BAR, [{ name: baslik, labels: veri.map(v => v.etiket), values: veri.map(v => v.sayi) }], {
          x, y: 1.7, w: kolonW, h: cubukH,
          barDir: 'bar', barGapWidthPct: 45,
          chartColors: [PASTA_RENKLERI[0]],
          catAxisOrientation: 'maxMin', catAxisLabelFontSize: veri.length > 9 ? 9 : 10, catAxisLabelColor: R.baslik, catAxisLineShow: false,
          valAxisHidden: true, valAxisMinVal: 0, valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
          showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 10, dataLabelFontBold: true, dataLabelColor: R.birincil, dataLabelFormatCode: '0',
          showLegend: false
        });
      });
      const xBolum = M + 2 * (kolonW + 0.3);
      sl.addText('Bölüm / Birim', { x: xBolum, y: 1.3, w: kolonW, h: 0.35, fontSize: 13, bold: true, color: R.baslik, align: 'center' });
      // Kullanıcı isteği (2026-12-10): kazanın olduğu bölümün yanında kazalının
      // hangi bölümün çalışanı olduğu da görünsün.
      const bk = kdPptx.bolumKarsilastirma;
      // Kullanıcı (2026-12-10): "tablo tutarsız — limandaki kaza iş makinaları
      // çalışanı yaptı mesela". Satır = kazanın olduğu bölüm; yanında oradaki
      // kazalıların kendi bölümü ("Kendi çalışanı" / "X çalışanı").
      if (bk && bk.yerler && bk.yerler.length) {
        const satirlar = bk.yerler.slice(0, 11);
        const hucre = (t, i, ek) => ({ text: t, options: Object.assign({ color: R.baslik, fill: { color: i % 2 ? R.bg : 'FFFFFF' }, valign: 'middle' }, ek || {}) });
        const kazaliHucre = (b, i) => ({ text: b.kazalilar.flatMap((x, j) => [{ text: b.kazalilar.length > 1 ? `${x.etiket} (${x.sayi})` : x.etiket, options: { color: x.kendi ? R.soluk : x.bos ? R.soluk : 'B45309', bold: !x.kendi && !x.bos, italic: x.bos, breakLine: j < b.kazalilar.length - 1 } }]), options: { fill: { color: i % 2 ? R.bg : 'FFFFFF' }, valign: 'middle' } });
        const fs = satirlar.length > 8 ? 9.5 : 10.5;
        sl.addTable([
          [baslikHucre('Kazanın Olduğu Bölüm', 'left'), baslikHucre('Adet'), baslikHucre('Kazalı Kimin Çalışanı', 'left')],
          ...satirlar.map((b, i) => [hucre(b.etiket, i), hucre(String(b.sayi), i, { color: R.birincil, bold: true, align: 'center' }), kazaliHucre(b, i)])
        ], { x: xBolum, y: 1.75, w: kolonW, colW: [kolonW * 0.42, kolonW * 0.14, kolonW * 0.44], fontSize: fs, rowH: satirlar.length > 8 ? 0.3 : 0.34, border: { type: 'solid', color: R.cizgi, pt: 0.75 }, autoPage: false });
      } else if (kdPptx.bolumler.length) {
        sl.addTable([
          [baslikHucre('Bölüm / Birim', 'left'), baslikHucre('Adet')],
          ...kdPptx.bolumler.map((b, i) => [
            { text: b.etiket, options: { color: R.baslik, fill: { color: i % 2 ? R.bg : 'FFFFFF' } } },
            { text: String(b.sayi), options: { color: R.birincil, bold: true, align: 'center', fill: { color: i % 2 ? R.bg : 'FFFFFF' } } }
          ])
        ], { x: xBolum, y: 1.75, w: kolonW, colW: [kolonW * 0.78, kolonW * 0.22], fontSize: 11, rowH: 0.36, border: { type: 'solid', color: R.cizgi, pt: 0.75 }, autoPage: false });
      } else {
        sl.addText('Kayıt bulunmamaktadır.', { x: xBolum, y: 1.8, w: kolonW, h: 0.6, fontSize: 12, color: R.soluk, align: 'center' });
      }
    }

    // 2a) Kullanıcı isteği (2026-12-11): bölüm bazında iş kazası ısı haritası (bölüm × ay).
    const ih = kdPptx.isiHaritasi;
    if (ih && ih.satirlar.length) {
      const sl = yeniSlayt();
      kartBasligi(sl, 'İSG İSTATİSTİKLERİ', `${kdPptx.yil} Yılı Bölüm Bazında İş Kazası Isı Haritası (Ocak–${kdPptx.sonAyAdi})`);
      const satirlar = ih.satirlar.slice(0, 14);
      const ayN = ih.aylar.length;
      const tabloW = SW - 2 * M;
      const bolumW = 3.1, topW = 0.85, gunW = 0.95;
      const ayW = (tabloW - bolumW - topW - gunW) / ayN;
      const rowH = satirlar.length > 10 ? 0.3 : 0.36;
      const fs = satirlar.length > 10 ? 9.5 : 10.5;
      const isiHucre = (v, gun) => {
        const r = kazaIsiRengi(v, ih.enBuyuk);
        return { text: v ? (gun ? [{ text: String(v), options: { bold: true, color: r.yazi, breakLine: true } }, { text: `${gun} g`, options: { fontSize: fs - 2.5, color: r.yazi } }] : String(v)) : '·', options: { fill: { color: r.zemin }, color: r.yazi, bold: !!v, align: 'center', valign: 'middle' } };
      };
      const duz = (t, ek) => ({ text: t, options: Object.assign({ color: R.baslik, valign: 'middle' }, ek || {}) });
      sl.addTable([
        [baslikHucre('Kazanın Olduğu Bölüm', 'left'), ...ih.aylar.map(a => baslikHucre(a.slice(0, 3))), baslikHucre('Toplam'), baslikHucre('Kayıp Gün')],
        ...satirlar.map(s => [duz(s.etiket), ...s.aylar.map((v, i) => isiHucre(v, s.gunler[i])), duz(String(s.toplam), { bold: true, align: 'center', color: R.birincil }), duz(String(s.kayipGun), { align: 'center' })]),
        [duz('Toplam', { bold: true, fill: { color: R.bg } }), ...ih.ayToplam.map(v => duz(String(v), { bold: true, align: 'center', fill: { color: R.bg } })), duz(String(ih.toplam), { bold: true, align: 'center', color: R.birincil, fill: { color: R.bg } }), duz(String(ih.satirlar.reduce((t, s) => t + s.kayipGun, 0)), { bold: true, align: 'center', fill: { color: R.bg } })]
      ], { x: M, y: 1.3, w: tabloW, colW: [bolumW, ...Array(ayN).fill(ayW), topW, gunW], fontSize: fs, rowH, border: { type: 'solid', color: R.cizgi, pt: 0.75 }, autoPage: false });
      const notY = Math.min(6.55, 1.3 + rowH * (satirlar.length + 2) + 0.2);
      sl.addText(`Renk koyulaştıkça o bölümde o ay daha çok iş kazası olmuştur (sarı → turuncu → kırmızı). "g" = iş günü kaybı.${ih.satirlar.length > satirlar.length ? ` En çok kazalı ${satirlar.length} bölüm gösterilmiştir.` : ''}`,
        { x: M, y: notY, w: tabloW, h: 0.35, fontSize: 9, italic: true, color: R.soluk });
    }

    // 2b) Kullanıcı isteği (2026-12-10): müdürlük bazında çalışan sayısına oranlı
    // değerlendirme — "100 çalışan başına iş kazası". Solda tablo, sağda oran çubukları.
    const md = typeof kazaMudurlukDegerlendirmesi === 'function' ? kazaMudurlukDegerlendirmesi(kdPptx.yil, kdPptx.sonAy, toplanti.tarih) : null;
    if (md && md.satirlar.length && md.toplamCalisan) {
      const sl = yeniSlayt();
      const grupAd = md.mudurlukVarMi ? 'Müdürlük' : 'Bölüm';
      kartBasligi(sl, 'İSG İSTATİSTİKLERİ', `${kdPptx.yil} Yılı ${grupAd} Bazında Kaza ve İş Günü Kaybı Oranı (Ocak–${kdPptx.sonAyAdi})`);
      // Kullanıcı: "fabrikalar müdürlüğü ve belirtilmemişleri çıkar" — kazası olmayan
      // ve 3'ten az çalışanlı ya da müdürlüğü belirsiz satırlar gösterilmez (firma genelinde sayılır).
      const gizlenecek = s => !s.kaza && (s.calisan < 3 || (md.mudurlukVarMi && !s.mudurlukMu));
      const gizli = md.satirlar.filter(gizlenecek);
      const satirlar = md.satirlar.filter(s => !gizlenecek(s)).slice(0, 12);
      const tabloW = 7.6;
      const oranMetni = o => (o == null ? '—' : o.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
      const hucre = (t, i, ek) => ({ text: t, options: Object.assign({ color: R.baslik, fill: { color: i % 2 ? R.bg : 'FFFFFF' }, valign: 'middle' }, ek || {}) });
      const oranRengi = (o, genel, koyu) => (o != null && genel != null && o > genel ? koyu : R.birincil);
      const rowH = satirlar.length > 9 ? 0.34 : 0.4;
      const toplamHucre = t => hucre(t, 0, { align: 'center', bold: true, fill: { color: 'E8EEFB' } });
      sl.addTable([
        [baslikHucre(grupAd, 'left'), baslikHucre('Çalışan'), baslikHucre('İş Kazası'), baslikHucre('İş Günü Kaybı'), baslikHucre('Kaza / 100 Çalışan'), baslikHucre('Gün Kaybı / 100 Çalışan')],
        ...satirlar.map((s, i) => [
          hucre(s.etiket + (md.mudurlukVarMi && !s.mudurlukMu ? ' *' : ''), i),
          hucre(s.calisan ? String(s.calisan) : '—', i, { align: 'center' }),
          hucre(String(s.kaza), i, { align: 'center', bold: true }),
          hucre(String(s.kayipGun), i, { align: 'center' }),
          hucre(oranMetni(s.oran), i, { align: 'center', bold: true, color: oranRengi(s.oran, md.genelOran, 'C2410C') }),
          hucre(oranMetni(s.gunOran), i, { align: 'center', bold: true, color: oranRengi(s.gunOran, md.genelGunOran, 'C2410C') })
        ]),
        [hucre('Firma geneli', 0, { bold: true, fill: { color: 'E8EEFB' } }), toplamHucre(String(md.toplamCalisan)), toplamHucre(String(md.toplamKaza)),
          toplamHucre(String(md.toplamKayipGun)), toplamHucre(oranMetni(md.genelOran)), toplamHucre(oranMetni(md.genelGunOran))]
      ], { x: M, y: 1.35, w: tabloW, colW: [2.55, 0.8, 0.8, 0.95, 1.2, 1.3], fontSize: satirlar.length > 9 ? 10 : 11, rowH, border: { type: 'solid', color: R.cizgi, pt: 0.75 }, autoPage: false });
      // Sağda iki grafik: üstte kaza oranı, altta iş günü kaybı oranı; her biri kendi
      // değerine göre sıralı ve yalnız sıfırdan büyük olanlar (sıfırlar tabloda).
      const gx = M + tabloW + 0.3, gw = SW - gx - M;
      const oranGrafik = (baslik, alan, renk, y, h) => {
        const liste = satirlar.filter(s => s[alan] > 0).sort((a, b) => b[alan] - a[alan]);
        sl.addText(baslik, { x: gx, y, w: gw, h: 0.28, fontSize: 11, bold: true, color: R.baslik, margin: 0 });
        if (!liste.length) { sl.addText('Yok', { x: gx, y: y + 0.35, w: gw, h: 0.3, fontSize: 10, italic: true, color: R.soluk, margin: 0 }); return; }
        sl.addChart(pptx.charts.BAR, [{ name: baslik, labels: liste.map(s => s.etiket), values: liste.map(s => Math.round(s[alan] * 10) / 10) }], {
          x: gx, y: y + 0.28, w: gw, h: Math.min(h - 0.3, 0.35 + liste.length * 0.3),
          barDir: 'bar', chartColors: [renk], barGapWidthPct: 40,
          catAxisOrientation: 'maxMin', catAxisLabelFontSize: 8, catAxisLabelColor: R.baslik,
          valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: Math.max(1, Math.ceil(Math.max(...liste.map(s => s[alan])) * 1.3)), valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
          showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 9, dataLabelFontBold: true, dataLabelColor: renk, dataLabelFormatCode: '0.0',
          showLegend: false
        });
      };
      oranGrafik('100 çalışan başına iş kazası', 'oran', R.birincil, 1.3, 2.5);
      oranGrafik('100 çalışan başına iş günü kaybı (gün)', 'gunOran', 'C2410C', 3.85, 2.5);
      const notlar = [`Kaza / 100 çalışan = iş kazası × 100 / çalışan; Gün kaybı / 100 çalışan = iş günü kaybı × 100 / çalışan. Çalışan: Personel modülünde ${md.calisanTarihi.split('-').reverse().join('.')} tarihinde aktif personel. İş kazası: yalnızca ${kdPptx.yil} yılı (Ocak–${kdPptx.sonAyAdi}). Kaza, Olay/Kaza kaydındaki "Çalıştığı Bölüm"e göre sayılır. Firma ortalamasının üstündeki oranlar turuncu.`];
      if (md.mudurlukVarMi && satirlar.some(s => !s.mudurlukMu)) notlar.push('* Müdürlüğü belirlenmemiş bölüm (Olay/Kaza > Bölümleri Standartlaştır > 4. Bölüm hangi müdürlüğe bağlı? bölümünden atanır).');
      if (gizli.length) notlar.push(`Kazası olmayan küçük/belirsiz grup gösterilmedi (${gizli.map(s => s.etiket).join(', ')}; ${gizli.reduce((x, s) => x + s.calisan, 0)} çalışan firma genelinde sayıldı).`);
      if (md.belirsizKaza) notlar.push(`${md.belirsizKaza} kazada kazalının bölümü bulunamadı (tabloya dahil değil).`);
      sl.addText(notlar.join(' '), { x: M, y: 6.45, w: SW - 2 * M, h: 0.65, fontSize: 9, italic: true, color: R.soluk, valign: 'top', fit: 'shrink' });
    }

    // 3) Yıl içindeki TÜM iş kazaları tek tabloda (tarih sırasıyla) — kazalı, tür,
    // yaralanma, kayıp gün ve kısa açıklama. Bu toplantının "Olaylar" bölümünde
    // zaten anlatılan kazanın açıklaması tekrar edilmez. Tam anlatım, kök neden ve
    // önlemler konuşmacı notlarında (soru gelirse sunan kişi görür).
    const olaydaAnlatilan = new Set(olaylar.map(o => o.kaynakKazaId || (o.otomatik ? String(o.id || '').replace(/^oto-/, '') : '')).filter(Boolean));
    const KAZA_SATIRI_SLAYT = 6;
    const kazaListesi = kdPptx.kazalarTumu;
    const kisalt = (m, n) => (m.length > n ? m.slice(0, n - 1).trimEnd() + '…' : m);
    for (let bas = 0; bas < kazaListesi.length; bas += KAZA_SATIRI_SLAYT) {
      const grup = kazaListesi.slice(bas, bas + KAZA_SATIRI_SLAYT);
      const sl = yeniSlayt();
      const sayfaSayisi = Math.ceil(kazaListesi.length / KAZA_SATIRI_SLAYT);
      const sayfa = sayfaSayisi > 1 ? `  ·  ${Math.floor(bas / KAZA_SATIRI_SLAYT) + 1} / ${sayfaSayisi}` : '';
      kartBasligi(sl, 'İSG İSTATİSTİKLERİ', `${kdPptx.yil} Yılı İş Kazaları (Ocak–${kdPptx.sonAyAdi})${sayfa}`);
      const tabloW = SW - 2 * M;
      sl.addTable([
        [baslikHucre('Tarih'), baslikHucre('Kazalı / Bölüm', 'left'), baslikHucre('Tür'), baslikHucre('Yaralanma', 'left'), baslikHucre('Kayıp Gün'), baslikHucre('Açıklama', 'left')],
        ...grup.map((k, i) => {
          const zemin = { fill: { color: i % 2 ? R.bg : 'FFFFFF' }, valign: 'top' };
          const olayda = k.id && olaydaAnlatilan.has(k.id);
          const aciklama = olayda ? 'Ay içi olaylarda anlatıldı.' : (k.aciklama ? kisalt(k.aciklama, 170) : 'Açıklama girilmemiş.');
          return [
            { text: gunAyYil(k.tarih) || '-', options: Object.assign({ color: R.baslik, align: 'center' }, zemin) },
            { text: [k.adSoyad, k.bolum || k.yer].filter(Boolean).join('\n') || '-', options: Object.assign({ color: R.baslik }, zemin) },
            { text: k.tur, options: Object.assign({ color: R.baslik, align: 'center' }, zemin) },
            { text: [k.yaralanma, k.uzuv].filter(Boolean).join(' · ') || '-', options: Object.assign({ color: R.baslik }, zemin) },
            { text: String(k.kayipGun), options: Object.assign({ color: R.birincil, bold: true, align: 'center' }, zemin) },
            { text: aciklama, options: Object.assign({ color: R.baslik, italic: !!olayda || !k.aciklama }, zemin) }
          ];
        })
      ], { x: M, y: 1.35, w: tabloW, colW: [tabloW * 0.09, tabloW * 0.17, tabloW * 0.1, tabloW * 0.14, tabloW * 0.07, tabloW * 0.43], fontSize: 10, border: { type: 'solid', color: R.cizgi, pt: 0.75 }, autoPage: false });
      sl.addNotes(grup.map(k => [
        `${[gunAyYil(k.tarih), k.saat].filter(Boolean).join(' ')} — ${k.tur} — ${k.kayipGun} gün kayıp${k.kayitNo ? ' (' + k.kayitNo + ')' : ''}`,
        `Kazalı: ${[k.adSoyad, k.gorev, k.bolum].filter(Boolean).join(', ') || '-'}`,
        k.yer ? `Yer: ${k.yer}` : '',
        `Oluş şekli: ${k.aciklama || '-'}`,
        k.kokNeden ? `Kök neden: ${k.kokNeden}` : '',
        k.onlemler && k.onlemler.length ? `Önlemler: ${k.onlemler.join('; ')}` : ''
      ].filter(Boolean).join('\n')).join('\n\n'));
    }
  }

  // Her karar kendi slaydında: metin + meta bilgiler sol tarafta, varsa ilk
  // fotoğraf (öncesi/sonrası/ek sırasıyla) sağ tarafta küçük resim olarak
  // (eski üretim uygulamasındaki "karar başına ayrı slayt" kuralıyla aynı).
  const kararIlkFotografi = (k) => k.fotoOncesi || k.fotoSonrasi || (k.fotografEk && k.fotografEk[0] && k.fotografEk[0].url) || '';

  // Kullanıcı isteği: "her karar iki slayt + fotoğraflar olsun, karar metni
  // sorumlu termin öncelik vb ilk sayfa, ikinci sayfa aksiyon ilerleme
  // durumu" — hem Yeni Karar hem Devreden Karar için HER ZAMAN 2 slayt
  // (eskiden metin uzunluğuna göre değişen 1/2 slayt kuralı kaldırıldı):
  // 1) karar metni + takip bilgileri (sorumlu/termin/öncelik/durum/kaynak
  // gündem/oy sonucu/kapanış) + varsa fotoğraf, 2) yalnızca aksiyon ilerleme
  // notu.
  const kararSlaydi = (baslikOnEki, k, sira, toplam) => {
    const foto = kararIlkFotografi(k);
    const metinGenislik = foto ? 7.3 : SW - 2 * M;

    const sl = yeniSlayt();
    kartBasligi(sl, `${baslikOnEki}  ·  ${sira} / ${toplam}`, k.kararNo);
    const kararDurum = k.durumGoruntu || k.durum || '';
    rozetleriKoseyeEkle(sl, [{ metin: k.oncelik, renk: _renkGetir(ONCELIK_RENK, k.oncelik) }, { metin: kararDurum, renk: _renkGetir(DURUM_RENK, kararDurum) }]);

    const metaSatirlari = [
      ['Sorumlu', k.sorumlu || '-'],
      ['Termin', gunAyYil(k.termin) || '-'],
      ['Kaynak Gündem', k.kaynakGundem || '-'],
      ['Oy Sonucu', [k.oySonucu, kararOyDokumMetni(k) && `(${kararOyDokumMetni(k)})`].filter(Boolean).join('  ') || '-'],
      ['Kapanış / Kanıt', [gunAyYil(k.kapanisTarihi), k.kanit].filter(Boolean).join(' / ') || '-']
    ];
    // 2026-12-10: kaynağı uygunsuzluk/olay olan kararda kaynaktaki güncel durum + yapılanlar.
    if (k.kaynakTakip) metaSatirlari.push([k.kaynakTakip.kaynak, [k.kaynakTakip.durumMetni.replace(/^[^:]+:\s*/, ''), ...k.kaynakTakip.yapilanlar.slice(0, 2).map(s => s.length > 120 ? s.slice(0, 117).trimEnd() + '...' : s)].join('\n')]);
    const metaY = metinKutusuEkle(sl, _sunumMetni(k.ozet, k.kararMetni, 'Karar metni', sl), metinGenislik, metaSatirlari.length);
    metaTablosuEkle(sl, metaSatirlari, M, metaY, metinGenislik);
    if (foto) kucukFotoEkle(sl, foto, 8.55, 1.35, 3.5);

    // Kullanıcı isteği (2026-12-10): tekrarlayan slaytlar azalsın — konuşulanlar
    // karar slaydına sığıyorsa aynı slayta (meta tablosunun altına) yazılır; ayrı
    // "Konuşulanlar" slaydı yalnızca sığmadığında açılır.
    // "13.11: " gibi yalnız tarihi olup metni boş satırlar (eski sunumda boş Konuşulanlar slaytı çıkarıyordu) atlanır.
    const konusulanlarListe = _kurulKonusulanlar(k).filter(s => String(s || '').replace(/^[^:]{1,25}:\s*/, '').trim());
    const konusulanParcalari = konusulanlar => konusulanlar.map(s => { const i = s.indexOf(': '); return [{ text: i > 0 ? s.slice(0, i + 2) : '', options: { bold: true } }, { text: i > 0 ? s.slice(i + 2) : s, options: { breakLine: true } }]; }).flat();
    {
      const altY = metaY + metaSatirlari.reduce((t, [, d]) => t + 0.36 * Math.max(1, Math.ceil(String(d).length / Math.floor((metinGenislik - 1.9) * 9))), 0) + 0.2;
      const kalan = SH - 0.95 - altY;
      const boyut = 11;
      const satirKarakter = Math.floor((metinGenislik - 0.6) / (0.09 * boyut / 13.5));
      const satirSayisi = konusulanlarListe.reduce((t, s) => t + Math.max(1, Math.ceil(s.length / satirKarakter)), 0) + 1;
      const gerekli = satirSayisi * (boyut * 1.3 / 72) + 0.3;
      if (!konusulanlarListe.length || gerekli <= kalan) {
        if (konusulanlarListe.length) {
          sl.addShape(pptx.ShapeType.roundRect, { x: M, y: altY, w: metinGenislik, h: gerekli, rectRadius: 0.06, fill: { color: 'FFFFFF' }, line: { color: R.cizgi, width: 1 } });
          sl.addText([{ text: 'Konuşulanlar', options: { bold: true, color: R.birincil, breakLine: true } }, ...konusulanParcalari(konusulanlarListe)],
            { x: M + 0.25, y: altY + 0.08, w: metinGenislik - 0.5, h: gerekli - 0.16, margin: 0, fontSize: boyut, color: R.baslik, valign: 'top', fit: 'shrink' });
        }
        return;
      }
    }

    const sl2 = yeniSlayt();
    kartBasligi(sl2, `${baslikOnEki}  ·  ${sira} / ${toplam}  ·  ${k.kararNo}`, 'Konuşulanlar');
    sl2.addShape(pptx.ShapeType.roundRect, { x: M, y: 1.35, w: SW - 2 * M, h: 5.4, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: R.cizgi, width: 1 } });
    const konusulanlar = _kurulKonusulanlar(k);
    sl2.addText(konusulanlar.length
      ? konusulanlar.map(s => { const i = s.indexOf(': '); return [{ text: i > 0 ? s.slice(0, i + 2) : '', options: { bold: true } }, { text: i > 0 ? s.slice(i + 2) : s, options: { breakLine: true } }]; }).flat()
      : 'Henüz konuşulan girilmemiştir.', { x: M + 0.3, y: 1.6, w: SW - 2 * M - 0.6, h: 4.9, fontSize: 15, color: R.baslik, valign: 'top', fit: 'shrink', paraSpaceAfter: 6 });
  };

  // Kararın TÜM fotoğrafları (öncesi/sonrası/en fazla 3 ek — bkz.
  // _pdfKararFotograflari) için, karar slaydından hemen sonra birer tam ekran
  // slayt eklenir — kullanıcı isteği: "fotoğraflar slaytta olsun sonraki
  // slaytta büyük tam ekran olsun".
  const kararFotoTamEkranSlaytlariniEkle = (k) => {
    const ilk = kararIlkFotografi(k);
    _pdfKararFotograflari(k).forEach(f => { if (f.url !== ilk) fotoTamEkranSlaydiEkle(`${k.kararNo} — ${f.etiket}`, f.url); });
  };

  const kararSlaytlariniEkle = (baslikOnEki, liste) => {
    if (!liste.length) {
      // Boş listede üst etiket ile başlık aynı yazılıyordu ("GÜNDEM MADDESİ / GÜNDEM MADDESİ").
      tabloSlaydi(baslikOnEki === 'DEVREDEN KARAR' ? 'Önceki Toplantılardan Devreden Kararlar' : 'Bu Toplantıda Konuşulan Konular ve Alınan Kararlar', ['Bilgi'], [], [], baslikOnEki);
      return;
    }
    liste.forEach((k, i) => {
      kararSlaydi(baslikOnEki, k, i + 1, liste.length);
      kararFotoTamEkranSlaytlariniEkle(k);
    });
  };

  // Sıra: Olaylardan hemen sonra Çalışanların Görüş ve Önerileri (kullanıcı isteği).
  bolumAraSlaydi('GÖRÜŞ VE ÖNERİLER', 'Çalışanların değerlendirmesi');
  tabloSlaydi('ÇALIŞANLARIN GÖRÜŞ VE ÖNERİLERİ', GORUS_TABLO_BASLIKLARI, _gorusSatirlari(toplanti.calisanTemsilcisiGorusleri), [3.5, SW - 2 * M - 3.5]);

  // Bu toplantının maddeleri toplantıdan önce yazılır, henüz karar değildir
  // (kullanıcı isteği) — sunumda "Gündem Maddesi"; devredenler karar olarak kalır.
  bolumAraSlaydi('KONUŞULAN KONULAR VE ALINAN KARARLAR', 'Bu toplantıda konuşulan konular ve alınan kararlar');
  kararSlaytlariniEkle('KONU / KARAR', yeni);
  bolumAraSlaydi('DEVREDEN KARARLAR', 'Önceki toplantılardan devreden kararların takibi');
  kararSlaytlariniEkle('DEVREDEN KARAR', devreden);

  bolumAraSlaydi('EĞİTİM VE FAALİYETLER', 'Ay içinde yapılan eğitimler ve İSG çalışmaları');
  tabloSlaydi('AY İÇİNDE YAPILAN EĞİTİMLER', ['Eğitim Adı', 'Tarih', 'Katılımcı', 'Birim'], aylikEgitimler.map(k => [k.egitimAdi, gunAyYil(k.egitimTarihi), String(k.katilimciSayisi), k.birim]), [4, 2.5, 2, 3]);
  tabloSlaydi('AY İÇİ İSG ÇALIŞMALARI', ['Faaliyet', 'Adet', 'Açıklama'], ayIciFaaliyetler.map(f => [f.faaliyet, f.adet || '', f.aciklama || '']), [3, 1.5, 7]);

  // Kullanıcı isteği: "ay içinde tespit edilen uygunsuzluklar ve kapatılan
  // uygunsuzluklar da tek tek slaytlarda ayrı slaytlarda olmalı" — önceden
  // tüm liste TEK bir özet tablo slaydında gösteriliyordu; artık kararlar/
  // olaylardaki gibi HER uygunsuzluk kendi slaydında (metin + meta bilgiler
  // + varsa küçük fotoğraf), ardından öncesi/sonrası fotoğrafları için birer
  // tam ekran slayt (aynı desen — bkz. fotoTamEkranSlaydiEkle).
  const uygunsuzlukSlaydi = (baslikOnEki, k, sira, toplam) => {
    const foto = k.fotoOncesi || k.fotoSonrasi || '';
    const metinGenislik = foto ? 7.3 : SW - 2 * M;

    const sl = yeniSlayt();
    kartBasligi(sl, `${baslikOnEki}  ·  ${sira} / ${toplam}`, k.konuBasligi || '-');
    // Açıklama boşsa (sadece '-') kutuda konu başlığının tamamı gösterilir (başlık üstte kısaltılıyor).
    const aciklama = (k.uygunsuzluk && k.uygunsuzluk.trim() !== '-') ? k.uygunsuzluk : (k.konuBasligi || '-');
    rozetleriKoseyeEkle(sl, [{ metin: k.durum, renk: _renkGetir(DURUM_RENK, k.durum) }]);

    const metaSatirlari = [
      ['Bölüm', k.bolum || '-'],
      ['Tespit', gunAyYil(k.tespitTarihi) || '-'],
      ['Kapanış', gunAyYil(k.kapanisTarihi) || '-'],
      ['Sorumlu', k.sorumlu || '-']
    ];
    if (k.alinanOnlem) metaSatirlari.push(['Alınan Önlem', k.alinanOnlem]);
    metaTablosuEkle(sl, metaSatirlari, M, metinKutusuEkle(sl, aciklama, metinGenislik, metaSatirlari.length), metinGenislik);
    if (foto) kucukFotoEkle(sl, foto, 8.55, 1.35, 3.5);
  };

  const kisaUygBaslik = m => { const s = String(m || '-').trim(); return s.length > 90 ? s.slice(0, 89).trimEnd() + '…' : s; };
  const uygunsuzlukSlaytlariniEkle = (baslikOnEki, liste) => {
    if (!liste.length) {
      // Boş listede üst etiket ile başlık aynı yazılıyordu ("GÜNDEM MADDESİ / GÜNDEM MADDESİ").
      tabloSlaydi(baslikOnEki === 'DEVREDEN KARAR' ? 'Önceki Toplantılardan Devreden Kararlar' : 'Bu Toplantıda Konuşulan Konular ve Alınan Kararlar', ['Bilgi'], [], [], baslikOnEki);
      return;
    }
    liste.forEach((k, i) => {
      uygunsuzlukSlaydi(baslikOnEki, k, i + 1, liste.length);
      // Kart slaydındaki küçük fotoğraf (öncesi, yoksa sonrası) tekrar tam ekran verilmez.
      const ozet = kisaUygBaslik(k.konuBasligi);
      if (k.fotoSonrasi && k.fotoOncesi) fotoTamEkranSlaydiEkle(`${ozet} — Sonrası`, k.fotoSonrasi);
    });
  };

  bolumAraSlaydi('UYGUNSUZLUKLAR', 'Ay içinde tespit edilen ve kapatılan uygunsuzluklar');
  uygunsuzlukSlaytlariniEkle('AY İÇİNDE TESPİT EDİLEN UYGUNSUZLUK', tespitEdilenUygunsuzluklar);
  uygunsuzlukSlaytlariniEkle('AY İÇİNDE KAPATILAN UYGUNSUZLUK', kapananUygunsuzluklar);

  // Uygunsuzlukların değerlendirmesi (kullanıcı isteği): yıl içinde açılan /
  // kapatılan / açık, tamamlama oranı kutuları + aylık açılan-kapatılan grafiği.
  const usIstPptx = toplantiUygunsuzlukIstatistikleriHesapla(toplanti);
  if (usIstPptx) {
    const sl = yeniSlayt();
    kartBasligi(sl, 'UYGUNSUZLUKLAR', `${usIstPptx.yil} Yılı Saha Uygunsuzluklarının Değerlendirmesi`);
    const oranPptx = usIstPptx.tamamlamaOrani == null ? '-' : '%' + Math.round(usIstPptx.tamamlamaOrani);
    const kutularUs = [
      { etiket: `${usIstPptx.yil} Yılında Açılan Saha Uyg.`, deger: String(usIstPptx.acilan) },
      { etiket: 'Kapatılan Saha Uyg.', deger: String(usIstPptx.kapatilan) },
      { etiket: 'Hâlen Açık', deger: String(usIstPptx.acik) },
      { etiket: 'Tamamlama Oranı', deger: oranPptx }
    ];
    // Kullanıcı isteği: aylık grafik kaldırıldı, sadece rakamlar kalsın — dört kutu slayta yayılır (2x2).
    const bosluk = 0.4, kutuWUs = (SW - 2 * M - bosluk) / 2, kutuHUs = 2.3;
    kutularUs.forEach((k, i) => {
      const x = M + (i % 2) * (kutuWUs + bosluk);
      const y = 1.5 + Math.floor(i / 2) * (kutuHUs + bosluk);
      sl.addShape(pptx.ShapeType.roundRect, { x, y, w: kutuWUs, h: kutuHUs, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: R.cizgi, width: 1 } });
      sl.addShape(pptx.ShapeType.rect, { x, y, w: kutuWUs, h: 0.09, fill: { color: R.birincil } });
      sl.addText(k.deger, { x, y: y + 0.35, w: kutuWUs, h: 1.1, fontSize: 54, bold: true, color: R.birincil, align: 'center', valign: 'middle' });
      sl.addText(k.etiket, { x: x + 0.1, y: y + 1.5, w: kutuWUs - 0.2, h: 0.55, fontSize: 18, color: R.soluk, align: 'center', valign: 'top' });
    });
  }

  // Kullanıcı isteği (2026-12-11): sorumlu bölüme ve konuya göre kapatılan / açık,
  // yıl yıl — "aynı zamanda İSG kuruluna koyalım". Toplantı tarihine göre:
  // sonra bildirilenler sayılmaz, sonra kapatılanlar açık sayılır.
  if (typeof uygunsuzlukAcikKapaliIstatistigi === 'function') {
    const ukIst = uygunsuzlukAcikKapaliIstatistigi(
      oku(tenantAnahtar('uygunsuzluk_kayitlari'), []) || [],
      oku(tenantAnahtar('uygunsuzluk_konulari'), []) || [],
      { sinirTarih: toplanti.tarih, enFazlaYil: 5 });
    const ukSlayt = (t, grupBaslik, baslik) => {
      if (!t.satirlar.length) return;
      const sl = yeniSlayt();
      kartBasligi(sl, 'UYGUNSUZLUKLAR', baslik);
      const ENCOK = 13;
      let satirlar = t.satirlar;
      if (satirlar.length > ENCOK) {
        const kalan = satirlar.slice(ENCOK - 1);
        const diger = { ad: `Diğer (${kalan.length})`, yil: {}, kapali: 0, acik: 0 };
        kalan.forEach(g => { diger.kapali += g.kapali; diger.acik += g.acik; Object.keys(g.yil).forEach(y => { const d = diger.yil[y] = diger.yil[y] || { kapali: 0, acik: 0 }; d.kapali += g.yil[y].kapali; d.acik += g.yil[y].acik; }); });
        diger.oran = (diger.kapali + diger.acik) ? Math.round(diger.kapali * 100 / (diger.kapali + diger.acik)) : null;
        satirlar = satirlar.slice(0, ENCOK - 1).concat([diger]);
      }
      const yillar = t.yillar;
      const tabloW = SW - 2 * M;
      const ilkW = 3.2, oranW = 1.0;
      const ekT = t.toplamSutunu ? 1 : 0;
      const hW = (tabloW - ilkW - oranW) / ((yillar.length + ekT) * 2);
      const fs = satirlar.length > 9 ? 9.5 : 11;
      const rowH = satirlar.length > 9 ? 0.3 : 0.36;
      const zemin = R.bg;
      const baslikHucre = (t, hiza) => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: R.birincil }, align: hiza || 'center', valign: 'middle' } });
      const sayiH = (v, renk, kalin, z) => ({ text: String(v || 0), options: { align: 'center', valign: 'middle', bold: kalin || !!v, color: v ? renk : '94A3B8', fill: z ? { color: z } : undefined } });
      const satir = (g, kalin) => [
        { text: g.ad, options: { color: R.baslik, bold: kalin, valign: 'middle', fill: kalin ? { color: zemin } : undefined } },
        ...yillar.flatMap(y => { const x = g.yil[y] || {}; return [sayiH(x.kapali, '15803D', kalin, kalin ? zemin : null), sayiH(x.acik, 'B91C1C', kalin, kalin ? zemin : null)]; }),
        ...(ekT ? [sayiH(g.kapali, '15803D', true, zemin), sayiH(g.acik, 'B91C1C', true, zemin)] : []),
        { text: g.oran == null ? '-' : '%' + g.oran, options: { align: 'center', valign: 'middle', bold: true, color: R.birincil, fill: { color: zemin } } }
      ];
      const ust = [
        Object.assign(baslikHucre(grupBaslik, 'left'), {}), ...yillar.map(y => Object.assign(baslikHucre(y), { options: Object.assign({}, baslikHucre(y).options, { colspan: 2 }) })),
        ...(ekT ? [Object.assign(baslikHucre('Toplam'), { options: Object.assign({}, baslikHucre('Toplam').options, { colspan: 2 }) })] : []),
        baslikHucre('Kapanma')
      ];
      const alt = [baslikHucre(''), ...yillar.concat(ekT ? ['T'] : []).flatMap(() => [baslikHucre('Kapatılan'), baslikHucre('Açık')]), baslikHucre('Oranı')];
      sl.addTable([ust, alt, ...satirlar.map(g => satir(g)), satir(t.toplam, true)], {
        x: M, y: 1.3, w: tabloW, colW: [ilkW, ...Array((yillar.length + ekT) * 2).fill(hW), oranW],
        fontSize: fs, rowH, border: { type: 'solid', color: R.cizgi, pt: 0.75 }, autoPage: false
      });
      const notY = Math.min(6.6, 1.3 + rowH * (satirlar.length + 3) + 0.15);
      sl.addText(`Yıl = bildirim tarihi; durum ${gunAyYil(toplanti.tarih)} itibarıyla. İptal edilenler sayılmaz.${grupBaslik === 'Sorumlu Bölüm' ? ' Birden fazla sorumlu yazılan kayıt her birine sayılır; Toplam satırı kayıt sayısıdır.' : ''}`,
        { x: M, y: notY, w: tabloW, h: 0.35, fontSize: 9, italic: true, color: R.soluk });
    };
    ukSlayt(ukIst.sorumlu, 'Sorumlu Bölüm', 'Sorumlu Bölüme Göre Kapatılan / Açık Uygunsuzluklar — Yıl Yıl');
    if (ukIst.konu.satirlar.length > 1) ukSlayt(ukIst.konu, 'Konu', 'Konuya Göre Kapatılan / Açık Uygunsuzluklar — Yıl Yıl');
  }

  // "İSG Kurulları İle İlgili Yasal Düzenleme" — kullanıcı isteği: "yasal
  // düzenleme referansı raporlarda olmalı"; her madde (bkz. model.js
  // YONETMELIK_MADDELERI) kendi slaydında, küçük yazı tipiyle tam metin.
  bolumAraSlaydi('YASAL DAYANAK', 'İSG Kurulları ile ilgili mevzuat referansı');
  YONETMELIK_MADDELERI.forEach(m => {
    const sl = yeniSlayt();
    kartBasligi(sl, 'YASAL DAYANAK', `${m.madde} – ${m.baslik}`);
    sl.addShape(pptx.ShapeType.roundRect, { x: M, y: 1.35, w: SW - 2 * M, h: 5.4, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: R.cizgi, width: 1 } });
    const metin = m.fikralar.map(f => [f.giris, ...f.bentler].join('\n')).join('\n\n');
    sl.addText(metin, { x: M + 0.3, y: 1.55, w: SW - 2 * M - 0.6, h: 4.9, fontSize: 10.5, color: R.baslik, valign: 'top' });
  });

  // Anahtarı olmayan slayt (kapak, foto slaytları) ilk metninden anahtar alır;
  // tekrar eden anahtarlara sıra eklenir (ör. aynı karar no iki kararda).
  const _anahtarSayaci = {};
  _slaytKayitlari.forEach(k => {
    let a = k.anahtar || ('METİN|' + _sunumNotuNormal(k.metinler[0] || 'Slayt'));
    _anahtarSayaci[a] = (_anahtarSayaci[a] || 0) + 1;
    if (_anahtarSayaci[a] > 1) a += '#' + _anahtarSayaci[a];
    k.anahtar = a;
  });
  // Kullanıcının Sunum Notları penceresinde belirlediği sıra ve silinen slaytlar.
  const duzen = toplanti.sunumDuzeni || {};
  const siraliKayitlar = _sunumDuzeniUygula(_slaytKayitlari, duzen.sira);
  const silinen = new Set(duzen.silinen || []);
  if (slaytListesiModu) {
    return siraliKayitlar.map((k, i) => ({
      no: i + 1, anahtar: k.anahtar, imza: _sunumSlaytImzasi(k.metinler),
      baslik: k.metinler.slice(0, 2).map(m => String(m).replace(/\s+/g, ' ').trim()).join(' — '),
      otoNot: k.notlar.join('\n\n').trim(),
      silindi: silinen.has(k.anahtar),
      onizleme: _sunumSlaytOnizlemeHtml(k.slayt)
    }));
  }
  // Yeni dosya sırası (pptx._slides içindeki asıl indekslerle). Takip edilmeyen
  // (otomatik sayfalanan) slaytlar önlerindeki slaytla birlikte taşınır.
  // pptx._slides'a dokunulmaz (dokununca dosya bozuluyor); sıra, yazılan
  // dosyanın presentation.xml slayt listesinde değiştirilir.
  let _dosyaSirasi = null;
  if ((duzen.sira && duzen.sira.length) || silinen.size) {
    const gruplar = new Map(); let son = null; const basta = [];
    pptx._slides.forEach((s, i) => {
      if (s.__sunumKaydi) { son = s.__sunumKaydi; gruplar.set(son, [i]); }
      else if (son) gruplar.get(son).push(i); else basta.push(i);
    });
    _dosyaSirasi = basta.slice();
    siraliKayitlar.forEach(k => { if (!silinen.has(k.anahtar)) _dosyaSirasi.push(...(gruplar.get(k) || [])); });
    if (!_dosyaSirasi.length) _dosyaSirasi = null;
  }
  const kullaniciNotlari = toplanti.sunumNotlari || {};
  _slaytKayitlari.forEach(k => {
    const kul = String(kullaniciNotlari[k.anahtar] || '').trim();
    const oto = k.notlar.join('\n\n').trim();
    const metin = kul && oto ? `${kul}\n\n${_SUNUM_VERI_NOTU_AYRACI}\n${oto}` : (kul || oto);
    if (metin) k.asilNot(metin);
  });

  const dosyaAdi = `Kurul_Toplantisi_${toplanti.toplantiNo}.pptx`;
  if (!_dosyaSirasi) { await pptx.writeFile({ fileName: dosyaAdi }); return; }
  const blob = await _sunumSlaytSirasiniUygula(await pptx.write({ outputType: 'blob' }), _dosyaSirasi);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = dosyaAdi;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

// Yazılmış PPTX'te slayt sırasını değiştirir / slayt çıkarır. sira: tutulacak
// slaytların asıl indeksleri (0 tabanlı, pptxgenjs'in slideN.xml = indeks+1),
// yeni sırasıyla. Çıkarılan slaydın parçaları (slayt, notu, ilişkileri) silinir.
async function _sunumSlaytSirasiniUygula(blob, sira) {
  const zip = await JSZip.loadAsync(blob);
  const sunumYol = 'ppt/presentation.xml', ilisikYol = 'ppt/_rels/presentation.xml.rels', turYol = '[Content_Types].xml';
  let sunum = await zip.file(sunumYol).async('string');
  let ilisik = await zip.file(ilisikYol).async('string');
  let turler = await zip.file(turYol).async('string');
  const ridNo = {};
  (ilisik.match(/<Relationship\b[^>]*>/g) || []).forEach(r => {
    const id = (r.match(/Id="([^"]+)"/) || [])[1], hedef = (r.match(/Target="slides\/slide(\d+)\.xml"/) || [])[1];
    if (id && hedef) ridNo[id] = Number(hedef);
  });
  const liste = sunum.match(/<p:sldIdLst>([\s\S]*?)<\/p:sldIdLst>/);
  const ogeler = (liste[1].match(/<p:sldId\b[^>]*\/>/g) || []).map(o => ({ xml: o, rid: (o.match(/r:id="([^"]+)"/) || [])[1] }));
  const noIle = new Map(ogeler.map(o => [ridNo[o.rid], o]));
  const tutulan = new Set(sira.map(i => i + 1));
  sunum = sunum.replace(liste[0], '<p:sldIdLst>' + sira.map(i => (noIle.get(i + 1) || {}).xml || '').join('') + '</p:sldIdLst>');
  for (const o of ogeler) {
    const n = ridNo[o.rid];
    if (tutulan.has(n)) continue;
    ilisik = ilisik.replace(new RegExp(`<Relationship\\b[^>]*Id="${o.rid}"[^>]*/>`), '');
    const sRel = zip.file(`ppt/slides/_rels/slide${n}.xml.rels`);
    const notNo = sRel ? ((await sRel.async('string')).match(/notesSlide(\d+)\.xml/) || [])[1] : null;
    [`ppt/slides/slide${n}.xml`, `ppt/slides/_rels/slide${n}.xml.rels`].concat(notNo ? [`ppt/notesSlides/notesSlide${notNo}.xml`, `ppt/notesSlides/_rels/notesSlide${notNo}.xml.rels`] : []).forEach(y => zip.remove(y));
    turler = turler.replace(new RegExp(`<Override PartName="/ppt/slides/slide${n}\\.xml"[^>]*/>`), '');
    if (notNo) turler = turler.replace(new RegExp(`<Override PartName="/ppt/notesSlides/notesSlide${notNo}\\.xml"[^>]*/>`), '');
  }
  zip.file(sunumYol, sunum); zip.file(ilisikYol, ilisik); zip.file(turYol, turler);
  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', compression: 'DEFLATE' });
}

// Notlu PPTX'ten (PowerPoint'te konuşmacı notları yazılmış sunum) notları okur
// ve bu toplantının slaytlarıyla eşler. Eşleme: slaydın ilk iki metni (üst
// etiket + başlık); sıra korunarak ileriye doğru aranır. "— Veri notu —"
// ayracından sonrası (programın kendi yazdığı otomatik not) alınmaz.
async function sunumNotlariniPptxtenOku(dosya) {
  if (typeof JSZip === 'undefined') throw new Error('ZIP kütüphanesi yüklenemedi.');
  const zip = await JSZip.loadAsync(dosya);
  const xml = async yol => { const f = zip.file(yol); return f ? new DOMParser().parseFromString(await f.async('string'), 'application/xml') : null; };
  const yolCoz = (taban, hedef) => {
    const parca = taban.split('/').slice(0, -1);
    hedef.split('/').forEach(p => { if (p === '..') parca.pop(); else if (p && p !== '.') parca.push(p); });
    return parca.join('/');
  };
  const ilisikler = async yol => {
    const d = await xml(yol.replace(/([^/]+)$/, '_rels/$1.rels'));
    return d ? Array.from(d.getElementsByTagName('Relationship')).map(r => ({ id: r.getAttribute('Id'), tur: r.getAttribute('Type') || '', hedef: yolCoz(yol, r.getAttribute('Target') || '') })) : [];
  };
  const paragrafMetni = el => Array.from(el.getElementsByTagNameNS('*', 'p')).map(p =>
    Array.from(p.childNodes).map(c => c.localName === 'r' || c.localName === 'fld' ? (c.getElementsByTagNameNS('*', 't')[0] || {}).textContent || '' : (c.localName === 'br' ? '\n' : '')).join('')).join('\n');

  const sunum = await xml('ppt/presentation.xml');
  const sunumIlisik = await ilisikler('ppt/presentation.xml');
  const slaytYollari = Array.from(sunum.getElementsByTagNameNS('*', 'sldId')).map(s => {
    const rid = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    return (sunumIlisik.find(r => r.id === rid) || {}).hedef;
  }).filter(Boolean);

  const yuklenen = [];
  for (const yol of slaytYollari) {
    const d = await xml(yol);
    const metinler = d ? Array.from(d.getElementsByTagNameNS('*', 'sp')).map(sp => { const tx = sp.getElementsByTagNameNS('*', 'txBody')[0]; return tx ? paragrafMetni(tx) : ''; }).filter(m => m.trim()) : [];
    const notIlisik = (await ilisikler(yol)).find(r => /\/notesSlide$/.test(r.tur));
    let not = '';
    if (notIlisik) {
      const n = await xml(notIlisik.hedef);
      const govde = n && Array.from(n.getElementsByTagNameNS('*', 'sp')).find(sp => { const ph = sp.getElementsByTagNameNS('*', 'ph')[0]; return ph && ph.getAttribute('type') === 'body'; });
      if (govde) not = paragrafMetni(govde.getElementsByTagNameNS('*', 'txBody')[0]);
    }
    yuklenen.push({ imza: _sunumSlaytImzasi(metinler), baslik: metinler.slice(0, 2).join(' — ').replace(/\s+/g, ' '), not });
  }

  const liste = await pptxOlustur({ slaytListesi: true });
  const kullanilan = new Set();
  let imlec = 0;
  const sonuc = { notlar: {}, eslesen: 0, notsuz: 0, eslesmeyen: [] };
  yuklenen.forEach(y => {
    let j = -1;
    for (let i = imlec; i < liste.length; i++) if (!kullanilan.has(i) && liste[i].imza === y.imza) { j = i; break; }
    if (j < 0) j = liste.findIndex((s, i) => !kullanilan.has(i) && s.imza === y.imza);
    const kullaniciKismi = String(y.not || '').split(_SUNUM_VERI_NOTU_AYRACI)[0].trim();
    if (j < 0) { if (kullaniciKismi) sonuc.eslesmeyen.push(y.baslik || '(başlıksız slayt)'); return; }
    kullanilan.add(j); imlec = j + 1;
    if (!kullaniciKismi || kullaniciKismi === liste[j].otoNot) { sonuc.notsuz++; return; }
    sonuc.notlar[liste[j].anahtar] = kullaniciKismi;
    sonuc.eslesen++;
  });
  return sonuc;
}

// ---- Sunum Notları penceresi
let _sunumNotListesi = [];
let _sunumDuzenDegisti = false;

function _sunumNotKacir(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function _sunumNotlariCiz(notlar) {
  const govde = document.getElementById('sunumNotGovde');
  const dugme = 'style="padding:2px 6px; font-size:13px; line-height:1.2; min-width:30px; margin:0;"';
  let sira = 0;
  govde.innerHTML = _sunumNotListesi.map((s, i) => `<tr style="${s.silindi ? 'opacity:.45; background:#fef2f2;' : ''}">
    <td style="vertical-align:top; white-space:nowrap;">
      <div style="font-weight:700; margin-bottom:6px;">${s.silindi ? '—' : ++sira}</div>
      <div style="display:flex; flex-direction:column; gap:4px;">
        <button type="button" class="tablo-buton" ${dugme} data-sunum-islem="yukari" data-i="${i}" title="Bir yukarı taşı"${i === 0 ? ' disabled' : ''}>▲</button>
        <button type="button" class="tablo-buton" ${dugme} data-sunum-islem="asagi" data-i="${i}" title="Bir aşağı taşı"${i === _sunumNotListesi.length - 1 ? ' disabled' : ''}>▼</button>
        <button type="button" class="tablo-buton" ${dugme} data-sunum-islem="git" data-i="${i}" title="Belirli bir sıraya taşı">↕</button>
        <button type="button" class="tablo-buton" ${dugme} data-sunum-islem="sil" data-i="${i}" title="${s.silindi ? 'Sunuma geri al' : 'Sunumdan çıkar'}">${s.silindi ? '↩' : '🗑'}</button>
      </div>
    </td>
    <td style="vertical-align:top; font-size:13px;">${s.silindi ? '<div style="color:#b91c1c; font-weight:600; margin-bottom:4px;">Sunumdan çıkarıldı</div>' : ''}${s.onizleme ? `<div class="sunum-onizleme" data-sunum-onizle="${i}" title="Büyütmek için tıklayın" style="width:256px;height:144px;overflow:hidden;border:1px solid #cbd5e1;border-radius:4px;cursor:zoom-in;margin-bottom:4px;"><div style="transform:scale(0.2);transform-origin:0 0;pointer-events:none;">${s.onizleme}</div></div>` : ''}${_sunumNotKacir(s.baslik || s.anahtar)}${s.otoNot ? `<div style="font-size:11px; color:var(--metin-soluk); margin-top:4px;" title="${_sunumNotKacir(s.otoNot.slice(0, 600))}">+ otomatik veri notu var</div>` : ''}</td>
    <td style="vertical-align:top;"><textarea data-sunum-not="${_sunumNotKacir(s.anahtar)}" rows="7" style="width:100%; margin:0; min-height:144px;">${_sunumNotKacir(notlar[s.anahtar] || '')}</textarea></td>
  </tr>`).join('');
}

function _sunumNotlariFormdan() {
  const notlar = {};
  document.querySelectorAll('#sunumNotGovde [data-sunum-not]').forEach(t => { const v = t.value.trim(); if (v) notlar[t.getAttribute('data-sunum-not')] = v; });
  return notlar;
}

async function sunumNotlariAc() {
  const katman = document.getElementById('sunumNotlariKatmani');
  const durum = document.getElementById('sunumNotDurum');
  document.getElementById('sunumNotGovde').innerHTML = '<tr><td colspan="3">Slaytlar hazırlanıyor…</td></tr>';
  durum.textContent = '';
  _sunumDuzenDegisti = false;
  katman.classList.add('acik');
  try {
    _sunumNotListesi = await pptxOlustur({ slaytListesi: true }) || [];
  } catch (e) {
    console.error(e);
    document.getElementById('sunumNotGovde').innerHTML = `<tr><td colspan="3">Slaytlar hazırlanamadı: ${_sunumNotKacir(e.message || e)}</td></tr>`;
    return;
  }
  const toplanti = toplantiIdIleGetirRepo(_toplantiId) || {};
  const kayitli = toplanti.sunumNotlari || {};
  _sunumNotlariCiz(kayitli);
  const eski = Object.keys(kayitli).filter(a => !_sunumNotListesi.some(s => s.anahtar === a));
  durum.textContent = `${_sunumNotListesi.length} slayt, ${Object.keys(kayitli).length - eski.length} notlu.` + (eski.length ? ` ${eski.length} not artık olmayan bir slayda ait (kaydedince silinmez).` : '');
}

function _sunumNotlariBagla() {
  const katman = document.getElementById('sunumNotlariKatmani');
  if (!katman) return;
  const kapat = () => katman.classList.remove('acik');
  document.getElementById('btnSunumNotlari').addEventListener('click', sunumNotlariAc);
  // Küçük resme tıklayınca slayt büyük açılır; büyük görünüme tıklayınca kapanır.
  document.getElementById('sunumNotGovde').addEventListener('click', e => {
    const islemBtn = e.target.closest('[data-sunum-islem]');
    if (islemBtn) {
      const i = Number(islemBtn.getAttribute('data-i'));
      const islem = islemBtn.getAttribute('data-sunum-islem');
      const liste = _sunumNotListesi;
      const notlar = _sunumNotlariFormdan();
      const tasi = (k, h) => { if (h < 0 || h >= liste.length || h === k) return; const [x] = liste.splice(k, 1); liste.splice(h, 0, x); };
      if (islem === 'yukari') tasi(i, i - 1);
      else if (islem === 'asagi') tasi(i, i + 1);
      else if (islem === 'git') {
        const c = prompt(`Bu slayt kaçıncı sıraya taşınsın? (1–${liste.length})`, String(i + 1));
        const h = parseInt(c, 10);
        if (!h) return;
        tasi(i, Math.min(Math.max(h, 1), liste.length) - 1);
      } else if (islem === 'sil') liste[i].silindi = !liste[i].silindi;
      _sunumNotlariCiz(notlar);
      _sunumDuzenDegisti = true;
      document.getElementById('sunumNotDurum').textContent = 'Sıra/silme değişti — "Kaydet"e basınca PPTX\'e uygulanır.';
      return;
    }
    const kucuk = e.target.closest('[data-sunum-onizle]');
    if (!kucuk) return;
    const s = _sunumNotListesi[Number(kucuk.getAttribute('data-sunum-onizle'))];
    if (!s) return;
    const olcek = Math.min(window.innerWidth * 0.9 / 1280, window.innerHeight * 0.85 / 720);
    const buyuk = document.createElement('div');
    buyuk.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.75);z-index:10000;display:flex;align-items:center;justify-content:center;cursor:zoom-out;';
    buyuk.innerHTML = `<div style="width:${1280 * olcek}px;height:${720 * olcek}px;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,.5);"><div style="transform:scale(${olcek});transform-origin:0 0;">${s.onizleme}</div></div>`;
    buyuk.addEventListener('click', () => buyuk.remove());
    document.body.appendChild(buyuk);
  });
  document.getElementById('sunumNotSiraSifirBtn').addEventListener('click', async () => {
    if (!confirm('Slayt sırası programın varsayılan sırasına dönsün ve çıkarılan slaytlar geri gelsin mi? (Notlar korunur)')) return;
    const notlar = _sunumNotlariFormdan();
    toplantiGuncelleRepo(_toplantiId, { sunumDuzeni: null });
    _sunumNotListesi = await pptxOlustur({ slaytListesi: true }) || [];
    _sunumNotlariCiz(notlar);
    _sunumDuzenDegisti = false;
    document.getElementById('sunumNotDurum').textContent = 'Varsayılan sıraya dönüldü. Notlarda değişiklik yaptıysanız "Kaydet"e basın.';
  });
  document.getElementById('sunumNotKapatBtn').addEventListener('click', kapat);
  document.getElementById('sunumNotXBtn').addEventListener('click', kapat);
  document.getElementById('sunumNotKaydetBtn').addEventListener('click', () => {
    if (typeof kullaniciEklemeYapabilirMi === 'function' && typeof oturumdakiKullanici === 'function' && !kullaniciEklemeYapabilirMi(oturumdakiKullanici(), 'kurul')) {
      alert('Bu işlem için yetkiniz yok.'); return;
    }
    const toplanti = toplantiIdIleGetirRepo(_toplantiId) || {};
    const mevcut = toplanti.sunumNotlari || {};
    // Listede olmayan (artık üretilmeyen) slaytların notları korunur; listedekiler formdan.
    const korunan = {};
    Object.keys(mevcut).forEach(a => { if (!_sunumNotListesi.some(s => s.anahtar === a)) korunan[a] = mevcut[a]; });
    const yeni = Object.assign(korunan, _sunumNotlariFormdan());
    const guncel = { sunumNotlari: yeni };
    if (_sunumDuzenDegisti) {
      guncel.sunumDuzeni = {
        sira: _sunumNotListesi.map(s => s.anahtar),
        silinen: _sunumNotListesi.filter(s => s.silindi).map(s => s.anahtar)
      };
    }
    toplantiGuncelleRepo(_toplantiId, guncel);
    _sunumDuzenDegisti = false;
    const silSay = _sunumNotListesi.filter(s => s.silindi).length;
    document.getElementById('sunumNotDurum').textContent = `Kaydedildi: ${Object.keys(yeni).length} not` + (silSay ? `, ${silSay} slayt sunumdan çıkarıldı` : '') + '. PPTX Oluştur ile sunuma uygulanır.';
  });
  document.getElementById('sunumNotPptxDosya').addEventListener('change', async e => {
    const dosya = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!dosya) return;
    const durum = document.getElementById('sunumNotDurum');
    durum.textContent = 'Sunum okunuyor…';
    try {
      const s = await sunumNotlariniPptxtenOku(dosya);
      if (!_sunumNotListesi.length) _sunumNotListesi = await pptxOlustur({ slaytListesi: true }) || [];
      const formdaki = _sunumNotlariFormdan();
      _sunumNotlariCiz(Object.assign(formdaki, s.notlar));
      durum.textContent = `${s.eslesen} slaydın notu alındı` + (s.eslesmeyen.length ? `; ${s.eslesmeyen.length} notlu slayt eşleşmedi (${s.eslesmeyen.slice(0, 3).join(' · ')}${s.eslesmeyen.length > 3 ? ' …' : ''})` : '') + '. Kontrol edip "Notları Kaydet"e basın.';
    } catch (err) {
      console.error(err);
      durum.textContent = 'Sunum okunamadı: ' + (err.message || err);
    }
  });
}

// ==================== FOTOĞRAF SUNUMU (PPTX) ====================
// Kullanıcı isteği: "isg kurulu modülünde pptx sunum var aynı şekilde sadece
// fotoların ve karar noların olduğu, sırasıyla bir sunum istiyorum, indirilebilir
// olsun" — kurul raporundaki sırayla (önce Bu Toplantıda Alınan Kararlar, sonra
// Devreden Kararlar) her kararın TÜM fotoğrafları (öncesi/sonrası/ekler) tam
// ekran birer slayt, altında sadece Karar No + fotoğraf etiketi. Kapak/metin yok.
async function fotoSunumuPptxOlustur() {
  const toplanti = toplantiIdIleGetirRepo(_toplantiId);
  if (!toplanti) return;

  const { devreden: devredenHam, yeni: yeniHam } = _ciktiKararVerisi(_toplantiId);
  const [yeni, devreden] = await Promise.all([_pdfKararlariFotoCoz(yeniHam), _pdfKararlariFotoCoz(devredenHam)]);

  const fotolar = [];
  yeni.concat(devreden).forEach(k => {
    _pdfKararFotograflari(k).forEach(f => fotolar.push({ kararNo: k.kararNo || '-', etiket: f.etiket, url: f.url }));
  });
  if (!fotolar.length) {
    alert('Bu toplantının kararlarında (yeni ve devreden) fotoğraf bulunamadı.');
    return;
  }

  await fotoOlculeriniHazirla(fotolar.map(f => f.url));
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  const SW = 13.33, SH = 7.5;
  fotolar.forEach(f => {
    const sl = pptx.addSlide();
    sl.background = { color: '0B1220' };
    sl.addImage(fotoSigdirNesnesi(f.url, 0.4, 0.35, SW - 0.8, SH - 1.35));
    sl.addShape(pptx.ShapeType.rect, { x: 0, y: SH - 0.75, w: SW, h: 0.75, fill: { color: '0F172A' } });
    sl.addText(`${f.kararNo}   ·   ${f.etiket}`, { x: 0.5, y: SH - 0.75, w: SW - 1, h: 0.75, fontSize: 20, bold: true, color: 'FFFFFF', valign: 'middle' });
  });

  await pptx.writeFile({ fileName: `Kurul_Foto_Sunumu_${toplanti.toplantiNo}.pptx` });
}

// ==================== ATAMA YAZISI (WORD) ====================
// İmza Listesi'ndeki bir kişi için tek sayfalık görevlendirme yazısı —
// kullanıcı isteği: "isimlerin yanlarında buton olsun tıkladığımda atama
// yazısı çıkarsın, o kişi için atayan da kurul başkanı olsun". Atayan, aynı
// toplantının İmza Listesi'nde "Kurul Başkanı" olarak işaretli kişiden
// otomatik gelir (bkz. service.js toplantiBaskanSekreterGetir).
async function atamaYazisiWordOlustur(imzaId) {
  const imza = toplantiImzalariniGetir(_toplantiId).find(i => i.id === imzaId);
  if (!imza) return;

  const bsAtama = toplantiBaskanSekreterGetir(_toplantiId);
  const bugunAtama = gunAyYil(_bugun());

  const doc = new docx.Document({
    sections: [{
      properties: { page: { margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } } },
      children: [
        new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: _denetimAktifFirmaAdi(), bold: true, size: 26 })], spacing: { after: 200 } }),
        new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: 'İŞ SAĞLIĞI VE GÜVENLİĞİ KURULU GÖREVLENDİRME YAZISI', bold: true, size: 24 })], spacing: { after: 600 } }),
        new docx.Paragraph({ alignment: docx.AlignmentType.RIGHT, children: [new docx.TextRun({ text: bugunAtama })], spacing: { after: 400 } }),
        new docx.Paragraph({
          spacing: { after: 400, line: 360 },
          children: [new docx.TextRun({
            text: `İşyerimiz İş Sağlığı ve Güvenliği Kurulu bünyesinde, ${imza.adSoyad} (${imza.unvan || imza.birim || '-'})'nin ` +
              `"${imza.kuruldakiGorev || 'Kurul Üyesi'}" görevini yürütmek üzere ${bugunAtama} tarihi itibarıyla görevlendirilmesi uygun görülmüştür.`
          })]
        }),
        new docx.Paragraph({
          spacing: { after: 800, line: 360 },
          children: [new docx.TextRun({
            text: '6331 sayılı İş Sağlığı ve Güvenliği Kanunu ve İş Sağlığı ve Güvenliği Kurulları Hakkında Yönetmelik hükümleri gereğince bilgilerinize ve gereğini arz/rica ederiz.'
          })]
        }),
        new docx.Table({
          width: { size: 100, type: docx.WidthType.PERCENTAGE },
          borders: { top: { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, bottom: { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, left: { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, right: { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, insideHorizontal: { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, insideVertical: { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' } },
          rows: [new docx.TableRow({ cantSplit: true, children: [
            new docx.TableCell({ borders: { top: { style: docx.BorderStyle.SINGLE, size: 4, color: '111827' } }, margins: { top: 100 }, children: [
              new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: 'Tebliğ Eden', size: 18, color: '64748B' })] }),
              new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, spacing: { before: 100 }, children: [new docx.TextRun({ text: bsAtama.baskan || '-', bold: true })] }),
              new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: 'Kurul Başkanı', size: 18 })] })
            ] }),
            new docx.TableCell({ borders: { top: { style: docx.BorderStyle.SINGLE, size: 4, color: '111827' } }, margins: { top: 100 }, children: [
              new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: 'Tebellüğ Eden', size: 18, color: '64748B' })] }),
              new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, spacing: { before: 100 }, children: [new docx.TextRun({ text: imza.adSoyad || '-', bold: true })] }),
              new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: imza.kuruldakiGorev || imza.unvan || '-', size: 18 })] })
            ] })
          ] })]
        })
      ]
    }]
  });

  const blob = await docx.Packer.toBlob(doc);
  saveAs(blob, `Atama_Yazisi_${(imza.adSoyad || 'kisi').replace(/[^\p{L}\p{N}]+/gu, '_')}.docx`);
}

// ==================== 6) STANDALONE İMZA LİSTESİ (WORD) ====================
// Eski üretim uygulamasındaki ayrı btnSigWord butonunun karşılığı
// — tam Kurul Raporu'nun içine gömülü değil, yalnızca imza listesinin tek
// başına yazdırılabilir/dolaştırılabilir bir belge olarak çıkarılması.

async function imzaListesiWordOlustur() {
  const toplanti = toplantiIdIleGetirRepo(_toplantiId);
  if (!toplanti) return;

  // Kullanıcı isteği: bu düğme Kurul Raporu'ndaki imza sayfasının aynısını versin.
  const katilanlar = toplantiImzalariniGetir(_toplantiId).filter(i => i.katildiMi);
  const doc = new docx.Document({ sections: [_kurulImzaSayfasiBolumu(toplanti, katilanlar)] });

  const blob = await docx.Packer.toBlob(doc);
  saveAs(blob, `Imza_Listesi_${toplanti.toplantiNo}.docx`);
}

// ==================== Buton bağlantıları ====================

function ciktiButonlariniBagla() {
  document.getElementById('btnInviteWord').addEventListener('click', async () => {
    try { await toplantiDavetiWordOlustur(); } catch (e) { console.error(e); alert('Davet üretilemedi: ' + (e.message || e)); }
  });
  document.getElementById('btnReportWord').addEventListener('click', async () => {
    await kurulRaporuWordOlustur();
  });
  document.getElementById('btnKonuBasliklariWord').addEventListener('click', async () => {
    await konuBasliklariWordOlustur();
  });
  document.getElementById('btnReportPDF').addEventListener('click', async () => {
    try {
      await kurulRaporuPdfOlustur();
    } catch (e) {
      console.error(e);
      alert('PDF üretilemedi: ' + (e.message || e));
    }
  });
  document.getElementById('btnPPTX').addEventListener('click', async () => {
    try {
      await pptxOlustur();
    } catch (e) {
      console.error(e);
      alert('PPTX üretilemedi: ' + (e.message || e));
    }
  });
  _sunumNotlariBagla();
  document.getElementById('btnKararNotFormu').addEventListener('click', async () => {
    try { await konuBasliklariWordOlustur(true); } catch (e) { console.error(e); alert('Not formu üretilemedi: ' + (e.message || e)); }
  });
  document.getElementById('btnFotoPPTX').addEventListener('click', async () => {
    try {
      await fotoSunumuPptxOlustur();
    } catch (e) {
      console.error(e);
      alert('Foto sunumu üretilemedi: ' + (e.message || e));
    }
  });
  document.getElementById('btnImzaListesiWord').addEventListener('click', async () => {
    await imzaListesiWordOlustur();
  });
  document.getElementById('btnFormAyarlari').addEventListener('click', () => formAyarlariModalAc('kurul', 'Toplantı Yönetimi'));
}

// ==================== AKSİYON PLANI (Word / Excel) ====================
// Kullanıcı isteği: "bir kurul tutanağı olacak, bir de aksiyon planı olacak" —
// tutanaktan ayrı, ÇSGB takip raporu benzeri çıktı: bu toplantı itibarıyla açık
// kararlar (+ son toplantıdan beri kapananlar), her kararda toplantı toplantı
// "Konuşulanlar" (gg.aa: not). Kapsam: service.js kurulAksiyonPlaniKararlari.

function _kurulAksiyonPlaniVerisi(toplantiId) {
  const toplanti = toplantiIdIleGetirRepo(toplantiId);
  const kararlar = kurulAksiyonPlaniKararlari(toplantiId).map(k => Object.assign({}, k, {
    durumMetni: k.durumGoruntu === 'Gecikmiş' ? 'Gecikmiş' : kararDurumGoster(k.durum),
    konusulanlar: kararNotSatirlari(k, toplantiId)
  }));
  const kapali = kararlar.filter(k => kararKapaliMi(k.durum)).length;
  const gecikmis = kararlar.filter(k => k.durumMetni === 'Gecikmiş').length;
  return {
    toplanti, kararlar,
    bilgiler: [
      ['Toplantı No', (toplanti && toplanti.toplantiNo) || '-'], ['Toplantı Tarihi', gunAyYil(toplanti && toplanti.tarih) || '-'],
      ['Dönem', (toplanti && (toplanti.donem || '')) || '-'], ['Hazırlanma Tarihi', gunAyYil(new Date().toISOString().slice(0, 10))]
    ],
    ozet: `Toplam ${kararlar.length} karar · Açık ${kararlar.length - kapali} · Tamamlanan ${kapali} · Gecikmiş ${gecikmis}`
  };
}

async function kurulAksiyonPlaniWordOlustur(toplantiId) {
  const v = _kurulAksiyonPlaniVerisi(toplantiId);
  if (!v.kararlar.length) { alert('Bu toplantı itibarıyla aksiyon planına girecek karar yok.'); return; }
  const mm = x => Math.round(x * 56.7);
  const SAYFA_GEN = mm(297 - 20);
  const kenar = { style: docx.BorderStyle.SINGLE, size: 4, color: '94A3B8' };
  const kenarlar = { top: kenar, bottom: kenar, left: kenar, right: kenar };
  const metin = (t, o = {}) => new docx.TextRun(Object.assign({ text: String(t ?? ''), font: 'Arial', size: 16, color: '111827' }, o));
  const hucre = (cocuklar, gen, opts = {}) => new docx.TableCell(Object.assign({ width: { size: gen, type: docx.WidthType.DXA }, margins: { top: 50, bottom: 50, left: 70, right: 70 }, borders: kenarlar, children: Array.isArray(cocuklar) ? cocuklar : [cocuklar] }, opts));
  const paragraflar = (deger, o = {}) => String(deger ?? '').split('\n').map(s => new docx.Paragraph({ spacing: { after: 30 }, children: [metin(s, o)] }));
  const SUTUN = [8, 13, 27, 27, 10, 7, 8].map(y => Math.round(SAYFA_GEN * y / 100));
  const BASLIKLAR = ['Karar No', 'Konu', 'Karar', 'Konuşulanlar', 'Sorumlu', 'Termin', 'Durum'];
  const durumRenk = d => _kurulDurumRengi(d) || '64748B';
  const tablo = new docx.Table({
    width: { size: SAYFA_GEN, type: docx.WidthType.DXA }, columnWidths: SUTUN, layout: docx.TableLayoutType.FIXED,
    rows: [
      new docx.TableRow({ tableHeader: true, children: BASLIKLAR.map((b, i) => hucre(new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [metin(b.toLocaleUpperCase('tr'), { bold: true, size: 15, color: 'FFFFFF' })] }), SUTUN[i], { shading: { fill: '134E4A', color: 'auto', type: docx.ShadingType.CLEAR }, verticalAlign: docx.VerticalAlign.CENTER })) }),
      ...v.kararlar.map(k => new docx.TableRow({ cantSplit: true, children: [
        hucre(new docx.Paragraph({ children: [metin(k.kararNo || '-', { bold: true })] }), SUTUN[0]),
        hucre(paragraflar(k.kaynakGundem || '-', { bold: true }), SUTUN[1]),
        hucre([...paragraflar(k.kararMetni || '-'),
          ...(k.ozet ? String(k.ozet).split('\n').map((s, i) => new docx.Paragraph({ spacing: { before: i ? 0 : 60, after: 30 }, children: [...(i ? [] : [metin('Özet: ', { bold: true, size: 15, color: '0F766E' })]), metin(s, { size: 15, italics: true })] })) : [])], SUTUN[2]),
        hucre(k.konusulanlar.length ? k.konusulanlar.map(s => { const i = s.indexOf(': '); return new docx.Paragraph({ spacing: { after: 40 }, children: i > 0 ? [metin(s.slice(0, i + 2), { bold: true, size: 15 }), metin(s.slice(i + 2), { size: 15 })] : [metin(s, { size: 15 })] }); }) : [new docx.Paragraph({ children: [metin('-', { size: 15 })] })], SUTUN[3]),
        hucre(paragraflar(k.sorumlu || '-', { size: 15 }), SUTUN[4]),
        hucre(new docx.Paragraph({ children: [metin(gunAyYil(k.termin) || '-', { size: 15 })] }), SUTUN[5]),
        hucre([new docx.Paragraph({ children: [metin(k.durumMetni, { bold: true, size: 15, color: durumRenk(k.durumMetni) })] }),
          ...(kararKapaliMi(k.durum) && k.kapanisTarihi ? [new docx.Paragraph({ children: [metin(gunAyYil(k.kapanisTarihi), { size: 14, color: '64748B' })] })] : [])], SUTUN[6])
      ] }))
    ]
  });
  const bG = [0.17, 0.33, 0.17, 0.33].map(o => Math.round(SAYFA_GEN * o));
  const bilgiSatirlari = [];
  for (let i = 0; i < v.bilgiler.length; i += 2) {
    const [a, b] = [v.bilgiler[i], v.bilgiler[i + 1] || ['', '']];
    bilgiSatirlari.push(new docx.TableRow({ children: [
      hucre(new docx.Paragraph({ children: [metin(a[0], { bold: true, size: 17 })] }), bG[0], { shading: { fill: 'F3F4F6', color: 'auto', type: docx.ShadingType.CLEAR } }),
      hucre(new docx.Paragraph({ children: [metin(a[1], { size: 17 })] }), bG[1]),
      hucre(new docx.Paragraph({ children: [metin(b[0], { bold: true, size: 17 })] }), bG[2], { shading: { fill: 'F3F4F6', color: 'auto', type: docx.ShadingType.CLEAR } }),
      hucre(new docx.Paragraph({ children: [metin(b[1], { size: 17 })] }), bG[3])
    ] }));
  }
  const altBilgi = new docx.Footer({ children: [new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ children: ['İSG Kurulu Aksiyon Planı · Sayfa ', docx.PageNumber.CURRENT, ' / ', docx.PageNumber.TOTAL_PAGES], size: 16, color: '646464', font: 'Arial' })] })] });
  const doc = new docx.Document({
    styles: { default: { document: { run: { font: 'Arial', size: 16 } } } },
    sections: [{
      properties: { page: { size: { orientation: docx.PageOrientation.LANDSCAPE }, margin: { top: mm(10), right: mm(10), bottom: mm(12), left: mm(10), footer: mm(4) } } },
      footers: { default: altBilgi },
      children: [
        new docx.Paragraph({ spacing: { after: mm(3) }, border: { bottom: { style: docx.BorderStyle.SINGLE, size: 12, color: '111827', space: 4 } }, children: [metin('İSG KURULU AKSİYON PLANI', { bold: true, size: 28 })] }),
        new docx.Table({ width: { size: SAYFA_GEN, type: docx.WidthType.DXA }, columnWidths: bG, layout: docx.TableLayoutType.FIXED, rows: bilgiSatirlari }),
        new docx.Paragraph({ spacing: { before: mm(3), after: mm(3) }, children: [metin(v.ozet, { bold: true, size: 18 })] }),
        tablo
      ]
    }]
  });
  const blob = await docx.Packer.toBlob(doc);
  saveAs(blob, `Kurul_Aksiyon_Plani_${String((v.toplanti && v.toplanti.toplantiNo) || gunAyYil(v.toplanti && v.toplanti.tarih) || '').replace(/[^\w.-]+/g, '_')}.docx`);
}

async function kurulAksiyonPlaniExcelOlustur(toplantiId) {
  const v = _kurulAksiyonPlaniVerisi(toplantiId);
  if (!v.kararlar.length) { alert('Bu toplantı itibarıyla aksiyon planına girecek karar yok.'); return; }
  const X = XLSX_STIL;
  const h = (val, s) => ({ v: val, s });
  const SUTUN_SAYISI = 8;
  const sonKolon = xlsxKolonHarfi(SUTUN_SAYISI - 1);
  const satirlar = [{ hucreler: [h('İSG KURULU AKSİYON PLANI', X.baslik)], yukseklik: 26 }, { hucreler: [] }];
  const birlesik = [`A1:${sonKolon}1`];
  for (let i = 0; i < v.bilgiler.length; i += 2) {
    const r = satirlar.length + 1;
    const [a, b] = [v.bilgiler[i], v.bilgiler[i + 1] || ['', '']];
    const hucreler = new Array(SUTUN_SAYISI).fill(null).map(() => h('', X.bilgiDeger));
    hucreler[0] = h(a[0], X.bilgiEtiket); hucreler[1] = h(a[1], X.bilgiDeger);
    hucreler[4] = h(b[0], X.bilgiEtiket); hucreler[5] = h(b[1], X.bilgiDeger);
    satirlar.push({ hucreler, yukseklik: 18 });
    birlesik.push(`B${r}:D${r}`, `F${r}:${sonKolon}${r}`);
  }
  satirlar.push({ hucreler: [] });
  const ozetR = satirlar.length + 1;
  satirlar.push({ hucreler: new Array(SUTUN_SAYISI).fill(null).map((_, j) => h(j === 0 ? v.ozet : '', X.ozet)), yukseklik: 20 });
  birlesik.push(`A${ozetR}:${sonKolon}${ozetR}`);
  satirlar.push({ hucreler: [] });
  const baslikR = satirlar.length + 1;
  satirlar.push({ hucreler: ['Karar No', 'Konu', 'Karar', 'Konuşulanlar', 'Sorumlu', 'Termin', 'Öncelik', 'Durum'].map(b => h(b, X.tabloBaslik)), yukseklik: 22 });
  const durumStili = d => d === 'Tamamlandı' ? X.tamam : (d === 'Gecikmiş' ? X.gecikmis : (d === 'Devam Ediyor' ? X.devam : X.acik));
  v.kararlar.forEach(k => satirlar.push({ hucreler: [
    h(k.kararNo || '-', X.hucreKalin), h(k.kaynakGundem || '-', X.hucreKalin), h((k.kararMetni || '-') + (k.ozet ? '\n\nÖzet: ' + k.ozet : ''), X.hucre),
    h(k.konusulanlar.join('\n') || '-', X.hucre), h(k.sorumlu || '-', X.hucre), h(gunAyYil(k.termin) || '-', X.hucre),
    h(k.oncelik || '-', X.hucre), h(k.durumMetni + (kararKapaliMi(k.durum) && k.kapanisTarihi ? '\n' + gunAyYil(k.kapanisTarihi) : ''), durumStili(k.durumMetni))
  ] }));
  const sonR = satirlar.length;
  const xml = xlsxSayfaXml(satirlar, { genislikler: [12, 24, 55, 55, 22, 12, 11, 14], birlesik, dondur: baslikR, filtre: `A${baslikR}:${sonKolon}${sonR}`, yatay: true });
  await xlsxKitapIndir(`Kurul_Aksiyon_Plani_${String((v.toplanti && v.toplanti.toplantiNo) || gunAyYil(v.toplanti && v.toplanti.tarih) || '').replace(/[^\w.-]+/g, '_')}.xlsx`,
    [{ ad: 'Aksiyon Planı', xml, filtre: `A${baslikR}:${sonKolon}${sonR}`, baslikSatiri: baslikR }]);
}
