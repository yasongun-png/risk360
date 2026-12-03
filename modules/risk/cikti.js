// Risk Değerlendirmesi çıktıları: PDF Raporu (kapak + Fine-Kinney yöntem
// tabloları + özet + risk listesi), PPTX sunum ve saha kontrol Checklist'i
// (Excel + PDF) — eski isg platformundaki risk-defteri aracının PPTX/Checklist
// özellikleriyle aynı mantık, sade/siyah-beyaz görünüm (uygunsuzluk modülüyle
// tutarlı) + risk düzeyi rozetleri anlamlı olduğu için renkli bırakıldı.

// Raporlar listede seçilen sıralamayı izler (Risk No artan/azalan vb.);
// varsayılan "en son eklenen" seçiliyse raporların eski düzeni korunur:
// risk düzeyine göre yüksekten düşüğe.
function _riskRaporSirala(riskler) {
  const secim = typeof riskSiralamaDegeri === 'function' ? riskSiralamaDegeri() : 'duzey';
  const sirali = riskSiralamaUygula(riskler, secim === 'yeni' ? 'duzey' : secim);
  riskler.splice(0, riskler.length, ...sirali);
}

function _riskCiktiKacir(v) {
  return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

// Kullanıcı isteği: "kısaltmalarını yazalım" / "T.G. gibi" -- dar Düzey
// kolonunda (risk listesi tablosu) tam etiket yerine kısaltma basılır;
// geniş yöntem/ölçek referans tablolarında (kucuk=false) tam etiket kalır.
// Harf çakışmasını önlemek için (ör. "Önemli"/"Önemsiz" ikisi de "Ö" ile
// başlıyor) bazılarında ikinci harf, kelimenin baş harfi yerine ayırt edici
// bir harften seçildi.
const _RISK_DUZEY_KISALTMA = {
  'Önemsiz Risk': 'Ö.S.',
  'Olası Risk': 'O.L.',
  'Önemli Risk': 'Ö.M.',
  'Esaslı Risk': 'E.S.',
  'Tolerans Gösterilemez': 'T.G.',
  'Düşük Risk': 'D.Ş.',
  'Orta Risk': 'O.T.',
  'Yüksek Risk': 'Y.K.',
  'Kritik Risk': 'K.R.'
};

function _riskDuzeyRenk(etiket) {
  const harita = {
    'Önemsiz Risk': { bg: '#dcfce7', fg: '#15803d' },
    'Olası Risk': { bg: '#fef3c7', fg: '#b45309' },
    'Önemli Risk': { bg: '#ffedd5', fg: '#c2410c' },
    'Esaslı Risk': { bg: '#fee2e2', fg: '#b91c1c' },
    'Tolerans Gösterilemez': { bg: '#450a0a', fg: '#fecaca' },
    'Düşük Risk': { bg: '#dcfce7', fg: '#15803d' },
    'Orta Risk': { bg: '#fef3c7', fg: '#b45309' },
    'Yüksek Risk': { bg: '#ffedd5', fg: '#c2410c' },
    'Kritik Risk': { bg: '#450a0a', fg: '#fecaca' }
  };
  return harita[etiket] || { bg: '#e5e7eb', fg: '#111827' };
}

// Kullanıcı raporu: "tolerans gösterilemez hücre dışına çıkıyor" -- Düzey
// kolonu dar (rsk-tablo colgroup'ta ~%8) olduğundan, "Tolerans Gösterilemez"
// gibi uzun etiketler white-space:nowrap ile tek satıra zorlanınca hücre
// sınırının dışına taşıyordu. Artık satır kırılmasına izin veriliyor
// (gerekirse rozet iki satıra bölünüyor, hücreyi taşmıyor). kucuk=true iken
// (risk listesi tablosu) kullanıcı isteğiyle ("kısaltmalarını yazalım" /
// "T.G. gibi") tam etiket yerine kısaltma basılır -- bkz.
// _RISK_DUZEY_KISALTMA ve _riskDuzeyKisaltmaAciklamaHtml (açıklama metni).
function _riskDuzeyRozetHtml(etiket, kucuk) {
  const renk = _riskDuzeyRenk(etiket);
  const gosterilecekMetin = kucuk ? (_RISK_DUZEY_KISALTMA[etiket] || etiket) : etiket;
  return `<span style="display:inline-block; padding:${kucuk ? '1px 6px' : '2px 8px'}; border-radius:8px; font-size:${kucuk ? '7pt' : '8pt'}; font-weight:700; white-space:normal; line-height:1.25; word-break:break-word; background:${renk.bg}; color:${renk.fg};">${_riskCiktiKacir(gosterilecekMetin)}</span>`;
}

function _riskDuzeyKisaltmaAciklamaHtml() {
  const parcalar = Object.keys(_RISK_DUZEY_KISALTMA).map(etiket => `${_RISK_DUZEY_KISALTMA[etiket]} = ${_riskCiktiKacir(etiket)}`);
  return `<div class="rsk-kisaltma-aciklama">Düzey kısaltmaları: ${parcalar.join(' &nbsp;•&nbsp; ')}</div>`;
}

// RISK_DUZEYLERI (model.js) minExclusive'e göre azalan sırada tanımlı; ardışık
// elemanlar arasındaki farktan "N < RP ≤ M" aralık metnini türetir.
function _riskDuzeyAraligiSatirlariHtml() {
  return RISK_DUZEYLERI.map((d, i) => {
    const ustSinir = i === 0 ? null : RISK_DUZEYLERI[i - 1].minExclusive;
    const aralik = d.minExclusive === -Infinity
      ? `RP ≤ ${ustSinir}`
      : (ustSinir === null ? `RP &gt; ${d.minExclusive}` : `${d.minExclusive} &lt; RP ≤ ${ustSinir}`);
    return `<tr><td>${aralik}</td><td>${_riskDuzeyRozetHtml(d.etiket)}</td><td>${_riskCiktiKacir(d.aksiyon)}</td></tr>`;
  }).join('');
}

function _riskOlcekTablosuHtml(baslik, secenekler) {
  return `
    <table class="rsk-yontem-tablo">
      <thead><tr><th colspan="2">${_riskCiktiKacir(baslik)}</th></tr></thead>
      <tbody>
        ${secenekler.map(s => `<tr><td style="width:16mm; text-align:center; font-weight:700;">${s.deger}</td><td>${_riskCiktiKacir(s.etiket.replace(/^[-\d.]+\s*-\s*/, ''))}</td></tr>`).join('')}
      </tbody>
    </table>
  `;
}

// RISK_DUZEYLERI ile aynı mantık, MATRIS_DUZEYLERI (model.js) için — o da
// minExclusive'e göre azalan sırada tanımlı.
function _hiraDuzeyAraligiSatirlariHtml() {
  return MATRIS_DUZEYLERI.map((d, i) => {
    const ustSinir = i === 0 ? null : MATRIS_DUZEYLERI[i - 1].minExclusive;
    const aralik = d.minExclusive === -Infinity
      ? `RP ≤ ${ustSinir}`
      : (ustSinir === null ? `RP &gt; ${d.minExclusive}` : `${d.minExclusive} &lt; RP ≤ ${ustSinir}`);
    return `<tr><td>${aralik}</td><td>${_riskDuzeyRozetHtml(d.etiket)}</td><td>${_riskCiktiKacir(d.aksiyon)}</td></tr>`;
  }).join('');
}

// Rapor kapsamındaki kayıtlarda fiilen kullanılan yöntem(ler)e göre ilgili
// metodoloji açıklamasını (ya da ikisini birden, karışık rapor ise) gösterir.
function _riskYontemBolumuHtml(riskler) {
  const fineKinneyVarMi = !riskler || riskler.length === 0 || riskler.some(r => r.yontem !== '5x5');
  const matrisVarMi = (riskler || []).some(r => r.yontem === '5x5');

  const fineKinneyHtml = fineKinneyVarMi ? `
    <div class="rsk-bolum">
      <h2>Değerlendirme Yöntemi (Fine-Kinney)</h2>
      <p style="font-size:9pt; color:#374151; margin:0 0 4mm;">
        Risk Puanı (RP) = Olasılık (O) × Frekans (F) × Şiddet (Ş) formülüyle hesaplanır.
        Önlem sonrası (RP2) aynı yöntemle, önlemler uygulandıktan sonraki O/F/Ş değerleriyle yeniden hesaplanır.
      </p>
      <div style="display:flex; gap:4mm;">
        ${_riskOlcekTablosuHtml('Olasılık (O)', OLASILIK_SECENEKLERI)}
        ${_riskOlcekTablosuHtml('Frekans (F)', FREKANS_SECENEKLERI)}
        ${_riskOlcekTablosuHtml('Şiddet (Ş)', SIDDET_SECENEKLERI)}
      </div>
      <table class="rsk-yontem-tablo" style="width:100%; margin-top:4mm;">
        <thead><tr><th>Risk Puanı (RP) Aralığı</th><th>Risk Düzeyi</th><th>Gerekli Aksiyon</th></tr></thead>
        <tbody>${_riskDuzeyAraligiSatirlariHtml()}</tbody>
      </table>
    </div>
  ` : '';

  const hiraHtml = matrisVarMi ? `
    <div class="rsk-bolum">
      <h2>Değerlendirme Yöntemi (5x5 Matris)</h2>
      <p style="font-size:9pt; color:#374151; margin:0 0 4mm;">
        Risk Puanı (RP) = Olasılık (O) × Şiddet (Ş) formülüyle hesaplanır (5x5 skala, frekans boyutu yoktur).
        Önlem sonrası (RP2) aynı yöntemle, önlemler uygulandıktan sonraki O/Ş değerleriyle yeniden hesaplanır.
      </p>
      <div style="display:flex; gap:4mm;">
        ${_riskOlcekTablosuHtml('Olasılık (O)', MATRIS_OLASILIK_SECENEKLERI)}
        ${_riskOlcekTablosuHtml('Şiddet (Ş)', MATRIS_SIDDET_SECENEKLERI)}
      </div>
      <table class="rsk-yontem-tablo" style="width:100%; margin-top:4mm;">
        <thead><tr><th>Risk Puanı (RP) Aralığı</th><th>Risk Düzeyi</th><th>Gerekli Aksiyon</th></tr></thead>
        <tbody>${_hiraDuzeyAraligiSatirlariHtml()}</tbody>
      </table>
    </div>
  ` : '';

  return fineKinneyHtml + hiraHtml;
}

// Raporların imza bölümü: risk değerlendirme ekibi ([{gorev, adSoyad,
// belgeNo}]). Eski çağrılar için tek bir hazırlayan adı (metin) da kabul
// edilir; hiçbir şey verilmezse yönetmelikteki görevlerle boş satırlar basılır.
function _riskEkipListesi(ekip) {
  if (Array.isArray(ekip) && ekip.length) return ekip;
  if (typeof ekip === 'string' && ekip.trim()) return [{ gorev: 'Hazırlayan', adSoyad: ekip.trim(), unvan: '', belgeNo: '' }];
  const gorevler = typeof RISK_EKIBI_GOREVLERI !== 'undefined' ? RISK_EKIBI_GOREVLERI : ['İşveren / İşveren Vekili', 'İş Güvenliği Uzmanı', 'İşyeri Hekimi', 'Çalışan Temsilcisi', 'Destek Elemanı', 'Bilgi Sahibi Çalışan'];
  return gorevler.map(gorev => ({ gorev, adSoyad: '', unvan: '', belgeNo: '' }));
}

// Risk Değerlendirmesi Yönetmeliği md. 11(1)(b): isim, unvan ve İGU/hekim belge
// bilgisi ayrı sütunlarda. Excel ve Word imza tablosu bu başlık/oranları kullanır.
const _RISK_EKIP_TABLO_BASLIKLARI = [['Görevi', 22], ['Adı Soyadı', 24], ['Unvanı', 16], ['Belge No', 14], ['İmza', 24]];
function _riskEkipSatirDegerleri(u) { return [u.gorev || '', u.adSoyad || '', u.unvan || '', u.belgeNo || '', '']; }

// Rapor künyesi (md. 11(1)(a)(c)): rapor penceresinde girilir (bkz. ui.js
// _riskKunyeFormdanOku). Pencere kullanılmadıysa firma adı ve bugün.
function _riskRaporKunyesiGetir() {
  const firma = (typeof aktifFirmaGetir === 'function' ? aktifFirmaGetir() : null) || {};
  const k = (typeof _riskRaporKunyesi !== 'undefined' && _riskRaporKunyesi) || {};
  return {
    unvan: k.unvan || firma.ad || '',
    adres: k.adres || '',
    isveren: k.isveren || '',
    tarih: k.tarih || _bugun(),
    gecerlilik: k.gecerlilik || '',
    tehlikeSinifi: firma.tehlikeSinifi || ''
  };
}

// Künye satırları [etiket, değer] — Excel ve Word aynı sırayı kullanır.
function _riskRaporKunyeSatirlari(riskler) {
  const k = _riskRaporKunyesiGetir();
  const yontemler = Array.from(new Set(riskler.map(r => r.yontem === '5x5' ? '5x5 Matris' : 'Fine-Kinney')));
  return [
    ['İşyerinin Unvanı', k.unvan || '-'],
    ['Adresi', k.adres || '-'],
    ['İşverenin / İşveren Vekilinin Adı', k.isveren || '-'],
    ['Tehlike Sınıfı', k.tehlikeSinifi || '-'],
    ['Gerçekleştirildiği Tarih', k.tarih ? gunAyYil(k.tarih) : '-'],
    ['Geçerlilik Tarihi', k.gecerlilik ? gunAyYil(k.gecerlilik) : '-'],
    ['Kullanılan Yöntem', yontemler.join(', ')]
  ];
}

// md. 11(1)(g): risklerin önem ve öncelik sırası — rapor listede seçilen
// sıralamayı izlese de her riskin düzeye göre öncelik numarası verilir.
function _riskOncelikSirasi(riskler) {
  const harita = new Map();
  riskSiralamaUygula(riskler, 'duzey').forEach((r, i) => harita.set(r, i + 1));
  return harita;
}

function _riskFotoHucre(url) {
  return url ? `<img class="rsk-foto-thumb" src="${url}">` : '<div class="rsk-foto-bos"></div>';
}

// Kullanıcı raporu (2026-10-22): "word'de risk puanları olasılık şiddet vb
// yok" -- rapor tablosu artık O/F/Ş, önlemler ve önlem sonrası O₂/F₂/Ş₂ ile
// RP2 düzeyini de gösteriyor. PDF ve Word aynı sütun listesini kullanır.
// Bölüm sütunu tek konu filtrelenmemişse ya da riskler konudan farklı bir
// bölüme (altBolum) yazılmışsa, fotoğraf sütunları
// yalnızca raporda en az bir fotoğraf varsa eklenir (gereksiz yer kaplamasın).
function _riskRaporOnlemMetni(r) {
  return [r.onlem, r.planlanan ? 'Planlanan: ' + r.planlanan : ''].filter(Boolean).join('\n');
}

// Kullanıcı isteği (2026-11-16): PDF raporu kaldırıldı, "word ile exceli
// uyumlu hale getir" — Word ve Excel birebir aynı sütunları kullanır;
// fotoğraf sütunları (Word'de yalnızca "Var/-" yazıyordu, Excel'de yoktu)
// ikisinden de çıkarıldı. Fotoğraflar PPTX sunumunda yer alır.
// fotografli: yalnızca "Excel (Fotoğraflı)" raporu true verir (Öncesi/Sonrası
// sütunları eklenir); Word ve normal Excel raporu değişmez.
function _riskRaporKolonlari(riskler, bolumFiltreli, fotografli) {
  const fotoVar = !!fotografli;
  const deger = v => (v === null || v === undefined || v === '') ? '-' : String(v);
  const f = (r, alan) => r.yontem === '5x5' ? '-' : deger(r[alan]);
  const oncelik = _riskOncelikSirasi(riskler);
  // md. 11(1)(ç): birden çok konu (bölüm) birlikte raporlanıyorsa her riskin konusu yazılır.
  const cokKonulu = !bolumFiltreli || new Set(riskler.map(r => r.bolum)).size > 1;
  const kolonlar = [
    { baslik: 'Öncelik', g: 3.4, ortala: true, metin: r => String(oncelik.get(r) || '-') },
    { baslik: 'No', g: 4.5, metin: r => r.riskNo },
    cokKonulu && { baslik: 'Tesis/Konu', g: 6.5, metin: r => deger(r.bolum) },
    (!bolumFiltreli || riskler.some(r => r.altBolum && r.altBolum !== r.bolum)) && { baslik: 'Lokasyon', g: 6.5, metin: riskBolumGoruntu },
    { baslik: 'Faaliyet / Yer', g: 8, metin: r => [r.faaliyet, r.yer].filter(Boolean).join(' / ') },
    { baslik: 'Tehlike', g: 11, metin: r => r.tehlike },
    { baslik: 'Risk', g: 9, metin: r => r.risk },
    { baslik: 'O', g: 2.6, ortala: true, metin: r => deger(r.O) },
    { baslik: 'F', g: 2.6, ortala: true, metin: r => f(r, 'F') },
    { baslik: 'Ş', g: 2.6, ortala: true, metin: r => deger(r.S) },
    { baslik: 'RP1', g: 3.4, ortala: true, kalin: true, metin: r => deger(r.RP1) },
    { baslik: 'Düzey', g: 3.6, duzey: r => r.duzey1 },
    fotoVar && { baslik: 'Öncesi', g: 5, foto: r => r.fotoOncesi },
    { baslik: 'Önlemler', g: 17, metin: _riskRaporOnlemMetni },
    { baslik: 'O₂', g: 2.6, ortala: true, metin: r => deger(r.On) },
    { baslik: 'F₂', g: 2.6, ortala: true, metin: r => f(r, 'Fn') },
    { baslik: 'Ş₂', g: 2.6, ortala: true, metin: r => deger(r.Sn) },
    { baslik: 'RP2', g: 3.4, ortala: true, kalin: true, metin: r => deger(r.RP2) },
    { baslik: 'Düzey₂', g: 3.6, duzey: r => r.duzey2 },
    { baslik: 'Azalma', g: 3.6, ortala: true, metin: r => deger(r.azalma) },
    fotoVar && { baslik: 'Sonrası', g: 5, foto: r => r.fotoSonrasi },
    { baslik: 'Sorumlu', g: 5, metin: r => deger(r.sorumlu) },
    { baslik: 'Termin', g: 4.5, metin: r => deger(gunAyYil(r.termin)) },
    // md. 11(1)(ğ): tedbirin gerçekleştirilme tarihi.
    { baslik: 'Gerçekleşme', g: 4.5, metin: r => deger(r.gerceklesmeTarihi ? gunAyYil(r.gerceklesmeTarihi) : '') },
    { baslik: 'Durum', g: 4.5, metin: r => deger(r.durumGoruntu) }
  ].filter(Boolean);
  const toplam = kolonlar.reduce((t, k) => t + k.g, 0);
  kolonlar.forEach(k => { k.yuzde = Math.round(k.g / toplam * 1000) / 10; });
  return kolonlar;
}

function _riskSatirHtml(r, kolonlar) {
  return '<tr>' + kolonlar.map(k => {
    if (k.duzey) return `<td>${k.duzey(r) ? _riskDuzeyRozetHtml(k.duzey(r), true) : '-'}</td>`;
    if (k.foto) return `<td>${_riskFotoHucre(k.foto(r))}</td>`;
    const stil = [k.ortala ? 'text-align:center;' : '', k.kalin ? 'font-weight:700;' : ''].join('');
    return `<td${stil ? ` style="${stil}"` : ''}>${_riskCiktiKacir(k.metin(r)).replace(/\n/g, '<br>')}</td>`;
  }).join('') + '</tr>';
}

function _riskTabloHtml(parca, kolonlar) {
  return `
    <table class="rsk-tablo">
      <colgroup>${kolonlar.map(k => `<col style="width:${k.yuzde}%">`).join('')}</colgroup>
      <thead><tr>${kolonlar.map(k => `<th>${_riskCiktiKacir(k.baslik)}</th>`).join('')}</tr></thead>
      <tbody>${parca.map(r => _riskSatirHtml(r, kolonlar)).join('')}</tbody>
    </table>
  `;
}

// Her grup kendi içinde stillenebilsin diye kapsam bir sınıf (html2pdf her
// grubu ayrı kopyalayıp çizdiğinden üst #id kapsamı kopyada kaybolur).
const _RSK_PDF_STIL = `
  .rskPdfKok{ font-family: Arial, Helvetica, sans-serif; color:#111827; background:#fff; width:100%; }
  .rskPdfKok *{ box-sizing:border-box; }

  .rskPdfKok .fa-kutu{ border-collapse:collapse; font-size:7pt; width:42mm; table-layout:fixed; }
  .rskPdfKok .fa-kutu td{ padding:1.5px 4px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .rskPdfKok .fa-kutu td:first-child{ font-weight:700; background:#f1f5f9; width:48%; }

  .rskPdfKok .rsk-kapak{ position:relative; height:185mm; max-height:185mm; display:flex; align-items:center; justify-content:center; overflow:hidden; }
  .rskPdfKok .rsk-kapak-fa{ position:absolute; top:10mm; right:10mm; }
  .rskPdfKok .rsk-kapak-kutu{ width:78%; border:3px solid #111827; padding:14mm; text-align:center; }
  .rskPdfKok .rsk-kapak-kutu .rsk-firma{ font-size:12pt; font-weight:700; margin-bottom:6mm; color:#374151; }
  .rskPdfKok .rsk-kapak-kutu h1{ margin:0 0 8mm; font-size:19pt; color:#111827; }
  .rskPdfKok .rsk-kapak-kutu .rsk-tarih{ font-size:9pt; color:#374151; margin-top:8mm; }

  .rskPdfKok .rsk-liste-ustbilgi{ display:flex; justify-content:space-between; align-items:flex-end; margin-bottom:5mm; border-bottom:2px solid #111827; padding-bottom:3mm; }
  .rskPdfKok .rsk-liste-ustbilgi h1{ margin:0; font-size:14pt; color:#111827; }
  .rskPdfKok .rsk-liste-istatistik{ display:flex; gap:6mm; }
  .rskPdfKok .rsk-liste-istatistik div{ font-size:9pt; text-align:center; }
  .rskPdfKok .rsk-liste-istatistik b{ display:block; font-size:14pt; color:#111827; }

  .rskPdfKok .rsk-bolum{ margin-bottom:6mm; page-break-inside:avoid; }
  .rskPdfKok .rsk-bolum h2{ margin:0 0 3mm; font-size:13pt; color:#111827; border-bottom:2px solid #111827; padding-bottom:2mm; }

  .rskPdfKok .rsk-yontem-tablo{ border-collapse:collapse; flex:1; font-size:7.5pt; }
  .rskPdfKok .rsk-yontem-tablo th{ background:#e5e7eb; color:#111827; padding:3px 5px; border:1px solid #94a3b8; }
  .rskPdfKok .rsk-yontem-tablo td{ padding:2.5px 5px; border:1px solid #cbd5e1; }
  .rskPdfKok .rsk-kisaltma-aciklama{ font-size:7pt; color:#4b5563; margin:2mm 0 3mm; line-height:1.5; }

  .rskPdfKok table.rsk-tablo{ width:100%; border-collapse:collapse; table-layout:fixed; }
  .rskPdfKok table.rsk-tablo th{ background:#e5e7eb; color:#111827; font-size:6.6pt; padding:3px 2px; border:1px solid #94a3b8; text-transform:uppercase; }
  .rskPdfKok table.rsk-tablo td{ font-size:6.8pt; padding:2px 3px; border:1px solid #cbd5e1; vertical-align:middle; overflow-wrap:anywhere; line-height:1.3; }
  .rskPdfKok table.rsk-tablo tr{ page-break-inside:avoid; }

  .rskPdfKok .rsk-foto-thumb{ width:100%; height:18mm; object-fit:cover; border:1px solid #cbd5e1; display:block; background:#fff; }
  .rskPdfKok .rsk-foto-bos{ width:100%; height:18mm; border:1px solid #cbd5e1; background:#f3f4f6; }

  .rskPdfKok .rsk-imza{ margin-top:6mm; border-top:1px solid #94a3b8; padding-top:4mm; display:flex; justify-content:space-between; flex-wrap:wrap; gap:4mm; font-size:9.5pt; page-break-inside:avoid; }
`;

// Kullanıcı raporu (2026-10-22): "pdf boş geliyor" -- 520 riskli Bagfaş
// analizi tek bir HTML olarak html2pdf'e verildiğinde html2canvas tek bir dev
// tuval çizmeye çalışıyor, tarayıcının tuval boyutu sınırını aşınca tuval boş
// dönüyor ve PDF boş sayfalardan oluşuyordu. Rapor artık gruplara bölünüyor
// (kapak, yöntem + ilk tablo parçası, sonraki her tablo parçası) ve her grup
// ayrı çizilip aynı PDF'e yeni sayfa olarak ekleniyor; böylece rapor boyutu
// ne olursa olsun tek bir tuval birkaç sayfayı geçmiyor. Her parçanın kendi
// başlık satırı olduğundan sütun başlıkları her sayfada yeniden görünür.
const _RSK_PDF_SATIR_PARCA = 8;

async function riskRaporuPdfOlustur(hazirlayanAdi) {
  const filtreler = riskListeFiltreleri();
  const risklerHam = riskleriGetir(document.getElementById('aramaKutusu').value, filtreler);
  if (!risklerHam.length) {
    alert('Seçili filtreler için PDF oluşturulacak risk kaydı yok.');
    return;
  }
  // fotoOncesi/fotoSonrasi ayrı Firestore belgelerine referans (fotoref:...)
  // olabilir; PDF'e gömmeden önce gerçek görsel verisine çözülür.
  const riskler = await Promise.all(risklerHam.map(async r => Object.assign({}, r, {
    fotoOncesi: await fotoBuyukCoz(r.fotoOncesi),
    fotoSonrasi: await fotoBuyukCoz(r.fotoSonrasi)
  })));
  // Farklı yöntemlerin (Fine-Kinney/5x5 Matris) ham RP değerleri kıyaslanamaz olduğundan
  // önce ortak ciddiyet sırasına, eşitlikte kendi ölçeği içindeki göreli puana göre sıralanır.
  _riskRaporSirala(riskler);

  const firma = aktifFirmaGetir();
  const bugun = gunAyYil(_bugun());
  const ozet = riskOzetiHesapla();
  const kolonlar = _riskRaporKolonlari(riskler, !!filtreler.bolum);

  const parcalar = [];
  for (let i = 0; i < riskler.length; i += _RSK_PDF_SATIR_PARCA) parcalar.push(riskler.slice(i, i + _RSK_PDF_SATIR_PARCA));

  const ekip = _riskEkipListesi(hazirlayanAdi);
  const imzaHtml = `
    <div class="rsk-imza" style="display:block;">
      <div style="font-size:11pt; font-weight:700; margin-bottom:2mm;">RİSK DEĞERLENDİRME EKİBİ</div>
      <table class="rsk-tablo" style="width:100%;">
        <colgroup><col style="width:24%"><col style="width:30%"><col style="width:18%"><col style="width:28%"></colgroup>
        <thead><tr><th>Görevi</th><th>Adı Soyadı</th><th>Belge No / Unvan</th><th>İmza</th></tr></thead>
        <tbody>${ekip.map(u => `<tr style="height:11mm;"><td>${_riskCiktiKacir(u.gorev)}</td><td>${_riskCiktiKacir(u.adSoyad)}</td><td>${_riskCiktiKacir(u.belgeNo)}</td><td></td></tr>`).join('')}</tbody>
      </table>
      <div style="margin-top:2mm; font-size:9pt;"><b>Tarih:</b> ${bugun}</div>
    </div>`;

  const gruplar = [
    `<div class="rsk-kapak">
       <div class="rsk-kapak-fa">${formAyarlariKutusuHtml('risk', null, false, null, true)}</div>
       <div class="rsk-kapak-kutu">
         <div class="rsk-firma">${_riskCiktiKacir(firma ? firma.ad : '')}</div>
         <h1>RİSK DEĞERLENDİRME RAPORU${filtreler.bolum ? '<br><span style="font-size:12pt;">' + _riskCiktiKacir(filtreler.bolum) + '</span>' : ''}</h1>
         <div class="rsk-tarih">Rapor Tarihi: ${bugun}</div>
       </div>
     </div>`,
    _riskYontemBolumuHtml(riskler)
  ];
  parcalar.forEach((parca, i) => {
    const ustbilgi = i === 0 ? `
      <div class="rsk-liste-ustbilgi">
        <h1>RİSK LİSTESİ</h1>
        <div class="rsk-liste-istatistik">
          <div><b>${ozet.toplam}</b>Toplam</div>
          <div><b>${ozet.acik}</b>Açık</div>
          <div><b>${ozet.gecikmis}</b>Gecikmiş</div>
          <div><b>${ozet.onemliVeUstu}</b>Önemli+</div>
        </div>
      </div>
      ${_riskDuzeyKisaltmaAciklamaHtml()}` : '';
    gruplar.push(ustbilgi + _riskTabloHtml(parca, kolonlar) + (i === parcalar.length - 1 ? imzaHtml : ''));
  });

  const mount = document.getElementById('yazdirmaAlani');
  mount.innerHTML = gruplar.map(g => `<div class="rskPdfKok"><style>${_RSK_PDF_STIL}</style>${g}</div>`).join('');
  mount.style.display = 'block';
  const grupElemanlari = Array.from(mount.children);

  const dugme = document.getElementById('pdfRaporBtn');
  const eskiMetin = dugme ? dugme.textContent : '';
  const ilerleme = n => { if (dugme) dugme.textContent = `PDF hazırlanıyor... ${n}/${grupElemanlari.length}`; };
  if (dugme) dugme.disabled = true;

  try {
    let worker = html2pdf()
      .set({
        margin: [7, 7, 10, 7],
        filename: `Risk_Degerlendirme_Raporu_${bugun.replace(/\./g, '-')}.pdf`,
        image: { type: 'jpeg', quality: 0.92 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff', scrollX: 0, scrollY: 0 },
        jsPDF: { orientation: 'landscape', unit: 'mm', format: 'a4', compress: true },
        pagebreak: { mode: ['css', 'legacy'], avoid: ['tr'] }
      })
      .from(grupElemanlari[0])
      .toPdf()
      .then(() => ilerleme(1));
    grupElemanlari.slice(1).forEach((el, i) => {
      worker = worker
        .get('pdf').then(pdf => { pdf.addPage(); })
        .from(el).toContainer().toCanvas().toPdf()
        .then(() => ilerleme(i + 2));
    });

    const pdf = await worker.get('pdf');
    const toplamSayfa = pdf.internal.getNumberOfPages();
    const genislik = pdf.internal.pageSize.getWidth();
    const yukseklik = pdf.internal.pageSize.getHeight();
    for (let i = 1; i <= toplamSayfa; i++) {
      pdf.setPage(i);
      pdf.setFontSize(8);
      pdf.setTextColor(100);
      pdf.text(`Sayfa ${i} / ${toplamSayfa}`, genislik / 2, yukseklik - 5, { align: 'center' });
    }
    await worker.save();
  } catch (hata) {
    console.error(hata);
    alert('PDF oluşturulamadı: ' + (hata && hata.message ? hata.message : hata));
  } finally {
    mount.innerHTML = '';
    mount.style.display = 'none';
    if (dugme) { dugme.disabled = false; dugme.textContent = eskiMetin; }
  }
}

// ==================== WORD RAPORU ====================
// Kullanıcı isteği: "risk değerlendirmesi PDF raporu var, bunu ayrıca Word
// olarak da istiyorum" — PDF ile aynı içerik/bölüm sırası (kapak, yöntem
// tabloları, özet, risk listesi, imza), Kurul modülündeki _word* yardımcı
// desenine benzer şekilde yerel olarak tanımlandı (modüller arası script
// paylaşımı yok). Görsel sadeleştirme: öncesi/sonrası fotoğrafları PDF'teki
// gibi küçük resim olarak DEĞİL, "Var/-" olarak gösterilir (çok satırlı geniş
// tabloya onlarca görsel gömmek performans/karmaşıklık açısından orantısız);
// tam görsel karşılaştırma için PDF/PPTX çıktıları kullanılmaya devam eder.
// Kullanıcı isteği (2026-11-16): "raporlarda sol tarafta logo istiyorum".
// Logo koda gömülmez; Firma Yönetimi'nde aktif firmaya yüklenen logo
// (firmaLogoGetir) kullanılır. Kırpmadan maksGen×maksYuk piksel kutuya
// sığdırılır, PNG olarak döner (Word için veri, Excel için base64).
// Logo yoksa / çözülemezse null — rapor logosuz üretilir.
async function _riskLogoHazirla(maksGen, maksYuk) {
  const firma = aktifFirmaGetir();
  let url = firma && typeof firmaLogoGetir === 'function' ? firmaLogoGetir(firma.id) : '';
  if (!url) return null;
  try {
    if (typeof fotoBuyukCoz === 'function') url = (await fotoBuyukCoz(url)) || url;
    const blob = await (await fetch(url)).blob();
    const img = await new Promise((coz, red) => { const i = new Image(); i.onload = () => coz(i); i.onerror = red; i.src = URL.createObjectURL(blob); });
    const oran = Math.min(maksGen / img.naturalWidth, maksYuk / img.naturalHeight, 1);
    const gen = Math.max(1, Math.round(img.naturalWidth * oran));
    const yuk = Math.max(1, Math.round(img.naturalHeight * oran));
    const canvas = document.createElement('canvas');
    canvas.width = gen * 2; canvas.height = yuk * 2;
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/png');
    const base64 = dataUrl.split(',')[1];
    const ikili = atob(base64);
    const veri = new Uint8Array(ikili.length);
    for (let i = 0; i < ikili.length; i++) veri[i] = ikili.charCodeAt(i);
    return { veri, base64, gen, yuk };
  } catch (e) {
    console.error('Logo rapora eklenemedi:', e);
    return null;
  }
}

const _RSK_WORD_METIN_BOYUT = 16;
const _RSK_WORD_BASLIK_BOYUT = 20;

function _riskWordDuzeyRengi(etiket) {
  const harita = {
    'Önemsiz Risk': 'DCFCE7', 'Olası Risk': 'FEF3C7', 'Önemli Risk': 'FFEDD5', 'Esaslı Risk': 'FEE2E2', 'Tolerans Gösterilemez': '450A0A',
    'Düşük Risk': 'DCFCE7', 'Orta Risk': 'FEF3C7', 'Yüksek Risk': 'FFEDD5', 'Kritik Risk': '450A0A'
  };
  return harita[etiket] || 'E5E7EB';
}

function _riskWordHucre(children, opts = {}) {
  return new docx.TableCell({
    children: Array.isArray(children) ? children : [children],
    margins: { top: 40, bottom: 40, left: 80, right: 80 },
    ...opts
  });
}
function _riskWordMetinHucre(metin, opts = {}) {
  return _riskWordHucre(new docx.Paragraph({ children: [new docx.TextRun({ text: String(metin ?? '') || '-', size: _RSK_WORD_METIN_BOYUT })] }), opts);
}
function _riskWordBaslikHucre(metin, opts = {}) {
  return _riskWordHucre(new docx.Paragraph({ children: [new docx.TextRun({ text: metin, bold: true, size: _RSK_WORD_METIN_BOYUT, color: 'FFFFFF' })] }), { shading: { fill: '1D4ED8', color: 'auto', type: docx.ShadingType.CLEAR }, ...opts });
}

function _riskWordOlcekTablosu(baslik, secenekler) {
  return new docx.Table({
    width: { size: 100, type: docx.WidthType.PERCENTAGE },
    rows: [
      new docx.TableRow({ children: [_riskWordBaslikHucre(baslik, { columnSpan: 2 })] }),
      ...secenekler.map(s => new docx.TableRow({ children: [
        _riskWordMetinHucre(s.deger, { width: { size: 20, type: docx.WidthType.PERCENTAGE } }),
        _riskWordMetinHucre(s.etiket.replace(/^[-\d.]+\s*-\s*/, ''), { width: { size: 80, type: docx.WidthType.PERCENTAGE } })
      ]}))
    ]
  });
}

function _riskWordDuzeyAraligiTablosu(duzeyler) {
  return new docx.Table({
    width: { size: 100, type: docx.WidthType.PERCENTAGE },
    rows: [
      new docx.TableRow({ children: ['Risk Puanı (RP) Aralığı', 'Risk Düzeyi', 'Gerekli Aksiyon'].map(h => _riskWordBaslikHucre(h)) }),
      ...duzeyler.map((d, i) => {
        const ustSinir = i === 0 ? null : duzeyler[i - 1].minExclusive;
        const aralik = d.minExclusive === -Infinity ? `RP ≤ ${ustSinir}` : (ustSinir === null ? `RP > ${d.minExclusive}` : `${d.minExclusive} < RP ≤ ${ustSinir}`);
        return new docx.TableRow({ children: [
          _riskWordMetinHucre(aralik),
          _riskWordHucre(new docx.Paragraph({ children: [new docx.TextRun({ text: d.etiket, bold: true, size: _RSK_WORD_METIN_BOYUT })] }), { shading: { fill: _riskWordDuzeyRengi(d.etiket), color: 'auto', type: docx.ShadingType.CLEAR } }),
          _riskWordMetinHucre(d.aksiyon)
        ]});
      })
    ]
  });
}

function _riskWordYontemBolumu(riskler) {
  const fineKinneyVarMi = !riskler || riskler.length === 0 || riskler.some(r => r.yontem !== '5x5');
  const matrisVarMi = (riskler || []).some(r => r.yontem === '5x5');
  const cocuklar = [];

  if (fineKinneyVarMi) {
    cocuklar.push(new docx.Paragraph({ text: 'Değerlendirme Yöntemi (Fine-Kinney)', heading: docx.HeadingLevel.HEADING_2 }));
    cocuklar.push(new docx.Paragraph({ children: [new docx.TextRun({ text: 'Risk Puanı (RP) = Olasılık (O) × Frekans (F) × Şiddet (Ş) formülüyle hesaplanır. Önlem sonrası (RP2) aynı yöntemle, önlemler uygulandıktan sonraki O/F/Ş değerleriyle yeniden hesaplanır.', size: _RSK_WORD_METIN_BOYUT })], spacing: { after: 150 } }));
    cocuklar.push(new docx.Table({
      width: { size: 100, type: docx.WidthType.PERCENTAGE },
      rows: [new docx.TableRow({ children: [
        _riskWordHucre(_riskWordOlcekTablosu('Olasılık (O)', OLASILIK_SECENEKLERI), { width: { size: 34, type: docx.WidthType.PERCENTAGE } }),
        _riskWordHucre(_riskWordOlcekTablosu('Frekans (F)', FREKANS_SECENEKLERI), { width: { size: 33, type: docx.WidthType.PERCENTAGE } }),
        _riskWordHucre(_riskWordOlcekTablosu('Şiddet (Ş)', SIDDET_SECENEKLERI), { width: { size: 33, type: docx.WidthType.PERCENTAGE } })
      ]})],
      borders: { top: { style: docx.BorderStyle.NONE, size: 0 }, bottom: { style: docx.BorderStyle.NONE, size: 0 }, left: { style: docx.BorderStyle.NONE, size: 0 }, right: { style: docx.BorderStyle.NONE, size: 0 }, insideHorizontal: { style: docx.BorderStyle.NONE, size: 0 }, insideVertical: { style: docx.BorderStyle.NONE, size: 0 } }
    }));
    cocuklar.push(new docx.Paragraph({ text: '', spacing: { after: 100 } }));
    cocuklar.push(_riskWordDuzeyAraligiTablosu(RISK_DUZEYLERI));
    cocuklar.push(new docx.Paragraph({ text: '', spacing: { after: 300 } }));
  }

  if (matrisVarMi) {
    cocuklar.push(new docx.Paragraph({ text: 'Değerlendirme Yöntemi (5x5 Matris)', heading: docx.HeadingLevel.HEADING_2 }));
    cocuklar.push(new docx.Paragraph({ children: [new docx.TextRun({ text: 'Risk Puanı (RP) = Olasılık (O) × Şiddet (Ş) formülüyle hesaplanır (5x5 skala, frekans boyutu yoktur). Önlem sonrası (RP2) aynı yöntemle, önlemler uygulandıktan sonraki O/Ş değerleriyle yeniden hesaplanır.', size: _RSK_WORD_METIN_BOYUT })], spacing: { after: 150 } }));
    cocuklar.push(new docx.Table({
      width: { size: 100, type: docx.WidthType.PERCENTAGE },
      rows: [new docx.TableRow({ children: [
        _riskWordHucre(_riskWordOlcekTablosu('Olasılık (O)', MATRIS_OLASILIK_SECENEKLERI), { width: { size: 50, type: docx.WidthType.PERCENTAGE } }),
        _riskWordHucre(_riskWordOlcekTablosu('Şiddet (Ş)', MATRIS_SIDDET_SECENEKLERI), { width: { size: 50, type: docx.WidthType.PERCENTAGE } })
      ]})],
      borders: { top: { style: docx.BorderStyle.NONE, size: 0 }, bottom: { style: docx.BorderStyle.NONE, size: 0 }, left: { style: docx.BorderStyle.NONE, size: 0 }, right: { style: docx.BorderStyle.NONE, size: 0 }, insideHorizontal: { style: docx.BorderStyle.NONE, size: 0 }, insideVertical: { style: docx.BorderStyle.NONE, size: 0 } }
    }));
    cocuklar.push(new docx.Paragraph({ text: '', spacing: { after: 100 } }));
    cocuklar.push(_riskWordDuzeyAraligiTablosu(MATRIS_DUZEYLERI));
    cocuklar.push(new docx.Paragraph({ text: '', spacing: { after: 300 } }));
  }

  return cocuklar;
}

// Sütunlar Excel ile ortak (_riskRaporKolonlari): O/F/Ş, RP1, düzey, önlemler,
// O₂/F₂/Ş₂, RP2, düzey₂, azalma... (fotoğraf sütunu yok, bkz. orada).
const _RSK_WORD_TABLO_BOYUT = 13;

function _riskWordKucukParagraflar(metin, opts = {}) {
  const satirlar = String(metin ?? '').split('\n');
  return satirlar.map(s => new docx.Paragraph({
    alignment: opts.ortala ? docx.AlignmentType.CENTER : undefined,
    children: [new docx.TextRun({ text: s || (satirlar.length === 1 ? '-' : ''), size: _RSK_WORD_TABLO_BOYUT, bold: !!opts.kalin })]
  }));
}

function _riskWordListesiTablosu(riskler, bolumFiltreli) {
  const kolonlar = _riskRaporKolonlari(riskler, bolumFiltreli);
  const genislik = k => ({ size: k.yuzde, type: docx.WidthType.PERCENTAGE });
  const hucre = (k, r) => {
    if (k.duzey) {
      const etiket = k.duzey(r);
      const koyu = etiket === 'Tolerans Gösterilemez' || etiket === 'Kritik Risk';
      return _riskWordHucre(new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: etiket ? (_RISK_DUZEY_KISALTMA[etiket] || etiket) : '-', bold: true, size: _RSK_WORD_TABLO_BOYUT, color: koyu ? 'FFFFFF' : '111827' })] }),
        etiket ? { width: genislik(k), shading: { fill: _riskWordDuzeyRengi(etiket), color: 'auto', type: docx.ShadingType.CLEAR } } : { width: genislik(k) });
    }
    if (k.foto) return _riskWordHucre(_riskWordKucukParagraflar(k.foto(r) ? 'Var' : '-', { ortala: true }), { width: genislik(k) });
    return _riskWordHucre(_riskWordKucukParagraflar(k.metin(r), { ortala: k.ortala, kalin: k.kalin }), { width: genislik(k) });
  };
  return new docx.Table({
    width: { size: 100, type: docx.WidthType.PERCENTAGE },
    rows: [
      new docx.TableRow({ tableHeader: true, children: kolonlar.map(k => _riskWordHucre(new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: k.baslik, bold: true, size: _RSK_WORD_TABLO_BOYUT, color: 'FFFFFF' })] }), { width: genislik(k), shading: { fill: '1D4ED8', color: 'auto', type: docx.ShadingType.CLEAR } })) }),
      ...riskler.map(r => new docx.TableRow({ cantSplit: true, children: kolonlar.map(k => hucre(k, r)) }))
    ]
  });
}

