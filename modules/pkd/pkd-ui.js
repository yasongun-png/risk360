// PKD modülü arayüzü: doküman listesi, revizyon seçici, sekmeli içerik
// (Genel / Maddeler / Boşalma Kaynakları / Aksiyonlar / Revizyon Geçmişi),
// karşılaştırma, yazdırma ve Excel.

let _pkdAcikId = null;      // açık doküman
let _pkdSeciliRevId = null; // görüntülenen revizyon
let _pkdSekme = 'genel';
let _pkdKaynakFiltre = '';

function _pkdEl(id) { return document.getElementById(id); }
function _pkdKacir(v) { return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }
function _pkdYazabilir() { return kullaniciEklemeYapabilirMi(oturumdakiKullanici(), 'pkd'); }
function _pkdTarih(t) { return t ? gunAyYil(t) : '—'; }
function _pkdBildirim(metin) {
  let el = _pkdEl('pkdBildirim');
  if (!el) { el = document.createElement('div'); el.id = 'pkdBildirim'; el.className = 'pkd-bildirim'; document.body.appendChild(el); }
  el.textContent = metin; el.style.opacity = '1';
  clearTimeout(el._z); el._z = setTimeout(() => { el.style.opacity = '0'; }, 2000);
}
function _pkdModalAc(html, genislik) {
  const kutu = _pkdEl('pkdModalKutu');
  kutu.style.maxWidth = (genislik || 560) + 'px';
  kutu.innerHTML = html + '<button type="button" class="tablo-buton" id="pkdModalKapatX" style="position:absolute; top:20px; right:24px;">✕</button>';
  _pkdEl('pkdModalKapatX').onclick = _pkdModalKapat;
  _pkdEl('pkdModalKatman').classList.add('acik');
}
function _pkdModalKapat() { _pkdEl('pkdModalKatman').classList.remove('acik'); _pkdEl('pkdModalKutu').innerHTML = ''; }
function _pkdRozet(durum) {
  const s = { 'Taslak': 'pkd-r-taslak', 'Yürürlükte': 'pkd-r-yururlukte', 'Arşiv': 'pkd-r-arsiv' }[durum] || 'pkd-r-arsiv';
  return `<span class="pkd-rozet ${s}">${_pkdKacir(durum)}</span>`;
}
function _pkdBolgeRozet(b) {
  if (!b) return '';
  const s = /Bölge (0|20)\b/.test(b) ? 'pkd-z0' : /Bölge (1|21)\b/.test(b) ? 'pkd-z1' : /NE|Tehlikesiz/.test(b) ? 'pkd-zne' : 'pkd-z2';
  return `<span class="pkd-rozet ${s}">${_pkdKacir(b)}</span>`;
}
function _pkdDurumRozet(d) {
  const s = { 'Evet': 'pkd-r-yururlukte', 'Hayır': 'pkd-z0', 'Kontrol': 'pkd-z1', 'Belirsiz': 'pkd-r-arsiv' }[d] || 'pkd-r-arsiv';
  return d ? `<span class="pkd-rozet ${s}">${_pkdKacir(d)}</span>` : '';
}

// ===================== BAŞLAT / LİSTE =====================

function pkdSayfasiniBaslat() {
  const p = new URLSearchParams(location.search);
  if (p.get('dok') && pkdGetir(p.get('dok'))) pkdDokumanAc(p.get('dok'));
  else pkdListeyiCiz();
}

