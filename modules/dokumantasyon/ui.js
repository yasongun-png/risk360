// Dokümantasyon modülü arayüzü: doküman listesi, şablondan oluşturma,
// bölüm bölüm doküman editörü, onay akışı (imzalı), numaralandırma ayarları,
// Uygulama Formları (Form Ayarları) listesi.

function _dkmKacir(v) {
  return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}
function _dkmDurumSinifi(durum) {
  return 'dkm-d-' + String(durum || '').toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşü]/g, h => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[h])).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
function _dkmRozet(durum) { return `<span class="dkm-rozet ${_dkmDurumSinifi(durum)}">${_dkmKacir(durum)}</span>`; }
const _dkmEl = id => document.getElementById(id);

let _dkmSekme = 'dokumanlar';
let _dkmDuzenlenen = null;   // editördeki dokümanın çalışma kopyası
let _dkmDegisti = false;

function dokumantasyonSayfasiniBaslat() {
  _dkmEl('dkmTurFiltre').innerHTML = '<option value="">Tüm Türler</option>' + DKM_TURLERI.map(t => `<option value="${t.anahtar}">${t.sira} · ${_dkmKacir(t.ad)}</option>`).join('');
  _dkmEl('dkmDurumFiltre').innerHTML = '<option value="">Tüm Durumlar</option>' + DKM_DURUMLARI.filter(d => d !== 'Arşiv (Eski Sürüm)').map(d => `<option>${_dkmKacir(d)}</option>`).join('');
  ['dkmTurFiltre', 'dkmDurumFiltre', 'dkmArsivGoster'].forEach(id => _dkmEl(id).addEventListener('change', _dkmListeCiz));
  _dkmEl('dkmArama').addEventListener('input', _dkmListeCiz);
  _dkmEl('dkmYeniBtn').onclick = _dkmYeniModalAc;
  _dkmEl('dkmAnaListeExcelBtn').onclick = dkmAnaListeExcel;
  _dkmEl('dkmAnaListeYazdirBtn').onclick = dkmAnaListeYazdir;
  _dkmEl('dkmAyarlarBtn').onclick = _dkmAyarlarModalAc;
  _dkmEl('dkmSekmeDokumanlar').onclick = () => _dkmSekmeSec('dokumanlar');
  _dkmEl('dkmSekmeFormlar').onclick = () => _dkmSekmeSec('formlar');
  _dkmEl('dkmModalKatman').addEventListener('click', e => { if (e.target.id === 'dkmModalKatman') _dkmModalKapat(); });
  window.addEventListener('beforeunload', e => { if (_dkmDuzenlenen && _dkmDegisti) { e.preventDefault(); e.returnValue = ''; } });

  // Bağlantıyla doğrudan doküman açma: index.html?dokuman=<id>
  const acilacak = new URLSearchParams(location.search).get('dokuman');
  if (acilacak && dkmDokumanIdIleGetirRepo(acilacak)) { dkmEditorAc(acilacak); return; }
  _dkmSekmeSec('dokumanlar');
}

function _dkmSekmeSec(sekme) {
  _dkmSekme = sekme;
  _dkmEl('dkmSekmeDokumanlar').classList.toggle('sekme-seciliDegil', sekme !== 'dokumanlar');
  _dkmEl('dkmSekmeFormlar').classList.toggle('sekme-seciliDegil', sekme !== 'formlar');
  _dkmEl('dkmBolumDokumanlar').style.display = sekme === 'dokumanlar' ? '' : 'none';
  _dkmEl('dkmBolumFormlar').style.display = sekme === 'formlar' ? '' : 'none';
  _dkmEl('dkmBolumEditor').style.display = 'none';
  _dkmEl('dkmListeAlani').style.display = '';
  if (sekme === 'dokumanlar') { _dkmOzetCiz(); _dkmListeCiz(); } else _dkmFormlarCiz();
}

// ===================== ÖZET + LİSTE =====================

function _dkmOzetCiz() {
  const o = dkmOzetHesapla();
  const kart = (etiket, sayi, renk, filtre) => `<div class="dkm-ozet-kart" ${filtre ? `data-durum="${_dkmKacir(filtre)}" style="cursor:pointer;"` : ''}><div class="dkm-ozet-sayi" style="color:${renk};">${sayi}</div><div class="dkm-ozet-etiket">${etiket}</div></div>`;
  _dkmEl('dkmOzet').innerHTML = `
    ${kart('Toplam doküman', o.toplam, '#1d4ed8')}
    ${kart('Yürürlükte', o.yururlukte, '#15803d', 'Yürürlükte')}
    ${kart('Taslak / İade', o.taslak, '#6b7280', 'Taslak')}
    ${kart('Kontrol / Onay bekliyor', o.onayda, '#b45309', o.onayda ? 'Kontrolde' : '')}
    ${kart('Gözden geçirme gecikmiş', o.gozdenGecirmeGecikmis, o.gozdenGecirmeGecikmis ? '#b91c1c' : '#6b7280')}
    ${kart('Gözden geçirme yaklaşıyor (30 gün)', o.gozdenGecirmeYaklasan, o.gozdenGecirmeYaklasan ? '#b45309' : '#6b7280')}`;
  _dkmEl('dkmOzet').querySelectorAll('[data-durum]').forEach(k => k.onclick = () => { _dkmEl('dkmDurumFiltre').value = k.dataset.durum; _dkmListeCiz(); });
}

function _dkmListeCiz() {
  const liste = dkmDokumanlariGetir({
    arsivDahil: _dkmEl('dkmArsivGoster').checked,
    tur: _dkmEl('dkmTurFiltre').value,
    durum: _dkmEl('dkmDurumFiltre').value,
    arama: _dkmEl('dkmArama').value
  });
  const govde = _dkmEl('dkmTabloGovde');
  let sonTur = '';
  govde.innerHTML = liste.map(d => {
    const t = dkmTurBilgisi(d.tur);
    const grup = sonTur !== d.tur ? `<tr class="dkm-grup-satir"><td colspan="8">📁 ${t.sira}_${_dkmKacir(t.ad)}</td></tr>` : '';
    sonTur = d.tur;
    const gg = dkmGozdenGecirmeDurumu(d);
    const ggHtml = d.gozdenGecirmeTarihi ? `<span style="${gg === 'gecikmis' ? 'color:#b91c1c;font-weight:700;' : gg === 'yaklasiyor' ? 'color:#b45309;font-weight:700;' : ''}">${gunAyYil(d.gozdenGecirmeTarihi)}${gg === 'gecikmis' ? ' ⚠' : ''}</span>` : '-';
    return `${grup}<tr>
      <td><b>${_dkmKacir(d.dokumanNo)}</b></td>
      <td><a href="#" class="dkm-ac" data-id="${d.id}">${_dkmKacir(d.ad)}</a>${d.ekDosya ? ' <span title="Ek dosya var">📎</span>' : ''}${d.sonrakiSurumId && d.durum === 'Yürürlükte' ? ' <span style="font-size:11px;color:#b45309;">(revizyon taslağı var)</span>' : ''}</td>
      <td>${_dkmKacir(t.ad)}</td>
      <td style="text-align:center;">${_dkmKacir(d.surumNo)}</td>
      <td>${gunAyYil(d.surumTarihi) || '-'}</td>
      <td>${_dkmRozet(d.durum)}</td>
      <td>${ggHtml}</td>
      <td style="white-space:nowrap;">
        <button type="button" class="tablo-buton dkm-ac" data-id="${d.id}">Aç</button>
        <button type="button" class="tablo-buton dkm-word" data-id="${d.id}">Word</button>
        <button type="button" class="tablo-buton dkm-yazdir" data-id="${d.id}">Yazdır/PDF</button>
      </td></tr>`;
  }).join('');
  _dkmEl('dkmBosDurum').classList.toggle('gorunur', !liste.length);
  _dkmEl('dkmBosDurum').innerHTML = dkmDokumanlariTumunuGetir().length
    ? 'Filtreye uyan doküman yok.'
    : 'Henüz doküman yok. <b>+ Yeni Doküman</b> ile boş bir şablondan ya da hazır örnek prosedür/talimat/formlardan başlayın.';
  govde.querySelectorAll('.dkm-ac').forEach(b => b.onclick = e => { e.preventDefault(); dkmEditorAc(b.dataset.id); });
  govde.querySelectorAll('.dkm-word').forEach(b => b.onclick = () => _dkmIslemSarmal(b, () => dkmDokumanWordIndir(b.dataset.id)));
  govde.querySelectorAll('.dkm-yazdir').forEach(b => b.onclick = () => dkmDokumanYazdir(b.dataset.id));
}