async function riskRaporuWordOlustur(hazirlayanAdi) {
  const filtreler = riskListeFiltreleri();
  const risklerHam = riskleriGetir(document.getElementById('aramaKutusu').value, filtreler);
  if (!risklerHam.length) {
    alert('Seçili filtreler için Word raporu oluşturulacak risk kaydı yok.');
    return;
  }
  const riskler = risklerHam.slice();
  _riskRaporSirala(riskler);

  const firma = aktifFirmaGetir();
  const bugun = gunAyYil(_bugun());
  const ozet = riskOzetiHesapla(riskler);

  // Her sayfanın sol üstünde firma logosu (yaklaşık 40×14 mm kutu).
  const logo = await _riskLogoHazirla(150, 52);
  // Kullanıcı isteği (2026-11-17): logo varken üstteki küçük firma adı yazısı
  // olmasın; logo yoksa firma adı kapakta kalır.
  const kapakCocuklari = [
    ...(logo ? [] : [new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: firma ? firma.ad : '', bold: true, size: 24 })], spacing: { after: 300 } })]),
    new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: 'RİSK DEĞERLENDİRME RAPORU', bold: true, size: 32 })], spacing: { after: 200 } }),
    ...(filtreler.bolum ? [new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: filtreler.bolum, size: 24 })], spacing: { after: 400 } })] : []),
    new docx.Paragraph({ alignment: docx.AlignmentType.CENTER, children: [new docx.TextRun({ text: `Rapor Tarihi: ${bugun}`, size: _RSK_WORD_METIN_BOYUT })], spacing: { after: 300 } }),
    // Künye (Risk Değerlendirmesi Yönetmeliği md. 11(1)(a)(c)(f)).
    new docx.Table({
      width: { size: 100, type: docx.WidthType.PERCENTAGE },
      rows: _riskRaporKunyeSatirlari(riskler).map(([etiket, deger]) => new docx.TableRow({ cantSplit: true, children: [
        _riskWordHucre(new docx.Paragraph({ children: [new docx.TextRun({ text: etiket, bold: true, size: _RSK_WORD_METIN_BOYUT })] }), { width: { size: 32, type: docx.WidthType.PERCENTAGE }, shading: { fill: 'F1F5F9', color: 'auto', type: docx.ShadingType.CLEAR } }),
        _riskWordHucre(new docx.Paragraph({ children: [new docx.TextRun({ text: deger, size: _RSK_WORD_METIN_BOYUT })] }), { width: { size: 68, type: docx.WidthType.PERCENTAGE } })
      ] }))
    }),
    new docx.Paragraph({ children: [new docx.PageBreak()] })
  ];

  const ozetSatiri = new docx.Paragraph({
    children: [new docx.TextRun({ text: `Toplam: ${ozet.toplam}   •   Açık: ${ozet.acik}   •   Gecikmiş: ${ozet.gecikmis}   •   Önemli+: ${ozet.onemliVeUstu}`, bold: true, size: _RSK_WORD_METIN_BOYUT })],
    spacing: { after: 150 }
  });
  const kisaltmaSatiri = new docx.Paragraph({
    children: [new docx.TextRun({ text: 'Düzey kısaltmaları: ' + Object.keys(_RISK_DUZEY_KISALTMA).map(e => `${_RISK_DUZEY_KISALTMA[e]} = ${e}`).join('  •  '), italics: true, size: 14, color: '4B5563' })],
    spacing: { after: 200 }
  });

  const cocuklar = [
    ..._riskWordYontemBolumu(riskler),
    new docx.Paragraph({ text: 'Risk Listesi', heading: docx.HeadingLevel.HEADING_2 }),
    ozetSatiri,
    kisaltmaSatiri,
    _riskWordListesiTablosu(riskler, !!filtreler.bolum),
    new docx.Paragraph({ text: '', spacing: { after: 300 } }),
    new docx.Paragraph({ keepNext: true, children: [new docx.TextRun({ text: 'RİSK DEĞERLENDİRME EKİBİ', bold: true, size: 22 })], spacing: { after: 120 } }),
    new docx.Table({
      width: { size: 100, type: docx.WidthType.PERCENTAGE },
      rows: [
        new docx.TableRow({ tableHeader: true, cantSplit: true, children: _RISK_EKIP_TABLO_BASLIKLARI.map(([h, g]) => _riskWordBaslikHucre(h, { width: { size: g, type: docx.WidthType.PERCENTAGE } })) }),
        ..._riskEkipListesi(hazirlayanAdi).map(u => new docx.TableRow({ cantSplit: true, height: { value: 560, rule: docx.HeightRule.ATLEAST }, children:
          _riskEkipSatirDegerleri(u).map(d => _riskWordMetinHucre(d || ' '))
        }))
      ]
    }),
    new docx.Paragraph({ children: [new docx.TextRun({ text: `Tarih: ${gunAyYil(_riskRaporKunyesiGetir().tarih)}${_riskRaporKunyesiGetir().gecerlilik ? `   •   Geçerlilik Tarihi: ${gunAyYil(_riskRaporKunyesiGetir().gecerlilik)}` : ''}`, bold: true, size: _RSK_WORD_METIN_BOYUT })], spacing: { before: 120 } })
  ];

  const darKenar = { top: 720, right: 560, bottom: 720, left: 560 };
  // Excel'deki "Sayfa X / Y" alt bilgisinin karşılığı.
  // md. 11(2): sayfa numarası + her sayfada paraf yeri (solda paraf, ortada sayfa).
  const altBilgi = { default: new docx.Footer({ children: [new docx.Paragraph({
    alignment: docx.AlignmentType.CENTER,
    children: [
      new docx.TextRun({ text: 'Paraf: ........................................                    ', size: 16, color: '646464' }),
      new docx.TextRun({ children: ['Sayfa ', docx.PageNumber.CURRENT, ' / ', docx.PageNumber.TOTAL_PAGES], size: 16, color: '646464' })
    ]
  })] }) };
  const ustBilgi = logo ? { default: new docx.Header({ children: [new docx.Paragraph({ alignment: docx.AlignmentType.LEFT, children: [new docx.ImageRun({ data: logo.veri, transformation: { width: logo.gen, height: logo.yuk } })] })] }) } : undefined;
  const bolum = children => Object.assign({ properties: { page: { size: { orientation: docx.PageOrientation.LANDSCAPE }, margin: darKenar } }, footers: altBilgi, children }, ustBilgi ? { headers: ustBilgi } : {});
  const doc = new docx.Document({
    sections: [bolum(kapakCocuklari), bolum(cocuklar)]
  });
  const blob = await docx.Packer.toBlob(doc);
  saveAs(blob, `Risk_Degerlendirme_Raporu_${bugun.replace(/\./g, '-')}.docx`);
}