function pkdListeyiCiz() {
  _pkdAcikId = null;
  const liste = pkdTumunuGetir();
  const bugun = bugunIso();
  let acik = 0, geciken = 0, gozden = 0;
  liste.forEach(d => {
    const r = pkdYururlukteki(d);
    acik += pkdAcikAksiyonlar(r).length;
    geciken += pkdGecikenAksiyonlar(r).length;
    if (r && r.gozdenGecirmeTarihi && r.gozdenGecirmeTarihi < bugun) gozden++;
  });
  const satirlar = liste.map(d => {
    const y = pkdYururlukteki(d); const t = pkdTaslak(d);
    const goz = y && y.gozdenGecirmeTarihi;
    return `<tr>
      <td><b>${_pkdKacir(d.dokumanNo || '—')}</b></td>
      <td><a href="#" data-ac="${d.id}">${_pkdKacir(d.ad)}</a><div style="font-size:11.5px;color:var(--metin-soluk);">${_pkdKacir(d.hazirlayanKurum)}</div></td>
      <td>${y ? 'Rev.' + _pkdKacir(y.revNo) + ' · ' + _pkdTarih(y.tarih) : '<i>yok</i>'}${t ? ' <span class="pkd-rozet pkd-r-taslak">Rev.' + _pkdKacir(t.revNo) + ' taslak</span>' : ''}</td>
      <td>${y ? y.kaynaklar.length : 0}</td>
      <td>${y ? pkdAcikAksiyonlar(y).length : 0}</td>
      <td style="${goz && goz < bugun ? 'color:#b91c1c;font-weight:700;' : ''}">${_pkdTarih(goz)}</td>
      <td><button type="button" class="tablo-buton" data-ac="${d.id}">Aç</button>
        ${kullaniciSilebilirMi(oturumdakiKullanici()) ? `<button type="button" class="tablo-buton sil" data-sil="${d.id}">Sil</button>` : ''}</td>
    </tr>`;
  }).join('');
  _pkdEl('pkdAlan').innerHTML = `
    <a href="../../dashboard.html" class="geri-link">← Kontrol Paneline Dön</a>
    <h2 style="margin-top:14px;">Patlamadan Korunma Dokümanı (PKD)</h2>
    <p style="color:#6b7280; font-size:13px; margin-top:-8px;">${_pkdKacir((aktifFirmaGetir() || {}).ad || '')} — patlayıcı ortam bölgelendirmesi, boşalma kaynakları, aksiyon takibi ve revizyon geçmişi</p>
    <div class="pkd-ozet">
      <div class="pkd-ozet-kart"><div class="pkd-ozet-sayi">${liste.length}</div><div class="pkd-ozet-etiket">PKD dokümanı</div></div>
      <div class="pkd-ozet-kart"><div class="pkd-ozet-sayi" style="color:#b45309;">${acik}</div><div class="pkd-ozet-etiket">Açık aksiyon (yürürlükteki)</div></div>
      <div class="pkd-ozet-kart"><div class="pkd-ozet-sayi" style="color:#b91c1c;">${geciken}</div><div class="pkd-ozet-etiket">Termini geçmiş aksiyon</div></div>
      <div class="pkd-ozet-kart"><div class="pkd-ozet-sayi" style="color:#b91c1c;">${gozden}</div><div class="pkd-ozet-etiket">Gözden geçirme tarihi geçmiş</div></div>
    </div>
    <div class="arac-cubugu"><div></div>
      <div style="display:flex; gap:8px;">${_pkdYazabilir() ? '<button type="button" class="birincil" id="pkdYeniBtn" style="width:auto;">+ Yeni PKD</button>' : ''}</div>
    </div>
    <div class="tablo-scroll"><table class="veri-tablosu">
      <thead><tr><th>Doküman No</th><th>Doküman</th><th>Yürürlükteki Revizyon</th><th>Boşalma Kaynağı</th><th>Açık Aksiyon</th><th>Gözden Geçirme</th><th>İşlemler</th></tr></thead>
      <tbody>${satirlar}</tbody></table></div>
    ${liste.length ? '' : '<div class="bos-durum">Henüz PKD kaydı yok. "+ Yeni PKD" ile başlayın; mevcut basılı dokümanınızın revizyonlarını da "Revizyon Geçmişi" sekmesinden kayıt olarak ekleyebilirsiniz.</div>'}
    <div class="pkd-bilgi" style="margin-top:14px;">Çalışanların Patlayıcı Ortamların Tehlikelerinden Korunması Hakkında Yönetmelik (RG 30.04.2013/28633) Md.10 gereği PKD; işyerinde, iş ekipmanında veya iş organizasyonunda önemli değişiklik, genişletme veya tadilat yapıldığında revize edilir. Yeni revizyon yürürlükteki içeriğin kopyasıyla açılır; yayınlanınca önceki revizyon arşive geçer.</div>`;
  _pkdEl('pkdAlan').querySelectorAll('[data-ac]').forEach(b => b.onclick = e => { e.preventDefault(); pkdDokumanAc(b.dataset.ac); });
  _pkdEl('pkdAlan').querySelectorAll('[data-sil]').forEach(b => b.onclick = () => {
    if (!_silmeYetkisiKontrolEt()) return;
    const d = pkdGetir(b.dataset.sil);
    if (!confirm(`"${d.ad}" ve tüm revizyonları silinsin mi? (Çöp kutusundan geri alınabilir)`)) return;
    pkdDokumanSil(d.id); pkdListeyiCiz();
  });
  if (_pkdEl('pkdYeniBtn')) _pkdEl('pkdYeniBtn').onclick = () => _pkdDokumanModal(null);
  history.replaceState(null, '', location.pathname);
  // Ortak "📁 Dokümanlar" ve "📊 Yıllık Özet" düğmeleri (core/dokumanlar.js) — her çizimde yeniden eklenir.
  if (typeof _dkmOtomatikButonuEkle === 'function') _dkmOtomatikButonuEkle();
}

function _pkdDokumanModal(d) {
  _pkdModalAc(`
    <h3>${d ? 'Doküman Bilgileri' : 'Yeni PKD'}</h3>
    <label>Doküman Adı *</label><input id="pkdFAd" value="${_pkdKacir(d ? d.ad : 'Patlamadan Korunma Dokümanı')}">
    <label>Doküman No</label><input id="pkdFNo" value="${_pkdKacir(d ? d.dokumanNo : '')}" placeholder="ör. PKD-01">
    <label>Hazırlayan Kurum</label><input id="pkdFKurum" value="${_pkdKacir(d ? d.hazirlayanKurum : '')}" placeholder="ör. danışman firma veya işyeri">
    <label>Kapsam</label><textarea id="pkdFKapsam" rows="3">${_pkdKacir(d ? d.kapsam : '')}</textarea>
    <div class="dkm-hata" id="pkdFHata"></div>
    <button type="button" class="birincil" id="pkdFKaydet">Kaydet</button>`);
  _pkdEl('pkdFKaydet').onclick = () => {
    const v = { ad: _pkdEl('pkdFAd').value, dokumanNo: _pkdEl('pkdFNo').value, hazirlayanKurum: _pkdEl('pkdFKurum').value, kapsam: _pkdEl('pkdFKapsam').value };
    const s = d ? pkdDokumanBilgiGuncelle(d.id, v) : pkdDokumanEkle(v);
    if (!s.basarili) { _pkdEl('pkdFHata').textContent = s.hata; return; }
    _pkdModalKapat();
    if (d) pkdDokumanAc(d.id); else pkdDokumanAc(s.kayit.id);
  };
}