async function _dkmIslemSarmal(buton, fn) {
  const eski = buton.textContent;
  buton.disabled = true; buton.textContent = 'Hazırlanıyor…';
  try { await fn(); } catch (e) { console.error(e); alert('İşlem tamamlanamadı: ' + (e.message || e)); }
  finally { buton.disabled = false; buton.textContent = eski; }
}

function _dkmFormlarCiz() {
  _dkmEl('dkmFormlarGovde').innerHTML = DKM_UYGULAMA_FORMLARI.map(f => {
    const a = formAyarlariGetir(f.modul);
    return `<tr>
      <td>${_dkmKacir(f.ad)}</td>
      <td><b>${_dkmKacir(a.dokumanNo) || '<span style="color:#9ca3af;">— girilmedi —</span>'}</b></td>
      <td style="text-align:center;">${_dkmKacir(a.surumNo) || '-'}</td>
      <td>${_dkmKacir(a.surumTarihi) || '-'}</td>
      <td style="white-space:nowrap;"><button type="button" class="tablo-buton dkm-fa" data-modul="${f.modul}" data-ad="${_dkmKacir(f.ad)}">Numara / Sürüm</button>
        <a class="tablo-buton" href="${f.baglanti}">Modüle git →</a></td></tr>`;
  }).join('');
  _dkmEl('dkmFormlarGovde').querySelectorAll('.dkm-fa').forEach(b => b.onclick = () => formAyarlariModalAc(b.dataset.modul, b.dataset.ad, _dkmFormlarCiz));
}

// ===================== MODAL ALTYAPISI =====================

function _dkmModalAc(html, genislik) {
  const kutu = _dkmEl('dkmModalKutu');
  kutu.style.maxWidth = (genislik || 560) + 'px';
  kutu.innerHTML = html + '<button type="button" class="tablo-buton" id="dkmModalKapatX" style="position:absolute; top:20px; right:24px;">✕</button>';
  _dkmEl('dkmModalKapatX').onclick = _dkmModalKapat;
  _dkmEl('dkmModalKatman').classList.add('acik');
}
function _dkmModalKapat() { _dkmEl('dkmModalKatman').classList.remove('acik'); _dkmEl('dkmModalKutu').innerHTML = ''; }

// ===================== YENİ DOKÜMAN =====================

function _dkmYeniModalAc() {
  const gruplar = {};
  DKM_SABLONLARI.forEach(s => { (gruplar[s.grup] = gruplar[s.grup] || []).push(s); });
  const kart = s => {
    const t = dkmTurBilgisi(s.tur);
    return `<button type="button" class="dkm-sablon-kart" data-sablon="${s.id}"><span class="dkm-sablon-tur">${_dkmKacir(t.ad)} · ${_dkmKacir(dkmSonrakiNumara(s.tur))}</span><span class="dkm-sablon-ad">${_dkmKacir(String(s.ad).replace(/\{FIRMA\}/g, (aktifFirmaGetir() || {}).ad || ''))}</span><span class="dkm-sablon-alt">${s.bolumler.length} bölüm</span></button>`;
  };
  _dkmModalAc(`
    <h3>Yeni Doküman</h3>
    <p style="font-size:12.5px; color:var(--metin-soluk); margin-top:-8px;">Doküman numarası türe göre otomatik verilir (ör. P001 İSG). Oluşturduktan sonra tüm bölümleri düzenleyebilirsiniz.</p>
    ${Object.keys(gruplar).map(g => `<div class="form-bolum-baslik">${_dkmKacir(g)}</div><div class="dkm-sablon-izgara">${gruplar[g].map(kart).join('')}</div>`).join('')}
    <div class="form-bolum-baslik">Acil Durum Planı</div>
    <div class="dkm-bilgi">🚨 Acil durum planı; ekipler, senaryolar, toplanma yeri ve ekip listeleriyle birlikte <b>Acil Durum modülündeki Plan sayfasında</b> hazırlanır (Word/PDF, revizyon geçmişi dahil).
      <div style="margin-top:8px; display:flex; gap:8px; flex-wrap:wrap;">
        <a class="birincil" style="width:auto; text-decoration:none; padding:8px 14px;" href="../acil-durum/plan.html">Acil Durum Planı'nı Aç →</a>
        <button type="button" class="ikincil" id="dkmAdpKayitBtn">Ana listeye kaydı ekle (PDF yükleyerek)</button>
      </div>
    </div>`, 760);
  _dkmEl('dkmModalKutu').querySelectorAll('[data-sablon]').forEach(b => b.onclick = () => {
    const s = dkmSablondanOlustur(b.dataset.sablon);
    if (!s.basarili) { alert(Object.values(s.hatalar).join('\n')); return; }
    _dkmModalKapat();
    dkmEditorAc(s.dokuman.id);
  });
  _dkmEl('dkmAdpKayitBtn').onclick = () => {
    const firma = aktifFirmaGetir();
    const s = dkmDokumanEkle({ tur: 'acil-durum-plani', ad: `${firma ? firma.ad + ' ' : ''}Acil Durum Planı`, sorumluBirim: 'İSG Birimi', ilgiliMevzuat: 'İşyerlerinde Acil Durumlar Hakkında Yönetmelik', numaraliBasliklar: true, onayTablosuBas: true, bolumler: [] });
    if (!s.basarili) { alert(Object.values(s.hatalar).join('\n')); return; }
    _dkmModalKapat();
    dkmEditorAc(s.dokuman.id);
  };
}

// ===================== EDİTÖR =====================

function dkmEditorAc(id) {
  const d = dkmDokumanIdIleGetirRepo(id);
  if (!d) return;
  _dkmDuzenlenen = JSON.parse(JSON.stringify(d));
  _dkmDegisti = false;
  _dkmEl('dkmListeAlani').style.display = 'none';
  _dkmEl('dkmBolumEditor').style.display = '';
  history.replaceState(null, '', location.pathname + '?dokuman=' + encodeURIComponent(id));
  _dkmEditorCiz();
  window.scrollTo(0, 0);
}

