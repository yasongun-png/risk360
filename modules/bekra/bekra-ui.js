// SEVESO / BEKRA arayüzü: Kuruluş & Bildirim, Tehlikeli Madde Envanteri (toplama
// kuralı), Dokümanlar (Güvenlik Raporu, KRD, acil durum planı… revizyon ve
// gözden geçirme takibi) ve BEKRA Denetim Hazırlık Listesi.

let _bkSekme = 'kurulus';
let _bkDenetimFiltre = '';

function _bkEl(id) { return document.getElementById(id); }
function _bkKacir(v) { return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }
function _bkYazabilir() { return kullaniciEklemeYapabilirMi(oturumdakiKullanici(), 'bekra'); }
function _bkTarih(t) { return t ? gunAyYil(t) : '—'; }
function _bkSayiGoster(n) { return n ? n.toLocaleString('tr-TR', { maximumFractionDigits: 3 }) : '0'; }
function _bkBildirim(metin) {
  let el = _bkEl('bkBildirim');
  if (!el) { el = document.createElement('div'); el.id = 'bkBildirim'; el.className = 'bk-bildirim'; document.body.appendChild(el); }
  el.textContent = metin; el.style.opacity = '1';
  clearTimeout(el._z); el._z = setTimeout(() => { el.style.opacity = '0'; }, 2000);
}
function _bkModalAc(html, genislik) {
  const kutu = _bkEl('bkModalKutu');
  kutu.style.maxWidth = (genislik || 560) + 'px';
  kutu.innerHTML = html + '<button type="button" class="tablo-buton" id="bkModalKapatX" style="position:absolute; top:20px; right:24px;">✕</button>';
  _bkEl('bkModalKapatX').onclick = _bkModalKapat;
  _bkEl('bkModalKatman').classList.add('acik');
}
function _bkModalKapat() { _bkEl('bkModalKatman').classList.remove('acik'); _bkEl('bkModalKutu').innerHTML = ''; }
function _bkSeviyeRozet(s) {
  const c = s === 'Üst Seviye' ? 'bk-ust' : s === 'Alt Seviye' ? 'bk-alt' : 'bk-dis';
  return s ? `<span class="bk-rozet ${c}">${_bkKacir(s)}</span>` : '<span class="bk-rozet bk-dis">Belirtilmemiş</span>';
}
function _bkDurumRozet(d) {
  const c = { 'Hazır': 'bk-hazir', 'Eksik': 'bk-ust', 'Güncelleme Gerekli': 'bk-alt', 'Uygulanamaz': 'bk-dis', 'Bekliyor': 'bk-bekliyor' }[d] || 'bk-dis';
  return `<span class="bk-rozet ${c}">${_bkKacir(d || 'Bekliyor')}</span>`;
}

function bekraSayfasiniBaslat() {
  const s = new URLSearchParams(location.search).get('sekme');
  if (['kurulus', 'maddeler', 'dokumanlar', 'denetim'].includes(s)) _bkSekme = s;
  _bkCiz();
}

