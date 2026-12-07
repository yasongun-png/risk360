// Dokümantasyon modülü çıktıları: Word (.docx), yazdır/PDF önizlemesi ve
// Doküman Ana Listesi. Görsel düzen kullanıcının İSG_İSG klasöründeki
// dokümanlarla aynıdır: üstte [logo | doküman adı | Doküman No / Sürüm
// Tarihi / Sürüm No / Sayfa] tablosu (her sayfada tekrarlanır), altta yeşil
// italik "çıktı almayınız" notu, sonda onay tablosu ve doküman tarihçesi.

function _dkmcKacir(v) {
  return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function _dkmcDosyaAdi(d) {
  return `${d.dokumanNo} ${d.ad} Sürüm ${d.surumNo}`.replace(/[\\/:*?"<>|]+/g, '-').trim();
}

// Metin bölümünü satır bloklarına ayırır: madde, alt başlık, paragraf.
function dkmMetniBloklaraAyir(metin) {
  return String(metin || '').split('\n').map(s => s.replace(/\s+$/, '')).filter(s => s.trim()).map(s => {
    const t = s.trim();
    let m = t.match(/^[-•–]\s+(.*)$/);
    if (m) return { tip: 'madde', metin: m[1] };
    m = t.match(/^(o|◦)\s+(.*)$/);
    if (m) return { tip: 'madde2', metin: m[2] };
    if (/^\d+(\.\d+)+\.?\s+\S/.test(t) && t.length <= 90 && !/[.:;,]$/.test(t)) return { tip: 'altbaslik', metin: t };
    return { tip: 'paragraf', metin: t };
  });
}

function _dkmcSatirlar(metin) {
  return String(metin || '').split('\n').map(s => s.trim()).filter(Boolean);
}

async function _dkmcGorselDataUrl(ref) {
  if (!ref) return '';
  try {
    const url = typeof fotoBuyukCoz === 'function' ? await fotoBuyukCoz(ref) : ref;
    if (!url) return '';
    if (url.startsWith('data:')) return url;
    const blob = await (await fetch(url)).blob();
    return await new Promise(coz => { const r = new FileReader(); r.onload = () => coz(r.result); r.onerror = () => coz(''); r.readAsDataURL(blob); });
  } catch (e) {
    console.warn('Görsel alınamadı:', e);
    return '';
  }
}

// Word için: data URL -> {veri: Uint8Array, gen, yuk} (en-boy oranı korunur).
async function _dkmcWordGorsel(dataUrl, maksGen, maksYuk) {
  if (!dataUrl) return null;
  try {
    const img = await new Promise((coz, red) => { const i = new Image(); i.onload = () => coz(i); i.onerror = red; i.src = dataUrl; });
    const oran = Math.min(maksGen / img.naturalWidth, maksYuk / img.naturalHeight, 1);
    const gen = Math.max(1, Math.round(img.naturalWidth * oran));
    const yuk = Math.max(1, Math.round(img.naturalHeight * oran));
    const c = document.createElement('canvas');
    c.width = Math.min(img.naturalWidth, gen * 2); c.height = Math.round(c.width * img.naturalHeight / img.naturalWidth);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const ikili = atob(c.toDataURL('image/png').split(',')[1]);
    const veri = new Uint8Array(ikili.length);
    for (let i = 0; i < ikili.length; i++) veri[i] = ikili.charCodeAt(i);
    return { veri, gen, yuk };
  } catch (e) { return null; }
}

// Çıktının ihtiyaç duyduğu tüm görselleri (logo, imzalar, şema görselleri)
// bir kez çözer.
async function _dkmcGorselleriHazirla(d) {
  const firma = aktifFirmaGetir();
  const logo = await _dkmcGorselDataUrl(firma && typeof firmaLogoGetir === 'function' ? firmaLogoGetir(firma.id) : '');
  const imzalar = {};
  for (const r of DKM_ONAY_ROLLERI) imzalar[r.anahtar] = await _dkmcGorselDataUrl(d.onay[r.anahtar] && d.onay[r.anahtar].imzaUrl);
  const bolumGorselleri = {};
  for (const b of d.bolumler) if (b.tip === 'gorsel' && b.gorselUrl) bolumGorselleri[b.id] = await _dkmcGorselDataUrl(b.gorselUrl);
  return { firma, logo, imzalar, bolumGorselleri };
}

// Tarihçe satırları: kayıtlı revizyonlar + henüz yayımlanmamış bu sürüm.
function _dkmcTarihce(d) {
  const satirlar = d.revizyonlar.slice();
  if (!satirlar.some(r => r.surumNo === d.surumNo)) {
    satirlar.push({ surumNo: d.surumNo, tarih: d.surumTarihi || '', aciklama: d.revizyonNotu || (d.oncekiSurumId ? 'Revizyon' : 'İlk yayın') });
  }
  return satirlar;
}

// ===================== HTML (önizleme / yazdır) =====================

const _DKMC_STIL = `
  @page { size: A4; margin: 10mm 12mm 14mm 12mm; @bottom-right { content: "Sayfa " counter(page) " / " counter(pages); font: 9pt "Times New Roman", serif; } }
  * { box-sizing: border-box; }
  body { font-family: 'Times New Roman', Times, serif; color: #000; margin: 0; font-size: 11pt; }
  table.dkm-cerceve { width: 100%; border-collapse: collapse; }
  table.dkm-cerceve > thead > tr > td, table.dkm-cerceve > tbody > tr > td { padding: 0; }
  .dkm-ust { width: 100%; border-collapse: collapse; margin-bottom: 6mm; }
  .dkm-ust td { border: 1px solid #000; padding: 1mm 2mm; font-size: 9pt; }
  .dkm-ust .logo { width: 26%; text-align: center; vertical-align: middle; }
  .dkm-ust .logo img { max-width: 40mm; max-height: 20mm; }
  .dkm-ust .baslik { width: 44%; text-align: center; vertical-align: middle; font-size: 14pt; font-weight: bold; }
  .dkm-ust .etiket { width: 15%; }
  .dkm-ust .deger { width: 15%; text-align: center; }
  .dkm-govde { padding: 0 6mm; }
  h2.dkm-b { font-size: 11.5pt; margin: 6mm 0 2.5mm; text-transform: uppercase; }
  h3.dkm-ab { font-size: 11pt; margin: 3mm 0 1.5mm 5mm; }
  p.dkm-p { margin: 0 0 2mm; text-align: justify; line-height: 1.35; }
  ul.dkm-ul { margin: 0 0 2mm 6mm; padding-left: 6mm; }
  ul.dkm-ul li { margin-bottom: 1mm; text-align: justify; }
  ul.dkm-ul2 { list-style: circle; margin-left: 14mm; }
  table.dkm-t { width: 100%; border-collapse: collapse; margin: 0 0 4mm; page-break-inside: avoid; }
  table.dkm-t td, table.dkm-t th { border: 1px solid #000; padding: 1.5mm 2mm; font-size: 10.5pt; vertical-align: top; }
  table.dkm-t th { font-weight: bold; text-align: center; }
  .dkm-kutu-ic { white-space: pre-line; }
  .dkm-secenek td { text-align: center; font-weight: bold; }
  .dkm-imza td { height: 16mm; }
  .dkm-gorsel { text-align: center; margin: 2mm 0 4mm; }
  .dkm-gorsel img { max-width: 100%; max-height: 220mm; }
  .dkm-onay td { text-align: center; height: 8mm; }
  .dkm-onay img { max-height: 14mm; max-width: 100%; }
  .dkm-alt { position: fixed; bottom: 0; left: 0; right: 0; text-align: center; color: #70ad47; font-style: italic; font-weight: bold; font-size: 8.5pt; }
  .dkm-taslak { position: fixed; top: 45%; left: 0; right: 0; text-align: center; font-size: 60pt; color: rgba(220,38,38,.12); transform: rotate(-30deg); font-weight: bold; pointer-events: none; }
`;

function _dkmcBolumHtml(d, b, no, g) {
  const baslik = b.baslik ? (d.numaraliBasliklar ? `${no}. ${b.baslik}` : b.baslik) : '';
  const k = _dkmcKacir;
  if (b.tip === 'metin') {
    let html = baslik ? `<h2 class="dkm-b">${k(baslik)}</h2>` : '';
    let liste = null;
    const kapat = () => { if (liste) { html += `</ul>`; liste = null; } };
    dkmMetniBloklaraAyir(b.metin).forEach(bl => {
      if (bl.tip === 'madde' || bl.tip === 'madde2') {
        const sinif = bl.tip === 'madde2' ? 'dkm-ul dkm-ul2' : 'dkm-ul';
        if (liste !== sinif) { kapat(); html += `<ul class="${sinif}">`; liste = sinif; }
        html += `<li>${k(bl.metin)}</li>`;
      } else {
        kapat();
        html += bl.tip === 'altbaslik' ? `<h3 class="dkm-ab">${k(bl.metin)}</h3>` : `<p class="dkm-p">${k(bl.metin)}</p>`;
      }
    });
    kapat();
    return html;
  }
  if (b.tip === 'kutu') {
    const yuk = Math.max(1, b.satir) * 7;
    return `<table class="dkm-t">${baslik ? `<tr><th>${k(baslik)}</th></tr>` : ''}<tr><td class="dkm-kutu-ic" style="height:${yuk}mm;">${k(b.metin)}</td></tr></table>`;
  }
  if (b.tip === 'alanlar') {
    const satirlar = _dkmcSatirlar(b.metin);
    return `<table class="dkm-t">${baslik ? `<tr><th colspan="2">${k(baslik)}</th></tr>` : ''}${satirlar.map(s => {
      const p = s.split('|').map(x => x.trim());
      return p.length > 1 ? `<tr><td style="width:50%;">${k(p[0])}</td><td>${k(p[1])}</td></tr>` : `<tr><td colspan="2">${k(p[0])}</td></tr>`;
    }).join('')}</table>`;
  }
  if (b.tip === 'secenek') {
    const s = _dkmcSatirlar(b.metin);
    return `<table class="dkm-t dkm-secenek">${baslik ? `<tr><th colspan="${s.length}">${k(baslik)}</th></tr>` : ''}<tr>${s.map(x => `<td>${k(x)}<br>☐</td>`).join('')}</tr></table>`;
  }
  if (b.tip === 'tablo') {
    const basliklar = (b.metin.split('\n')[0] || '').split('|').map(x => x.trim()).filter(Boolean);
    const veriSatirlari = b.metin.split('\n').slice(1).map(s => s.trim()).filter(Boolean).map(s => s.split('|').map(x => x.trim()));
    const bos = Math.max(0, b.satir - veriSatirlari.length);
    const sut = Math.max(1, basliklar.length);
    return `${baslik ? `<h2 class="dkm-b">${k(baslik)}</h2>` : ''}<table class="dkm-t"><tr>${basliklar.map(h => `<th>${k(h)}</th>`).join('')}</tr>${
      veriSatirlari.map(r => `<tr>${Array.from({ length: sut }, (_, i) => `<td>${k(r[i] || '')}</td>`).join('')}</tr>`).join('')
    }${Array.from({ length: bos }, () => `<tr>${Array.from({ length: sut }, () => '<td style="height:7mm;"></td>').join('')}</tr>`).join('')}</table>`;
  }
  if (b.tip === 'imza') {
    const roller = _dkmcSatirlar(b.metin);
    return `<table class="dkm-t dkm-imza">${baslik ? `<tr><th colspan="${roller.length}">${k(baslik)}</th></tr>` : ''}<tr>${roller.map(r => `<th>${k(r)}</th>`).join('')}</tr><tr>${roller.map(() => '<td>Ad Soyad / Görev:</td>').join('')}</tr><tr>${roller.map(() => '<td>İmza / Tarih:</td>').join('')}</tr></table>`;
  }
  if (b.tip === 'gorsel') {
    const src = g.bolumGorselleri[b.id];
    return `${baslik ? `<h2 class="dkm-b">${k(baslik)}</h2>` : ''}<div class="dkm-gorsel">${src ? `<img src="${src}">` : '<i>(görsel eklenmedi)</i>'}</div>${b.metin ? `<p class="dkm-p">${k(b.metin)}</p>` : ''}`;
  }
  return '';
}

function _dkmcOnayTablosuHtml(d, g, a) {
  const k = _dkmcKacir;
  const hucre = r => {
    const o = d.onay[r.anahtar] || {};
    return `<td>${o.ad ? `<i>${k(o.ad)}</i>` : '<i>Ad Soyad</i>'}<br><i>${k(o.unvan || (o.ad ? '' : 'Unvan'))}</i>${g.imzalar[r.anahtar] ? `<br><img src="${g.imzalar[r.anahtar]}">` : '<br><br>'}${o.tarih ? `<br><span style="font-size:9pt;">${k(gunAyYil(o.tarih))}</span>` : ''}</td>`;
  };
  const tarihce = _dkmcTarihce(d);
  const bos = Math.max(0, 4 - tarihce.length);
  return `
    <table class="dkm-t dkm-onay" style="margin-top:8mm;">
      <tr>${DKM_ONAY_ROLLERI.map(r => `<th>${k(a.rolEtiketleri[r.anahtar])}</th>`).join('')}</tr>
      <tr>${DKM_ONAY_ROLLERI.map(hucre).join('')}</tr>
    </table>
    <table class="dkm-t">
      <tr><th colspan="3">Doküman Tarihçesi</th></tr>
      <tr><th style="width:18%;">Sürüm No</th><th style="width:20%;">Tarih</th><th>Açıklama</th></tr>
      ${tarihce.map(r => `<tr><td style="text-align:center;">${k(r.surumNo)}</td><td style="text-align:center;">${k(gunAyYil(r.tarih) || '')}</td><td>${k(r.aciklama)}</td></tr>`).join('')}
      ${Array.from({ length: bos }, () => '<tr><td style="height:6mm;"></td><td></td><td></td></tr>').join('')}
    </table>`;
}

async function dkmDokumanHtmlOlustur(d) {
  const a = dkmAyarlariGetir();
  const g = await _dkmcGorselleriHazirla(d);
  const k = _dkmcKacir;
  let no = 0;
  const govde = d.bolumler.map(b => { if (b.baslik) no++; return _dkmcBolumHtml(d, b, no, g); }).join('');
  const ust = `
    <table class="dkm-ust">
      <tr><td class="logo" rowspan="4">${g.logo ? `<img src="${g.logo}">` : k(g.firma ? g.firma.ad : '')}</td><td class="baslik" rowspan="4">${k(d.ad)}</td><td class="etiket">Doküman No</td><td class="deger">${k(d.dokumanNo)}</td></tr>
      <tr><td class="etiket">Sürüm Tarihi</td><td class="deger">${k(gunAyYil(d.surumTarihi) || '-')}</td></tr>
      <tr><td class="etiket">Sürüm No</td><td class="deger">${k(d.surumNo)}</td></tr>
      <tr><td class="etiket">Sayfa Sayısı</td><td class="deger">alt bilgide</td></tr>
    </table>`;
  const yururlukteMi = d.durum === 'Yürürlükte';
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><title>${k(_dkmcDosyaAdi(d))}</title><style>${_DKMC_STIL}</style></head><body>
    ${yururlukteMi ? '' : `<div class="dkm-taslak">${k(d.durum.toLocaleUpperCase('tr-TR'))}</div>`}
    <table class="dkm-cerceve"><thead><tr><td>${ust}</td></tr></thead>
      <tbody><tr><td><div class="dkm-govde">${govde}${d.onayTablosuBas ? _dkmcOnayTablosuHtml(d, g, a) : ''}</div></td></tr></tbody>
      <tfoot><tr><td style="height:10mm;"></td></tr></tfoot>
    </table>
    ${a.altBilgi ? `<div class="dkm-alt">🌱 ${k(a.altBilgi)}</div>` : ''}
  </body></html>`;
}

async function dkmDokumanYazdir(id) {
  const d = dkmDokumanIdIleGetirRepo(id);
  if (!d) return;
  const pencere = window.open('', '_blank');
  if (!pencere) { alert('Açılır pencere engellendi — tarayıcıda bu site için açılır pencerelere izin verin.'); return; }
  pencere.document.write('<p style="font-family:sans-serif;">Hazırlanıyor…</p>');
  const html = await dkmDokumanHtmlOlustur(d);
  pencere.document.open();
  pencere.document.write(html);
  pencere.document.close();
  const imgler = Array.from(pencere.document.images);
  await Promise.all(imgler.map(i => i.complete ? null : new Promise(c => { i.onload = c; i.onerror = c; })));
  setTimeout(() => pencere.print(), 300);
}

// ===================== WORD =====================

const _DKMW_SAYFA_GEN = 11906 - 2 * 850; // A4 genişliği - 1,5 cm kenar (DXA)
const _DKMW_FONT = 'Times New Roman';

function _dkmwRun(metin, s) { return new docx.TextRun(Object.assign({ text: String(metin ?? ''), font: _DKMW_FONT, size: 22 }, s || {})); }
function _dkmwP(metin, s, ps) {
  const runlar = Array.isArray(metin) ? metin : [_dkmwRun(metin, s)];
  return new docx.Paragraph(Object.assign({ spacing: { after: 100, line: 300 }, children: runlar }, ps || {}));
}
const _dkmwKenar = () => { const c = { style: docx.BorderStyle.SINGLE, size: 6, color: '000000' }; return { top: c, bottom: c, left: c, right: c }; };
function _dkmwHucre(icerik, o) {
  o = o || {};
  const paragraflar = Array.isArray(icerik) ? icerik : String(icerik ?? '').split('\n').map(s => new docx.Paragraph({
    alignment: o.hiza || docx.AlignmentType.LEFT,
    spacing: { before: 20, after: 20 },
    children: [_dkmwRun(s, { bold: !!o.kalin, italics: !!o.italik, size: o.boy || 21 })]
  }));
  return new docx.TableCell({
    children: paragraflar.length ? paragraflar : [new docx.Paragraph({ children: [] })],
    columnSpan: o.span, rowSpan: o.rowSpan,
    width: o.gen ? { size: o.gen, type: docx.WidthType.DXA } : undefined,
    verticalAlign: o.dikey || docx.VerticalAlign.TOP,
    borders: _dkmwKenar(),
    margins: { top: 40, bottom: 40, left: 90, right: 90 }
  });
}
function _dkmwTablo(satirlar, genislikler, yukseklikler) {
  return new docx.Table({
    width: { size: _DKMW_SAYFA_GEN, type: docx.WidthType.DXA },
    columnWidths: genislikler,
    rows: satirlar.map((hucreler, i) => new docx.TableRow({
      cantSplit: true,
      height: yukseklikler && yukseklikler[i] ? { value: yukseklikler[i], rule: docx.HeightRule.ATLEAST } : undefined,
      children: hucreler
    }))
  });
}
const _dkmwBosluk = (after) => new docx.Paragraph({ spacing: { after: after || 120 }, children: [] });
function _dkmwEsitGenislik(n) { const g = Math.floor(_DKMW_SAYFA_GEN / n); return Array.from({ length: n }, () => g); }

function _dkmwBolum(d, b, no, gw) {
  const c = [];
  const baslik = b.baslik ? (d.numaraliBasliklar ? `${no}.   ${b.baslik}` : b.baslik) : '';
  const MERKEZ = docx.AlignmentType.CENTER;
  if (b.tip === 'metin') {
    if (baslik) c.push(new docx.Paragraph({ keepNext: true, spacing: { before: 280, after: 140 }, children: [_dkmwRun(baslik.toLocaleUpperCase('tr-TR'), { bold: true })] }));
    dkmMetniBloklaraAyir(b.metin).forEach(bl => {
      if (bl.tip === 'madde' || bl.tip === 'madde2') {
        const girinti = bl.tip === 'madde2' ? 1080 : 720;
        c.push(new docx.Paragraph({ alignment: docx.AlignmentType.JUSTIFIED, spacing: { after: 60, line: 276 }, indent: { left: girinti, hanging: 360 }, children: [_dkmwRun((bl.tip === 'madde2' ? 'o' : '•') + '\t' + bl.metin)], tabStops: [{ type: docx.TabStopType.LEFT, position: girinti }] }));
      } else if (bl.tip === 'altbaslik') {
        c.push(new docx.Paragraph({ keepNext: true, spacing: { before: 160, after: 80 }, indent: { left: 360 }, children: [_dkmwRun(bl.metin, { bold: true })] }));
      } else {
        c.push(_dkmwP(bl.metin, null, { alignment: docx.AlignmentType.JUSTIFIED }));
      }
    });
    return c;
  }
  if (b.tip === 'kutu') {
    const satirlar = [];
    if (baslik) satirlar.push([_dkmwHucre(baslik, { kalin: true, hiza: MERKEZ })]);
    satirlar.push([_dkmwHucre(b.metin || '')]);
    c.push(_dkmwTablo(satirlar, [_DKMW_SAYFA_GEN], baslik ? [0, b.satir * 400] : [b.satir * 400]));
    c.push(_dkmwBosluk());
    return c;
  }
  if (b.tip === 'alanlar') {
    const yarim = Math.floor(_DKMW_SAYFA_GEN / 2);
    const satirlar = [];
    if (baslik) satirlar.push([_dkmwHucre(baslik, { kalin: true, hiza: MERKEZ, span: 2 })]);
    _dkmcSatirlar(b.metin).forEach(s => {
      const p = s.split('|').map(x => x.trim());
      satirlar.push(p.length > 1 ? [_dkmwHucre(p[0], { gen: yarim }), _dkmwHucre(p[1], { gen: yarim })] : [_dkmwHucre(p[0], { span: 2 })]);
    });
    c.push(_dkmwTablo(satirlar, [yarim, yarim]));
    c.push(_dkmwBosluk());
    return c;
  }
  if (b.tip === 'secenek') {
    const s = _dkmcSatirlar(b.metin);
    const gen = _dkmwEsitGenislik(Math.max(1, s.length));
    const satirlar = [];
    if (baslik) satirlar.push([_dkmwHucre(baslik, { kalin: true, hiza: MERKEZ, span: s.length })]);
    satirlar.push(s.map((x, i) => _dkmwHucre(x + '\n☐', { kalin: true, hiza: MERKEZ, gen: gen[i] })));
    c.push(_dkmwTablo(satirlar, gen));
    c.push(_dkmwBosluk());
    return c;
  }
  if (b.tip === 'tablo') {
    const basliklar = (b.metin.split('\n')[0] || '').split('|').map(x => x.trim()).filter(Boolean);
    const sut = Math.max(1, basliklar.length);
    const veri = b.metin.split('\n').slice(1).map(s => s.trim()).filter(Boolean).map(s => s.split('|').map(x => x.trim()));
    const gen = _dkmwEsitGenislik(sut);
    if (baslik) c.push(new docx.Paragraph({ keepNext: true, spacing: { before: 240, after: 120 }, children: [_dkmwRun(baslik.toLocaleUpperCase('tr-TR'), { bold: true })] }));
    const satirlar = [basliklar.map((h, i) => _dkmwHucre(h, { kalin: true, hiza: MERKEZ, gen: gen[i] }))];
    const yuk = [0];
    veri.forEach(r => { satirlar.push(Array.from({ length: sut }, (_, i) => _dkmwHucre(r[i] || '', { gen: gen[i] }))); yuk.push(0); });
    for (let i = veri.length; i < b.satir; i++) { satirlar.push(gen.map(g => _dkmwHucre('', { gen: g }))); yuk.push(400); }
    c.push(_dkmwTablo(satirlar, gen, yuk));
    c.push(_dkmwBosluk());
    return c;
  }
  if (b.tip === 'imza') {
    const roller = _dkmcSatirlar(b.metin);
    const gen = _dkmwEsitGenislik(Math.max(1, roller.length));
    const satirlar = [];
    if (baslik) satirlar.push([_dkmwHucre(baslik, { kalin: true, hiza: MERKEZ, span: roller.length })]);
    satirlar.push(roller.map((r, i) => _dkmwHucre(r.toLocaleUpperCase('tr-TR'), { kalin: true, hiza: MERKEZ, gen: gen[i] })));
    satirlar.push(roller.map((r, i) => _dkmwHucre('Ad Soyad / Görev:', { gen: gen[i] })));
    satirlar.push(roller.map((r, i) => _dkmwHucre('İmza / Tarih:', { gen: gen[i] })));
    c.push(_dkmwTablo(satirlar, gen, baslik ? [0, 0, 900, 900] : [0, 900, 900]));
    c.push(_dkmwBosluk());
    return c;
  }
  if (b.tip === 'gorsel') {
    if (baslik) c.push(new docx.Paragraph({ keepNext: true, spacing: { before: 240, after: 120 }, children: [_dkmwRun(baslik.toLocaleUpperCase('tr-TR'), { bold: true })] }));
    const gorsel = gw[b.id];
    c.push(new docx.Paragraph({ alignment: MERKEZ, spacing: { after: 160 }, children: gorsel ? [new docx.ImageRun({ data: gorsel.veri, transformation: { width: gorsel.gen, height: gorsel.yuk } })] : [_dkmwRun('(görsel eklenmedi)', { italics: true, color: '888888' })] }));
    if (b.metin) c.push(_dkmwP(b.metin, null, { alignment: docx.AlignmentType.JUSTIFIED }));
    return c;
  }
  return c;
}

async function dkmDokumanWordIndir(id) {
  const d = dkmDokumanIdIleGetirRepo(id);
  if (!d) return;
  if (typeof docx === 'undefined' || typeof saveAs === 'undefined') { alert('Word bileşeni yüklenemedi, sayfayı yenileyip tekrar deneyin.'); return; }
  const a = dkmAyarlariGetir();
  const g = await _dkmcGorselleriHazirla(d);
  const logo = await _dkmcWordGorsel(g.logo, 150, 75);
  const imzaW = {};
  for (const r of DKM_ONAY_ROLLERI) imzaW[r.anahtar] = await _dkmcWordGorsel(g.imzalar[r.anahtar], 140, 55);
  const bolumW = {};
  for (const id2 of Object.keys(g.bolumGorselleri)) bolumW[id2] = await _dkmcWordGorsel(g.bolumGorselleri[id2], 640, 860);
  const MERKEZ = docx.AlignmentType.CENTER;

  // ---- Üst bilgi: [logo | başlık | etiket | değer] x 4 satır ----
  const G = _DKMW_SAYFA_GEN;
  const gen = [Math.round(G * 0.25), Math.round(G * 0.43), Math.round(G * 0.17), G - Math.round(G * 0.25) - Math.round(G * 0.43) - Math.round(G * 0.17)];
  const kucuk = (m, kalin) => [new docx.Paragraph({ alignment: kalin === 'orta' ? MERKEZ : docx.AlignmentType.LEFT, children: [_dkmwRun(m, { size: 18 })] })];
  const sayfaHucre = [new docx.Paragraph({ alignment: MERKEZ, children: [new docx.TextRun({ font: _DKMW_FONT, size: 18, bold: true, children: [docx.PageNumber.CURRENT] }), _dkmwRun(' / ', { size: 18 }), new docx.TextRun({ font: _DKMW_FONT, size: 18, bold: true, children: [docx.PageNumber.TOTAL_PAGES] })] })];
  const ustTablo = new docx.Table({
    width: { size: G, type: docx.WidthType.DXA },
    columnWidths: gen,
    rows: [
      new docx.TableRow({ children: [
        _dkmwHucre([new docx.Paragraph({ alignment: MERKEZ, children: logo ? [new docx.ImageRun({ data: logo.veri, transformation: { width: logo.gen, height: logo.yuk } })] : [_dkmwRun(g.firma ? g.firma.ad : '', { bold: true, size: 20 })] })], { rowSpan: 4, gen: gen[0], dikey: docx.VerticalAlign.CENTER }),
        _dkmwHucre([new docx.Paragraph({ alignment: MERKEZ, children: [_dkmwRun(d.ad, { bold: true, size: 28 })] })], { rowSpan: 4, gen: gen[1], dikey: docx.VerticalAlign.CENTER }),
        _dkmwHucre(kucuk('Doküman No'), { gen: gen[2] }), _dkmwHucre(kucuk(d.dokumanNo, 'orta'), { gen: gen[3] })
      ] }),
      new docx.TableRow({ children: [_dkmwHucre(kucuk('Sürüm Tarihi'), { gen: gen[2] }), _dkmwHucre(kucuk(gunAyYil(d.surumTarihi) || '-', 'orta'), { gen: gen[3] })] }),
      new docx.TableRow({ children: [_dkmwHucre(kucuk('Sürüm No'), { gen: gen[2] }), _dkmwHucre(kucuk(d.surumNo, 'orta'), { gen: gen[3] })] }),
      new docx.TableRow({ children: [_dkmwHucre(kucuk('Sayfa Sayısı'), { gen: gen[2] }), _dkmwHucre(sayfaHucre, { gen: gen[3] })] })
    ]
  });
  const ustBilgi = new docx.Header({ children: [ustTablo, new docx.Paragraph({ spacing: { after: 120 }, children: [] })] });
  const altBilgi = new docx.Footer({ children: a.altBilgi ? [new docx.Paragraph({ alignment: MERKEZ, children: [_dkmwRun('🌱 ' + a.altBilgi, { italics: true, bold: true, color: '70AD47', size: 17 })] })] : [] });

  // ---- Gövde ----
  const c = [];
  if (d.durum !== 'Yürürlükte') c.push(_dkmwP(`[${d.durum.toLocaleUpperCase('tr-TR')} — onaylanmamış sürüm]`, { color: 'C00000', bold: true, size: 18 }, { alignment: MERKEZ }));
  let no = 0;
  d.bolumler.forEach(b => {
    if (b.baslik) no++;
    _dkmwBolum(d, b, no, bolumW).forEach(x => c.push(x));
  });

  if (d.onayTablosuBas) {
    c.push(_dkmwBosluk(240));
    const og = _dkmwEsitGenislik(DKM_ONAY_ROLLERI.length);
    const onaySatir = DKM_ONAY_ROLLERI.map((r, i) => {
      const o = d.onay[r.anahtar] || {};
      const p = [
        new docx.Paragraph({ alignment: MERKEZ, children: [_dkmwRun(o.ad || 'Ad Soyad', { italics: true, color: o.ad ? '000000' : '888888' })] }),
        new docx.Paragraph({ alignment: MERKEZ, children: [_dkmwRun(o.unvan || (o.ad ? '' : 'Unvan'), { italics: true, color: o.unvan ? '000000' : '888888' })] })
      ];
      if (imzaW[r.anahtar]) p.push(new docx.Paragraph({ alignment: MERKEZ, spacing: { before: 60 }, children: [new docx.ImageRun({ data: imzaW[r.anahtar].veri, transformation: { width: imzaW[r.anahtar].gen, height: imzaW[r.anahtar].yuk } })] }));
      if (o.tarih) p.push(new docx.Paragraph({ alignment: MERKEZ, children: [_dkmwRun(gunAyYil(o.tarih), { size: 18 })] }));
      return _dkmwHucre(p, { gen: og[i] });
    });
    c.push(_dkmwTablo([DKM_ONAY_ROLLERI.map((r, i) => _dkmwHucre(a.rolEtiketleri[r.anahtar], { hiza: MERKEZ, gen: og[i] })), onaySatir], og, [0, 1300]));
    c.push(_dkmwBosluk(240));
    const tg = [Math.round(G * 0.18), Math.round(G * 0.2), G - Math.round(G * 0.18) - Math.round(G * 0.2)];
    const tarihce = _dkmcTarihce(d);
    const satirlar = [
      [_dkmwHucre('Doküman Tarihçesi', { kalin: true, hiza: MERKEZ, span: 3 })],
      [_dkmwHucre('Sürüm No', { kalin: true, hiza: MERKEZ, gen: tg[0] }), _dkmwHucre('Tarih', { kalin: true, hiza: MERKEZ, gen: tg[1] }), _dkmwHucre('Açıklama', { kalin: true, hiza: MERKEZ, gen: tg[2] })]
    ];
    tarihce.forEach(r => satirlar.push([_dkmwHucre(r.surumNo, { hiza: MERKEZ, gen: tg[0] }), _dkmwHucre(gunAyYil(r.tarih) || '', { hiza: MERKEZ, gen: tg[1] }), _dkmwHucre(r.aciklama, { gen: tg[2] })]));
    for (let i = tarihce.length; i < 4; i++) satirlar.push(tg.map(x => _dkmwHucre('', { gen: x })));
    c.push(_dkmwTablo(satirlar, tg));
  }

  const belge = new docx.Document({
    creator: 'İSG Platform',
    title: `${d.dokumanNo} ${d.ad}`,
    styles: { default: { document: { run: { font: _DKMW_FONT, size: 22 } } } },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 2300, bottom: 1100, left: 850, right: 850, header: 450, footer: 400 } } },
      headers: { default: ustBilgi },
      footers: { default: altBilgi },
      children: c
    }]
  });
  const blob = await docx.Packer.toBlob(belge);
  saveAs(blob, _dkmcDosyaAdi(d) + '.docx');
}

// ===================== DOKÜMAN ANA LİSTESİ =====================

const DKM_ANA_LISTE_KOLONLARI = [
  { anahtar: 'klasor', baslik: 'Klasör' },
  { anahtar: 'dokumanNo', baslik: 'Doküman No' },
  { anahtar: 'ad', baslik: 'Doküman Adı' },
  { anahtar: 'tur', baslik: 'Tür' },
  { anahtar: 'surumNo', baslik: 'Sürüm No' },
  { anahtar: 'surumTarihi', baslik: 'Sürüm Tarihi' },
  { anahtar: 'durum', baslik: 'Durum' },
  { anahtar: 'sorumluBirim', baslik: 'Sorumlu Birim' },
  { anahtar: 'hazirlayan', baslik: 'Hazırlayan' },
  { anahtar: 'onaylayan', baslik: 'Onaylayan' },
  { anahtar: 'gozdenGecirme', baslik: 'Sonraki Gözden Geçirme' }
];

function dkmAnaListeSatirlari(arsivDahil) {
  const satirlar = dkmDokumanlariGetir({ arsivDahil }).map(d => {
    const t = dkmTurBilgisi(d.tur);
    return {
      klasor: `${t.sira}_${t.ad}`, dokumanNo: d.dokumanNo, ad: d.ad, tur: t.ad, surumNo: d.surumNo,
      surumTarihi: gunAyYil(d.surumTarihi) || '', durum: d.durum, sorumluBirim: d.sorumluBirim,
      hazirlayan: d.onay.hazirlayan.ad, onaylayan: d.onay.onaylayan.ad, gozdenGecirme: gunAyYil(d.gozdenGecirmeTarihi) || ''
    };
  });
  // Uygulamanın kendi ürettiği formlar (Form Ayarları'nda numarası girilmiş olanlar).
  if (typeof formAyarlariGetir === 'function') {
    DKM_UYGULAMA_FORMLARI.forEach(f => {
      const fa = formAyarlariGetir(f.modul);
      if (!fa.dokumanNo) return;
      satirlar.push({ klasor: 'Uygulama Formu', dokumanNo: fa.dokumanNo, ad: f.ad, tur: 'Form (uygulama)', surumNo: fa.surumNo, surumTarihi: fa.surumTarihi, durum: 'Yürürlükte', sorumluBirim: 'İSG Birimi', hazirlayan: '', onaylayan: '', gozdenGecirme: '' });
    });
  }
  return satirlar;
}

function dkmAnaListeExcel() {
  const firma = aktifFirmaGetir();
  excelDisaAktar(dkmAnaListeSatirlari(false), DKM_ANA_LISTE_KOLONLARI, `Doküman Ana Listesi ${firma ? firma.ad : ''}.xlsx`.replace(/[\\/:*?"<>|]+/g, '-'));
}

function dkmAnaListeYazdir() {
  const firma = aktifFirmaGetir();
  raporListesiYazdir('Doküman Ana Listesi (Geçerli Doküman Takip Formu)', `${firma ? firma.ad : ''} — ${gunAyYil(dkmBugun())}`, DKM_ANA_LISTE_KOLONLARI, dkmAnaListeSatirlari(false));
}
