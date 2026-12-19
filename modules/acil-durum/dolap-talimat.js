// Barkodlu Kullanım Talimatı (PDF): yangın dolabı, göz ve boy duşu, SCBA — A4 yatay, yan yana iki
// dolap. Kullanıcı isteği: "mevcut yangın dolapları için hazırladığımız
// barkodları bunların üzerine yapalım", "mevcut PDF kalsın, bunu ayrıca
// barkodlu talimat hazırla butonuyla yapalım". Barkod, ekipman etiketiyle
// (ui.js ekipmanBarkodlariPdfOlustur) aynı CODE128 / Ekipman No'dur; Barkod
// Tara ikisini de okur. Talimat metni dolap tipine göre dolap-talimat-<tip>.jpg içindedir (kaynağı aynı adlı .html);
// logo, barkod, konum ve iletişim bilgisi burada üzerine çizilir.

const _DT_GEN = 148.5, _DT_YUK = 210, _DT_OLCEK = 12; // mm, mm, piksel/mm

// Kullanıcı bilgisi: 1" dolaplar yarı sert sabit hortumlu; 2" dolaplar dış alan
// sahra tipi, bir ya da iki yassı hortumlu ve lansı sonradan takılıyor. Her
// dolaba kendi tipinin talimatı basılır (bkz. model.js YANGIN_DOLABI_TIPLERI).
// Diğer ekipmanlar (kullanıcı isteği: "bu sistemi diğer acil durum ekipmanlarına
// da yapacağız"): tür ui.js EKIPMAN_TALIMAT_TURLERI'ne, görsel adı buraya eklenir.
function _dtZeminAdi(e) {
  if (e.tur === 'Göz ve Boy Duşu') return 'ekipman-talimat-goz-boy-dusu';
  if (e.tur === 'Temiz Hava Solunum Cihazı (SCBA)') return 'ekipman-talimat-scba';
  if (e.tur !== 'Yangın Dolabı') return '';
  return { '1': 'dolap-talimat-2inc-cift', '2': 'dolap-talimat-1inc', '3': 'dolap-talimat-2inc-tek' }[(String(e.dolapTipi || '').match(/^(\d)\. Tip/) || [])[1]] || '';
}

function _dtIletisimAnahtari() { return tenantAnahtar('dolap_talimat_iletisim'); }

function _dtGorsel(url) {
  return new Promise(coz => {
    if (!url) { coz(null); return; }
    const i = new Image();
    i.onload = () => coz(i);
    i.onerror = () => coz(null);
    i.src = url;
  });
}

// Logo da fotoğraf gibi uzak adreste olabilir; tuval kirlenmesin diye blob ile alınır.
async function _dtLogo() {
  const ref = _adFirma ? firmaLogoGetir(_adFirma.id) : '';
  if (!ref) return null;
  try { return await _dtGorsel(URL.createObjectURL(await (await fetch(await fotoBuyukCoz(ref))).blob())); } catch (e) { console.error('Talimat logosu', e); return null; }
}

// Logo kutusunun ve alt şeridin tuvalleri: yazılar tarayıcı fontuyla çizilir (jsPDF'te Türkçe harf yok).
function _dtTuval(genMm, yukMm, ciz) {
  const t = document.createElement('canvas');
  t.width = Math.round(genMm * _DT_OLCEK);
  t.height = Math.round(yukMm * _DT_OLCEK);
  const c = t.getContext('2d');
  c.fillStyle = '#fff';
  c.fillRect(0, 0, t.width, t.height);
  c.scale(_DT_OLCEK, _DT_OLCEK); // bundan sonra birim mm
  ciz(c);
  return t;
}

function _dtYazi(c, metin, x, y, boyut, maksGen, secenek = {}) {
  let b = boyut;
  const font = () => { c.font = `${secenek.kalin === false ? '' : 'bold '}${b}px Arial, sans-serif`; };
  font();
  while (b > boyut * 0.6 && c.measureText(metin).width > maksGen) { b -= 0.1; font(); }
  while (metin.length > 2 && c.measureText(metin).width > maksGen) metin = metin.slice(0, -2) + '…';
  c.fillStyle = secenek.renk || '#111';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(metin, x, y);
}