function _bkCiz() {
  const a = bekraAyarGetir();
  const h = bekraSeviyeHesapla(bekraListeGetir('maddeler'));
  const dok = bekraListeGetir('dokumanlar');
  const den = bekraListeGetir('denetim');
  const bugun = bugunIso();
  const gecmis = dok.filter(d => d.gozdenGecirme && d.gozdenGecirme < bugun && d.durum !== 'Arşiv').length;
  const uyg = den.filter(d => d.durum !== 'Uygulanamaz');
  const hazir = uyg.filter(d => d.durum === 'Hazır').length;
  const sekmeler = [['kurulus', 'Kuruluş & Bildirim'], ['maddeler', `Tehlikeli Maddeler (${h.satirlar.length})`], ['dokumanlar', `Güvenlik Raporu & Belgeler (${dok.length})`], ['denetim', `Denetim Listesi (${hazir}/${uyg.length})`]];
  _bkEl('bkAlan').innerHTML = `
    <a href="../../dashboard.html" class="geri-link">← Kontrol Paneline Dön</a>
    <h2 style="margin-top:14px;">SEVESO / BEKRA</h2>
    <p style="color:#6b7280; font-size:13px; margin-top:-8px;">${_bkKacir((aktifFirmaGetir() || {}).ad || '')} — büyük endüstriyel kaza önleme: kuruluş seviyesi, tehlikeli madde envanteri, güvenlik raporu ve denetim hazırlığı</p>
    <div class="bk-ozet">
      <div class="bk-ozet-kart"><div class="bk-ozet-etiket">Bildirilen seviye</div><div style="margin-top:4px;">${_bkSeviyeRozet(a.seviye)}</div></div>
      <div class="bk-ozet-kart"><div class="bk-ozet-etiket">Envantere göre hesaplanan</div><div style="margin-top:4px;">${_bkSeviyeRozet(h.satirlar.length ? h.seviye : '')}</div></div>
      <div class="bk-ozet-kart"><div class="bk-ozet-sayi">${_bkTarih(a.bildirimTarihi)}</div><div class="bk-ozet-etiket">Son BEKRA bildirimi</div></div>
      <div class="bk-ozet-kart"><div class="bk-ozet-sayi" style="color:${gecmis ? '#b91c1c' : 'inherit'};">${gecmis}</div><div class="bk-ozet-etiket">Gözden geçirmesi geçmiş doküman</div></div>
      <div class="bk-ozet-kart"><div class="bk-ozet-sayi">${uyg.length ? Math.round(hazir * 100 / uyg.length) : 0}%</div><div class="bk-ozet-etiket">Denetim belgeleri hazır</div></div>
    </div>
    <div class="sekme-cubugu">${sekmeler.map(([k, e]) => `<button type="button" data-sekme="${k}" class="${_bkSekme === k ? '' : 'sekme-seciliDegil'}">${e}</button>`).join('')}</div>
    <div id="bkSekmeIcerik"></div>`;
  _bkEl('bkAlan').querySelectorAll('[data-sekme]').forEach(b => b.onclick = () => { _bkSekme = b.dataset.sekme; history.replaceState(null, '', location.pathname + '?sekme=' + _bkSekme); _bkCiz(); });
  ({ kurulus: _bkKurulusCiz, maddeler: _bkMaddelerCiz, dokumanlar: _bkDokumanlarCiz, denetim: _bkDenetimCiz }[_bkSekme] || _bkKurulusCiz)();
  // Ortak "📁 Dokümanlar" ve "📊 Yıllık Özet" düğmeleri (core/dokumanlar.js) — sayfa her çizimde yenilendiği için yeniden eklenir.
  if (typeof _dkmOtomatikButonuEkle === 'function') _dkmOtomatikButonuEkle();
}

// ---------- Kuruluş & Bildirim ----------
function _bkKurulusCiz() {
  const a = bekraAyarGetir();
  const k = !_bkYazabilir();
  const alan = (id, e, v, t) => `<div><label>${e}</label>${t === 'uzun' ? `<textarea id="${id}" rows="3" ${k ? 'disabled' : ''}>${_bkKacir(v)}</textarea>`
    : t === 'seviye' ? `<select id="${id}" ${k ? 'disabled' : ''}>${['', 'Üst Seviye', 'Alt Seviye', 'Kapsam Dışı'].map(o => `<option ${o === v ? 'selected' : ''}>${o}</option>`).join('')}</select>`
    : `<input id="${id}" type="${t || 'text'}" value="${_bkKacir(v)}" ${k ? 'disabled' : ''}>`}</div>`;
  _bkEl('bkSekmeIcerik').innerHTML = `
    <div class="bk-izgara">
      <div class="bk-panel">
        <div class="form-bolum-baslik">BEKRA Bildirimi</div>
        <div class="bk-form2">
          ${alan('bkSeviye', 'Bildirilen Kuruluş Seviyesi', a.seviye, 'seviye')}
          ${alan('bkBTarih', 'Son Bildirim Tarihi', a.bildirimTarihi, 'date')}
          ${alan('bkBVers', 'BEKRA Versiyonu', a.bekraVersiyonu)}
          ${alan('bkSonraki', 'Planlanan Bildirim Güncellemesi', a.sonrakiBildirim, 'date')}
        </div>
        ${alan('bkTesis', 'Tesisler / Üniteler', a.tesisler, 'uzun')}
        ${alan('bkIlet', 'Güvenlik raporu irtibat kişisi / danışman', a.iletisim, 'uzun')}
        ${alan('bkNot', 'Notlar', a.notlar, 'uzun')}
        ${k ? '' : '<button type="button" class="birincil" id="bkAyarKaydet" style="width:auto;">Kaydet</button>'}
      </div>
      <div class="bk-panel">
        <div class="form-bolum-baslik">Yükümlülükler (özet)</div>
        <ul class="bk-liste">
          <li><b>Bildirim:</b> Ek-1 eşiklerini aşan her kuruluş BEKRA Bildirim Sistemi'ne bildirim yapar; madde/miktar değiştiğinde bildirim güncellenir.</li>
          <li><b>Alt seviye:</b> Büyük Kaza Önleme Politika Belgesi (BKÖPB) hazırlanır.</li>
          <li><b>Üst seviye:</b> Güvenlik Raporu (güvenlik yönetim sistemi, büyük kaza senaryoları, dahili acil durum planı dahil) hazırlanır; en az 5 yılda bir ve önemli değişikliklerde gözden geçirilir.</li>
          <li><b>Dahili acil durum planı:</b> en az 3 yılda bir gözden geçirilir ve tatbik edilir.</li>
          <li><b>Toplama kuralı:</b> tek tek eşik aşılmasa da sağlık (H), fiziksel (P) ve çevre (E) gruplarındaki q/Q oranlarının toplamı 1'i geçerse ilgili seviye uygulanır.</li>
        </ul>
        <div style="font-size:11.5px;color:var(--metin-soluk);">Büyük Endüstriyel Kazaların Önlenmesi ve Etkilerinin Azaltılması Hakkında Yönetmelik (RG 02.03.2019/30702).</div>
      </div>
    </div>`;
  if (_bkEl('bkAyarKaydet')) _bkEl('bkAyarKaydet').onclick = () => {
    bekraAyarKaydet({ seviye: _bkEl('bkSeviye').value, bildirimTarihi: _bkEl('bkBTarih').value, bekraVersiyonu: _bkEl('bkBVers').value.trim(), sonrakiBildirim: _bkEl('bkSonraki').value, tesisler: _bkEl('bkTesis').value.trim(), iletisim: _bkEl('bkIlet').value.trim(), notlar: _bkEl('bkNot').value.trim() });
    _bkBildirim('Kaydedildi'); _bkCiz();
  };
}