function _dkmEditorKapat() {
  if (_dkmDegisti && !confirm('Kaydedilmemiş değişiklikler var. Kaydetmeden çıkılsın mı?')) return;
  _dkmDuzenlenen = null; _dkmDegisti = false;
  history.replaceState(null, '', location.pathname);
  _dkmSekmeSec(_dkmSekme);
}

function _dkmDuzenlenebilirMi() { return _dkmDuzenlenen && DKM_DUZENLENEBILIR_DURUMLAR.includes(_dkmDuzenlenen.durum); }

function _dkmEditorCiz() {
  const d = _dkmDuzenlenen;
  const a = dkmAyarlariGetir();
  const duz = _dkmDuzenlenebilirMi();
  const dis = duz ? '' : 'disabled';
  const t = dkmTurBilgisi(d.tur);
  const surumler = dkmRevizyonZinciriIdleri(d.id).map(dkmDokumanIdIleGetirRepo).filter(Boolean).sort((x, y) => String(x.surumNo).localeCompare(String(y.surumNo), 'tr', { numeric: true }));

  _dkmEl('dkmBolumEditor').innerHTML = `
    <div class="dkm-editor-ust">
      <button type="button" class="ikincil" id="dkmGeriBtn">← Doküman listesi</button>
      <div style="flex:1; min-width:200px;"><div style="font-size:12px; color:var(--metin-soluk);">${_dkmKacir(t.sira)}_${_dkmKacir(t.ad)}</div><div style="font-weight:800; font-size:17px;">${_dkmKacir(d.dokumanNo)} — ${_dkmKacir(d.ad) || '(adsız)'} <span style="font-weight:500; font-size:13px;">Sürüm ${_dkmKacir(d.surumNo)}</span> ${_dkmRozet(d.durum)}</div></div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        ${duz ? '<button type="button" class="birincil" style="width:auto;" id="dkmKaydetBtn">💾 Kaydet</button>' : ''}
        <button type="button" class="ikincil" id="dkmWordBtn">⬇ Word</button>
        <button type="button" class="ikincil" id="dkmYazdirBtn">🖨 Önizle / PDF</button>
        <button type="button" class="ikincil" id="dkmKopyaBtn">Kopyala</button>
        <button type="button" class="ikincil sil" id="dkmSilBtn">Sil</button>
      </div>
    </div>
    ${duz ? '' : `<div class="dkm-bilgi" style="margin-bottom:12px;">🔒 "${_dkmKacir(d.durum)}" durumundaki doküman düzenlenemez.${d.durum === 'Yürürlükte' ? ' İçeriği değiştirmek için aşağıdaki onay panelinden <b>Yeni Revizyon</b> açın; eski sürüm, yeni sürüm onaylanınca otomatik arşivlenir.' : ['Kontrolde', 'Onay Bekliyor'].includes(d.durum) ? ' Değişiklik gerekiyorsa <b>Taslağa Geri Çek</b>.' : ''}</div>`}
    ${d.tur === 'acil-durum-plani' ? `<div class="dkm-bilgi" style="margin-bottom:12px;">🚨 Planın içeriği (ekipler, senaryolar, listeler) <a href="../acil-durum/plan.html"><b>Acil Durum → Acil Durum Planı</b></a> sayfasında hazırlanır. Burada planın numarası, sürümü ve onayı takip edilir; imzalı plan PDF'ini <b>Ek Dosya</b> olarak yükleyebilirsiniz.</div>` : ''}

    <div class="dkm-editor-izgara">
      <div>
        <div class="kart dkm-panel">
          <div class="form-bolum-baslik">Doküman Bilgileri</div>
          <div class="form-satir-ikili">
            <div><label>Tür</label><select id="dkmfTur" ${dis}>${DKM_TURLERI.map(x => `<option value="${x.anahtar}" ${x.anahtar === d.tur ? 'selected' : ''}>${x.sira} · ${_dkmKacir(x.ad)}</option>`).join('')}</select></div>
            <div><label>Doküman No <button type="button" class="tablo-buton" id="dkmNoYenileBtn" ${dis} title="Türe göre sıradaki numarayı ver">↻ otomatik</button></label><input type="text" id="dkmfNo" value="${_dkmKacir(d.dokumanNo)}" ${dis}><div class="dkm-hata" id="dkmfNoHata"></div></div>
          </div>
          <label>Doküman Adı</label><input type="text" id="dkmfAd" value="${_dkmKacir(d.ad)}" ${dis}><div class="dkm-hata" id="dkmfAdHata"></div>
          <div class="form-satir-ikili">
            <div><label>Sürüm No</label><input type="text" id="dkmfSurumNo" value="${_dkmKacir(d.surumNo)}" ${dis}></div>
            <div><label>Sürüm Tarihi <span style="font-weight:400;color:var(--metin-soluk);">(boşsa onay günü)</span></label><input type="date" id="dkmfSurumTarihi" value="${_dkmKacir(d.surumTarihi)}" ${dis}></div>
          </div>
          <div class="form-satir-ikili">
            <div><label>Sorumlu Birim</label><input type="text" id="dkmfBirim" value="${_dkmKacir(d.sorumluBirim)}" placeholder="İSG Birimi"></div>
            <div><label>Sonraki Gözden Geçirme</label><input type="date" id="dkmfGozden" value="${_dkmKacir(d.gozdenGecirmeTarihi)}"></div>
          </div>
          <label>İlgili Mevzuat</label><input type="text" id="dkmfMevzuat" value="${_dkmKacir(d.ilgiliMevzuat)}" ${dis} placeholder="ör. 6331 sayılı İSG Kanunu">
          ${d.oncekiSurumId || d.revizyonNotu ? `<label>Revizyon Açıklaması <span style="font-weight:400;color:var(--metin-soluk);">(Doküman Tarihçesi'ne yazılır)</span></label><input type="text" id="dkmfRevNot" value="${_dkmKacir(d.revizyonNotu)}" ${dis}>` : ''}
          <div style="display:flex; gap:18px; flex-wrap:wrap; font-size:13px; margin-top:4px;">
            <label style="display:flex; gap:6px; align-items:center; font-weight:500;"><input type="checkbox" id="dkmfNumarali" ${d.numaraliBasliklar ? 'checked' : ''} ${dis} style="width:auto; margin:0;"> Başlıkları numarala (1., 2., 3.)</label>
            <label style="display:flex; gap:6px; align-items:center; font-weight:500;"><input type="checkbox" id="dkmfOnayTablo" ${d.onayTablosuBas ? 'checked' : ''} ${dis} style="width:auto; margin:0;"> Sonda onay tablosu ve doküman tarihçesi</label>
          </div>
          ${duz ? '' : '<button type="button" class="ikincil" id="dkmEkBilgiKaydetBtn" style="margin-top:10px;">Sorumlu birim / gözden geçirme tarihini kaydet</button>'}
        </div>

        <div class="kart dkm-panel">
          <div class="form-bolum-baslik">İçerik Bölümleri</div>
          <p style="font-size:12px; color:var(--metin-soluk); margin:0 0 10px;">Metin bölümlerinde "- " ile başlayan satır madde işareti, "4.1. Alt Başlık" biçimindeki kısa satır alt başlık olur. Formlarda alanları aynı satıra yan yana koymak için "|" kullanın.</p>
          <div id="dkmBolumler"></div>
          ${duz ? `<div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:10px;">${DKM_BOLUM_TIPLERI.map(bt => `<button type="button" class="ikincil dkm-bolum-ekle" data-tip="${bt.anahtar}">+ ${_dkmKacir(bt.ad)}</button>`).join('')}</div>` : ''}
        </div>
      </div>

      <div>
        <div class="kart dkm-panel" id="dkmOnayPaneli"></div>

        <div class="kart dkm-panel">
          <div class="form-bolum-baslik">Ek Dosya (taranmış / imzalı asıl)</div>
          ${d.ekDosya ? `<div style="font-size:13px;">📎 <a href="${_dkmKacir(d.ekDosya.url)}" target="_blank" rel="noopener">${_dkmKacir(d.ekDosya.ad)}</a> <span style="color:var(--metin-soluk);">(${Math.round((d.ekDosya.boyut || 0) / 1024)} KB)</span> <button type="button" class="tablo-buton sil" id="dkmEkKaldirBtn">Kaldır</button></div>` : '<div style="font-size:12.5px; color:var(--metin-soluk);">Islak imzalı PDF, dışarıda hazırlanmış Word/Excel veya şema görseli eklenebilir.</div>'}
          <input type="file" id="dkmEkDosya" accept="${DKM_EK_UZANTILAR.join(',')}" style="margin-top:8px;">
          <div class="dkm-hata" id="dkmEkHata"></div>
        </div>

        ${surumler.length > 1 ? `<div class="kart dkm-panel"><div class="form-bolum-baslik">Sürümler</div>${surumler.map(s => `<div style="display:flex; justify-content:space-between; gap:8px; font-size:13px; padding:4px 0; border-bottom:1px solid var(--kenarlik,#e5e7eb);"><span>${s.id === d.id ? '▶ ' : ''}<a href="#" class="dkm-surum-ac" data-id="${s.id}">Sürüm ${_dkmKacir(s.surumNo)}</a> ${gunAyYil(s.surumTarihi) || ''}</span>${_dkmRozet(s.durum)}</div>`).join('')}</div>` : ''}
      </div>
    </div>`;

  _dkmBolumleriCiz();
  _dkmOnayPaneliCiz();
  _dkmEditorOlaylariBagla();
}

function _dkmEditorOlaylariBagla() {
  const d = _dkmDuzenlenen;
  _dkmEl('dkmGeriBtn').onclick = _dkmEditorKapat;
  if (_dkmEl('dkmKaydetBtn')) _dkmEl('dkmKaydetBtn').onclick = () => _dkmKaydet(true);
  _dkmEl('dkmWordBtn').onclick = () => _dkmCiktiOncesiKaydet(() => _dkmIslemSarmal(_dkmEl('dkmWordBtn'), () => dkmDokumanWordIndir(d.id)));
  _dkmEl('dkmYazdirBtn').onclick = () => _dkmCiktiOncesiKaydet(() => dkmDokumanYazdir(d.id));
  _dkmEl('dkmKopyaBtn').onclick = () => {
    if (!confirm('Bu dokümanın içeriğiyle yeni numaralı bir taslak oluşturulsun mu?')) return;
    const s = dkmKopyala(d.id);
    if (!s.basarili) { alert(Object.values(s.hatalar).join('\n')); return; }
    _dkmDegisti = false; dkmEditorAc(s.dokuman.id);
  };
  _dkmEl('dkmSilBtn').onclick = () => {
    if (!confirm(`"${d.dokumanNo} ${d.ad}" (Sürüm ${d.surumNo}) silinsin mi? Çöp Kutusu'ndan geri alınabilir.`)) return;
    const s = dkmDokumanSil(d.id);
    if (!s.basarili) return;
    _dkmDegisti = false; _dkmEditorKapat();
  };
  document.querySelectorAll('.dkm-surum-ac').forEach(a => a.onclick = e => { e.preventDefault(); if (_dkmDegisti && !confirm('Kaydedilmemiş değişiklikler kaybolacak. Devam edilsin mi?')) return; dkmEditorAc(a.dataset.id); });

  // Üst bilgi alanları
  const bagla = (id, alan, donustur) => { const el = _dkmEl(id); if (!el) return; el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', () => { d[alan] = donustur ? donustur(el) : el.value; _dkmDegisti = true; }); };
  bagla('dkmfNo', 'dokumanNo'); bagla('dkmfAd', 'ad'); bagla('dkmfSurumNo', 'surumNo'); bagla('dkmfSurumTarihi', 'surumTarihi');
  bagla('dkmfBirim', 'sorumluBirim'); bagla('dkmfGozden', 'gozdenGecirmeTarihi'); bagla('dkmfMevzuat', 'ilgiliMevzuat'); bagla('dkmfRevNot', 'revizyonNotu');
  bagla('dkmfNumarali', 'numaraliBasliklar', el => el.checked); bagla('dkmfOnayTablo', 'onayTablosuBas', el => el.checked);
  if (_dkmEl('dkmfTur')) _dkmEl('dkmfTur').addEventListener('change', e => {
    d.tur = e.target.value; _dkmDegisti = true;
    if (confirm('Doküman numarası yeni türe göre yeniden verilsin mi?')) { d.dokumanNo = dkmSonrakiNumara(d.tur); _dkmEl('dkmfNo').value = d.dokumanNo; }
  });
  if (_dkmEl('dkmNoYenileBtn')) _dkmEl('dkmNoYenileBtn').onclick = () => {
    const mevcutSira = dkmSonrakiNumara(d.tur);
    d.dokumanNo = mevcutSira; _dkmEl('dkmfNo').value = mevcutSira; _dkmDegisti = true;
  };
  if (_dkmEl('dkmEkBilgiKaydetBtn')) _dkmEl('dkmEkBilgiKaydetBtn').onclick = () => {
    dkmDokumanEkBilgiGuncelle(d.id, { sorumluBirim: d.sorumluBirim, gozdenGecirmeTarihi: d.gozdenGecirmeTarihi });
    _dkmDegisti = false; alert('Kaydedildi.');
  };

  document.querySelectorAll('.dkm-bolum-ekle').forEach(b => b.onclick = () => {
    const tip = b.dataset.tip;
    const ornek = { secenek: 'Evet\nHayır', imza: 'Bildiren\nİSG Uzmanı\nİşin Sorumlusu', tablo: 'Sıra | Açıklama | Sorumlu | Tarih', alanlar: 'Adı Soyadı: | Görevi:\nTarih: | Bölüm:' }[tip] || '';
    d.bolumler.push(dkmBolumOlustur({ tip, metin: ornek }));
    _dkmDegisti = true; _dkmBolumleriCiz();
    const son = _dkmEl('dkmBolumler').lastElementChild; if (son) son.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // Ek dosya
  _dkmEl('dkmEkDosya').onchange = async e => {
    const dosya = e.target.files[0]; if (!dosya) return;
    _dkmEl('dkmEkHata').textContent = 'Yükleniyor…';
    const s = await dkmEkDosyaYukle(d.id, dosya);
    if (!s.basarili) { _dkmEl('dkmEkHata').textContent = s.hata; return; }
    _dkmDuzenlenen.ekDosya = dkmDokumanIdIleGetirRepo(d.id).ekDosya;
    _dkmEditorCiz();
  };
  if (_dkmEl('dkmEkKaldirBtn')) _dkmEl('dkmEkKaldirBtn').onclick = async () => {
    if (!confirm('Ek dosya kaldırılsın mı?')) return;
    await dkmEkDosyaKaldir(d.id); _dkmDuzenlenen.ekDosya = null; _dkmEditorCiz();
  };
}

function _dkmBolumleriCiz() {
  const d = _dkmDuzenlenen;
  const duz = _dkmDuzenlenebilirMi();
  const dis = duz ? '' : 'disabled';
  const kutu = _dkmEl('dkmBolumler');
  if (!d.bolumler.length) { kutu.innerHTML = '<div style="font-size:13px; color:var(--metin-soluk); padding:10px 0;">Bölüm yok.</div>'; return; }
  let no = 0;
  kutu.innerHTML = d.bolumler.map((b, i) => {
    if (b.baslik) no++;
    const ipucu = { metin: 'Paragraf metni; "- " madde, "4.1. Alt başlık"', kutu: 'Boş bırakın ya da açıklama yazın', alanlar: 'Her satır bir alan, ör. "Adı Soyadı: | Görevi:"', secenek: 'Her satır bir işaret kutusu', tablo: 'İlk satır: Başlık 1 | Başlık 2 | Başlık 3 — altına isterseniz dolu satırlar', imza: 'Her satır bir imza sütunu (ör. Hazırlayan)', gorsel: 'Görselin altına açıklama (isteğe bağlı)' }[b.tip];
    const satirAlani = ['kutu', 'tablo'].includes(b.tip) ? `<label style="display:flex; gap:6px; align-items:center; font-size:12px; font-weight:500; margin:0;">${b.tip === 'kutu' ? 'Yükseklik (satır)' : 'Boş satır sayısı'} <input type="number" min="1" max="40" class="dkm-b-satir" data-i="${i}" value="${b.satir}" ${dis} style="width:64px; margin:0;"></label>` : '';
    return `<div class="dkm-bolum-kart">
      <div class="dkm-bolum-ust">
        <span class="dkm-bolum-no">${b.baslik && d.numaraliBasliklar ? no + '.' : '•'}</span>
        <input type="text" class="dkm-b-baslik" data-i="${i}" value="${_dkmKacir(b.baslik)}" placeholder="Bölüm başlığı (ör. AMAÇ)" ${dis} style="margin:0; flex:1;">
        <select class="dkm-b-tip" data-i="${i}" ${dis} style="width:auto; margin:0;">${DKM_BOLUM_TIPLERI.map(bt => `<option value="${bt.anahtar}" ${bt.anahtar === b.tip ? 'selected' : ''}>${_dkmKacir(bt.ad)}</option>`).join('')}</select>
        ${duz ? `<button type="button" class="tablo-buton dkm-b-yukari" data-i="${i}" title="Yukarı" ${i === 0 ? 'disabled' : ''}>▲</button><button type="button" class="tablo-buton dkm-b-asagi" data-i="${i}" title="Aşağı" ${i === d.bolumler.length - 1 ? 'disabled' : ''}>▼</button><button type="button" class="tablo-buton sil dkm-b-sil" data-i="${i}" title="Bölümü sil">✕</button>` : ''}
      </div>
      ${b.tip === 'gorsel' ? `<div style="margin:8px 0;">${b.gorselUrl ? `<img data-foto-ref="${_dkmKacir(b.gorselUrl)}" style="max-width:100%; max-height:260px; border:1px solid #e5e7eb; border-radius:6px;">` : ''}${duz ? `<div><input type="file" accept="image/*" class="dkm-b-gorsel" data-i="${i}" style="margin-top:6px;"></div>` : ''}</div>` : ''}
      <textarea class="dkm-b-metin" data-i="${i}" ${dis} placeholder="${_dkmKacir(ipucu)}" rows="${b.tip === 'metin' ? Math.min(18, Math.max(4, String(b.metin).split('\n').length + 1)) : 3}" style="margin:8px 0 4px; font-family:inherit;">${_dkmKacir(b.metin)}</textarea>
      ${satirAlani}
    </div>`;
  }).join('');
  if (typeof fotoReferanslariCoz === 'function') fotoReferanslariCoz(kutu);
  if (!duz) return;
  const al = (sinif, olay, fn) => kutu.querySelectorAll(sinif).forEach(el => el.addEventListener(olay, () => fn(el, Number(el.dataset.i))));
  al('.dkm-b-baslik', 'input', (el, i) => { d.bolumler[i].baslik = el.value; _dkmDegisti = true; });
  al('.dkm-b-baslik', 'change', () => _dkmBolumleriCiz());
  al('.dkm-b-metin', 'input', (el, i) => { d.bolumler[i].metin = el.value; _dkmDegisti = true; });
  al('.dkm-b-satir', 'input', (el, i) => { d.bolumler[i].satir = Math.max(1, Math.min(40, Number(el.value) || 1)); _dkmDegisti = true; });
  al('.dkm-b-tip', 'change', (el, i) => { d.bolumler[i].tip = el.value; _dkmDegisti = true; _dkmBolumleriCiz(); });
  al('.dkm-b-sil', 'click', (el, i) => { if (!confirm('Bölüm silinsin mi?')) return; d.bolumler.splice(i, 1); _dkmDegisti = true; _dkmBolumleriCiz(); });
  al('.dkm-b-yukari', 'click', (el, i) => { if (i < 1) return; [d.bolumler[i - 1], d.bolumler[i]] = [d.bolumler[i], d.bolumler[i - 1]]; _dkmDegisti = true; _dkmBolumleriCiz(); });
  al('.dkm-b-asagi', 'click', (el, i) => { if (i >= d.bolumler.length - 1) return; [d.bolumler[i + 1], d.bolumler[i]] = [d.bolumler[i], d.bolumler[i + 1]]; _dkmDegisti = true; _dkmBolumleriCiz(); });
  kutu.querySelectorAll('.dkm-b-gorsel').forEach(el => el.addEventListener('change', async () => {
    const dosya = el.files[0]; if (!dosya) return;
    const i = Number(el.dataset.i);
    try {
      const firma = aktifFirmaGetir();
      // Şemalar okunaklı kalsın diye daha yüksek çözünürlük (1800 px).
      const sonuc = await fotoYukle(dosya, `dokumantasyon/${firma ? firma.slug : 'ortak'}`, 1800, 0.8);
      d.bolumler[i].gorselUrl = sonuc.url; _dkmDegisti = true; _dkmBolumleriCiz();
    } catch (e) { alert(e.message || e); }
  }));
}

function _dkmFormHatalariniGoster(hatalar) {
  ['dkmfNoHata', 'dkmfAdHata'].forEach(id => { if (_dkmEl(id)) _dkmEl(id).textContent = ''; });
  if (hatalar.dokumanNo && _dkmEl('dkmfNoHata')) _dkmEl('dkmfNoHata').textContent = hatalar.dokumanNo;
  if (hatalar.ad && _dkmEl('dkmfAdHata')) _dkmEl('dkmfAdHata').textContent = hatalar.ad;
  if (hatalar.genel) alert(hatalar.genel);
}

function _dkmKaydet(bildir) {
  const d = _dkmDuzenlenen;
  if (!_dkmDuzenlenebilirMi()) return true;
  const s = dkmDokumanGuncelle(d.id, d);
  if (!s.basarili) { _dkmFormHatalariniGoster(s.hatalar); return false; }
  _dkmDuzenlenen = JSON.parse(JSON.stringify(s.dokuman));
  _dkmDegisti = false;
  _dkmEditorCiz();
  if (bildir) _dkmBildirim('Kaydedildi.');
  return true;
}

function _dkmCiktiOncesiKaydet(fn) {
  if (_dkmDegisti) {
    if (!_dkmDuzenlenebilirMi()) dkmDokumanEkBilgiGuncelle(_dkmDuzenlenen.id, { sorumluBirim: _dkmDuzenlenen.sorumluBirim, gozdenGecirmeTarihi: _dkmDuzenlenen.gozdenGecirmeTarihi });
    else if (!_dkmKaydet(false)) return;
    _dkmDegisti = false;
  }
  fn();
}

function _dkmBildirim(metin) {
  let el = _dkmEl('dkmBildirim');
  if (!el) { el = document.createElement('div'); el.id = 'dkmBildirim'; el.className = 'dkm-bildirim'; document.body.appendChild(el); }
  el.textContent = metin; el.style.opacity = '1';
  clearTimeout(el._z); el._z = setTimeout(() => { el.style.opacity = '0'; }, 1800);
}

// ===================== ONAY PANELİ =====================

function _dkmOnayPaneliCiz() {
  const d = _dkmDuzenlenen;
  const a = dkmAyarlariGetir();
  const adimlar = [
    { rol: 'hazirlayan', tamam: !['Taslak', 'İade Edildi'].includes(d.durum) },
    { rol: 'kontrolEden', tamam: ['Onay Bekliyor', 'Yürürlükte', 'Yürürlükten Kaldırıldı', 'Arşiv (Eski Sürüm)'].includes(d.durum) },
    { rol: 'onaylayan', tamam: ['Yürürlükte', 'Yürürlükten Kaldırıldı', 'Arşiv (Eski Sürüm)'].includes(d.durum) }
  ];
  const aktif = { 'Taslak': 'hazirlayan', 'İade Edildi': 'hazirlayan', 'Kontrolde': 'kontrolEden', 'Onay Bekliyor': 'onaylayan' }[d.durum];
  const adimHtml = adimlar.map(s => {
    const o = d.onay[s.rol];
    const durum = s.tamam ? '✅' : aktif === s.rol ? '⏳' : '○';
    return `<div class="dkm-onay-adim ${aktif === s.rol ? 'aktif' : ''}">
      <div style="font-size:18px;">${durum}</div>
      <div style="flex:1;"><div style="font-weight:700; font-size:13px;">${_dkmKacir(a.rolEtiketleri[s.rol])}</div>
      <div style="font-size:12.5px;">${_dkmKacir(o.ad) || '<span style="color:#9ca3af;">atanmadı</span>'}${o.unvan ? ' · ' + _dkmKacir(o.unvan) : ''}</div>
      ${s.tamam && o.tarih ? `<div style="font-size:11.5px; color:var(--metin-soluk);">${gunAyYil(o.tarih)}${o.imzaUrl ? ' · imzalı' : ''}</div>` : ''}</div>
      ${o.imzaUrl && s.tamam ? `<img data-foto-ref="${_dkmKacir(o.imzaUrl)}" style="max-height:36px; max-width:90px;">` : ''}
    </div>`;
  }).join('');

  const btn = (id, etiket, sinif) => `<button type="button" class="${sinif || 'ikincil'}" id="${id}" style="${sinif === 'birincil' ? 'width:auto;' : ''}">${etiket}</button>`;
  let eylemler = '';
  if (['Taslak', 'İade Edildi'].includes(d.durum)) eylemler = btn('dkmKontroleGonderBtn', '📤 Kontrole Gönder', 'birincil');
  else if (d.durum === 'Kontrolde') eylemler = btn('dkmKontrolBtn', `✔ ${_dkmKacir(a.rolEtiketleri.kontrolEden)} — Kontrol Et`, 'birincil') + btn('dkmGeriCekBtn', 'Taslağa Geri Çek');
  else if (d.durum === 'Onay Bekliyor') eylemler = btn('dkmOnaylaBtn', `✔ ${_dkmKacir(a.rolEtiketleri.onaylayan)} — Onayla`, 'birincil') + btn('dkmGeriCekBtn', 'Taslağa Geri Çek');
  else if (d.durum === 'Yürürlükte') eylemler = (d.sonrakiSurumId && dkmDokumanIdIleGetirRepo(d.sonrakiSurumId) ? btn('dkmRevizyonaGitBtn', '→ Revizyon taslağını aç', 'birincil') : btn('dkmRevizyonBtn', '✎ Yeni Revizyon', 'birincil')) + btn('dkmKaldirBtn', 'Yürürlükten Kaldır');

  const sonIade = d.durum === 'İade Edildi' ? d.onayGecmisi.slice().reverse().find(g => /iade/i.test(g.islem)) : null;

  _dkmEl('dkmOnayPaneli').innerHTML = `
    <div class="form-bolum-baslik">Onay Akışı</div>
    ${sonIade ? `<div class="dkm-bilgi" style="background:#fef2f2; border-color:#fecaca; margin-bottom:10px;">↩ <b>${_dkmKacir(sonIade.islem)}</b> (${_dkmKacir(sonIade.kisi)}): ${_dkmKacir(sonIade.not)}</div>` : ''}
    ${adimHtml}
    <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px;">${eylemler}</div>
    <details style="margin-top:12px;"><summary style="cursor:pointer; font-size:12.5px; font-weight:700;">Onay geçmişi (${d.onayGecmisi.length})</summary>
      <div style="margin-top:6px;">${d.onayGecmisi.slice().reverse().map(g => `<div style="font-size:12px; padding:5px 0; border-bottom:1px solid var(--kenarlik,#e5e7eb);"><b>${_dkmKacir(g.islem)}</b> — ${_dkmKacir(g.kisi) || '-'} <span style="color:var(--metin-soluk);">${new Date(g.tarih).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })}</span>${g.not ? `<div style="color:#374151;">“${_dkmKacir(g.not)}”</div>` : ''}</div>`).join('')}</div>
    </details>`;
  if (typeof fotoReferanslariCoz === 'function') fotoReferanslariCoz(_dkmEl('dkmOnayPaneli'));

  const bagla = (id, fn) => { if (_dkmEl(id)) _dkmEl(id).onclick = fn; };
  bagla('dkmKontroleGonderBtn', () => { if (_dkmDegisti && !_dkmKaydet(false)) return; _dkmOnayModalAc('gonder'); });
  bagla('dkmKontrolBtn', () => _dkmOnayModalAc('kontrol'));
  bagla('dkmOnaylaBtn', () => _dkmOnayModalAc('onay'));
  bagla('dkmGeriCekBtn', () => {
    if (!confirm('Doküman taslağa geri çekilsin mi? Kontrol/onay yeniden yapılmalıdır.')) return;
    const s = dkmTaslagaGeriCek(d.id); if (!s.basarili) { alert(s.hata); return; }
    dkmEditorAc(d.id);
  });
  bagla('dkmRevizyonBtn', () => {
    const aciklama = prompt(`Sürüm ${dkmSurumNoArtir(d.surumNo)} için revizyon açıklaması (Doküman Tarihçesi'ne yazılır):`, '');
    if (aciklama === null) return;
    const s = dkmYeniRevizyon(d.id, aciklama); if (!s.basarili) { alert(s.hata); return; }
    dkmEditorAc(s.dokuman.id);
  });
  bagla('dkmRevizyonaGitBtn', () => dkmEditorAc(d.sonrakiSurumId));
  bagla('dkmKaldirBtn', () => {
    const not = prompt('Yürürlükten kaldırma gerekçesi:', '');
    if (not === null) return;
    const s = dkmYururluktenKaldir(d.id, not); if (!s.basarili) { alert(s.hata); return; }
    dkmEditorAc(d.id);
  });
}