function _dtAltSerit(e, iletisim) {
  return _dtTuval(134.5, 23, c => {
    c.lineWidth = 0.7;
    c.strokeStyle = '#111';
    c.strokeRect(0.35, 0.35, 70, 22.3);
    c.strokeStyle = '#c8102e';
    c.strokeRect(72.85, 0.35, 61.3, 22.3);

    // Barkod: modül genişliği tam piksel kalsın diye yatayda yumuşatmasız çizilir.
    const b = document.createElement('canvas');
    JsBarcode(b, e.ekipmanNo, { format: 'CODE128', displayValue: false, width: 6, height: 100, margin: 0 });
    const gen = Math.min(60, b.width / _DT_OLCEK);
    c.imageSmoothingEnabled = false;
    c.drawImage(b, 35.35 - gen / 2, 2, gen, 11);
    _dtYazi(c, (e.tur === 'Yangın Dolabı' ? 'DOLAP NO: ' : 'EKİPMAN NO: ') + e.ekipmanNo, 35.35, 15.6, 3.6, 66);
    _dtYazi(c, [e.bolum, e.lokasyon].filter(Boolean).join(' — ') || ' ', 35.35, 19.8, 2.8, 67, { kalin: false });

    _dtYazi(c, 'ACİL DURUM', 91, 7.5, 4.4, 33);
    _dtYazi(c, '112', 119, 7.5, 9, 25, { renk: '#c8102e' });
    iletisim.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 2).forEach((s, i, d) => _dtYazi(c, s, 103.5, d.length > 1 ? 14.8 + i * 4.4 : 17, 3.6, 57));
  });
}

async function _dtZeminHazirla(ad, logo) {
  const zemin = await _dtGorsel(`${ad}.jpg?v=1`);
  if (!zemin) throw new Error('Talimat zemini yüklenemedi; internet bağlantısını kontrol edin.');
  const zeminTuval = document.createElement('canvas');
  zeminTuval.width = zemin.naturalWidth;
  zeminTuval.height = zemin.naturalHeight;
  const zc = zeminTuval.getContext('2d');
  zc.drawImage(zemin, 0, 0);
  if (logo) {
    const k = zemin.naturalWidth / _DT_GEN;
    const o = Math.min(17 / logo.naturalWidth, 17 / logo.naturalHeight);
    const g = logo.naturalWidth * o, y = logo.naturalHeight * o;
    zc.drawImage(logo, (19.55 - g / 2) * k, (16.9 - y / 2) * k, g * k, y * k);
  }
  return zeminTuval.toDataURL('image/jpeg', 0.9);
}

async function dolapTalimatPdfUret(dolaplar, iletisim) {
  const logo = await _dtLogo();
  const zeminler = {};
  for (const ad of new Set(dolaplar.map(_dtZeminAdi))) zeminler[ad] = await _dtZeminHazirla(ad, logo);

  const pdf = new jspdf.jsPDF('l', 'mm', 'a4');
  dolaplar.forEach((e, i) => {
    if (i && i % 2 === 0) pdf.addPage('a4', 'l');
    const x = (i % 2) * _DT_GEN;
    const ad = _dtZeminAdi(e);
    pdf.addImage(zeminler[ad], 'JPEG', x, 0, _DT_GEN, _DT_YUK, 'dolapTalimat-' + ad, 'FAST'); // aynı ad: dosyaya bir kez gömülür
    pdf.addImage(_dtAltSerit(e, iletisim).toDataURL('image/png'), 'PNG', x + 7, 181.5, 134.5, 23, 'dolapTalimat' + i, 'FAST');
    // Sayfanın son görselinden SONRA çizilir; yoksa sağ yarının zemini çizgiyi kapatır.
    if (i % 2 === 1 || i === dolaplar.length - 1) { // kesim çizgisi (kullanıcı isteği: "A4'ü 2'ye bölecek bir çizgi olsun")
      pdf.setDrawColor(0);
      pdf.setLineWidth(0.8);
      pdf.setLineDashPattern([4, 2], 0);
      pdf.line(_DT_GEN, 0, _DT_GEN, _DT_YUK);
    }
  });
  return pdf;
}