// ---------- Tehlikeli maddeler ----------
function _bkMaddelerCiz() {
  const h = bekraSeviyeHesapla(bekraListeGetir('maddeler'));
  const yaz = _bkYazabilir();
  const oran = v => `<span style="${v >= 1 ? 'color:#b91c1c;font-weight:800;' : ''}">${v ? v.toLocaleString('tr-TR', { maximumFractionDigits: 3 }) : '0'}</span>`;
  const gr = g => ({ H: 'Sağlık (H)', P: 'Fiziksel (P)', E: 'Çevre (E)' }[g]);
  _bkEl('bkSekmeIcerik').innerHTML = `
    <div class="arac-cubugu"><div style="font-size:12.5px;color:var(--metin-soluk);">Miktar: kuruluşta bulunabilecek azami miktar (ton). Eşikler Ek-1 Bölüm 1 (kategori) veya Bölüm 2 (adlandırılmış madde) değerleridir.</div>
      <div style="display:flex;gap:8px;"><button type="button" class="ikincil" id="bkMadExcel">Excel</button>${yaz ? '<button type="button" class="birincil" id="bkMadEkle" style="width:auto;">+ Madde Ekle</button>' : ''}</div></div>
    <div class="tablo-scroll"><table class="veri-tablosu">
      <thead><tr><th>Madde</th><th>CAS</th><th>Ek-1 Kategori / Ad</th><th>Grup</th><th>Miktar (t)</th><th>Alt Eşik</th><th>Üst Eşik</th><th>q/Q alt</th><th>q/Q üst</th><th>Kaynak / Not</th>${yaz ? '<th></th>' : ''}</tr></thead>
      <tbody>${h.satirlar.map(s => `<tr>
        <td><b>${_bkKacir(s.ad)}</b></td><td>${_bkKacir(s.cas)}</td><td style="font-size:12px;">${_bkKacir((bekraKatalogBul(s.katalog) || {}).ad || s.katalog || '')}</td><td>${_bkKacir(s.grup)}</td>
        <td>${_bkSayiGoster(s.q)}</td><td>${_bkKacir(s.altEsik)}</td><td>${_bkKacir(s.ustEsik)}</td><td>${oran(s.oranAlt)}</td><td>${oran(s.oranUst)}</td>
        <td style="font-size:12px;max-width:260px;">${_bkKacir(s.not)}</td>
        ${yaz ? `<td style="white-space:nowrap;"><button type="button" class="tablo-buton" data-duz="${s.id}">Düzenle</button><button type="button" class="tablo-buton sil" data-sil="${s.id}">Sil</button></td>` : ''}</tr>`).join('')}</tbody>
    </table></div>
    ${h.satirlar.length ? '' : '<div class="bos-durum">Envanter boş. Ek-1 kapsamındaki maddeleri azami miktarlarıyla ekleyin.</div>'}
    <div class="bk-panel" style="margin-top:14px;">
      <div class="form-bolum-baslik">Toplama Kuralı</div>
      <table class="veri-tablosu" style="max-width:560px;"><thead><tr><th>Grup</th><th>Σ q/Q alt</th><th>Σ q/Q üst</th></tr></thead>
        <tbody>${['H', 'P', 'E'].map(g => `<tr><td>${gr(g)}</td><td>${oran(h.toplam[g].alt)}</td><td>${oran(h.toplam[g].ust)}</td></tr>`).join('')}</tbody></table>
      <div style="margin-top:10px;font-size:13px;">Sonuç: ${_bkSeviyeRozet(h.satirlar.length ? h.seviye : '')}
        ${bekraAyarGetir().seviye && h.satirlar.length && bekraAyarGetir().seviye !== h.seviye ? ` <span style="color:#b91c1c;font-weight:700;">— bildirilen seviye (${_bkKacir(bekraAyarGetir().seviye)}) ile uyuşmuyor; bildirimi gözden geçirin.</span>` : ''}</div>
    </div>`;
  _bkEl('bkMadExcel').onclick = () => excelDisaAktar(h.satirlar.map(s => Object.assign({}, s, { kategoriAd: (bekraKatalogBul(s.katalog) || {}).ad || s.katalog, oa: +s.oranAlt.toFixed(4), ou: +s.oranUst.toFixed(4) })),
    [{ baslik: 'Madde', anahtar: 'ad' }, { baslik: 'CAS', anahtar: 'cas' }, { baslik: 'Ek-1 Kategori / Ad', anahtar: 'kategoriAd' }, { baslik: 'Grup', anahtar: 'grup' }, { baslik: 'Miktar (t)', anahtar: 'miktar' }, { baslik: 'Alt Eşik (t)', anahtar: 'altEsik' }, { baslik: 'Üst Eşik (t)', anahtar: 'ustEsik' }, { baslik: 'q/Q alt', anahtar: 'oa' }, { baslik: 'q/Q üst', anahtar: 'ou' }, { baslik: 'Not', anahtar: 'not' }], 'BEKRA_Tehlikeli_Madde_Envanteri.xlsx');
  if (_bkEl('bkMadEkle')) _bkEl('bkMadEkle').onclick = () => _bkMaddeModal({});
  _bkEl('bkSekmeIcerik').querySelectorAll('[data-duz]').forEach(b => b.onclick = () => _bkMaddeModal(bekraListeGetir('maddeler').find(x => x.id === b.dataset.duz)));
  _bkEl('bkSekmeIcerik').querySelectorAll('[data-sil]').forEach(b => b.onclick = () => { if (confirm('Madde silinsin mi?')) { bekraSatirSil('maddeler', b.dataset.sil); _bkCiz(); } });
}