// ===================== DOKÜMAN GÖRÜNÜMÜ =====================

function pkdDokumanAc(id, revId) {
  const d = pkdGetir(id);
  if (!d) { pkdListeyiCiz(); return; }
  _pkdAcikId = id;
  const revs = pkdRevSirala(d);
  if (revId) _pkdSeciliRevId = revId;
  if (!revs.find(r => r.id === _pkdSeciliRevId)) _pkdSeciliRevId = (pkdTaslak(d) || pkdYururlukteki(d) || revs[0]).id;
  history.replaceState(null, '', location.pathname + '?dok=' + encodeURIComponent(id));
  _pkdDokumanCiz();
}

function _pkdAktif() {
  const d = pkdGetir(_pkdAcikId);
  const r = d && d.revizyonlar.find(x => x.id === _pkdSeciliRevId);
  return { d, r };
}

function _pkdDokumanCiz() {
  const { d, r } = _pkdAktif();
  if (!d || !r) { pkdListeyiCiz(); return; }
  const yaz = _pkdYazabilir();
  const taslak = pkdTaslak(d);
  const revSecenek = pkdRevSirala(d).map(x => `<option value="${x.id}" ${x.id === r.id ? 'selected' : ''}>Rev.${_pkdKacir(x.revNo)} · ${_pkdTarih(x.tarih)} · ${_pkdKacir(x.durum)}${x.yalnizKayit ? ' (kayıt)' : ''}</option>`).join('');
  const sekmeler = [['genel', 'Genel'], ['maddeler', `Yanıcı Maddeler (${r.maddeler.length})`], ['kaynaklar', `Boşalma Kaynakları (${r.kaynaklar.length})`], ['kontroller', `Aksiyonlar (${pkdAcikAksiyonlar(r).length} açık)`], ['gecmis', `Revizyon Geçmişi (${d.revizyonlar.length})`]];
  const uyari = r.durum === 'Taslak'
    ? `<div class="pkd-bilgi pkd-taslak-bilgi">✏️ <b>Rev.${_pkdKacir(r.revNo)} taslak</b> — içerik düzenlenebilir. Bitince Genel sekmesinde tarih, onaylayan ve değişiklik açıklamasını doldurup <b>Yayınla</b>'ya basın.</div>`
    : r.yalnizKayit ? `<div class="pkd-bilgi">📁 Bu revizyon yalnızca künye kaydıdır (içeriği sisteme girilmedi). Varsa PDF'i Genel sekmesinden eklenebilir.</div>`
    : r.durum === 'Arşiv' ? `<div class="pkd-bilgi">🗄️ Arşiv revizyon — salt okunur.</div>`
    : `<div class="pkd-bilgi">🔒 Yürürlükteki revizyon — içerik kilitli. Aksiyonların takip alanları (durum, sorumlu, termin, tamamlanma) güncellenebilir. İçerik değişikliği için <b>Yeni Revizyon</b> açın.</div>`;
  _pkdEl('pkdAlan').innerHTML = `
    <a href="#" class="geri-link" id="pkdGeri">← PKD Listesine Dön</a>
    <div class="pkd-baslik">
      <div><h2 style="margin:10px 0 2px;">${_pkdKacir(d.ad)}</h2>
        <div style="font-size:13px;color:var(--metin-soluk);">${_pkdKacir(d.dokumanNo || '')}${d.hazirlayanKurum ? ' · ' + _pkdKacir(d.hazirlayanKurum) : ''}
        ${yaz ? ' · <a href="#" id="pkdBilgiDuzenle">bilgileri düzenle</a>' : ''}</div></div>
      <div class="pkd-rev-secici">
        <select id="pkdRevSec" style="width:auto;margin:0;">${revSecenek}</select> ${_pkdRozet(r.durum)}
      </div>
    </div>
    <div class="pkd-arac">
      ${yaz && !taslak ? '<button type="button" class="birincil" id="pkdYeniRevBtn" style="width:auto;">+ Yeni Revizyon</button>' : ''}
      ${yaz && r.durum === 'Taslak' ? '<button type="button" class="birincil" id="pkdYayinlaBtn" style="width:auto;background:#15803d;">✔ Yayınla</button><button type="button" class="ikincil" id="pkdTaslakSilBtn">Taslağı Sil</button>' : ''}
      <button type="button" class="ikincil" id="pkdKarsilastirBtn">⇄ Karşılaştır</button>
      <button type="button" class="ikincil" id="pkdYazdirBtn">🖨 Yazdır</button>
      <button type="button" class="ikincil" id="pkdExcelBtn">Excel</button>
    </div>
    ${uyari}
    <div class="sekme-cubugu" style="margin-top:12px;">${sekmeler.map(([k, e]) => `<button type="button" data-sekme="${k}" class="${_pkdSekme === k ? '' : 'sekme-seciliDegil'}">${e}</button>`).join('')}</div>
    <div id="pkdSekmeIcerik"></div>`;
  _pkdEl('pkdGeri').onclick = e => { e.preventDefault(); pkdListeyiCiz(); };
  if (_pkdEl('pkdBilgiDuzenle')) _pkdEl('pkdBilgiDuzenle').onclick = e => { e.preventDefault(); _pkdDokumanModal(d); };
  _pkdEl('pkdRevSec').onchange = e => { _pkdSeciliRevId = e.target.value; _pkdDokumanCiz(); };
  _pkdEl('pkdAlan').querySelectorAll('[data-sekme]').forEach(b => b.onclick = () => { _pkdSekme = b.dataset.sekme; _pkdDokumanCiz(); });
  if (typeof _dkmOtomatikButonuEkle === 'function') _dkmOtomatikButonuEkle();
  if (_pkdEl('pkdYeniRevBtn')) _pkdEl('pkdYeniRevBtn').onclick = () => {
    const y = pkdYururlukteki(d);
    if (!confirm(`${y ? 'Yürürlükteki Rev.' + y.revNo : 'Son revizyon'} kopyalanarak yeni taslak revizyon açılsın mı?`)) return;
    const s = pkdYeniRevizyon(d.id);
    if (!s.basarili) { alert(s.hata); return; }
    _pkdSekme = 'genel'; pkdDokumanAc(d.id, s.revizyon.id); _pkdBildirim('Rev.' + s.revizyon.revNo + ' taslağı açıldı');
  };
  if (_pkdEl('pkdYayinlaBtn')) _pkdEl('pkdYayinlaBtn').onclick = () => {
    const y = pkdYururlukteki(d);
    if (!confirm(`Rev.${r.revNo} yayınlansın mı?${y ? ` Rev.${y.revNo} arşive alınacak.` : ''} Yayınlandıktan sonra içerik değiştirilemez.`)) return;
    const s = pkdYayinla(d.id, r.id);
    if (!s.basarili) { alert(s.hata); _pkdSekme = 'genel'; _pkdDokumanCiz(); return; }
    _pkdBildirim('Rev.' + r.revNo + ' yürürlüğe alındı'); _pkdDokumanCiz();
  };
  if (_pkdEl('pkdTaslakSilBtn')) _pkdEl('pkdTaslakSilBtn').onclick = () => {
    if (!confirm('Taslak revizyon ve içindeki tüm değişiklikler silinsin mi?')) return;
    const s = pkdTaslakSil(d.id, r.id);
    if (!s.basarili) { alert(s.hata); return; }
    _pkdSeciliRevId = null; pkdDokumanAc(d.id);
  };
  _pkdEl('pkdKarsilastirBtn').onclick = () => _pkdKarsilastirModal(d, r);
  _pkdEl('pkdYazdirBtn').onclick = () => _pkdYazdir(d, r);
  _pkdEl('pkdExcelBtn').onclick = () => _pkdExcel(d, r);
  ({ genel: _pkdGenelCiz, maddeler: () => _pkdTabloCiz('maddeler'), kaynaklar: () => _pkdTabloCiz('kaynaklar'), kontroller: () => _pkdTabloCiz('kontroller'), gecmis: _pkdGecmisCiz }[_pkdSekme] || _pkdGenelCiz)();
}