// Kullanıcı isteği: "talimat butonu seçili olanlara talimat hazırlasın" —
// üstteki düğme yalnız işaretli satırları hazırlar (hepsi için başlıktaki
// "tümünü seç" kutusu). tekId: satırdaki "Talimat" düğmesi; o satır işaretliyse
// işaretlilerin hepsi, değilse yalnız o ekipman.
async function dolapTalimatHazirla(tekId) {
  const secili = _ekipmanSeciliIdler();
  if (tekId && secili && secili.size > 1 && secili.has(tekId)) tekId = null;
  if (!tekId && !secili) { alert('Önce talimat hazırlanacak ekipmanları listeden işaretleyin. Hepsi için tablo başlığındaki kutuyu işaretleyin.'); return; }
  let liste = tekId ? [ekipmanIdIleGetirRepo(tekId)].filter(Boolean)
    : _ekipmanFiltrelenmisListeGetir(document.getElementById('ekipmanAramaKutusu').value).filter(e => secili.has(e.id));
  liste = liste.filter(e => EKIPMAN_TALIMAT_TURLERI.includes(e.tur) && e.ekipmanNo);
  if (!liste.length) { alert('Seçtikleriniz arasında talimatı hazır ekipman yok. Talimatı olan türler: ' + EKIPMAN_TALIMAT_TURLERI.join(', ') + '.'); return; }

  const tipsiz = liste.filter(e => !_dtZeminAdi(e));
  if (tipsiz.length) {
    alert('Dolap Tipi girilmemiş dolaplar için talimat hazırlanamaz (Düzenle > Dolap Tipi): ' + tipsiz.map(e => e.ekipmanNo).join(', '));
    liste = liste.filter(_dtZeminAdi);
    if (!liste.length) return;
  }

  let iletisim = oku(_dtIletisimAnahtari(), '');
  if (!tekId || !iletisim) { // tek dolapta kayıtlı bilgi varsa sorulmaz
    const yanit = await metinIstemModali(`${liste.length} ekipman için talimat — altta yazacak telefon bilgisi (en çok 2 satır)`, 'Örn: Güvenlik: (0xxx) xxx xx xx – Dahili 100', iletisim);
    if (yanit === null) return;
    if (yanit.trim() !== iletisim) yaz(_dtIletisimAnahtari(), yanit.trim());
    iletisim = yanit.trim();
  }

  const btn = document.getElementById('dolapTalimatBtn');
  const eski = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Hazırlanıyor…';
  try {
    // Tek dolapta sayfanın iki yarısı da aynı dolap (biri yedek) olur.
    const pdf = await dolapTalimatPdfUret(liste.length === 1 ? [liste[0], liste[0]] : liste, iletisim);
    const temiz = s => String(s).replace(/[^\p{L}\p{N}]+/gu, '_');
    const turler = new Set(liste.map(e => e.tur));
    const turAdi = turler.size === 1 ? temiz(liste[0].tur) : 'Ekipman';
    pdf.save(liste.length === 1
      ? `${turAdi}_Talimati_${temiz(liste[0].ekipmanNo)}.pdf`
      : `${turAdi}_Barkodlu_Talimat${_ekipmanAktifBolum ? '_' + temiz(_ekipmanAktifBolum) : ''}_${liste.length}_adet.pdf`);
  } catch (e) {
    alert('Talimat hazırlanamadı: ' + (e.message || e));
  } finally {
    btn.disabled = false;
    btn.textContent = eski;
  }
}

document.getElementById('dolapTalimatBtn').addEventListener('click', () => dolapTalimatHazirla());
document.getElementById('ekipmanTabloGovde').addEventListener('click', e => {
  const b = e.target.closest('[data-dolap-talimat]');
  if (b) dolapTalimatHazirla(b.getAttribute('data-dolap-talimat'));
});