function _bkMaddeModal(m) {
  _bkModalAc(`<h3>${m.id ? 'Maddeyi Düzenle' : 'Tehlikeli Madde Ekle'}</h3>
    <label>Ek-1 Kategori / Adlandırılmış Madde</label>
    <select id="bkMKat"><option value="">— seçin —</option>${BEKRA_KATALOG.map(k => `<option value="${k.kod}" ${k.kod === m.katalog ? 'selected' : ''}>${_bkKacir(k.ad)}${k.alt !== '' ? ` (${k.alt} / ${k.ust} t)` : ''}</option>`).join('')}</select>
    <div class="bk-form2">
      <div><label>Madde Adı *</label><input id="bkMAd" value="${_bkKacir(m.ad)}"></div>
      <div><label>CAS No</label><input id="bkMCas" value="${_bkKacir(m.cas)}"></div>
      <div><label>Azami Miktar (ton) *</label><input id="bkMMik" value="${_bkKacir(m.miktar)}"></div>
      <div><label>Toplama Grubu (H/P/E)</label><input id="bkMGrup" value="${_bkKacir(m.grup)}" placeholder="ör. HPE"></div>
      <div><label>Alt Eşik (ton)</label><input id="bkMAlt" value="${_bkKacir(m.altEsik)}"></div>
      <div><label>Üst Eşik (ton)</label><input id="bkMUst" value="${_bkKacir(m.ustEsik)}"></div>
    </div>
    <label>Kaynak / Not</label><textarea id="bkMNot" rows="2">${_bkKacir(m.not)}</textarea>
    <div class="bk-hata" id="bkMHata"></div>
    <button type="button" class="birincil" id="bkMKaydet">Kaydet</button>`);
  _bkEl('bkMKat').onchange = e => {
    const k = bekraKatalogBul(e.target.value); if (!k) return;
    _bkEl('bkMAlt').value = k.alt; _bkEl('bkMUst').value = k.ust; _bkEl('bkMGrup').value = k.grup;
    if (k.cas && !_bkEl('bkMCas').value) _bkEl('bkMCas').value = k.cas;
    if (k.kod.startsWith('N-') && !_bkEl('bkMAd').value) _bkEl('bkMAd').value = k.ad;
  };
  _bkEl('bkMKaydet').onclick = () => {
    const v = { id: m.id, katalog: _bkEl('bkMKat').value, ad: _bkEl('bkMAd').value.trim(), cas: _bkEl('bkMCas').value.trim(), miktar: _bkEl('bkMMik').value.trim(), grup: _bkEl('bkMGrup').value.trim().toUpperCase().replace(/[^HPE]/g, ''), altEsik: _bkEl('bkMAlt').value.trim(), ustEsik: _bkEl('bkMUst').value.trim(), not: _bkEl('bkMNot').value.trim() };
    if (!v.ad || !v.miktar) { _bkEl('bkMHata').textContent = 'Madde adı ve miktar zorunludur.'; return; }
    bekraSatirKaydet('maddeler', v); _bkModalKapat(); _bkCiz();
  };
}