// ---------- Genel ----------
function _pkdGenelCiz() {
  const { d, r } = _pkdAktif();
  const yaz = _pkdYazabilir();
  const kilitli = !(r.durum === 'Taslak' || r.yalnizKayit) || !yaz;
  const bolgeSay = {};
  r.kaynaklar.forEach(k => { const b = k.bolge || 'Belirtilmemiş'; bolgeSay[b] = (bolgeSay[b] || 0) + 1; });
  const alan = (id, e, v, t, kilit) => `<div><label>${e}</label>${t === 'uzun'
    ? `<textarea id="${id}" rows="3" ${kilit ? 'disabled' : ''}>${_pkdKacir(v)}</textarea>`
    : `<input id="${id}" type="${t || 'text'}" value="${_pkdKacir(v)}" ${kilit ? 'disabled' : ''}>`}</div>`;
  const ek = r.ekDosya;
  _pkdEl('pkdSekmeIcerik').innerHTML = `
    <div class="pkd-izgara">
      <div class="pkd-panel">
        <div class="form-bolum-baslik">Revizyon Künyesi</div>
        <div class="pkd-form2">
          ${alan('pkdRNo', 'Rev. No', r.revNo, 'text', kilitli)}
          ${alan('pkdRTarih', 'Revizyon / Yayın Tarihi', r.tarih, 'date', kilitli)}
          ${alan('pkdRHaz', 'Hazırlayanlar', r.hazirlayanlar, 'text', kilitli)}
          ${alan('pkdROnay', 'Onaylayan (ad, unvan)', r.onaylayan, 'text', kilitli)}
          ${alan('pkdROnayT', 'Onay Tarihi', r.onayTarihi, 'date', kilitli)}
          ${alan('pkdRGoz', 'Sonraki Gözden Geçirme', r.gozdenGecirmeTarihi, 'date', !yaz)}
        </div>
        ${alan('pkdRDeg', 'Değişiklik Açıklaması (bu revizyonda ne değişti?)', r.degisiklik, 'uzun', kilitli)}
        ${alan('pkdRNot', 'Notlar', r.notlar, 'uzun', !yaz)}
        <div class="dkm-hata" id="pkdRHata"></div>
        ${yaz ? '<button type="button" class="birincil" id="pkdRKaydet" style="width:auto;">Kaydet</button>' : ''}
      </div>
      <div>
        <div class="pkd-panel">
          <div class="form-bolum-baslik">İmzalı Doküman (PDF)</div>
          ${ek ? `<div style="font-size:13px;margin-bottom:8px;">📎 <a href="${_pkdKacir(ek.url)}" target="_blank" rel="noopener">${_pkdKacir(ek.ad)}</a> <span style="color:var(--metin-soluk);">(${Math.round((ek.boyut || 0) / 1024)} KB)</span></div>` : '<div style="font-size:12.5px;color:var(--metin-soluk);margin-bottom:8px;">Henüz dosya eklenmedi.</div>'}
          ${yaz ? `<input type="file" id="pkdEkDosya" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" style="font-size:12px;">
            ${ek ? '<button type="button" class="tablo-buton sil" id="pkdEkKaldir" style="margin-top:6px;">Dosyayı kaldır</button>' : ''}
            <div style="font-size:11.5px;color:var(--metin-soluk);margin-top:4px;">En fazla 50 MB. Revizyonun imzalı/onaylı halini buraya ekleyin.</div>` : ''}
        </div>
        <div class="pkd-panel">
          <div class="form-bolum-baslik">Özet</div>
          <div style="font-size:13px;line-height:1.8;">
            Yanıcı madde: <b>${r.maddeler.length}</b><br>Boşalma kaynağı: <b>${r.kaynaklar.length}</b><br>
            ${Object.keys(bolgeSay).sort().map(b => `${_pkdBolgeRozet(b)} <b>${bolgeSay[b]}</b>`).join('<br>')}<br>
            Açık aksiyon: <b>${pkdAcikAksiyonlar(r).length}</b> / ${r.kontroller.length}
            ${pkdGecikenAksiyonlar(r).length ? `<br><span style="color:#b91c1c;font-weight:700;">Termini geçmiş: ${pkdGecikenAksiyonlar(r).length}</span>` : ''}
          </div>
          ${d.kapsam ? `<div class="form-bolum-baslik" style="margin-top:10px;">Kapsam</div><div style="font-size:12.5px;white-space:pre-wrap;">${_pkdKacir(d.kapsam)}</div>` : ''}
        </div>
      </div>
    </div>`;
  if (_pkdEl('pkdRKaydet')) _pkdEl('pkdRKaydet').onclick = () => {
    const v = { revNo: _pkdEl('pkdRNo').value, tarih: _pkdEl('pkdRTarih').value, hazirlayanlar: _pkdEl('pkdRHaz').value, onaylayan: _pkdEl('pkdROnay').value, onayTarihi: _pkdEl('pkdROnayT').value, gozdenGecirmeTarihi: _pkdEl('pkdRGoz').value, degisiklik: _pkdEl('pkdRDeg').value, notlar: _pkdEl('pkdRNot').value };
    const s = pkdRevizyonBilgiGuncelle(d.id, r.id, v);
    if (!s.basarili) { _pkdEl('pkdRHata').textContent = s.hata; return; }
    _pkdBildirim('Kaydedildi'); _pkdDokumanCiz();
  };
  if (_pkdEl('pkdEkDosya')) _pkdEl('pkdEkDosya').onchange = e => _pkdDosyaYukle(d, r, e.target.files[0]);
  if (_pkdEl('pkdEkKaldir')) _pkdEl('pkdEkKaldir').onclick = () => {
    if (!confirm('Ekli dosya bağlantısı kaldırılsın mı?')) return;
    pkdRevizyonBilgiGuncelle(d.id, r.id, { ekDosya: null }); _pkdDokumanCiz();
  };
}