// ==================== EXCEL RAPORU ====================
// Kullanıcı isteği (2026-10-22): "hazır excel olarak da yapalım risk
// değerlendirmesini" -- PDF/Word ile aynı sütunlar (_riskRaporKolonlari),
// puanlar sayı olarak (Excel'de süzülüp sıralanabilsin), düzey hücreleri
// renkli, başlık her sayfada tekrar eden yatay A4 yazdırma ayarıyla.
// İkinci sayfada Fine-Kinney / 5x5 ölçek ve düzey aralığı tabloları var.
const _RSK_EXCEL_SAYI_SUTUNLARI = new Set(['Öncelik', 'O', 'F', 'Ş', 'RP1', 'O₂', 'F₂', 'Ş₂', 'RP2']);

function _riskExcelDuzeyDolgu(etiket) {
  return { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + _riskWordDuzeyRengi(etiket) } };
}

function _riskExcelHazir() {
  return new Promise(resolve => exceljsHazirOlduğunda(resolve));
}

// Kullanıcı isteği (2026-11-21): "risk değerlendirmesi exceli hiç
// değiştirmeden fotoğraflı olanı için ayrı bir buton koy" — Excel
// (Fotoğraflı) aynı raporu Öncesi/Sonrası fotoğraf sütunlarıyla üretir.
// Fotoğraf hücreye sığacak şekilde (oran korunarak) küçültülüp JPEG yapılır.
const _RSK_EXCEL_FOTO_SUTUN_GEN = 20;   // karakter (~145 px)
const _RSK_EXCEL_FOTO_SATIR_YUK = 82;   // punto (~109 px)

