// İş Hijyeni Ölçümleri sekmesi arayüzü (bkz. hijyen.js).

const _hjEl = id => document.getElementById(id);
let _hjSeciliRaporId = '';
let _hjBaslatildi = false;

function _hjKacir(v) { return _pkKacir(v); }
function _hjSayiGoster(v) {
  const n = hijyenSayi(v);
  return n === null ? _hjKacir(v || '-') : n.toLocaleString('tr-TR', { maximumFractionDigits: 3 });
}
function _hjUygunlukRozet(u) {
  const renk = { 'Uygun': ['#dcfce7', '#15803d'], 'Eylem Değeri Aşıldı': ['#fef3c7', '#b45309'], 'Uygun Değil': ['#fee2e2', '#b91c1c'], 'Değerlendirilmedi': ['#f3f4f6', '#6b7280'] }[u] || ['#f3f4f6', '#6b7280'];
  return `<span style="display:inline-block; padding:2px 8px; border-radius:999px; font-size:11.5px; font-weight:700; background:${renk[0]}; color:${renk[1]}; white-space:nowrap;">${_hjKacir(u)}</span>`;
}

function hijyenSekmesiniBaslat() {
  if (!_hjBaslatildi) {
    _hjBaslatildi = true;
    _hjEl('hjParametreFiltre').innerHTML = '<option value="">Tüm Parametreler</option>' + HIJYEN_PARAMETRELERI.map(p => `<option value="${p.anahtar}">${_hjKacir(p.ad)}</option>`).join('');
    _hjEl('hjUygunlukFiltre').innerHTML = '<option value="">Tüm Sonuçlar</option>' + HIJYEN_UYGUNLUKLAR.map(u => `<option>${u}</option>`).join('');
    ['hjRaporFiltre', 'hjParametreFiltre', 'hjUygunlukFiltre'].forEach(id => _hjEl(id).addEventListener('change', () => { if (id === 'hjRaporFiltre') _hjSeciliRaporId = _hjEl(id).value; hijyenCiz(); }));
    _hjEl('hjArama').addEventListener('input', () => hijyenCiz());
    _hjEl('hjYeniRaporBtn').onclick = () => hijyenRaporModalAc();
    _hjEl('hjYeniOlcumBtn').onclick = () => hijyenOlcumModalAc();
    _hjEl('hjSablonBtn').onclick = () => excelSablonIndir(HIJYEN_EXCEL_KOLONLARI, 'Is Hijyeni Olcum Sablonu.xlsx');
    _hjEl('hjIceAktarBtn').onclick = () => {
      if (!hijyenRaporlariTumunuGetir().length) { alert('Önce ölçümlerin ait olduğu raporu ekleyin (+ Yeni Ölçüm Raporu).'); return; }
      _hjEl('hjIceAktarDosya').click();
    };
    _hjEl('hjIceAktarDosya').onchange = e => { const d = e.target.files[0]; e.target.value = ''; if (d) _hjIceAktar(d); };
    _hjEl('hjDisaAktarBtn').onclick = _hjDisaAktar;
    _hjEl('hjYazdirBtn').onclick = _hjYazdir;
    _hjEl('hjTopluSilBtn').onclick = () => {
      const ids = Array.from(document.querySelectorAll('.hj-sec:checked')).map(c => c.dataset.id);
      if (!ids.length) { alert('Silinecek ölçümleri seçin.'); return; }
      if (!confirm(`${ids.length} ölçüm silinsin mi? Çöp Kutusu'ndan geri alınabilir.`)) return;
      hijyenOlcumSil(ids); hijyenCiz();
    };
    _hjEl('hjTumunuSec').onchange = e => document.querySelectorAll('.hj-sec').forEach(c => { c.checked = e.target.checked; });
    _hjEl('hjModalKatman').addEventListener('click', e => { if (e.target.id === 'hjModalKatman') _hjModalKapat(); });
  }
  hijyenCiz();
}

function hijyenCiz() {
  const raporlar = hijyenRaporlariGetir();
  if (_hjSeciliRaporId && !raporlar.some(r => r.id === _hjSeciliRaporId)) _hjSeciliRaporId = '';
  _hjEl('hjRaporFiltre').innerHTML = '<option value="">Tüm Raporlar</option>' + raporlar.map(r => `<option value="${r.id}" ${r.id === _hjSeciliRaporId ? 'selected' : ''}>${_hjKacir(gunAyYil(r.olcumBaslangic))} — ${_hjKacir(r.laboratuvar)}${r.raporNo ? ' (' + _hjKacir(r.raporNo) + ')' : ''}</option>`).join('');
  _hjRaporKartlariCiz(raporlar);
  _hjOzetCiz();
  _hjTabloCiz();
}