// ---------- Dokümanlar ----------
function _bkDokumanlarCiz() {
  const liste = bekraListeGetir('dokumanlar').slice().sort((a, b) => BEKRA_DOKUMAN_TURLERI.indexOf(a.tur) - BEKRA_DOKUMAN_TURLERI.indexOf(b.tur) || String(b.tarih).localeCompare(String(a.tarih)));
  const yaz = _bkYazabilir();
  const bugun = bugunIso();
  _bkEl('bkSekmeIcerik').innerHTML = `
    <div class="arac-cubugu"><div style="font-size:12.5px;color:var(--metin-soluk);">Güvenlik raporu, KRD, senaryo dokümanı, acil durum planı gibi belgelerin revizyonları ve gözden geçirme tarihleri.</div>
      ${yaz ? '<button type="button" class="birincil" id="bkDokEkle" style="width:auto;">+ Doküman Ekle</button>' : ''}</div>
    <div class="tablo-scroll"><table class="veri-tablosu">
      <thead><tr><th>Tür</th><th>Doküman</th><th>Rev.</th><th>Tarih</th><th>Durum</th><th>Hazırlayan</th><th>Gözden Geçirme</th><th>Dosya</th>${yaz ? '<th></th>' : ''}</tr></thead>
      <tbody>${liste.map(d => `<tr style="${d.durum === 'Arşiv' ? 'opacity:.6;' : ''}">
        <td style="font-size:12px;">${_bkKacir(d.tur)}</td><td><b>${_bkKacir(d.ad)}</b>${d.aciklama ? `<div style="font-size:11.5px;color:var(--metin-soluk);">${_bkKacir(d.aciklama)}</div>` : ''}</td>
        <td>${_bkKacir(d.revNo)}</td><td>${_bkTarih(d.tarih)}</td><td>${_bkKacir(d.durum)}</td><td style="font-size:12px;">${_bkKacir(d.hazirlayan)}</td>
        <td style="${d.gozdenGecirme && d.gozdenGecirme < bugun && d.durum !== 'Arşiv' ? 'color:#b91c1c;font-weight:700;' : ''}">${_bkTarih(d.gozdenGecirme)}</td>
        <td>${d.ekDosya ? `<a href="${_bkKacir(d.ekDosya.url)}" target="_blank" rel="noopener">📎</a>` : ''}</td>
        ${yaz ? `<td style="white-space:nowrap;"><button type="button" class="tablo-buton" data-duz="${d.id}">Düzenle</button><button type="button" class="tablo-buton sil" data-sil="${d.id}">Sil</button></td>` : ''}</tr>`).join('')}</tbody>
    </table></div>${liste.length ? '' : '<div class="bos-durum">Doküman kaydı yok.</div>'}`;
  if (_bkEl('bkDokEkle')) _bkEl('bkDokEkle').onclick = () => _bkDokumanModal({ durum: 'Yürürlükte' });
  _bkEl('bkSekmeIcerik').querySelectorAll('[data-duz]').forEach(b => b.onclick = () => _bkDokumanModal(bekraListeGetir('dokumanlar').find(x => x.id === b.dataset.duz)));
  _bkEl('bkSekmeIcerik').querySelectorAll('[data-sil]').forEach(b => b.onclick = () => { if (_silmeYetkisiKontrolEt() && confirm('Doküman kaydı silinsin mi?')) { bekraSatirSil('dokumanlar', b.dataset.sil); _bkCiz(); } });
}