async function _riskExcelFotoHazirla(ref, maksGen, maksYuk) {
  if (!ref) return null;
  try {
    const url = typeof fotoBuyukCoz === 'function' ? ((await fotoBuyukCoz(ref)) || ref) : ref;
    if (!url) return null;
    const blob = await (await fetch(url)).blob();
    const img = await new Promise((coz, red) => { const i = new Image(); i.onload = () => coz(i); i.onerror = red; i.src = URL.createObjectURL(blob); });
    const oran = Math.min(maksGen / img.naturalWidth, maksYuk / img.naturalHeight, 1);
    const gen = Math.max(1, Math.round(img.naturalWidth * oran));
    const yuk = Math.max(1, Math.round(img.naturalHeight * oran));
    const canvas = document.createElement('canvas');
    canvas.width = gen * 2; canvas.height = yuk * 2;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return { base64: canvas.toDataURL('image/jpeg', 0.82).split(',')[1], gen, yuk };
  } catch (e) {
    console.warn('Risk fotoğrafı Excel\'e eklenemedi:', e);
    return null;
  }
}

async function riskRaporuExcelOlustur(hazirlayanAdi, fotografli) {
  const filtreler = riskListeFiltreleri();
  const riskler = riskleriGetir(document.getElementById('aramaKutusu').value, filtreler);
  if (!riskler.length) {
    alert('Seçili filtreler için Excel raporu oluşturulacak risk kaydı yok.');
    return;
  }
  _riskRaporSirala(riskler);
  await _riskExcelHazir();

  const firma = aktifFirmaGetir();
  const bugun = gunAyYil(_bugun());
  const ozet = riskOzetiHesapla(riskler);
  const kolonlar = fotografli
    ? _riskRaporKolonlari(riskler, !!filtreler.bolum, true)
    : _riskRaporKolonlari(riskler, !!filtreler.bolum).filter(k => !k.foto);
  const ince = { style: 'thin', color: { argb: 'FF94A3B8' } };
  const kenar = { top: ince, bottom: ince, left: ince, right: ince };

  // Satır düzeni: 1-3 başlık, 4-7 künye (md. 11(1)(a)(c)(f)), 8 kısaltmalar,
  // B = sütun başlıkları, B+1'den itibaren riskler.
  const B = 9;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Risk Değerlendirmesi', {
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.25, right: 0.25, top: 0.4, bottom: 0.5, header: 0.2, footer: 0.2 }, printTitlesRow: `${B}:${B}` },
    // md. 11(2): sayfalar numaralı ve her sayfada paraf yeri.
    headerFooter: { oddFooter: '&LParaf: ........................................&CSayfa &P / &N' }
  });
  // Başlık + filtre oku sığsın ("Düze", "Azalı" gibi kesilmesin): en az başlık uzunluğu + 5.
  ws.columns = kolonlar.map(k => ({ width: k.foto ? _RSK_EXCEL_FOTO_SUTUN_GEN : Math.max(6, Math.round(k.yuzde * 2.1), k.baslik.length + 5) }));
  const sonHarf = ws.getColumn(kolonlar.length).letter;

  const baslikSatiri = (no, metin, boyut, kalin) => {
    ws.mergeCells(`A${no}:${sonHarf}${no}`);
    const c = ws.getCell(`A${no}`);
    c.value = metin;
    c.font = { size: boyut, bold: !!kalin };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
  };
  // Sol üstte firma logosu (Word'deki üst bilgi logosunun karşılığı); 1-3.
  // satırların üstünde yüzer. Logo varken 1. satırdaki küçük firma adı yazılmaz.
  const logo = await _riskLogoHazirla(150, 64);
  baslikSatiri(1, logo ? '' : (firma ? firma.ad : ''), 12, true);
  baslikSatiri(2, 'RİSK DEĞERLENDİRME RAPORU' + (filtreler.bolum ? ' — ' + filtreler.bolum : ''), 14, true);
  baslikSatiri(3, `Rapor Tarihi: ${bugun}   •   Toplam: ${ozet.toplam}   •   Açık: ${ozet.acik}   •   Gecikmiş: ${ozet.gecikmis}   •   Önemli+: ${ozet.onemliVeUstu}`, 10);
  ws.getRow(2).height = 22;
  if (logo) {
    ws.getRow(1).height = 20; ws.getRow(3).height = 18;
    ws.addImage(wb.addImage({ base64: logo.base64, extension: 'png' }), { tl: { col: 0.1, row: 0.1 }, ext: { width: logo.gen, height: logo.yuk }, editAs: 'oneCell' });
  }
  // Künye: her satırda iki "etiket | değer" çifti (adres tek çift, tam genişlik).
  {
    const n = kolonlar.length;
    const kes = oran => Math.max(1, Math.min(n, Math.round(n * oran)));
    const a1 = kes(0.14), a2 = kes(0.5), a3 = kes(0.64);
    const [unvan, adres, isveren, sinif, tarih, gecerlilik, yontem] = _riskRaporKunyeSatirlari(riskler);
    const yazHucre = (satir, bas, son, metin, etiketMi) => {
      if (son > bas) ws.mergeCells(satir, bas, satir, son);
      const c = ws.getCell(satir, bas);
      c.value = metin;
      c.font = { size: 9, bold: !!etiketMi };
      c.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
      if (etiketMi) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      for (let k = bas; k <= son; k++) ws.getCell(satir, k).border = kenar;
    };
    const cift = (satir, sol, sag) => {
      yazHucre(satir, 1, a1, sol[0], true);
      if (!sag) { yazHucre(satir, a1 + 1, n, sol[1]); return; }
      yazHucre(satir, a1 + 1, a2, sol[1]);
      yazHucre(satir, a2 + 1, a3, sag[0], true);
      yazHucre(satir, a3 + 1, n, sag[1]);
    };
    cift(4, unvan, isveren);
    cift(5, adres);
    cift(6, tarih, gecerlilik);
    cift(7, sinif, yontem);
    [4, 5, 6, 7].forEach(s => { ws.getRow(s).height = 18; });
  }

  // Word ile aynı: düzey hücrelerinde kısaltma, açıklaması başlığın üstünde.
  ws.mergeCells(`A${B - 1}:${sonHarf}${B - 1}`);
  ws.getCell(`A${B - 1}`).value = 'Düzey kısaltmaları: ' + Object.keys(_RISK_DUZEY_KISALTMA).map(e => `${_RISK_DUZEY_KISALTMA[e]} = ${e}`).join('  •  ') + '   |   Öncelik: risk düzeyine göre önem sırası (1 = en yüksek)';
  ws.getCell(`A${B - 1}`).font = { italic: true, size: 8, color: { argb: 'FF4B5563' } };
  ws.getCell(`A${B - 1}`).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
  ws.getRow(B - 1).height = 24;

  const baslik = ws.getRow(B);
  baslik.values = kolonlar.map(k => k.baslik);
  baslik.height = 22;
  baslik.eachCell(c => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 9 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
    c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    c.border = kenar;
  });

  // Fotoğraflı raporda görseller önceden (6'şar paralel) hazırlanır.
  const fotoKolonlari = kolonlar.map((k, j) => k.foto ? j : -1).filter(j => j >= 0);
  const fotoPx = { gen: _RSK_EXCEL_FOTO_SUTUN_GEN * 7 + 5, yuk: Math.round(_RSK_EXCEL_FOTO_SATIR_YUK * 4 / 3) };
  const fotolar = riskler.map(() => ({}));
  if (fotoKolonlari.length) {
    const isler = [];
    riskler.forEach((r, i) => fotoKolonlari.forEach(j => isler.push([i, j])));
    for (let s = 0; s < isler.length; s += 6) {
      await Promise.all(isler.slice(s, s + 6).map(async ([i, j]) => {
        fotolar[i][j] = await _riskExcelFotoHazirla(kolonlar[j].foto(riskler[i]), fotoPx.gen - 10, fotoPx.yuk - 10);
      }));
    }
  }

  riskler.forEach((r, i) => {
    const satir = ws.getRow(B + 1 + i);
    kolonlar.forEach((k, j) => {
      const c = satir.getCell(j + 1);
      if (k.foto) {
        const f = fotolar[i][j];
        c.value = f ? '' : '-';
        c.font = { size: 9 };
        c.alignment = { horizontal: 'center', vertical: 'middle' };
        if (f) {
          ws.addImage(wb.addImage({ base64: f.base64, extension: 'jpeg' }), {
            tl: { col: j + (fotoPx.gen - f.gen) / 2 / fotoPx.gen, row: B + i + (fotoPx.yuk - f.yuk) / 2 / fotoPx.yuk },
            ext: { width: f.gen, height: f.yuk }, editAs: 'oneCell'
          });
        }
      } else if (k.duzey) {
        const etiket = k.duzey(r);
        c.value = etiket ? (_RISK_DUZEY_KISALTMA[etiket] || etiket) : '-';
        if (etiket) {
          c.fill = _riskExcelDuzeyDolgu(etiket);
          c.font = { bold: true, size: 9, color: { argb: etiket === 'Tolerans Gösterilemez' || etiket === 'Kritik Risk' ? 'FFFFFFFF' : 'FF111827' } };
        }
        c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      } else {
        const metin = k.metin(r);
        const sayi = Number(metin);
        c.value = _RSK_EXCEL_SAYI_SUTUNLARI.has(k.baslik) && metin !== '-' && metin !== '' && Number.isFinite(sayi) ? sayi : metin;
        c.font = { size: 9, bold: !!k.kalin };
        c.alignment = { horizontal: k.ortala ? 'center' : 'left', vertical: 'middle', wrapText: true };
      }
      c.border = kenar;
    });
    // Fotoğraflı satır fotoğrafın sığacağı kadar yüksek olur; uzun metin
    // daha fazla yer istiyorsa (kaba satır tahmini) o kadar uzatılır.
    if (fotoKolonlari.some(j => fotolar[i][j])) {
      let satirSayisi = 1;
      kolonlar.forEach((k, j) => {
        if (k.foto || k.duzey) return;
        const gen = ws.getColumn(j + 1).width || 10;
        const n = String(k.metin(r) || '').split('\n').reduce((t, p) => t + Math.max(1, Math.ceil(p.length / (gen * 1.15))), 0);
        satirSayisi = Math.max(satirSayisi, n);
      });
      satir.height = Math.max(_RSK_EXCEL_FOTO_SATIR_YUK, satirSayisi * 12 + 6);
    }
  });

  const sonVeriSatiri = B + riskler.length;
  ws.autoFilter = { from: { row: B, column: 1 }, to: { row: sonVeriSatiri, column: kolonlar.length } };
  ws.views = [{ state: 'frozen', ySplit: B }];
  ws.getCell(`A${sonVeriSatiri + 2}`).value = 'Puan sütunları sayıdır; başlıktaki filtre okları ile süzülüp sıralanabilir.';
  ws.getCell(`A${sonVeriSatiri + 2}`).font = { italic: true, size: 8, color: { argb: 'FF4B5563' } };

  // Risk değerlendirme ekibi imza tablosu (5 parça: Görevi / Adı Soyadı /
  // Unvanı / Belge No / İmza — md. 11(1)(b)), sütun sayısına göre birleştirilmiş hücrelerle.
  let e = sonVeriSatiri + 4;
  ws.getCell(`A${e}`).value = 'RİSK DEĞERLENDİRME EKİBİ';
  ws.getCell(`A${e}`).font = { bold: true, size: 11 };
  e++;
  const n = kolonlar.length;
  const dilimler = [];
  {
    let toplam = 0, bas = 1;
    _RISK_EKIP_TABLO_BASLIKLARI.forEach(([, oran], i) => {
      toplam += oran;
      const son = i === _RISK_EKIP_TABLO_BASLIKLARI.length - 1 ? n : Math.max(bas, Math.round(n * toplam / 100));
      dilimler.push([bas, son]);
      bas = son + 1;
    });
  }
  const ekipSatiri = (degerler, baslikMi) => {
    dilimler.forEach(([bas, son], i) => {
      if (son > bas) ws.mergeCells(e, bas, e, son);
      const c = ws.getCell(e, bas);
      c.value = degerler[i];
      c.alignment = { vertical: 'middle', horizontal: baslikMi ? 'center' : 'left', wrapText: true };
      c.font = baslikMi ? { bold: true, color: { argb: 'FFFFFFFF' }, size: 9 } : { size: 10 };
      if (baslikMi) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
      for (let k = bas; k <= son; k++) ws.getCell(e, k).border = kenar;
    });
    ws.getRow(e).height = baslikMi ? 18 : 30;
    e++;
  };
  ekipSatiri(_RISK_EKIP_TABLO_BASLIKLARI.map(([b]) => b), true);
  _riskEkipListesi(hazirlayanAdi).forEach(u => ekipSatiri(_riskEkipSatirDegerleri(u)));
  const kunye = _riskRaporKunyesiGetir();
  ws.getCell(`A${e + 1}`).value = `Tarih: ${gunAyYil(kunye.tarih)}${kunye.gecerlilik ? `   •   Geçerlilik Tarihi: ${gunAyYil(kunye.gecerlilik)}` : ''}`;
  ws.getCell(`A${e + 1}`).font = { bold: true, size: 10 };

  // ---- Yöntem sayfası ----
  const ys = wb.addWorksheet('Yöntem');
  ys.columns = [{ width: 12 }, { width: 46 }, { width: 3 }, { width: 22 }, { width: 24 }, { width: 34 }];
  let y = 1;
  const olcekYaz = (baslikMetni, secenekler) => {
    ys.mergeCells(`A${y}:B${y}`);
    ys.getCell(`A${y}`).value = baslikMetni;
    ys.getCell(`A${y}`).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ys.getCell(`A${y}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
    y++;
    secenekler.forEach(s => {
      ys.getCell(`A${y}`).value = s.deger;
      ys.getCell(`A${y}`).alignment = { horizontal: 'center' };
      ys.getCell(`B${y}`).value = s.etiket.replace(/^[-\d.]+\s*-\s*/, '');
      ['A', 'B'].forEach(h => { ys.getCell(`${h}${y}`).border = kenar; });
      y++;
    });
    y++;
  };
  const duzeyYaz = (duzeyler) => {
    ['Risk Puanı (RP) Aralığı', 'Risk Düzeyi', 'Gerekli Aksiyon'].forEach((h, i) => {
      const c = ys.getCell(y, 4 + i);
      c.value = h; c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } }; c.border = kenar;
    });
    y++;
    duzeyler.forEach((d, i) => {
      const ust = i === 0 ? null : duzeyler[i - 1].minExclusive;
      const aralik = d.minExclusive === -Infinity ? `RP ≤ ${ust}` : (ust === null ? `RP > ${d.minExclusive}` : `${d.minExclusive} < RP ≤ ${ust}`);
      ys.getCell(y, 4).value = aralik;
      ys.getCell(y, 5).value = d.etiket;
      ys.getCell(y, 5).fill = _riskExcelDuzeyDolgu(d.etiket);
      ys.getCell(y, 5).font = { bold: true, color: { argb: d.etiket === 'Tolerans Gösterilemez' || d.etiket === 'Kritik Risk' ? 'FFFFFFFF' : 'FF111827' } };
      ys.getCell(y, 6).value = d.aksiyon;
      [4, 5, 6].forEach(k => { ys.getCell(y, k).border = kenar; });
      y++;
    });
    y++;
  };
  const fineKinneyVarMi = riskler.some(r => r.yontem !== '5x5');
  const matrisVarMi = riskler.some(r => r.yontem === '5x5');
  if (fineKinneyVarMi) {
    ys.getCell(`A${y}`).value = 'Değerlendirme Yöntemi (Fine-Kinney): Risk Puanı (RP) = Olasılık (O) × Frekans (F) × Şiddet (Ş) formülüyle hesaplanır. Önlem sonrası (RP2) aynı yöntemle, önlemler uygulandıktan sonraki O/F/Ş değerleriyle yeniden hesaplanır.';
    ys.getCell(`A${y}`).font = { bold: true };
    y += 2;
    const duzeyBaslangic = y;
    olcekYaz('Olasılık (O)', OLASILIK_SECENEKLERI);
    olcekYaz('Frekans (F)', FREKANS_SECENEKLERI);
    olcekYaz('Şiddet (Ş)', SIDDET_SECENEKLERI);
    const sonrasi = y;
    y = duzeyBaslangic;
    duzeyYaz(RISK_DUZEYLERI);
    y = Math.max(y, sonrasi);
  }
  if (matrisVarMi) {
    ys.getCell(`A${y}`).value = 'Değerlendirme Yöntemi (5x5 Matris): Risk Puanı (RP) = Olasılık (O) × Şiddet (Ş) formülüyle hesaplanır (5x5 skala, frekans boyutu yoktur). Önlem sonrası (RP2) aynı yöntemle, önlemler uygulandıktan sonraki O/Ş değerleriyle yeniden hesaplanır.';
    ys.getCell(`A${y}`).font = { bold: true };
    y += 2;
    const duzeyBaslangic = y;
    olcekYaz('Olasılık (O)', MATRIS_OLASILIK_SECENEKLERI);
    olcekYaz('Şiddet (Ş)', MATRIS_SIDDET_SECENEKLERI);
    const sonrasi = y;
    y = duzeyBaslangic;
    duzeyYaz(MATRIS_DUZEYLERI);
    y = Math.max(y, sonrasi);
  }

  ys.pageSetup = { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } };
  ys.headerFooter = { oddFooter: '&LParaf: ........................................&CSayfa &P / &N' };

  _riskExcelYonetmelikSayfasi(wb, kenar);

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  saveAs(blob, `Risk_Degerlendirme_Raporu_${fotografli ? 'Fotografli_' : ''}${bugun.replace(/\./g, '-')}.xlsx`);
}

// Kullanıcı isteği (2026-12-02): "bir sheette bu yönetmeliğin özeti bulunsun,
// çıktı alıp rapora ekleyeceğim". İSG Risk Değerlendirmesi Yönetmeliği
// (RG 29.12.2012 / 28512) madde madde özeti — yazdırmaya hazır dikey A4.
const _RISK_YONETMELIK_OZETI = [
  ['1', 'Amaç', 'İşyerlerinde iş sağlığı ve güvenliği yönünden yapılacak risk değerlendirmesinin usul ve esaslarını düzenler.'],
  ['2', 'Kapsam', '6331 sayılı İş Sağlığı ve Güvenliği Kanunu kapsamındaki tüm işyerleri.'],
  ['3', 'Dayanak', '6331 sayılı Kanunun 10. ve 30. maddeleri.'],
  ['4', 'Tanımlar', 'Kabul edilebilir risk seviyesi: yasal yükümlülüklere ve işyerinin önleme politikasına uygun, kayıp veya yaralanma oluşturmayacak risk seviyesi.\nRamak kala olay: çalışanı, işyerini ya da iş ekipmanını zarara uğratma potansiyeli olduğu halde zarara uğratmayan olay.\nRisk: tehlikeden kaynaklanacak kayıp, yaralanma ya da başka zararlı sonuç meydana gelme ihtimali.\nTehlike: işyerinde var olan ya da dışarıdan gelebilecek, zarar veya hasar verme potansiyeli.'],
  ['5', 'İşverenin yükümlülüğü', 'İşveren risk değerlendirmesini yapar veya yaptırır. Risk değerlendirmesinin yapılmış olması, işverenin İSG\'yi sağlama yükümlülüğünü ortadan kaldırmaz. İşveren, ekibe ihtiyaç duyduğu her türlü bilgi ve belgeyi sağlar.'],
  ['6', 'Risk değerlendirmesi ekibi', 'Ekip: (a) işveren veya işveren vekili, (b) iş güvenliği uzmanı ve işyeri hekimi, (c) çalışan temsilcileri, (ç) destek elemanları, (d) tüm birimleri temsil eden, tehlike ve riskler konusunda bilgi sahibi çalışanlar.\nGerektiğinde dışarıdan hizmet alınabilir; koordinasyon işveren veya ekipten görevlendirdiği kişi tarafından sağlanır. İşveren araç, gereç, mekân ve zaman sağlar; ekip bilgi ve belgeleri gizli tutar.'],
  ['7', 'Risk değerlendirmesi aşamaları', 'Tasarım veya kuruluş aşamasından başlayarak: tehlikeleri tanımlama → riskleri belirleme ve analiz etme → risk kontrol tedbirlerinin kararlaştırılması → dokümantasyon → çalışmaların güncellenmesi ve gerektiğinde yenileme. Çalışanların görüşleri her aşamada alınır.'],
  ['8', 'Tehlikelerin tanımlanması', 'Asgari toplanacak bilgiler: bina ve eklentiler; faaliyetler ve iş/işlemler; üretim süreç ve teknikleri; iş ekipmanları; kullanılan maddeler; artık ve atıklar; organizasyon, görev, yetki ve sorumluluklar; çalışanların tecrübe ve düşünceleri; çalışma izin belgeleri; çalışanların eğitim, yaş, cinsiyet özellikleri ve sağlık gözetimi kayıtları; genç, yaşlı, engelli, gebe veya emziren çalışanlar gibi özel politika gerektiren gruplar ile kadın çalışanlar; teftiş sonuçları; meslek hastalığı, iş kazası, maddi hasarlı olay ve ramak kala kayıtları; malzeme güvenlik bilgi formları; ortam ve kişisel maruziyet ölçümleri; önceki risk değerlendirmeleri; acil durum planları; sağlık ve güvenlik planı, patlamadan korunma dokümanı.\nBenzer işyerlerindeki kaza ve meslek hastalıkları da değerlendirilebilir. Fiziksel, kimyasal, biyolojik, psikososyal, ergonomik vb. tehlikeler (yer, bina, faaliyet, vardiya, ekipman, tesisat, yanıcı/patlayıcı madde, hijyen, ulaşım yolları, eğitim/talimat/çalışma izni eksikliği kaynaklı) belirlenip kayda alınır. Daha önce ölçüm yapılmamışsa gerekli kontrol, ölçüm ve araştırmalar yapılır.'],
  ['9', 'Risklerin belirlenmesi ve analizi', 'Her tehlike ayrı ayrı ele alınır: riskin sıklığı, kimlerin/nelerin, ne şekilde ve hangi şiddette zarar görebileceği belirlenir; mevcut kontrol tedbirlerinin etkisi dikkate alınır. İşyerine uygun bir veya birkaç yöntem kullanılır. Farklı işlerin yürütüldüğü bölümler ayrı ayrı analiz edilir, etkileşimleri dikkate alınarak bir bütün olarak sonuçlandırılır. Riskler en yüksek risk seviyesinden başlanarak sıralanır ve yazılı hale getirilir.'],
  ['10', 'Risk kontrol adımları', 'Planlama → kontrol tedbirlerinin kararlaştırılması: (1) tehlikeyi ortadan kaldırma, (2) tehlikeliyi tehlikesiz veya daha az tehlikeli olanla değiştirme, (3) riskle kaynağında mücadele → uygulama (iş adımları, uygulayan ve sorumlu kişi/bölüm, başlama ve bitiş tarihi içeren planlar) → uygulamaların izlenmesi ve düzeltici/önleyici işlemler.\nToplu korunma önlemlerine kişisel korunmaya göre öncelik verilir; tedbirler yeni risk doğurmamalıdır. Tedbirden sonra risk seviyesi yeniden belirlenir; kabul edilebilir seviyenin üzerindeyse adımlar tekrarlanır.'],
  ['11', 'Dokümantasyon', 'Asgari içerik: (a) işyerinin unvanı, adresi, işverenin adı; (b) gerçekleştirenlerin isim ve unvanları, İGU ve işyeri hekiminin belge bilgileri; (c) gerçekleştirildiği tarih ve geçerlilik tarihi; (ç) bölümler için ayrı yapıldıysa bölüm adları; (d) tehlike kaynakları ve tehlikeler; (e) tespit edilen riskler; (f) kullanılan yöntem(ler); (g) önem ve öncelik sırasını içeren analiz sonuçları; (ğ) düzeltici ve önleyici tedbirler, gerçekleştirilme tarihleri ve sonrasındaki risk seviyesi.\nSayfalar numaralanır, gerçekleştirenlerce her sayfa paraflanır, son sayfa imzalanır ve işyerinde saklanır. Elektronik ortamda hazırlanıp arşivlenebilir.'],
  ['12', 'Yenileme', 'En geç: çok tehlikeli işyerlerinde 2, tehlikeli işyerlerinde 4, az tehlikeli işyerlerinde 6 yılda bir yenilenir.\nAyrıca tamamen veya kısmen yenilenir: işyerinin taşınması veya binalarda değişiklik; teknoloji, madde veya ekipman değişikliği; üretim yöntemi değişikliği; iş kazası, meslek hastalığı veya ramak kala olay; sınır değerlere ilişkin mevzuat değişikliği; ortam ölçümü ve sağlık gözetimi sonuçları; işyeri dışından kaynaklanan yeni tehlike.'],
  ['13', 'Büyük kaza önleme', 'Büyük kaza önleme politika belgesi veya güvenlik raporu hazırlanan işyerlerinde, bu belgelerde değerlendirilen riskler risk değerlendirmesinde dikkate alınır.'],
  ['14', 'Birden fazla işveren', 'Aynı alanı paylaşan işverenler birbirlerinin işlerini dikkate alarak ayrı ayrı risk değerlendirmesi yapar, koordinasyon içinde yürütür, birbirlerini ve çalışan temsilcilerini bilgilendirir. İş merkezi, sanayi sitesi gibi yerlerde koordinasyonu yönetim yürütür; uyarılara uymayan işverenler Bakanlığa bildirilir.'],
  ['15', 'Asıl işveren – alt işveren', 'Her alt işveren kendi işleri için risk değerlendirmesi yapar veya yaptırır; asıl işveren gerekli bilgi ve belgeleri sağlar, çalışmaları denetler ve koordine eder. Alt işveren bir nüshayı asıl işverene verir; asıl işveren bunu kendi çalışmasıyla bütünleştirir, tedbirlerin uygulanmasını izler ve uygunsuzlukları giderir.'],
  ['16', 'Çalışanların bilgilendirilmesi', 'Çalışanlar, çalışan temsilcileri, başka işyerlerinden gelen çalışanlar ve bunların işverenleri; işyerindeki riskler ile düzeltici ve önleyici tedbirler hakkında bilgilendirilir.'],
  ['17', 'Rehberler', 'Çalışan sayısı ve tehlike sınıfı dikkate alınarak sektör, meslek veya işe özgü rehberler hazırlanabilir; Bakanlıkça onaylananlar uygulama rehberi olarak yayımlanır.'],
  ['Geçici 1', 'Geçiş hükmü', 'Ekipte iş güvenliği uzmanı ve işyeri hekimi bulundurma zorunluluğu, Kanunun 38. maddesindeki sürelere göre aranır.'],
  ['18–19', 'Yürürlük ve yürütme', '30.12.2012 tarihinde yürürlüğe girmiştir; Çalışma ve Sosyal Güvenlik Bakanı yürütür.']
];

function _riskExcelYonetmelikSayfasi(wb, kenar) {
  const ws = wb.addWorksheet('Yönetmelik Özeti', {
    pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 }, printTitlesRow: '4:4' },
    headerFooter: { oddFooter: '&LParaf: ........................................&CSayfa &P / &N' }
  });
  ws.columns = [{ width: 9 }, { width: 22 }, { width: 78 }];
  ws.mergeCells('A1:C1');
  ws.getCell('A1').value = 'İŞ SAĞLIĞI VE GÜVENLİĞİ RİSK DEĞERLENDİRMESİ YÖNETMELİĞİ — ÖZET';
  ws.getCell('A1').font = { bold: true, size: 13 };
  ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  ws.getRow(1).height = 24;
  ws.mergeCells('A2:C2');
  ws.getCell('A2').value = 'Resmî Gazete: 29.12.2012, Sayı: 28512  •  Yürürlük: 30.12.2012  •  Dayanak: 6331 sayılı İSG Kanunu md. 10 ve 30';
  ws.getCell('A2').font = { italic: true, size: 9, color: { argb: 'FF4B5563' } };
  ws.getCell('A2').alignment = { horizontal: 'center' };
  const baslik = ws.getRow(4);
  baslik.values = ['Madde', 'Konu', 'Özet'];
  baslik.height = 20;
  baslik.eachCell(c => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = kenar;
  });
  _RISK_YONETMELIK_OZETI.forEach(([madde, konu, ozet], i) => {
    const satir = ws.getRow(5 + i);
    satir.values = [madde, konu, ozet];
    satir.getCell(1).alignment = { horizontal: 'center', vertical: 'top' };
    satir.getCell(1).font = { bold: true, size: 10 };
    satir.getCell(2).alignment = { vertical: 'top', wrapText: true };
    satir.getCell(2).font = { bold: true, size: 10 };
    satir.getCell(3).alignment = { vertical: 'top', wrapText: true };
    satir.getCell(3).font = { size: 10 };
    // Dokümantasyon ve yenileme maddeleri raporla doğrudan ilgili — vurgulu.
    if (madde === '11' || madde === '12') [1, 2, 3].forEach(k => { satir.getCell(k).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF9C3' } }; });
    [1, 2, 3].forEach(k => { satir.getCell(k).border = kenar; });
    // Kaydırılan metnin yüksekliği (Excel birleştirilmemiş hücrede de kendisi hesaplamayabilir).
    const satirSayisi = ozet.split('\n').reduce((t, p) => t + Math.max(1, Math.ceil(p.length / 92)), 0);
    satir.height = Math.max(16, satirSayisi * 13 + 4);
  });
}

// ==================== PPTX ====================
// Eski isg platformundaki risk-defteri aracının PPTX çıktısıyla aynı kalıp:
// kapak + genel özet + risk başına bir slayt (öncesi/sonrası fotoğraflı).

async function riskPptxOlustur() {
  const filtreler = riskListeFiltreleri();
  const risklerHam = riskleriGetir(document.getElementById('aramaKutusu').value, filtreler);
  if (!risklerHam.length) {
    alert('Seçili filtreler için sunum oluşturulacak risk kaydı yok.');
    return;
  }
  const riskler = await Promise.all(risklerHam.map(async r => Object.assign({}, r, {
    fotoOncesi: await fotoBuyukCoz(r.fotoOncesi),
    fotoSonrasi: await fotoBuyukCoz(r.fotoSonrasi)
  })));
  // Farklı yöntemlerin (Fine-Kinney/5x5 Matris) ham RP değerleri kıyaslanamaz olduğundan
  // önce ortak ciddiyet sırasına, eşitlikte kendi ölçeği içindeki göreli puana göre sıralanır.
  _riskRaporSirala(riskler);

  const firma = aktifFirmaGetir();
  const baslik = 'RİSK DEĞERLENDİRME' + (filtreler.bolum ? ' – ' + filtreler.bolum : '');

  const pptx = new PptxGenJS();
  pptx.author = (firma && firma.ad) || 'İSG Yönetim Platformu';
  pptx.company = (firma && firma.ad) || '';
  pptx.title = baslik;

  // Kapak
  {
    const s = pptx.addSlide();
    s.background = { fill: '0B2C52' };
    s.addText((firma && firma.ad) || '', { x: 1, y: 1.5, fontSize: 32, bold: true, color: 'FFFFFF' });
    s.addText(baslik, { x: 1, y: 2.4, fontSize: 20, color: 'FFFFFF' });
    s.addText(`Toplam Risk: ${riskler.length}`, { x: 1, y: 3.3, fontSize: 14, color: 'FFFFFF' });
    s.addText(`Tarih: ${gunAyYil(_bugun())}`, { x: 1, y: 3.8, fontSize: 12, color: 'FFFFFF' });
  }

  // Özet
  {
    const s = pptx.addSlide();
    const sayac = (etiket) => riskler.filter(r => r.duzey1 === etiket).length;
    s.addText('GENEL ÖZET', { x: 0.8, y: 0.5, fontSize: 22, bold: true });
    const satirlar = [
      `Toplam Risk: ${riskler.length}`,
      `Tolerans Gösterilemez: ${sayac('Tolerans Gösterilemez')}`,
      `Esaslı Risk: ${sayac('Esaslı Risk')}`,
      `Önemli Risk: ${sayac('Önemli Risk')}`,
      `Olası Risk: ${sayac('Olası Risk')}`,
      `Önemsiz Risk: ${sayac('Önemsiz Risk')}`
    ];
    s.addText(satirlar.join('\n'), { x: 0.8, y: 1.5, w: 6.8, fontSize: 15, lineSpacing: 28, valign: 'top' });
  }

  // Risk slaytları
  // Kullanıcı raporu (2026-11-18): "pptx indirince çakışmalar oluyor" —
  // metin kutularına yükseklik verilmediği için PowerPoint uzun metni dikeyde
  // ortalayıp başlığın ve fotoğrafların üstüne taşırıyordu, sağdaki
  // Sorumlu kutusu da slayttan dışarı çıkıyordu. Artık her kutu sabit
  // konum/boyutta, metin üstten başlar ve kaydırılır; yazı boyutu metin
  // uzunluğuna ve fotoğraf olup olmamasına göre küçülür. Slayt 10 x 5.625 in.
  const renkler = { 'Açık': 'dc2626', 'Devam Ediyor': 'f59e0b', 'Operasyonel': '2563eb', 'Kapalı': '16a34a', 'Gecikmiş': 'dc2626', 'İptal': '9ca3af' };
  const duzeyRenk = { 'Tolerans Gösterilemez': 'C00000', 'Esaslı Risk': 'E26B0A', 'Önemli Risk': 'B7791F', 'Olası Risk': '2E7D32', 'Önemsiz Risk': '555555' };
  const metinKutusu = { valign: 'top', align: 'left', margin: 0.05, wrap: true };
  const fotoEkle = (s, kaynak, x, y, w, h, etiket) => {
    if (!kaynak) return;
    s.addImage(Object.assign(/^https?:\/\//i.test(kaynak) ? { path: kaynak } : { data: kaynak }, { x, y, w, h, sizing: { type: 'contain', w, h } }));
    s.addText(etiket, { x, y: y + h + 0.02, w, h: 0.22, fontSize: 9, color: '666666', align: 'center', valign: 'top', margin: 0 });
  };
  riskler.forEach(r => {
    const s = pptx.addSlide();
    const fotoVar = !!(r.fotoOncesi || r.fotoSonrasi);
    s.addText(`RİSK – ${r.riskNo}`, { x: 0.5, y: 0.2, w: 9.0, h: 0.5, fontSize: 18, bold: true, color: '0B2C52', valign: 'middle', margin: 0 });
    s.addShape(pptx.ShapeType.line, { x: 0.5, y: 0.72, w: 9.0, h: 0, line: { color: '0B2C52', width: 1 } });

    const sol = [
      ['Bölüm', riskKonuMudurlugu(r.bolum, riskYili(r)) || '-'], ['Tesis/Konu', r.bolum], ['Lokasyon', riskBolumGoruntu(r)], ['Yer', r.yer], ['Faaliyet', r.faaliyet],
      ['Tehlike', r.tehlike], ['Risk', r.risk], ['Mevcut Önlemler', r.onlem], ['Planlanan', r.planlanan]
    ].filter(([, v]) => v && String(v).trim());
    const uzunluk = sol.reduce((t, [k, v]) => t + k.length + String(v).length + 20, 0);
    const solH = fotoVar ? 2.45 : 4.55;
    const kapasite = fotoVar ? 520 : 1000; // ~12 pt'de sığan karakter
    const solPunto = uzunluk <= kapasite ? 12 : uzunluk <= kapasite * 1.4 ? 10.5 : uzunluk <= kapasite * 1.9 ? 9 : 8;
    s.addText(sol.flatMap(([k, v], i) => [
      { text: `${k}: `, options: { bold: true, breakLine: false } },
      { text: String(v).trim(), options: { breakLine: i < sol.length - 1 } }
    ]), Object.assign({ x: 0.5, y: 0.85, w: 5.9, h: solH, fontSize: solPunto, paraSpaceAfter: 3 }, metinKutusu));

    // Sağ panel: puan/düzey, sorumlu/termin, durum
    s.addText([
      { text: `RP1: ${r.RP1 ?? '-'}`, options: { bold: true, fontSize: 16, breakLine: true } },
      { text: r.duzey1 || '-', options: { bold: true, fontSize: 13, color: duzeyRenk[r.duzey1] || '333333' } }
    ], Object.assign({ x: 6.7, y: 0.85, w: 2.8, h: 0.9 }, metinKutusu));
    const sorumluMetni = `Sorumlu: ${r.sorumlu || '-'}`;
    s.addText([
      { text: 'Sorumlu: ', options: { bold: true, breakLine: false } }, { text: r.sorumlu || '-', options: { breakLine: true } },
      { text: 'Termin: ', options: { bold: true, breakLine: false } }, { text: gunAyYil(r.termin) || '-' }
    ], Object.assign({ x: 6.7, y: 1.85, w: 2.8, h: 1.5, fontSize: sorumluMetni.length > 110 ? 9 : 11 }, metinKutusu));
    s.addText((r.durumGoruntu || '-').toUpperCase(), {
      x: 7.3, y: 4.75, w: 2.2, h: 0.55,
      align: 'center', valign: 'middle', margin: 0,
      fontSize: 16, bold: true, color: 'FFFFFF', fill: { color: renkler[r.durumGoruntu] || '9ca3af' }, rectRadius: 0.1, shape: pptx.ShapeType.roundRect
    });

    // Fotoğraflar sol metnin altında, oranı korunarak.
    fotoEkle(s, r.fotoOncesi, 0.5, 3.4, 3.0, 1.7, 'Öncesi');
    fotoEkle(s, r.fotoSonrasi, 3.7, 3.4, 3.0, 1.7, 'Sonrası');
  });

  await pptx.writeFile({ fileName: `Risk_Degerlendirme_${gunAyYil(_bugun()).replace(/\./g, '-')}.pptx` });
}

// ==================== CHECKLIST (saha kontrolü) ====================
// Mevcut risklerin sahadaki durumunun kontrolü için kullanılan, RP1'e göre
// azalan sırada, boş "Kontrol" sütunlu form — eski isg platformundaki
// risk-defteri Checklist özelliğiyle aynı mantık.

function _riskChecklistListesiHazirla() {
  const filtreler = riskListeFiltreleri();
  const riskler = riskleriGetir(document.getElementById('aramaKutusu').value, filtreler);
  return riskler.slice().sort((a, b) => b.RP1 - a.RP1);
}

function riskChecklistExcelOlustur() {
  const sirali = _riskChecklistListesiHazirla();
  if (!sirali.length) {
    alert('Seçili filtreler için checklist oluşturulacak risk kaydı yok.');
    return;
  }
  const firma = aktifFirmaGetir();
  const bolum = document.getElementById('bolumFiltre').value || 'Tüm Tesisler/Konular';

  xlsxHazirOlduğunda(() => {
    const ustBilgiSatirlari = [
      ['TESİS/KONU', bolum],
      ['KONTROL TARİHİ', ''],
      ['KONTROL EDEN', ''],
      ['AMAÇ', 'Mevcut risklerin sahadaki durumunun kontrolü'],
      ['NOT', 'Uygun Değil veya Kısmen işaretlenen her madde açıklanacaktır.'],
      []
    ];
    const basliklar = ['Sıra', 'Risk No', 'Yer / Ekipman', 'Faaliyet', 'Tehlike', 'Risk', 'RP1',
      'Mevcut Önlemler', 'Kontrol Sonucu (Uygun / Uygun Değil)', 'Önlem Uygulanıyor mu (E / H / Kısmen)',
      'Uygunsuzluk Var mı (E / H)', 'Açıklama'];
    const satirlar = sirali.map((r, i) => [i + 1, r.riskNo, r.yer, r.faaliyet, r.tehlike, r.risk, r.RP1, r.onlem, '', '', '', '']);

    const ws = XLSX.utils.aoa_to_sheet([...ustBilgiSatirlari, basliklar, ...satirlar]);
    ws['!cols'] = [{ wch: 6 }, { wch: 12 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 30 }, { wch: 8 }, { wch: 35 }, { wch: 26 }, { wch: 32 }, { wch: 24 }, { wch: 40 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'RISK_CHECKLIST');
    XLSX.writeFile(wb, `Risk_Checklist_${((firma && firma.ad) || 'Firma').replace(/\s+/g, '_')}_${bolum.replace(/\s+/g, '_')}.xlsx`);
  });
}

async function riskChecklistPdfOlustur() {
  const sirali = _riskChecklistListesiHazirla();
  if (!sirali.length) {
    alert('Seçili filtreler için checklist oluşturulacak risk kaydı yok.');
    return;
  }
  const firma = aktifFirmaGetir();
  const bolum = document.getElementById('bolumFiltre').value || 'Tüm Tesisler/Konular';
  const bugun = gunAyYil(_bugun());

  const html = `
  <div id="rskChecklistKok">
    <style>
      #rskChecklistKok{ font-family: Arial, Helvetica, sans-serif; color:#111827; background:#fff; width:100%; font-size:9pt; }
      #rskChecklistKok *{ box-sizing:border-box; }
      #rskChecklistKok .fa-kutu{ border-collapse:collapse; font-size:7pt; width:42mm; table-layout:fixed; }
      #rskChecklistKok .fa-kutu td{ padding:1.5px 4px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      #rskChecklistKok .fa-kutu td:first-child{ font-weight:700; background:#f1f5f9; width:48%; }
      #rskChecklistKok .cl-ustsatir{ display:flex; justify-content:space-between; align-items:flex-start; gap:4mm; margin-bottom:3mm; }
      #rskChecklistKok .cl-baslik{ text-align:center; font-weight:800; font-size:15pt; margin-bottom:2mm; }
      #rskChecklistKok .cl-firma{ text-align:center; font-weight:600; font-size:11pt; color:#334155; margin-bottom:5mm; }
      #rskChecklistKok .cl-bilgi{ display:flex; justify-content:space-between; flex-wrap:wrap; gap:3mm; border:1px solid #94a3b8; padding:3mm 4mm; font-size:9.5pt; margin-bottom:4mm; }
      #rskChecklistKok .cl-talimat{ border:1px solid #94a3b8; padding:3mm 4mm; font-size:9pt; margin-bottom:4mm; }
      #rskChecklistKok table.cl-tablo{ width:100%; border-collapse:collapse; table-layout:fixed; }
      #rskChecklistKok table.cl-tablo th{ background:#e5e7eb; color:#111827; border:1px solid #333; padding:4px; font-size:8.5pt; }
      #rskChecklistKok table.cl-tablo td{ border:1px solid #94a3b8; padding:4px; font-size:8.5pt; overflow-wrap:anywhere; }
      #rskChecklistKok table.cl-tablo tr{ page-break-inside:avoid; }
      #rskChecklistKok .cl-imza{ margin-top:6mm; border-top:1px solid #94a3b8; padding-top:4mm; display:flex; justify-content:space-between; flex-wrap:wrap; gap:4mm; font-size:9.5pt; }
    </style>

    <div class="cl-ustsatir">
      <div style="flex:1;">
        <div class="cl-baslik">İSG RİSK KONTROL CHECKLIST</div>
        <div class="cl-firma">${_riskCiktiKacir(firma ? firma.ad : '')}</div>
      </div>
      ${formAyarlariKutusuHtml('risk')}
    </div>

    <div class="cl-bilgi">
      <div><b>Tesis/Konu:</b> ${_riskCiktiKacir(bolum)}</div>
      <div><b>Kontrol Tarihi:</b> ______________</div>
      <div><b>Rapor Tarihi:</b> ${bugun}</div>
    </div>

    <div class="cl-talimat">
      <b>Talimat:</b> Bu form, mevcut risklerin sahadaki durumunun kontrolü amacıyla kullanılır.
      "Uygun Değil" veya "Kısmen" işaretlenen her madde için açıklama yazılması zorunludur.
    </div>

    <table class="cl-tablo">
      <colgroup>
        <col style="width:4%"><col style="width:9%"><col style="width:13%"><col style="width:13%">
        <col style="width:12%"><col style="width:15%"><col style="width:6%"><col style="width:16%"><col style="width:12%">
      </colgroup>
      <thead>
        <tr>
          <th>#</th><th>Risk No</th><th>Yer / Ekipman</th><th>Faaliyet</th><th>Tehlike</th>
          <th>Risk</th><th>RP1</th><th>Mevcut Önlem</th><th>Kontrol / Not</th>
        </tr>
      </thead>
      <tbody>
        ${sirali.map((r, i) => `
          <tr>
            <td style="text-align:center;">${i + 1}</td>
            <td>${_riskCiktiKacir(r.riskNo)}</td>
            <td>${_riskCiktiKacir(r.yer)}</td>
            <td>${_riskCiktiKacir(r.faaliyet)}</td>
            <td>${_riskCiktiKacir(r.tehlike)}</td>
            <td>${_riskCiktiKacir(r.risk)}</td>
            <td style="text-align:center; font-weight:700;">${r.RP1}</td>
            <td>${_riskCiktiKacir(r.onlem) || '-'}</td>
            <td style="height:14mm;"></td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="cl-imza">
      <div><b>Kontrol Eden:</b> _____________________</div>
      <div><b>İmza:</b> _____________________</div>
      <div><b>Tarih:</b> ____ / ____ / ______</div>
    </div>
  </div>
  `;

  const mount = document.getElementById('yazdirmaAlani');
  mount.innerHTML = html;
  mount.style.display = 'block';

  await html2pdf()
    .set({
      margin: [8, 8, 8, 8],
      filename: `Risk_Checklist_${((firma && firma.ad) || 'Firma').replace(/\s+/g, '_')}_${bolum.replace(/\s+/g, '_')}.pdf`,
      image: { type: 'jpeg', quality: 0.95 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff', scrollX: 0, scrollY: 0 },
      jsPDF: { orientation: 'landscape', unit: 'mm', format: 'a4', compress: true },
      pagebreak: { mode: ['css', 'legacy'], avoid: ['tr'] }
    })
    .from(mount)
    .save();

  mount.innerHTML = '';
  mount.style.display = 'none';
}