function _hjRaporKartlariCiz(raporlar) {
  const tum = hijyenOlcumleriTumunuGetir();
  const kutu = _hjEl('hjRaporlar');
  if (!raporlar.length) {
    kutu.innerHTML = `<div class="kart" style="padding:14px; font-size:13px; color:var(--metin-soluk);">Henüz iş hijyeni ölçüm raporu yok. Önce <b>+ Yeni Ölçüm Raporu</b> ile laboratuvar raporunu (tarih, rapor no, PDF) ekleyin, sonra ölçüm sonuçlarını tek tek ya da Excel'den aktarın.</div>`;
    return;
  }
  const durumEtiket = { gecikmis: ['Ölçüm süresi geçti', '#b91c1c', '#fee2e2'], yaklasiyor: ['Ölçüm zamanı yaklaşıyor', '#b45309', '#fef3c7'], gecerli: ['Geçerli', '#15803d', '#dcfce7'], yenilendi: ['Yenilendi', '#6b7280', '#f3f4f6'] };
  kutu.innerHTML = raporlar.map(r => {
    const ol = tum.filter(o => o.raporId === r.id);
    const ud = ol.filter(o => o.uygunluk === 'Uygun Değil').length;
    const ey = ol.filter(o => o.uygunluk === 'Eylem Değeri Aşıldı').length;
    const d = durumEtiket[hijyenRaporDurumu(r)];
    return `<div class="kart hj-rapor-kart ${r.id === _hjSeciliRaporId ? 'secili' : ''}" data-id="${r.id}">
      <div style="display:flex; justify-content:space-between; gap:8px; align-items:flex-start;">
        <div><div style="font-weight:800;">${_hjKacir(r.laboratuvar)}</div>
        <div style="font-size:12px; color:var(--metin-soluk);">${r.raporNo ? 'Rapor No ' + _hjKacir(r.raporNo) + ' · ' : ''}${_hjKacir(gunAyYil(r.olcumBaslangic))}${r.olcumBitis && r.olcumBitis !== r.olcumBaslangic ? ' – ' + _hjKacir(gunAyYil(r.olcumBitis)) : ''}</div></div>
        ${d ? `<span style="font-size:11px; font-weight:700; padding:2px 8px; border-radius:999px; background:${d[2]}; color:${d[1]}; white-space:nowrap;">${d[0]}</span>` : ''}
      </div>
      <div style="font-size:12.5px; margin-top:6px;">Sonraki ölçüm: <b>${_hjKacir(gunAyYil(r.sonrakiOlcumTarihi) || '-')}</b></div>
      <div style="font-size:12.5px;">${ol.length} ölçüm${ud ? ` · <b style="color:#b91c1c;">${ud} uygun değil</b>` : ''}${ey ? ` · <b style="color:#b45309;">${ey} eylem değeri aşıldı</b>` : ''}</div>
      <div style="display:flex; gap:4px; flex-wrap:wrap; margin-top:6px;">${r.parametreler.map(p => `<span class="hj-cip">${_hjKacir(hijyenParametreBilgisi(p).ad)}</span>`).join('')}</div>
      <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:8px;">
        <button type="button" class="tablo-buton hj-rapor-duzenle" data-id="${r.id}">Düzenle</button>
        ${r.ekDosya ? `<a class="tablo-buton" href="${_hjKacir(r.ekDosya.url)}" target="_blank" rel="noopener">📎 Raporu aç</a>` : ''}
        <button type="button" class="tablo-buton hj-rapor-olcum" data-id="${r.id}">+ Ölçüm</button>
        <button type="button" class="tablo-buton sil hj-rapor-sil" data-id="${r.id}">Sil</button>
      </div>
    </div>`;
  }).join('');
  kutu.querySelectorAll('.hj-rapor-kart').forEach(k => k.onclick = e => {
    if (e.target.closest('button, a')) return;
    _hjSeciliRaporId = _hjSeciliRaporId === k.dataset.id ? '' : k.dataset.id; hijyenCiz();
  });
  kutu.querySelectorAll('.hj-rapor-duzenle').forEach(b => b.onclick = () => hijyenRaporModalAc(b.dataset.id));
  kutu.querySelectorAll('.hj-rapor-olcum').forEach(b => b.onclick = () => hijyenOlcumModalAc(null, b.dataset.id));
  kutu.querySelectorAll('.hj-rapor-sil').forEach(b => b.onclick = () => {
    const r = hijyenRaporGetir(b.dataset.id);
    const n = hijyenOlcumleriTumunuGetir().filter(o => o.raporId === r.id).length;
    if (!confirm(`"${r.laboratuvar} ${gunAyYil(r.olcumBaslangic)}" raporu ve bağlı ${n} ölçüm silinsin mi? Çöp Kutusu'ndan geri alınabilir.`)) return;
    hijyenRaporSil(r.id); hijyenCiz();
  });
}