function _pkdDosyaYukle(d, r, dosya) {
  if (!dosya) return;
  if (dosya.size > 50 * 1024 * 1024) { alert('Dosya 50 MB\'tan büyük olamaz.'); return; }
  const depo = bulutStorageAl();
  if (!depo) { alert('Dosya depolama hizmetine bağlanılamadı (çevrimdışı olabilirsiniz).'); return; }
  const firma = aktifFirmaGetir() || {};
  const temizAd = dosya.name.replace(/[^\w.\-]+/g, '_');
  const yol = `pkd/${firma.slug}/${r.id}_${Date.now()}_${temizAd}`;
  _pkdBildirim('Yükleniyor…');
  depo.ref(yol).put(dosya, { contentType: dosya.type || 'application/octet-stream' })
    .then(s => s.ref.getDownloadURL())
    .then(url => {
      pkdRevizyonBilgiGuncelle(d.id, r.id, { ekDosya: { ad: dosya.name, url, yol, boyut: dosya.size } });
      _pkdBildirim('Dosya eklendi'); _pkdDokumanCiz();
    })
    .catch(err => alert('Yükleme başarısız: ' + (err && err.message || err)));
}

// ---------- Tablolar (maddeler / kaynaklar / kontroller) ----------
function _pkdTabloCiz(liste) {
  const { d, r } = _pkdAktif();
  const tanim = PKD_LISTELER[liste];
  const yaz = _pkdYazabilir();
  const taslak = r.durum === 'Taslak';
  const takipEdilebilir = liste === 'kontroller' && !r.yalnizKayit;
  let satirlar = r[liste].slice();
  let filtreHtml = '';
  if (liste === 'kaynaklar') {
    satirlar.sort((a, b) => (parseFloat(a.no) || 0) - (parseFloat(b.no) || 0));
    const tesisler = [...new Set(r.kaynaklar.map(k => k.tesis).filter(Boolean))].sort();
    filtreHtml = `<select id="pkdKFiltre" style="width:auto;margin:0;"><option value="">Tüm tesisler / bölgeler</option>
      ${tesisler.map(t => `<option value="t:${_pkdKacir(t)}" ${_pkdKaynakFiltre === 't:' + t ? 'selected' : ''}>${_pkdKacir(t)}</option>`).join('')}
      ${PKD_BOLGELER.map(b => `<option value="b:${_pkdKacir(b)}" ${_pkdKaynakFiltre === 'b:' + b ? 'selected' : ''}>${_pkdKacir(b)}</option>`).join('')}</select>`;
    if (_pkdKaynakFiltre.startsWith('t:')) satirlar = satirlar.filter(k => k.tesis === _pkdKaynakFiltre.slice(2));
    if (_pkdKaynakFiltre.startsWith('b:')) satirlar = satirlar.filter(k => k.bolge === _pkdKaynakFiltre.slice(2));
  }
  const gosterilen = liste === 'kaynaklar'
    ? ['no', 'tanim', 'tesis', 'bosalma', 'sicaklik', 'basinc', 'madde', 'hal', 'kullanilabilirlik', 'bolge', 'ex', 'zonYaricap']
    : liste === 'kontroller' ? ['soru', 'durum', 'aksiyon', 'sorumlu', 'termin', 'tamamlanma']
    : tanim.alanlar.map(a => a.a);
  const alanBul = a => tanim.alanlar.find(x => x.a === a);
  const bugun = bugunIso();
  const hucre = (s, a) => {
    const v = s[a] || '';
    if (a === 'bolge') return _pkdBolgeRozet(v);
    if (a === 'durum') return _pkdDurumRozet(v);
    if (a === 'termin') return `<span style="${v && v < bugun && !s.tamamlanma && s.durum !== 'Evet' ? 'color:#b91c1c;font-weight:700;' : ''}">${_pkdTarih(v)}</span>`;
    if (a === 'tamamlanma') return v ? _pkdTarih(v) : '';
    return _pkdKacir(v);
  };
  const islemVar = yaz && (taslak || takipEdilebilir);
  _pkdEl('pkdSekmeIcerik').innerHTML = `
    <div class="arac-cubugu"><div>${filtreHtml}</div>
      <div style="display:flex;gap:8px;">${yaz && taslak ? `<button type="button" class="birincil" id="pkdSatirEkle" style="width:auto;">+ ${tanim.tekil} Ekle</button>` : ''}</div></div>
    <div class="tablo-scroll"><table class="veri-tablosu pkd-tablo">
      <thead><tr>${gosterilen.map(a => `<th>${_pkdKacir(alanBul(a).e)}</th>`).join('')}${islemVar ? '<th></th>' : ''}</tr></thead>
      <tbody>${satirlar.map(s => `<tr>${gosterilen.map(a => `<td>${hucre(s, a)}</td>`).join('')}
        ${islemVar ? `<td style="white-space:nowrap;"><button type="button" class="tablo-buton" data-duz="${s.id}">${taslak ? 'Düzenle' : 'Takip'}</button>${taslak ? `<button type="button" class="tablo-buton sil" data-sil="${s.id}">Sil</button>` : ''}</td>` : ''}</tr>`).join('')}</tbody>
    </table></div>
    ${satirlar.length ? '' : `<div class="bos-durum">Kayıt yok.</div>`}`;
  if (_pkdEl('pkdKFiltre')) _pkdEl('pkdKFiltre').onchange = e => { _pkdKaynakFiltre = e.target.value; _pkdTabloCiz(liste); };
  if (_pkdEl('pkdSatirEkle')) _pkdEl('pkdSatirEkle').onclick = () => {
    const yeni = {};
    if (liste === 'kaynaklar') yeni.no = String(Math.max(0, ...r.kaynaklar.map(k => parseInt(k.no, 10) || 0)) + 1);
    if (liste === 'kontroller') yeni.durum = 'Hayır';
    _pkdSatirModal(liste, yeni, true);
  };
  _pkdEl('pkdSekmeIcerik').querySelectorAll('[data-duz]').forEach(b => b.onclick = () => _pkdSatirModal(liste, r[liste].find(x => x.id === b.dataset.duz), taslak));
  _pkdEl('pkdSekmeIcerik').querySelectorAll('[data-sil]').forEach(b => b.onclick = () => {
    if (!confirm(tanim.tekil + ' silinsin mi?')) return;
    const s = pkdSatirSil(d.id, r.id, liste, b.dataset.sil);
    if (!s.basarili) { alert(s.hata); return; }
    _pkdDokumanCiz();
  });
}