// asama: 'gonder' (hazırlayan) | 'kontrol' | 'onay'
function _dkmOnayModalAc(asama) {
  const d = _dkmDuzenlenen;
  const a = dkmAyarlariGetir();
  const rol = { gonder: 'hazirlayan', kontrol: 'kontrolEden', onay: 'onaylayan' }[asama];
  const k = oturumdakiKullanici() || {};
  const mevcut = d.onay[rol] || {};
  const ad = mevcut.ad || (asama === 'gonder' ? k.adSoyad || '' : '');
  _dkmModalAc(`
    <h3>${asama === 'gonder' ? 'Kontrole Gönder' : asama === 'kontrol' ? 'İçerik Kontrolü' : 'Onay'}</h3>
    <p style="font-size:12.5px; color:var(--metin-soluk); margin-top:-8px;">${_dkmKacir(d.dokumanNo)} — ${_dkmKacir(d.ad)} (Sürüm ${_dkmKacir(d.surumNo)}) · Rol: <b>${_dkmKacir(a.rolEtiketleri[rol])}</b></p>
    <div class="form-satir-ikili">
      <div><label>Ad Soyad</label><input type="text" id="dkmoAd" value="${_dkmKacir(ad)}"></div>
      <div><label>Unvan</label><input type="text" id="dkmoUnvan" value="${_dkmKacir(mevcut.unvan || '')}" placeholder="ör. İş Güvenliği Uzmanı"></div>
    </div>
    ${asama === 'gonder' ? `
      <div class="form-satir-ikili">
        <div><label>${_dkmKacir(a.rolEtiketleri.kontrolEden)} (Ad Soyad)</label><input type="text" id="dkmoKontrolAd" value="${_dkmKacir(d.onay.kontrolEden.ad)}"></div>
        <div><label>Unvan</label><input type="text" id="dkmoKontrolUnvan" value="${_dkmKacir(d.onay.kontrolEden.unvan)}"></div>
      </div>
      <div class="form-satir-ikili">
        <div><label>${_dkmKacir(a.rolEtiketleri.onaylayan)} (Ad Soyad)</label><input type="text" id="dkmoOnayAd" value="${_dkmKacir(d.onay.onaylayan.ad)}"></div>
        <div><label>Unvan</label><input type="text" id="dkmoOnayUnvan" value="${_dkmKacir(d.onay.onaylayan.unvan)}"></div>
      </div>` : ''}
    <label>İmza <span style="font-weight:400; color:var(--metin-soluk);">(isteğe bağlı — Word/PDF'teki onay tablosuna basılır)</span></label>
    <canvas id="dkmoImza" class="uc-imza-canvas"></canvas>
    <div class="uc-imza-arac"><span class="uc-imza-ipucu">Fare/parmakla imzalayın</span><button type="button" class="uc-imza-temizle" id="dkmoImzaTemizle">Temizle</button></div>
    <label style="margin-top:10px;">${asama === 'gonder' ? 'Not (isteğe bağlı)' : 'Not / iade gerekçesi'}</label>
    <textarea id="dkmoNot" rows="3"></textarea>
    <div class="dkm-hata" id="dkmoHata"></div>
    <div class="modal-eylemler">
      <button type="button" class="ikincil" id="dkmoVazgec">Vazgeç</button>
      ${asama === 'gonder' ? '' : '<button type="button" class="ikincil sil" id="dkmoIade">↩ İade Et</button>'}
      <button type="button" class="birincil" id="dkmoKabul" style="width:auto;">${asama === 'gonder' ? '📤 Gönder' : asama === 'kontrol' ? '✔ Kontrol Edildi' : '✔ Onayla ve Yürürlüğe Al'}</button>
    </div>`, 540);
  const pad = _dkmImzaPaduBagla('dkmoImza');
  _dkmEl('dkmoImzaTemizle').onclick = () => pad.temizle();
  _dkmEl('dkmoVazgec').onclick = _dkmModalKapat;

  const karar = async kabul => {
    const kisi = { ad: _dkmEl('dkmoAd').value.trim(), unvan: _dkmEl('dkmoUnvan').value.trim(), imzaUrl: '' };
    const not = _dkmEl('dkmoNot').value;
    const hata = _dkmEl('dkmoHata');
    if (!kisi.ad) { hata.textContent = 'Ad soyad zorunludur.'; return; }
    if (!kabul && !not.trim()) { hata.textContent = 'İade gerekçesi yazın.'; return; }
    hata.textContent = '';
    try { if (kabul && pad.doluMu()) kisi.imzaUrl = await _dkmImzaYukle(pad.canvasElemani); } catch (e) { hata.textContent = 'İmza kaydedilemedi: ' + (e.message || e); return; }
    let s;
    if (asama === 'gonder') {
      // Kontrol eden / onaylayan bilgileri gönderimle birlikte yazılır.
      const g = dkmDokumanGuncelle(d.id, { onay: Object.assign({}, d.onay, {
        kontrolEden: Object.assign({}, d.onay.kontrolEden, { ad: _dkmEl('dkmoKontrolAd').value.trim(), unvan: _dkmEl('dkmoKontrolUnvan').value.trim() }),
        onaylayan: Object.assign({}, d.onay.onaylayan, { ad: _dkmEl('dkmoOnayAd').value.trim(), unvan: _dkmEl('dkmoOnayUnvan').value.trim() })
      }) });
      if (!g.basarili) { hata.textContent = Object.values(g.hatalar).join(' '); return; }
      s = dkmKontroleGonder(d.id, kisi, not);
    } else {
      if (kabul && asama === 'onay' && !confirm('Doküman onaylanıp yürürlüğe alınsın mı?' + (d.oncekiSurumId ? ' Önceki sürüm arşivlenecek.' : ''))) return;
      s = dkmOnayKarari(d.id, asama, kabul, kisi, not);
    }
    if (!s.basarili) { hata.textContent = s.hata; return; }
    _dkmModalKapat();
    _dkmDegisti = false;
    dkmEditorAc(d.id);
    _dkmBildirim(s.dokuman.durum === 'Yürürlükte' ? 'Doküman yürürlüğe alındı.' : `Durum: ${s.dokuman.durum}`);
  };
  _dkmEl('dkmoKabul').onclick = () => karar(true);
  if (_dkmEl('dkmoIade')) _dkmEl('dkmoIade').onclick = () => karar(false);
}