function _bkDokumanModal(d) {
  _bkModalAc(`<h3>${d.id ? 'Dokümanı Düzenle' : 'Doküman Ekle'}</h3>
    <div class="bk-form2">
      <div><label>Tür</label><select id="bkDTur">${BEKRA_DOKUMAN_TURLERI.map(t => `<option ${t === d.tur ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div><label>Durum</label><select id="bkDDurum">${['Yürürlükte', 'Taslak', 'Arşiv'].map(t => `<option ${t === d.durum ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="bk-tam"><label>Doküman Adı *</label><input id="bkDAd" value="${_bkKacir(d.ad)}"></div>
      <div><label>Rev. No</label><input id="bkDRev" value="${_bkKacir(d.revNo)}"></div>
      <div><label>Tarih</label><input id="bkDTarih" type="date" value="${_bkKacir(d.tarih)}"></div>
      <div><label>Hazırlayan</label><input id="bkDHaz" value="${_bkKacir(d.hazirlayan)}"></div>
      <div><label>Sonraki Gözden Geçirme</label><input id="bkDGoz" type="date" value="${_bkKacir(d.gozdenGecirme)}"></div>
    </div>
    <label>Açıklama / Değişiklik</label><textarea id="bkDAc" rows="2">${_bkKacir(d.aciklama)}</textarea>
    <label>Dosya (PDF / Word, en fazla 50 MB)</label>${d.ekDosya ? `<div style="font-size:12.5px;margin-bottom:4px;">📎 <a href="${_bkKacir(d.ekDosya.url)}" target="_blank" rel="noopener">${_bkKacir(d.ekDosya.ad)}</a></div>` : ''}
    <input type="file" id="bkDDosya" accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png">
    <div class="bk-hata" id="bkDHata"></div>
    <button type="button" class="birincil" id="bkDKaydet">Kaydet</button>`);
  const turDegis = () => {
    if (_bkEl('bkDGoz').value || !_bkEl('bkDTarih').value) return;
    const yil = { 'Güvenlik Raporu': 5, 'Dahili Acil Durum Planı': 3 }[_bkEl('bkDTur').value];
    if (!yil) return;
    const t = new Date(_bkEl('bkDTarih').value + 'T00:00:00'); t.setFullYear(t.getFullYear() + yil);
    _bkEl('bkDGoz').value = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  };
  _bkEl('bkDTur').onchange = turDegis; _bkEl('bkDTarih').onchange = turDegis;
  _bkEl('bkDKaydet').onclick = async () => {
    const v = { id: d.id, tur: _bkEl('bkDTur').value, durum: _bkEl('bkDDurum').value, ad: _bkEl('bkDAd').value.trim(), revNo: _bkEl('bkDRev').value.trim(), tarih: _bkEl('bkDTarih').value, hazirlayan: _bkEl('bkDHaz').value.trim(), gozdenGecirme: _bkEl('bkDGoz').value, aciklama: _bkEl('bkDAc').value.trim(), ekDosya: d.ekDosya || null };
    if (!v.ad) { _bkEl('bkDHata').textContent = 'Doküman adı zorunludur.'; return; }
    const dosya = _bkEl('bkDDosya').files[0];
    if (dosya) {
      try { v.ekDosya = await _bkDosyaYukle(dosya, 'dokuman'); }
      catch (e) { _bkEl('bkDHata').textContent = 'Dosya yüklenemedi: ' + (e && e.message || e); return; }
    }
    bekraSatirKaydet('dokumanlar', v); _bkModalKapat(); _bkCiz();
  };
}

function _bkDosyaYukle(dosya, onEk) {
  if (dosya.size > 50 * 1024 * 1024) return Promise.reject(new Error('Dosya 50 MB\'tan büyük.'));
  const depo = bulutStorageAl();
  if (!depo) return Promise.reject(new Error('Dosya depolama hizmetine bağlanılamadı.'));
  const firma = aktifFirmaGetir() || {};
  const yol = `bekra/${firma.slug}/${onEk}_${Date.now()}_${dosya.name.replace(/[^\w.\-]+/g, '_')}`;
  _bkBildirim('Yükleniyor…');
  return depo.ref(yol).put(dosya, { contentType: dosya.type || 'application/octet-stream' })
    .then(s => s.ref.getDownloadURL())
    .then(url => ({ ad: dosya.name, url, yol, boyut: dosya.size }));
}

// ---------- Denetim listesi ----------
function _bkModulKayitSayisi(modul) {
  const anahtar = { 'egitim': 'egitim_kayitlari', 'personel': 'personel', 'risk': 'risk_kayitlari', 'kurul': 'kurul_toplantilari', 'hizmet-sozlesmesi': 'hizmet_sozlesmeleri',
    'tespit-oneri': 'tespit_oneri_kayitlari', 'olay-kaza': 'olay_kaza_kayitlari', 'kimyasal': 'kimyasal_envanteri', 'acil-durum': 'acil_durum_tatbikatlari', 'is-izni': 'is_izinleri',
    'dokumantasyon': 'dokumantasyon_dokumanlari', 'periyodik-kontrol': 'periyodik_kontroller', 'kkd': 'kkd_zimmetler', 'pkd': 'pkd_dokumanlari' }[modul];
  if (!anahtar) return null;
  const v = oku(tenantAnahtar(anahtar), null);
  return Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : 0;
}

function _bkDenetimCiz() {
  const yaz = _bkYazabilir();
  let liste = bekraListeGetir('denetim').slice().sort((a, b) => (parseInt(a.no, 10) || 0) - (parseInt(b.no, 10) || 0));
  const a = bekraAyarGetir();
  const sayac = {}; liste.forEach(d => { sayac[d.durum] = (sayac[d.durum] || 0) + 1; });
  if (_bkDenetimFiltre) liste = liste.filter(d => d.durum === _bkDenetimFiltre);
  const bugun = bugunIso();
  _bkEl('bkSekmeIcerik').innerHTML = `
    <div class="arac-cubugu"><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
      <b style="font-size:14px;">${_bkKacir(a.denetimBaslik)}</b>
      <button type="button" class="tablo-buton ${_bkDenetimFiltre ? '' : 'bk-secili'}" data-filtre="">Tümü</button>
      ${BEKRA_DENETIM_DURUMLARI.map(d => `<button type="button" class="tablo-buton ${_bkDenetimFiltre === d ? 'bk-secili' : ''}" data-filtre="${d}">${d} (${sayac[d] || 0})</button>`).join('')}</div>
      <div style="display:flex;gap:8px;">
        <button type="button" class="ikincil" id="bkDenYazdir">Yazdır</button><button type="button" class="ikincil" id="bkDenExcel">Excel</button>
        ${yaz && !bekraListeGetir('denetim').length ? '<button type="button" class="birincil" id="bkDenYukle" style="width:auto;">2025 listesini yükle</button>' : ''}
        ${yaz && bekraListeGetir('denetim').length ? '<button type="button" class="ikincil" id="bkDenEkle">+ Madde</button>' : ''}</div></div>
    <div class="tablo-scroll"><table class="veri-tablosu">
      <thead><tr><th>No</th><th>İstenen Belge</th><th>Durum</th><th>Uygulamada</th><th>Sorumlu</th><th>Termin</th><th>Not / Dosya</th>${yaz ? '<th></th>' : ''}</tr></thead>
      <tbody>${liste.map(d => {
        const m = BEKRA_MODUL_BAGLARI[parseInt(d.no, 10)];
        const n = m ? _bkModulKayitSayisi(m) : null;
        return `<tr>
        <td><b>${_bkKacir(d.no)}</b></td><td style="max-width:420px;font-size:12.5px;">${_bkKacir(d.belge)}</td><td>${_bkDurumRozet(d.durum)}</td>
        <td style="font-size:12px;white-space:nowrap;">${m ? `<a href="../${m}/index.html">${_bkKacir(BEKRA_MODUL_ADLARI[m])}</a>${n !== null ? ` <span style="color:var(--metin-soluk);">(${n})</span>` : ''}` : ''}</td>
        <td style="font-size:12px;">${_bkKacir(d.sorumlu)}</td>
        <td style="${d.termin && d.termin < bugun && !['Hazır', 'Uygulanamaz'].includes(d.durum) ? 'color:#b91c1c;font-weight:700;' : ''}">${d.termin ? _bkTarih(d.termin) : ''}</td>
        <td style="font-size:12px;max-width:240px;">${_bkKacir(d.not)}${d.ekDosya ? ` <a href="${_bkKacir(d.ekDosya.url)}" target="_blank" rel="noopener">📎</a>` : ''}</td>
        ${yaz ? `<td><button type="button" class="tablo-buton" data-duz="${d.id}">Düzenle</button></td>` : ''}</tr>`; }).join('')}</tbody>
    </table></div>
    ${bekraListeGetir('denetim').length ? '' : '<div class="bos-durum">Denetim listesi henüz yüklenmedi. "2025 listesini yükle" ile ÇSGB BEKRA denetiminde istenen 67 belge maddesi eklenir.</div>'}`;
  _bkEl('bkSekmeIcerik').querySelectorAll('[data-filtre]').forEach(b => b.onclick = () => { _bkDenetimFiltre = b.dataset.filtre; _bkDenetimCiz(); });
  if (_bkEl('bkDenYukle')) _bkEl('bkDenYukle').onclick = () => { bekraListeKaydet('denetim', bekraDenetimListesiOlustur()); _bkCiz(); };
  if (_bkEl('bkDenEkle')) _bkEl('bkDenEkle').onclick = () => _bkDenetimModal({ no: String(Math.max(0, ...bekraListeGetir('denetim').map(x => parseInt(x.no, 10) || 0)) + 1), durum: 'Bekliyor' });
  _bkEl('bkSekmeIcerik').querySelectorAll('[data-duz]').forEach(b => b.onclick = () => _bkDenetimModal(bekraListeGetir('denetim').find(x => x.id === b.dataset.duz)));
  const tum = () => bekraListeGetir('denetim').slice().sort((x, y) => (parseInt(x.no, 10) || 0) - (parseInt(y.no, 10) || 0)).map(d => Object.assign({}, d, { dosya: d.ekDosya ? d.ekDosya.ad : '' }));
  const kolon = [{ baslik: 'No', anahtar: 'no' }, { baslik: 'İstenen Belge', anahtar: 'belge' }, { baslik: 'Durum', anahtar: 'durum' }, { baslik: 'Sorumlu', anahtar: 'sorumlu' }, { baslik: 'Termin', anahtar: 'termin' }, { baslik: 'Not', anahtar: 'not' }, { baslik: 'Dosya', anahtar: 'dosya' }];
  _bkEl('bkDenExcel').onclick = () => excelDisaAktar(tum(), kolon, 'BEKRA_Denetim_Listesi.xlsx');
  _bkEl('bkDenYazdir').onclick = () => raporListesiYazdir(a.denetimBaslik, ((aktifFirmaGetir() || {}).ad || '') + ' · ' + gunAyYil(bugunIso()), kolon.slice(0, 6), tum());
}

function _bkDenetimModal(d) {
  _bkModalAc(`<h3>Denetim Maddesi ${_bkKacir(d.no)}</h3>
    <label>İstenen Belge *</label><textarea id="bkTBelge" rows="3">${_bkKacir(d.belge)}</textarea>
    <div class="bk-form2">
      <div><label>Durum</label><select id="bkTDurum">${BEKRA_DENETIM_DURUMLARI.map(t => `<option ${t === d.durum ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div><label>Sorumlu</label><input id="bkTSor" value="${_bkKacir(d.sorumlu)}"></div>
      <div><label>Termin</label><input id="bkTTer" type="date" value="${_bkKacir(d.termin)}"></div>
      <div><label>No</label><input id="bkTNo" value="${_bkKacir(d.no)}"></div>
    </div>
    <label>Not (belgenin yeri, eksik olan kısım vb.)</label><textarea id="bkTNot" rows="2">${_bkKacir(d.not)}</textarea>
    <label>Belge dosyası</label>${d.ekDosya ? `<div style="font-size:12.5px;margin-bottom:4px;">📎 <a href="${_bkKacir(d.ekDosya.url)}" target="_blank" rel="noopener">${_bkKacir(d.ekDosya.ad)}</a></div>` : ''}
    <input type="file" id="bkTDosya">
    <div class="bk-hata" id="bkTHata"></div>
    <div style="display:flex;gap:8px;"><button type="button" class="birincil" id="bkTKaydet">Kaydet</button>
    ${d.id ? '<button type="button" class="ikincil" id="bkTSil" style="color:#b91c1c;">Maddeyi sil</button>' : ''}</div>`);
  _bkEl('bkTKaydet').onclick = async () => {
    const v = { id: d.id, no: _bkEl('bkTNo').value.trim(), belge: _bkEl('bkTBelge').value.trim(), durum: _bkEl('bkTDurum').value, sorumlu: _bkEl('bkTSor').value.trim(), termin: _bkEl('bkTTer').value, not: _bkEl('bkTNot').value.trim(), ekDosya: d.ekDosya || null };
    if (!v.belge) { _bkEl('bkTHata').textContent = 'Belge açıklaması zorunludur.'; return; }
    const dosya = _bkEl('bkTDosya').files[0];
    if (dosya) {
      try { v.ekDosya = await _bkDosyaYukle(dosya, 'denetim' + v.no); }
      catch (e) { _bkEl('bkTHata').textContent = 'Dosya yüklenemedi: ' + (e && e.message || e); return; }
      if (v.durum === 'Bekliyor') v.durum = 'Hazır';
    }
    bekraSatirKaydet('denetim', v); _bkModalKapat(); _bkCiz();
  };
  if (_bkEl('bkTSil')) _bkEl('bkTSil').onclick = () => { if (_silmeYetkisiKontrolEt() && confirm('Madde silinsin mi?')) { bekraSatirSil('denetim', d.id); _bkModalKapat(); _bkCiz(); } };
}