function _pkdSatirModal(liste, satir, tamDuzen) {
  const { d, r } = _pkdAktif();
  const tanim = PKD_LISTELER[liste];
  const alanHtml = a => {
    const kilit = !tamDuzen && !a.takip;
    const v = satir[a.a] || '';
    const id = 'pkdS_' + a.a;
    if (a.t === 'secim') return `<label>${a.e}</label><select id="${id}" ${kilit ? 'disabled' : ''}>${a.s.map(o => `<option ${o === v ? 'selected' : ''}>${_pkdKacir(o)}</option>`).join('')}${v && !a.s.includes(v) ? `<option selected>${_pkdKacir(v)}</option>` : ''}</select>`;
    if (a.t === 'uzun') return `<label>${a.e}${a.zorunlu ? ' *' : ''}</label><textarea id="${id}" rows="2" ${kilit ? 'disabled' : ''}>${_pkdKacir(v)}</textarea>`;
    return `<label>${a.e}${a.zorunlu ? ' *' : ''}</label><input id="${id}" type="${a.t === 'tarih' ? 'date' : 'text'}" value="${_pkdKacir(v)}" ${kilit ? 'disabled' : ''}>`;
  };
  _pkdModalAc(`
    <h3>${satir.id ? tanim.tekil : 'Yeni ' + tanim.tekil}</h3>
    ${!tamDuzen ? '<div class="pkd-bilgi" style="margin-bottom:10px;">Yürürlükteki revizyonda yalnızca takip alanları güncellenir.</div>' : ''}
    <div class="pkd-form2">${tanim.alanlar.map(a => `<div class="${a.t === 'uzun' ? 'pkd-tam' : ''}">${alanHtml(a)}</div>`).join('')}</div>
    <div class="dkm-hata" id="pkdSHata"></div>
    <button type="button" class="birincil" id="pkdSKaydet">Kaydet</button>`, 720);
  _pkdEl('pkdSKaydet').onclick = () => {
    const v = { id: satir.id };
    tanim.alanlar.forEach(a => { v[a.a] = _pkdEl('pkdS_' + a.a).value; });
    if (liste === 'kontroller' && v.durum === 'Evet' && !v.tamamlanma && satir.durum !== 'Evet') v.tamamlanma = bugunIso();
    const s = pkdSatirKaydet(d.id, r.id, liste, v);
    if (!s.basarili) { _pkdEl('pkdSHata').textContent = s.hata; return; }
    _pkdModalKapat(); _pkdDokumanCiz();
  };
}