// ===================== AYARLAR =====================

function _dkmAyarlarModalAc() {
  const a = dkmAyarlariGetir();
  _dkmModalAc(`
    <h3>Numaralandırma ve Onay Ayarları</h3>
    <div class="form-bolum-baslik">Doküman Numarası</div>
    <p style="font-size:12px; color:var(--metin-soluk); margin:0 0 8px;">Biçim: <b>&lt;ön ek&gt;&lt;sıra no&gt; &lt;son ek&gt;</b> — örnek: <b id="dkmaOrnek"></b></p>
    <div class="form-satir-ikili">
      <div><label>Son ek</label><input type="text" id="dkmaSonek" value="${_dkmKacir(a.sonek)}" placeholder="İSG"></div>
      <div><label>Sıra no hane sayısı</label><input type="number" id="dkmaHane" min="1" max="6" value="${a.haneSayisi}"></div>
    </div>
    <div class="dkm-onek-izgara">${DKM_TURLERI.map(t => `<label style="font-weight:500; font-size:12.5px; margin:0;">${_dkmKacir(t.ad)}<input type="text" class="dkma-onek" data-tur="${t.anahtar}" value="${_dkmKacir(a.onekler[t.anahtar])}" style="margin:2px 0 0;"></label>`).join('')}</div>
    <div class="form-bolum-baslik">Onay Rolleri (onay tablosu başlıkları)</div>
    ${DKM_ONAY_ROLLERI.map(r => `
      <div class="dkm-ayar-rol">
        <input type="text" class="dkma-rol" data-rol="${r.anahtar}" value="${_dkmKacir(a.rolEtiketleri[r.anahtar])}" title="Rol başlığı" style="margin:0;">
        <input type="text" class="dkma-kad" data-rol="${r.anahtar}" value="${_dkmKacir(a.varsayilanKisiler[r.anahtar].ad)}" placeholder="Varsayılan ad soyad" style="margin:0;">
        <input type="text" class="dkma-kunvan" data-rol="${r.anahtar}" value="${_dkmKacir(a.varsayilanKisiler[r.anahtar].unvan)}" placeholder="Unvan" style="margin:0;">
      </div>`).join('')}
    <p style="font-size:11.5px; color:var(--metin-soluk); margin:4px 0 0;">Varsayılan kişiler yeni dokümanlara otomatik yazılır (ör. Kontrol Eden: İSG Müdürü, Onaylayan: İşveren Vekili).</p>
    <div class="form-bolum-baslik">Diğer</div>
    <div class="form-satir-ikili">
      <div><label>Gözden geçirme periyodu (ay)</label><input type="number" id="dkmaGozden" min="1" max="60" value="${a.gozdenGecirmeAy}"></div>
      <div></div>
    </div>
    <label>Sayfa alt bilgisi (boş bırakılırsa basılmaz)</label>
    <input type="text" id="dkmaAltBilgi" value="${_dkmKacir(a.altBilgi)}">
    <p style="font-size:11.5px; color:var(--metin-soluk); margin:0;">Logo, Firma Bilgileri'ndeki firma logosundan alınır.</p>
    <div class="dkm-hata" id="dkmaHata"></div>
    <div class="modal-eylemler">
      <button type="button" class="ikincil" id="dkmaVazgec">Vazgeç</button>
      <button type="button" class="birincil" id="dkmaKaydet" style="width:auto;">Kaydet</button>
    </div>`, 620);
  const topla = () => {
    const onekler = {}, rolEtiketleri = {}, varsayilanKisiler = {};
    document.querySelectorAll('.dkma-onek').forEach(el => { onekler[el.dataset.tur] = el.value.trim(); });
    document.querySelectorAll('.dkma-rol').forEach(el => { rolEtiketleri[el.dataset.rol] = el.value.trim(); });
    DKM_ONAY_ROLLERI.forEach(r => { varsayilanKisiler[r.anahtar] = { ad: document.querySelector(`.dkma-kad[data-rol="${r.anahtar}"]`).value, unvan: document.querySelector(`.dkma-kunvan[data-rol="${r.anahtar}"]`).value }; });
    return dkmAyarlariNormallestir({ sonek: _dkmEl('dkmaSonek').value, haneSayisi: _dkmEl('dkmaHane').value, onekler, gozdenGecirmeAy: _dkmEl('dkmaGozden').value, altBilgi: _dkmEl('dkmaAltBilgi').value, rolEtiketleri, varsayilanKisiler });
  };
  const ornek = () => { _dkmEl('dkmaOrnek').textContent = dkmNumaraBicimle('prosedur', 1, topla()); };
  _dkmEl('dkmModalKutu').querySelectorAll('input').forEach(el => el.addEventListener('input', ornek));
  ornek();
  _dkmEl('dkmaVazgec').onclick = _dkmModalKapat;
  _dkmEl('dkmaKaydet').onclick = () => {
    const ayar = topla();
    const onekDegerleri = Object.values(ayar.onekler).map(o => o.toLocaleUpperCase('tr-TR'));
    if (new Set(onekDegerleri).size !== onekDegerleri.length) { _dkmEl('dkmaHata').textContent = 'İki tür aynı ön eki kullanamaz.'; return; }
    const s = dkmAyarlariKaydet(ayar);
    if (!s.basarili) { _dkmEl('dkmaHata').textContent = s.hata; return; }
    _dkmModalKapat();
    _dkmBildirim('Ayarlar kaydedildi. Mevcut doküman numaraları değişmez; yeni dokümanlar bu kurala göre numaralanır.');
    if (_dkmDuzenlenen) _dkmEditorCiz(); else _dkmSekmeSec(_dkmSekme);
  };
}