function _hjFiltre() {
  return { raporId: _hjSeciliRaporId, parametre: _hjEl('hjParametreFiltre').value, uygunluk: _hjEl('hjUygunlukFiltre').value, arama: _hjEl('hjArama').value };
}

function _hjOzetCiz() {
  const ozet = hijyenOzetHesapla(_hjSeciliRaporId);
  const kutu = _hjEl('hjOzet');
  if (!ozet.length) { kutu.innerHTML = ''; return; }
  kutu.innerHTML = `<div class="tablo-scroll"><table class="veri-tablosu" style="font-size:12.5px;">
    <thead><tr><th>Parametre</th><th>Ölçüm</th><th>Uygun</th><th>Eylem Değeri Aşıldı</th><th>Uygun Değil</th><th>Değerlendirilmedi</th><th>En düşük / En yüksek</th></tr></thead>
    <tbody>${ozet.map(s => `<tr class="hj-ozet-satir" data-p="${s.parametre.anahtar}" style="cursor:pointer;">
      <td><b>${_hjKacir(s.parametre.ad)}</b></td><td data-u="">${s.toplam}</td><td data-u="Uygun">${s.uygun ? `<b style="color:#15803d;">${s.uygun}</b>` : 0}</td>
      <td data-u="Eylem Değeri Aşıldı">${s.eylem ? `<b style="color:#b45309;">${s.eylem}</b>` : 0}</td><td data-u="Uygun Değil">${s.uygunDegil ? `<b style="color:#b91c1c;">${s.uygunDegil}</b>` : 0}</td><td data-u="Değerlendirilmedi">${s.degerlendirilmedi}</td>
      <td>${s.enDusuk === null ? '-' : `${_hjSayiGoster(s.enDusuk)} / ${_hjSayiGoster(s.enYuksek)} ${_hjKacir(s.parametre.birim)}`}</td></tr>`).join('')}</tbody></table></div>
    <div style="font-size:11.5px; color:var(--metin-soluk); margin:4px 0 8px;">Bir sayıya tıklayın: o parametrenin o sonuçtaki ölçümleri aşağıda listelenir.</div>`;
  kutu.querySelectorAll('.hj-ozet-satir').forEach(tr => tr.onclick = e => {
    const td = e.target.closest('td[data-u]');
    _hjEl('hjParametreFiltre').value = tr.dataset.p;
    _hjEl('hjUygunlukFiltre').value = td ? td.dataset.u : '';
    _hjTabloCiz();
    _hjEl('hjSayac').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

// Sonuç türüne göre hızlı süzgeç düğmeleri (sayılar diğer süzgeçlere göre).
function _hjHizliFiltreCiz() {
  const f = _hjFiltre();
  const taban = hijyenOlcumleriGetir(Object.assign({}, f, { uygunluk: '' }));
  const renk = { '': '#374151', 'Uygun Değil': '#b91c1c', 'Eylem Değeri Aşıldı': '#b45309', 'Uygun': '#15803d', 'Değerlendirilmedi': '#6b7280' };
  const secenek = [['', 'Tümü'], ['Uygun Değil', 'Uygun Değil'], ['Eylem Değeri Aşıldı', 'Eylem Değeri Aşıldı'], ['Uygun', 'Uygun'], ['Değerlendirilmedi', 'Değerlendirilmedi']];
  const kutu = _hjEl('hjHizliFiltre');
  kutu.innerHTML = secenek.map(([u, ad]) => {
    const n = u ? taban.filter(o => o.uygunluk === u).length : taban.length;
    const secili = f.uygunluk === u;
    return `<button type="button" class="tablo-buton hj-hizli" data-u="${u}" style="border:1.5px solid ${renk[u]}; color:${secili ? '#fff' : renk[u]}; background:${secili ? renk[u] : 'transparent'}; font-weight:700;">${ad} (${n})</button>`;
  }).join('');
  kutu.querySelectorAll('.hj-hizli').forEach(b => b.onclick = () => { _hjEl('hjUygunlukFiltre').value = b.dataset.u; _hjTabloCiz(); });
}

function _hjTabloCiz() {
  const l = hijyenOlcumleriGetir(_hjFiltre());
  const raporlar = new Map(hijyenRaporlariTumunuGetir().map(r => [r.id, r]));
  _hjEl('hjTumunuSec').checked = false;
  _hjEl('hjTabloGovde').innerHTML = l.map(o => {
    const p = hijyenParametreBilgisi(o.parametre);
    const r = raporlar.get(o.raporId);
    const sinir = o.sinir !== '' ? `${p.yon === 'min' ? '≥ ' : ''}${_hjSayiGoster(o.sinir)}${o.eylem !== '' ? `<div style="font-size:11px; color:var(--metin-soluk);">eylem ${_hjSayiGoster(o.eylem)}</div>` : ''}` : '-';
    return `<tr>
      <td><input type="checkbox" class="hj-sec" data-id="${o.id}"></td>
      <td><b>${_hjKacir(p.ad)}</b><div style="font-size:11px; color:var(--metin-soluk);">${r ? _hjKacir(r.laboratuvar) : ''}</div></td>
      <td>${_hjKacir(o.olcumNo) || '-'}</td>
      <td>${_hjKacir(gunAyYil(o.tarih) || '-')}</td>
      <td>${_hjKacir(o.yer) || '-'}${o.personel ? `<div style="font-size:12px;">👤 ${_hjKacir(o.personel)}${o.gorev ? ' · ' + _hjKacir(o.gorev) : ''}</div>` : ''}${o.kosullar ? `<div style="font-size:11px; color:var(--metin-soluk);">${_hjKacir(o.kosullar)}</div>` : ''}</td>
      <td style="white-space:nowrap;">${o.deger === '' ? '<span style="color:var(--metin-soluk);">Tespit edilmedi</span>' : `<b>${_hjSayiGoster(o.deger)}</b>`} ${_hjKacir(o.birim)}</td>
      <td style="white-space:nowrap;">${sinir}${o.referans ? `<div style="font-size:11px; color:var(--metin-soluk);">Ref. ${_hjKacir(o.referans)}</div>` : ''}</td>
      <td>${_hjUygunlukRozet(o.uygunluk)}${o.aciklama ? `<div style="font-size:11px; color:var(--metin-soluk); max-width:220px;">${_hjKacir(o.aciklama)}</div>` : ''}</td>
      <td style="white-space:nowrap;"><button type="button" class="tablo-buton hj-duzenle" data-id="${o.id}">Düzenle</button> <button type="button" class="tablo-buton sil hj-sil" data-id="${o.id}">Sil</button></td>
    </tr>`;
  }).join('');
  _hjHizliFiltreCiz();
  const fp = _hjEl('hjParametreFiltre').value, fu = _hjEl('hjUygunlukFiltre').value;
  _hjEl('hjSayac').textContent = `${l.length} ölçüm listeleniyor${fp ? ' · ' + hijyenParametreBilgisi(fp).ad : ''}${fu ? ' · ' + fu : ''}${fp || fu ? ' (Excel/Yazdır bu listeyi alır)' : ''}`;
  const bos = _hjEl('hjBosDurum');
  bos.classList.toggle('gorunur', !l.length);
  bos.textContent = hijyenOlcumleriTumunuGetir().length ? 'Filtreye uyan ölçüm yok.' : 'Henüz ölçüm sonucu yok.';
  document.querySelectorAll('.hj-duzenle').forEach(b => b.onclick = () => hijyenOlcumModalAc(b.dataset.id));
  document.querySelectorAll('.hj-sil').forEach(b => b.onclick = () => { if (confirm('Ölçüm silinsin mi?')) { hijyenOlcumSil(b.dataset.id); hijyenCiz(); } });
}

// ---------------- Modal altyapısı ----------------
function _hjModalAc(html, gen) {
  const k = _hjEl('hjModalKutu');
  k.style.maxWidth = (gen || 600) + 'px';
  k.innerHTML = html + '<button type="button" class="tablo-buton" id="hjModalX" style="position:absolute; top:20px; right:24px;">✕</button>';
  _hjEl('hjModalX').onclick = _hjModalKapat;
  _hjEl('hjModalKatman').classList.add('acik');
}
function _hjModalKapat() { _hjEl('hjModalKatman').classList.remove('acik'); _hjEl('hjModalKutu').innerHTML = ''; }
const _hjHata = id => `<div class="alan-hatasi" id="${id}" style="color:var(--hata); font-size:12px; margin-top:-12px; margin-bottom:10px;"></div>`;
function _hjHatalariGoster(onek, hatalar) {
  document.querySelectorAll(`[id^="${onek}"][id$="Hata"]`).forEach(el => { el.textContent = ''; });
  Object.keys(hatalar).forEach(k => { const el = _hjEl(onek + k + 'Hata'); if (el) el.textContent = hatalar[k]; });
  if (hatalar.genel) alert(hatalar.genel);
}

// ---------------- Rapor modalı ----------------
function hijyenRaporModalAc(id) {
  const r = id ? hijyenRaporGetir(id) : hijyenRaporOlustur({ periyotAy: HIJYEN_VARSAYILAN_PERIYOT_AY });
  _hjModalAc(`
    <h3>${id ? 'Ölçüm Raporunu Düzenle' : 'Yeni İş Hijyeni Ölçüm Raporu'}</h3>
    <div class="form-satir-ikili">
      <div><label>Laboratuvar</label><input type="text" id="hjrlaboratuvar" value="${_hjKacir(r.laboratuvar)}" placeholder="ör. EKOÇED Çevre Laboratuvarı">${_hjHata('hjrlaboratuvarHata')}</div>
      <div><label>Rapor No</label><input type="text" id="hjrraporNo" value="${_hjKacir(r.raporNo)}"></div>
    </div>
    <div class="form-satir-ikili">
      <div><label>ÇSGB Yeterlik Belge No</label><input type="text" id="hjryeterlikBelgeNo" value="${_hjKacir(r.yeterlikBelgeNo)}"></div>
      <div><label>Rapor Tarihi</label><input type="date" id="hjrraporTarihi" value="${_hjKacir(r.raporTarihi)}"></div>
    </div>
    <div class="form-satir-ikili">
      <div><label>Ölçüm Başlangıç</label><input type="date" id="hjrolcumBaslangic" value="${_hjKacir(r.olcumBaslangic)}">${_hjHata('hjrolcumBaslangicHata')}</div>
      <div><label>Ölçüm Bitiş</label><input type="date" id="hjrolcumBitis" value="${_hjKacir(r.olcumBitis)}">${_hjHata('hjrolcumBitisHata')}</div>
    </div>
    <div class="form-satir-ikili">
      <div><label>Tekrar Periyodu (ay)</label><input type="number" id="hjrperiyotAy" min="1" max="120" value="${r.periyotAy}"></div>
      <div><label>Sonraki Ölçüm Tarihi <span style="font-weight:400; color:var(--metin-soluk);">(boşsa otomatik)</span></label><input type="date" id="hjrsonrakiOlcumTarihi" value="${_hjKacir(r.sonrakiOlcumTarihi)}"></div>
    </div>
    <label>Ölçülen Parametreler</label>
    <div style="display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:4px 10px; margin-bottom:12px;">${HIJYEN_PARAMETRELERI.map(p => `<label style="display:flex; gap:6px; align-items:center; font-weight:500; font-size:12.5px; margin:0;"><input type="checkbox" class="hjr-param" value="${p.anahtar}" ${r.parametreler.includes(p.anahtar) ? 'checked' : ''} style="width:auto; margin:0;"> ${_hjKacir(p.ad)}</label>`).join('')}</div>
    <label>Notlar</label><textarea id="hjrnotlar">${_hjKacir(r.notlar)}</textarea>
    ${id ? `<label>Rapor Dosyası (PDF)</label>${r.ekDosya ? `<div style="font-size:13px; margin-bottom:6px;">📎 <a href="${_hjKacir(r.ekDosya.url)}" target="_blank" rel="noopener">${_hjKacir(r.ekDosya.ad)}</a></div>` : ''}<input type="file" id="hjrDosya" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx"><div id="hjrDosyaDurum" style="font-size:12px; margin-top:4px;"></div>` : '<p style="font-size:12px; color:var(--metin-soluk);">Rapor PDF\'ini kaydettikten sonra "Düzenle" ile yükleyebilirsiniz.</p>'}
    <div class="modal-eylemler"><button type="button" class="ikincil" id="hjrIptal">İptal</button><button type="button" class="birincil" id="hjrKaydet">Kaydet</button></div>`, 640);
  _hjEl('hjrIptal').onclick = _hjModalKapat;
  // Tarih/periyot değişince otomatik sonraki tarih yeniden hesaplansın.
  ['hjrolcumBaslangic', 'hjrolcumBitis', 'hjrperiyotAy'].forEach(x => _hjEl(x).addEventListener('change', () => {
    const taban = _hjEl('hjrolcumBitis').value || _hjEl('hjrolcumBaslangic').value;
    if (taban) _hjEl('hjrsonrakiOlcumTarihi').value = periyodikTarihAyEkle(taban, Number(_hjEl('hjrperiyotAy').value) || HIJYEN_VARSAYILAN_PERIYOT_AY);
  }));
  if (_hjEl('hjrDosya')) _hjEl('hjrDosya').onchange = async e => {
    const d = e.target.files[0]; if (!d) return;
    _hjEl('hjrDosyaDurum').textContent = 'Yükleniyor…';
    const s = await hijyenEkDosyaYukle(id, d);
    _hjEl('hjrDosyaDurum').textContent = s.basarili ? '✓ Yüklendi' : s.hata;
    if (s.basarili) hijyenCiz();
  };
  _hjEl('hjrKaydet').onclick = () => {
    const v = {};
    ['laboratuvar', 'raporNo', 'yeterlikBelgeNo', 'raporTarihi', 'olcumBaslangic', 'olcumBitis', 'periyotAy', 'sonrakiOlcumTarihi', 'notlar'].forEach(k => { v[k] = _hjEl('hjr' + k).value.trim(); });
    v.parametreler = Array.from(document.querySelectorAll('.hjr-param:checked')).map(c => c.value);
    const s = id ? hijyenRaporGuncelle(id, v) : hijyenRaporEkle(v);
    if (!s.basarili) { _hjHatalariGoster('hjr', s.hatalar); return; }
    _hjModalKapat();
    if (!id) _hjSeciliRaporId = s.rapor.id;
    hijyenCiz();
  };
}

// ---------------- Ölçüm modalı ----------------
function hijyenOlcumModalAc(id, raporId) {
  const raporlar = hijyenRaporlariGetir();
  if (!raporlar.length) { alert('Önce ölçüm raporunu ekleyin (+ Yeni Ölçüm Raporu).'); return; }
  const varsayilanRapor = raporId || _hjSeciliRaporId || raporlar[0].id;
  const sonParametre = _hjEl('hjParametreFiltre').value || (hijyenRaporGetir(varsayilanRapor) || {}).parametreler?.[0] || 'toz-maruziyet';
  const o = id ? hijyenOlcumGetir(id) : hijyenOlcumOlustur({ raporId: varsayilanRapor, parametre: sonParametre });
  _hjModalAc(`
    <h3>${id ? 'Ölçümü Düzenle' : 'Yeni Ölçüm Sonucu'}</h3>
    <div class="form-satir-ikili">
      <div><label>Rapor</label><select id="hjoraporId">${raporlar.map(r => `<option value="${r.id}" ${r.id === o.raporId ? 'selected' : ''}>${_hjKacir(gunAyYil(r.olcumBaslangic))} — ${_hjKacir(r.laboratuvar)}</option>`).join('')}</select>${_hjHata('hjoraporIdHata')}</div>
      <div><label>Parametre</label><select id="hjoparametre">${HIJYEN_PARAMETRELERI.map(p => `<option value="${p.anahtar}" ${p.anahtar === o.parametre ? 'selected' : ''}>${_hjKacir(p.ad)}</option>`).join('')}</select></div>
    </div>
    <div class="form-satir-ikili">
      <div><label>Ölçüm No</label><input type="text" id="hjoolcumNo" value="${_hjKacir(o.olcumNo)}"></div>
      <div><label>Ölçüm Tarihi</label><input type="date" id="hjotarih" value="${_hjKacir(o.tarih)}"></div>
    </div>
    <label>Ölçüm Yeri / Bölüm</label><input type="text" id="hjoyer" value="${_hjKacir(o.yer)}" placeholder="ör. DAP Tambur">${_hjHata('hjoyerHata')}
    <div class="form-satir-ikili">
      <div><label>Personel <span style="font-weight:400; color:var(--metin-soluk);">(kişisel ölçümde)</span></label><input type="text" id="hjopersonel" value="${_hjKacir(o.personel)}"></div>
      <div><label>Görevi</label><input type="text" id="hjogorev" value="${_hjKacir(o.gorev)}"></div>
    </div>
    <div class="form-satir-ikili">
      <div><label>Ölçülen Değer</label><input type="text" inputmode="decimal" id="hjodeger" value="${_hjKacir(o.deger)}">${_hjHata('hjodegerHata')}</div>
      <div><label>Birim</label><input type="text" id="hjobirim" value="${_hjKacir(o.birim)}"></div>
    </div>
    <div class="form-satir-ikili">
      <div><label id="hjoSinirEtiket">Sınır Değer</label><input type="text" inputmode="decimal" id="hjosinir" value="${_hjKacir(o.sinir)}">${_hjHata('hjosinirHata')}</div>
      <div><label>Eylem Değeri <span style="font-weight:400; color:var(--metin-soluk);">(varsa)</span></label><input type="text" inputmode="decimal" id="hjoeylem" value="${_hjKacir(o.eylem)}"></div>
    </div>
    <div style="font-size:11.5px; color:var(--metin-soluk); margin:-6px 0 10px;" id="hjoMevzuat"></div>
    <div class="form-satir-ikili">
      <div><label>Referans <span style="font-weight:400; color:var(--metin-soluk);">(ör. TS EN 12464-1 madde)</span></label><input type="text" id="hjoreferans" value="${_hjKacir(o.referans)}"></div>
      <div><label>Ortam Koşulları</label><input type="text" id="hjokosullar" value="${_hjKacir(o.kosullar)}" placeholder="ör. 20,4 °C · %61 nem"></div>
    </div>
    <div class="form-satir-ikili">
      <div><label>Uygunluk</label><select id="hjouygunlukElle"><option value="">Otomatik (değer / sınıra göre)</option>${HIJYEN_UYGUNLUKLAR.map(u => `<option ${u === o.uygunlukElle ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
      <div><label>Hesaplanan</label><div id="hjoHesap" style="padding-top:8px;"></div></div>
    </div>
    <label>Açıklama / Öneri</label><textarea id="hjoaciklama">${_hjKacir(o.aciklama)}</textarea>
    <div class="modal-eylemler">
      <button type="button" class="ikincil" id="hjoIptal">İptal</button>
      ${id ? '' : '<button type="button" class="ikincil" id="hjoKaydetYeni">Kaydet ve Yeni</button>'}
      <button type="button" class="birincil" id="hjoKaydet">Kaydet</button>
    </div>`, 640);
  const alanlar = ['raporId', 'parametre', 'olcumNo', 'tarih', 'yer', 'personel', 'gorev', 'deger', 'birim', 'sinir', 'eylem', 'referans', 'kosullar', 'uygunlukElle', 'aciklama'];
  const topla = () => { const v = {}; alanlar.forEach(k => { v[k] = _hjEl('hjo' + k).value.trim(); }); return v; };
  const hesapGoster = () => {
    const v = topla(); const p = hijyenParametreBilgisi(v.parametre);
    _hjEl('hjoHesap').innerHTML = _hjUygunlukRozet(hijyenUygunlukHesapla(Object.assign(v, { yon: p.yon })));
    _hjEl('hjoSinirEtiket').textContent = p.yon === 'min' ? 'Sınır Değer (en az)' : 'Sınır Değer (en fazla)';
    _hjEl('hjoMevzuat').textContent = p.mevzuat ? 'Dayanak: ' + p.mevzuat : '';
  };
  _hjEl('hjoparametre').addEventListener('change', () => {
    const p = hijyenParametreBilgisi(_hjEl('hjoparametre').value);
    _hjEl('hjobirim').value = p.birim; _hjEl('hjosinir').value = hijyenVarsayilanStr(p.sinir); _hjEl('hjoeylem').value = hijyenVarsayilanStr(p.eylem);
    hesapGoster();
  });
  ['hjodeger', 'hjosinir', 'hjoeylem'].forEach(x => _hjEl(x).addEventListener('input', hesapGoster));
  hesapGoster();
  _hjEl('hjoIptal').onclick = _hjModalKapat;
  const kaydet = yeniAc => {
    const v = topla();
    const s = id ? hijyenOlcumGuncelle(id, v) : hijyenOlcumEkle(v);
    if (!s.basarili) { _hjHatalariGoster('hjo', s.hatalar); return; }
    hijyenCiz();
    if (yeniAc) {
      // Aynı rapor/parametre/tarih/sınır ile bir sonraki ölçüm; no bir artar.
      const no = parseInt(v.olcumNo, 10);
      hijyenOlcumModalAc(null, v.raporId);
      _hjEl('hjoparametre').value = v.parametre;
      ['tarih', 'birim', 'sinir', 'eylem', 'kosullar'].forEach(k => { _hjEl('hjo' + k).value = v[k]; });
      _hjEl('hjoolcumNo').value = isNaN(no) ? '' : String(no + 1);
      hesapGoster();
      _hjEl('hjoyer').focus();
    } else _hjModalKapat();
  };
  _hjEl('hjoKaydet').onclick = () => kaydet(false);
  if (_hjEl('hjoKaydetYeni')) _hjEl('hjoKaydetYeni').onclick = () => kaydet(true);
}

// ---------------- Excel / yazdır ----------------
function _hjIceAktar(dosya) {
  const raporlar = hijyenRaporlariGetir();
  const hedef = _hjSeciliRaporId || (raporlar.length === 1 ? raporlar[0].id : '');
  const devam = raporId => excelIceAktar(dosya, HIJYEN_EXCEL_KOLONLARI, (satirlar, hata) => {
    if (hata) { alert(hata); return; }
    const veriler = satirlar.filter(s => Object.values(s).some(x => String(x).trim())).map(s => {
      const parametre = hijyenParametreCoz(s.parametre) || _hjEl('hjParametreFiltre').value || 'diger';
      const p = hijyenParametreBilgisi(parametre);
      const uyg = HIJYEN_UYGUNLUKLAR.find(u => u.toLocaleLowerCase('tr-TR') === String(s.uygunluk || '').trim().toLocaleLowerCase('tr-TR')) || '';
      return {
        raporId, parametre, olcumNo: s.olcumNo, tarih: excelTarihiNormallestir(s.tarih), yer: s.yer, personel: s.personel, gorev: s.gorev,
        deger: s.deger, birim: s.birim || p.birim, sinir: s.sinir !== '' ? s.sinir : hijyenVarsayilanStr(p.sinir), eylem: s.eylem !== '' ? s.eylem : hijyenVarsayilanStr(p.eylem),
        referans: s.referans, kosullar: s.kosullar, uygunlukElle: uyg, aciklama: s.aciklama
      };
    });
    const sonuc = hijyenOlcumTopluEkle(veriler);
    alert(excelIceAktarOzetMesaji(sonuc));
    _hjSeciliRaporId = raporId;
    hijyenCiz();
  });
  if (hedef) { devam(hedef); return; }
  _hjModalAc(`<h3>Ölçümler hangi rapora aktarılsın?</h3>
    <select id="hjAktarRapor">${raporlar.map(r => `<option value="${r.id}">${_hjKacir(gunAyYil(r.olcumBaslangic))} — ${_hjKacir(r.laboratuvar)}</option>`).join('')}</select>
    <div class="modal-eylemler"><button type="button" class="ikincil" id="hjAktarIptal">İptal</button><button type="button" class="birincil" id="hjAktarTamam">Aktar</button></div>`, 460);
  _hjEl('hjAktarIptal').onclick = _hjModalKapat;
  _hjEl('hjAktarTamam').onclick = () => { const id = _hjEl('hjAktarRapor').value; _hjModalKapat(); devam(id); };
}

function _hjDisaSatirlari() {
  const raporlar = new Map(hijyenRaporlariTumunuGetir().map(r => [r.id, r]));
  return hijyenOlcumleriGetir(_hjFiltre()).map(o => {
    const r = raporlar.get(o.raporId) || {};
    return Object.assign({}, o, { parametre: hijyenParametreBilgisi(o.parametre).ad, tarih: gunAyYil(o.tarih), rapor: `${r.laboratuvar || ''} ${r.raporNo || ''}`.trim() });
  });
}

function _hjDisaAktar() {
  const kolonlar = [{ anahtar: 'rapor', baslik: 'Rapor' }].concat(HIJYEN_EXCEL_KOLONLARI);
  const firma = aktifFirmaGetir();
  excelDisaAktar(_hjDisaSatirlari(), kolonlar, `Is Hijyeni Olcumleri ${firma ? firma.ad : ''}.xlsx`.replace(/[\\/:*?"<>|]+/g, '-'));
}

function _hjYazdir() {
  const firma = aktifFirmaGetir();
  const r = _hjSeciliRaporId ? hijyenRaporGetir(_hjSeciliRaporId) : null;
  const kolonlar = [
    { anahtar: 'parametre', baslik: 'Parametre' }, { anahtar: 'olcumNo', baslik: 'No' }, { anahtar: 'tarih', baslik: 'Tarih' },
    { anahtar: 'yer', baslik: 'Ölçüm Yeri' }, { anahtar: 'personel', baslik: 'Personel' }, { anahtar: 'degerBirim', baslik: 'Ölçülen' },
    { anahtar: 'sinirGoster', baslik: 'Sınır' }, { anahtar: 'uygunluk', baslik: 'Uygunluk' }, { anahtar: 'aciklama', baslik: 'Açıklama' }
  ];
  const satirlar = _hjDisaSatirlari().map(o => Object.assign(o, { degerBirim: `${o.deger} ${o.birim}`, sinirGoster: o.sinir || '-' }));
  raporListesiYazdir('İş Hijyeni Ölçüm Sonuçları', `${_hjKacir(firma ? firma.ad : '')}${r ? ' — ' + _hjKacir(r.laboratuvar) + ' ' + _hjKacir(gunAyYil(r.olcumBaslangic)) + (r.raporNo ? ' · Rapor No ' + _hjKacir(r.raporNo) : '') : ''}`, kolonlar, satirlar);
}