// ---------- Revizyon geçmişi ----------
function _pkdGecmisCiz() {
  const { d } = _pkdAktif();
  const yaz = _pkdYazabilir();
  _pkdEl('pkdSekmeIcerik').innerHTML = `
    <div class="arac-cubugu"><div style="font-size:12.5px;color:var(--metin-soluk);">Sisteme girilmeden önceki basılı/PDF revizyonları "Geçmiş revizyon kaydı" ile künye olarak ekleyebilirsiniz.</div>
      ${yaz ? '<button type="button" class="ikincil" id="pkdGecmisEkle">+ Geçmiş revizyon kaydı</button>' : ''}</div>
    <div class="tablo-scroll"><table class="veri-tablosu">
      <thead><tr><th>Rev.</th><th>Tarih</th><th>Durum</th><th>Değişiklik</th><th>Hazırlayanlar</th><th>Onaylayan</th><th>Dosya</th><th></th></tr></thead>
      <tbody>${pkdRevSirala(d).map(x => `<tr>
        <td><b>${_pkdKacir(x.revNo)}</b></td><td>${_pkdTarih(x.tarih)}</td>
        <td>${_pkdRozet(x.durum)}${x.yalnizKayit ? ' <span style="font-size:11px;color:var(--metin-soluk);">künye</span>' : ''}</td>
        <td style="max-width:360px;white-space:pre-wrap;">${_pkdKacir(x.degisiklik)}</td><td>${_pkdKacir(x.hazirlayanlar)}</td><td>${_pkdKacir(x.onaylayan)}</td>
        <td>${x.ekDosya ? `<a href="${_pkdKacir(x.ekDosya.url)}" target="_blank" rel="noopener">📎</a>` : ''}</td>
        <td><button type="button" class="tablo-buton" data-rev="${x.id}">Görüntüle</button></td></tr>`).join('')}</tbody>
    </table></div>`;
  _pkdEl('pkdSekmeIcerik').querySelectorAll('[data-rev]').forEach(b => b.onclick = () => { _pkdSeciliRevId = b.dataset.rev; _pkdSekme = 'genel'; _pkdDokumanCiz(); });
  if (_pkdEl('pkdGecmisEkle')) _pkdEl('pkdGecmisEkle').onclick = () => {
    _pkdModalAc(`<h3>Geçmiş Revizyon Kaydı</h3>
      <div class="pkd-form2"><div><label>Rev. No *</label><input id="pkdGNo" placeholder="01"></div><div><label>Tarih *</label><input id="pkdGT" type="date"></div>
      <div><label>Hazırlayanlar</label><input id="pkdGH"></div><div><label>Onaylayan</label><input id="pkdGO"></div></div>
      <label>Değişiklik / Açıklama</label><textarea id="pkdGD" rows="2"></textarea>
      <div class="dkm-hata" id="pkdGHata"></div><button type="button" class="birincil" id="pkdGKaydet">Ekle</button>`);
    _pkdEl('pkdGKaydet').onclick = () => {
      const s = pkdGecmisRevizyonEkle(d.id, { revNo: _pkdEl('pkdGNo').value.trim(), tarih: _pkdEl('pkdGT').value, hazirlayanlar: _pkdEl('pkdGH').value, onaylayan: _pkdEl('pkdGO').value, degisiklik: _pkdEl('pkdGD').value });
      if (!s.basarili) { _pkdEl('pkdGHata').textContent = s.hata; return; }
      _pkdModalKapat(); _pkdDokumanCiz();
    };
  };
}