// ===================== İMZA PAD'İ =====================
// modules/tespit-oneri/ui.js _toImzaPaduBagla / _toImzaKirp / _toImzaYukle ile
// aynı desen (o dosya bu sayfada yüklenmediği için kopyası).
function _dkmImzaPaduBagla(canvasId) {
  const canvas = document.getElementById(canvasId);
  const ctx = canvas.getContext('2d');
  let dolu = false, ciziliyor = false, sonX = 0, sonY = 0;
  const oran = window.devicePixelRatio || 1;
  canvas.width = (canvas.clientWidth || 300) * oran;
  canvas.height = (canvas.clientHeight || 120) * oran;
  ctx.scale(oran, oran);
  ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.strokeStyle = '#1e3a8a';
  const konum = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  canvas.addEventListener('pointerdown', e => { ciziliyor = true; dolu = true; const p = konum(e); sonX = p.x; sonY = p.y; });
  canvas.addEventListener('pointermove', e => {
    if (!ciziliyor) return;
    e.preventDefault();
    const p = konum(e);
    ctx.beginPath(); ctx.moveTo(sonX, sonY); ctx.lineTo(p.x, p.y); ctx.stroke();
    sonX = p.x; sonY = p.y;
  });
  window.addEventListener('pointerup', () => { ciziliyor = false; });
  return { temizle() { ctx.clearRect(0, 0, canvas.width, canvas.height); dolu = false; }, doluMu: () => dolu, canvasElemani: canvas };
}