// ---------- Karşılaştırma ----------
function _pkdKarsilastirModal(d, r) {
  const icerikli = pkdRevSirala(d).filter(x => !x.yalnizKayit);
  if (icerikli.length < 2) { alert('Karşılaştırma için içeriği girilmiş en az iki revizyon gerekir.'); return; }
  const digerleri = icerikli.filter(x => x.id !== r.id);
  const varsayilan = digerleri.find(x => (parseInt(x.revNo, 10) || 0) < (parseInt(r.revNo, 10) || 0)) || digerleri[0];
  const ciz = eskiId => {
    const eski = d.revizyonlar.find(x => x.id === eskiId);
    const yeni = r.yalnizKayit ? icerikli[0] : r;
    const f = pkdKarsilastir(eski, yeni);
    const blok = Object.keys(PKD_LISTELER).map(l => {
      const t = PKD_LISTELER[l]; const x = f[l]; const b = t.baslik;
      if (!x.eklenen.length && !x.silinen.length && !x.degisen.length) return `<div class="form-bolum-baslik">${t.ad}</div><div style="font-size:12.5px;color:var(--metin-soluk);">Değişiklik yok.</div>`;
      return `<div class="form-bolum-baslik">${t.ad}</div><ul class="pkd-fark">
        ${x.eklenen.map(s => `<li class="pkd-f-ek">＋ ${_pkdKacir((s.no ? s.no + ' – ' : '') + s[b])}</li>`).join('')}
        ${x.silinen.map(s => `<li class="pkd-f-sil">－ ${_pkdKacir((s.no ? s.no + ' – ' : '') + s[b])}</li>`).join('')}
        ${x.degisen.map(s => `<li class="pkd-f-deg">✎ ${_pkdKacir((s.yeni.no ? s.yeni.no + ' – ' : '') + s.yeni[b])}<div>${s.alanlar.map(a => `<span>${_pkdKacir(a.e)}: <s>${_pkdKacir(a.eski || '—')}</s> → <b>${_pkdKacir(a.yeni || '—')}</b></span>`).join('<br>')}</div></li>`).join('')}
      </ul>`;
    }).join('');
    _pkdEl('pkdFarkIcerik').innerHTML = `<div style="font-size:12.5px;margin-bottom:6px;">Rev.${_pkdKacir(eski.revNo)} → Rev.${_pkdKacir(yeni.revNo)}</div>` + blok;
  };
  _pkdModalAc(`<h3>Revizyon Karşılaştırma</h3>
    <label>Karşılaştırılacak revizyon</label>
    <select id="pkdFarkSec">${digerleri.map(x => `<option value="${x.id}" ${x.id === varsayilan.id ? 'selected' : ''}>Rev.${_pkdKacir(x.revNo)} · ${_pkdTarih(x.tarih)} · ${_pkdKacir(x.durum)}</option>`).join('')}</select>
    <div id="pkdFarkIcerik"></div>`, 760);
  _pkdEl('pkdFarkSec').onchange = e => ciz(e.target.value);
  ciz(varsayilan.id);
}

// ---------- Çıktılar ----------
function _pkdTabloHtml(liste, satirlar) {
  const t = PKD_LISTELER[liste];
  return `<table><tr>${t.alanlar.map(a => `<th>${_pkdKacir(a.e)}</th>`).join('')}</tr>
    ${satirlar.map(s => `<tr>${t.alanlar.map(a => `<td>${_pkdKacir(a.t === 'tarih' ? (s[a.a] ? gunAyYil(s[a.a]) : '') : s[a.a] || '')}</td>`).join('')}</tr>`).join('')}</table>`;
}
function _pkdYazdir(d, r) {
  const firma = (aktifFirmaGetir() || {}).ad || '';
  const kaynak = r.kaynaklar.slice().sort((a, b) => (parseFloat(a.no) || 0) - (parseFloat(b.no) || 0));
  const html = `
    <div class="doc-title">${_pkdKacir(d.ad)}</div>
    <div class="doc-meta">${_pkdKacir(firma)} · ${_pkdKacir(d.dokumanNo)} · Rev.${_pkdKacir(r.revNo)} (${_pkdKacir(r.durum)}) · ${_pkdTarih(r.tarih)}<br>
      Hazırlayanlar: ${_pkdKacir(r.hazirlayanlar || '—')} · Onaylayan: ${_pkdKacir(r.onaylayan || '—')}${r.degisiklik ? '<br>Değişiklik: ' + _pkdKacir(r.degisiklik) : ''}</div>
    <h3>Yanıcı Maddeler</h3>${_pkdTabloHtml('maddeler', r.maddeler)}
    <h3>Boşalma Kaynakları ve Ekipman Özellikleri</h3>${_pkdTabloHtml('kaynaklar', kaynak)}
    <h3>Patlayıcı Ortam Risk Değerlendirme / Aksiyonlar</h3>${_pkdTabloHtml('kontroller', r.kontroller)}
    <h3>Revizyon Geçmişi</h3><table><tr><th>Rev.</th><th>Tarih</th><th>Durum</th><th>Değişiklik</th><th>Onaylayan</th></tr>
      ${pkdRevSirala(d).map(x => `<tr><td>${_pkdKacir(x.revNo)}</td><td>${_pkdTarih(x.tarih)}</td><td>${_pkdKacir(x.durum)}</td><td>${_pkdKacir(x.degisiklik)}</td><td>${_pkdKacir(x.onaylayan)}</td></tr>`).join('')}</table>`;
  if (typeof _raporYazdirmaAlaniniGoster === 'function') _raporYazdirmaAlaniniGoster(html);
  else { const w = window.open(''); w.document.write('<meta charset="utf-8">' + html); w.document.close(); w.print(); }
}
function _pkdExcel(d, r) {
  const liste = ['maddeler', 'kaynaklar', 'kontroller'].includes(_pkdSekme) ? _pkdSekme : 'kaynaklar';
  const t = PKD_LISTELER[liste];
  excelDisaAktar(r[liste], t.alanlar.map(a => ({ baslik: a.e, anahtar: a.a })), `${(d.dokumanNo || 'PKD').replace(/[^\w\-]+/g, '_')}_Rev${r.revNo}_${t.ad.replace(/[^\wçğıöşüÇĞİÖŞÜ]+/g, '_')}.xlsx`);
}