function _dkmImzaKirp(canvas) {
  const ctx = canvas.getContext('2d');
  const g = canvas.width, y = canvas.height;
  const veri = ctx.getImageData(0, 0, g, y).data;
  let minX = g, minY = y, maxX = 0, maxY = 0, var_ = false;
  for (let j = 0; j < y; j++) for (let i = 0; i < g; i++) {
    if (veri[(j * g + i) * 4 + 3] > 10) { var_ = true; if (i < minX) minX = i; if (i > maxX) maxX = i; if (j < minY) minY = j; if (j > maxY) maxY = j; }
  }
  if (!var_) return canvas;
  const b = Math.round(g * 0.02);
  minX = Math.max(0, minX - b); minY = Math.max(0, minY - b); maxX = Math.min(g, maxX + b); maxY = Math.min(y, maxY + b);
  const k = document.createElement('canvas');
  k.width = maxX - minX; k.height = maxY - minY;
  k.getContext('2d').drawImage(canvas, minX, minY, k.width, k.height, 0, 0, k.width, k.height);
  return k;
}

async function _dkmImzaYukle(canvas) {
  const firma = aktifFirmaGetir();
  return fotoBuyukKaydet(_dkmImzaKirp(canvas).toDataURL('image/png'), firma ? firma.slug : '');
}