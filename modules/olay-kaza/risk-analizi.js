// Olay / Kaza — "⚠️ Olaylardan Risk Analizi".
// Kullanıcı isteği (2026-12-02): "2026 yılı iş kazaları ve ramak kalalar için risk
// değerlendirmesine aktarabileceğim risk analizi hazırla" + "tehlike bildirimleri
// için de". Seçili yılın iş kazası / ramak kala / tehlike bildirimi kayıtlarından
// Fine-Kinney risk satırı önerisi üretilir; kullanıcı düzeltir, seçtiklerini tek
// yazımla Risk Değerlendirmesi'ne (tenantAnahtar('risk_kayitlari')) aktarır.
// Kayıt şekli ve risk no kuralı core/risk-aktar.js ile aynıdır (kaynak bağlantısı
// sayesinde listede "⚠ Riskte: <no>" görünür).
//
// Puan önerisi (Fine-Kinney) — başlangıç değeridir, kullanıcı değiştirir:
//  - Olasılık: iş kazası 6 (Muhtemel: olay gerçekleşti), ramak kala / tehlike bildirimi 3 (Mümkün).
//    Kayıtta olay analizinin O/F/Ş değeri girilmişse o kullanılır.
//  - Frekans: 3 (Sıklıkla — günde bir); işin sıklığına göre düzeltilmelidir.
//  - Şiddet: ölüm 40; kayıp gün ≥ 60 ya da kalıcı hasar 15; kayıp günlü / kırık 7;
//    tıbbi tedavi 3; ilk yardım 1. Ramak kala / tehlike bildiriminde potansiyel
//    sonuç metnine göre (yoksa 7).
//  - Önlem sonrası: planlanan önlem varsa O 1 (Zayıf ihtimal), F ve Ş aynı.

const _ORA_KAZA_TIPLERI = ['İlk Yardım', 'Tıbbi Tedavi', 'Kayıp Gün (LTI)', 'Kısıtlı İş / Transfer (DART)', 'Ölüm'];
const _ORA_GRUPLAR = [
  { id: 'kaza', ad: 'İş kazaları', tipler: _ORA_KAZA_TIPLERI },
  { id: 'ramak', ad: 'Ramak kala', tipler: ['Ramak Kala'] },
  { id: 'tehlike', ad: 'Tehlike bildirimleri', tipler: ['Tehlike Bildirimi'] }
];
let _oraOneriler = [];

function _oraK(v) { return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }
function _oraTemiz(s) { return String((typeof olayAciklamaOnEkiTemizle === 'function' ? olayAciklamaOnEkiTemizle(s) : s) || '').replace(/\s+/g, ' ').trim(); }
function _oraKisalt(s, n) { s = _oraTemiz(s); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; }

function _oraSiddetOner(k, kazaMi) {
  const metin = `${k.yaralanmaTuru || ''} ${k.potansiyelSonuc || ''} ${k.aciklama || ''}`.toLocaleLowerCase('tr');
  if (k.olayTipi === 'Ölüm' || /ölüm|hayat(ını)? kayb/.test(metin)) return 40;
  if (/ampüt|uzuv kayb|kopma|kalıcı|sakat|körlük|görme kayb/.test(metin)) return 15;
  if (kazaMi) {
    const gun = Number(k.kayipGun) || 0;
    if (gun >= 60) return 15;
    if (gun > 0 || k.olayTipi === 'Kayıp Gün (LTI)' || /kırık|çatlak|yanık|ezilme/.test(metin)) return 7;
    if (k.olayTipi === 'Tıbbi Tedavi' || k.olayTipi === 'Kısıtlı İş / Transfer (DART)') return 3;
    return 1;
  }
  if (/kırık|yanık|ezil|düş|sıkış|elektrik|zehirlen|patlama|yangın/.test(metin)) return 7;
  if (/kesik|sıyrık|burkul|hafif/.test(metin)) return 3;
  return 7;
}

function _oraOnerileriUret(yil, gruplar) {
  const tipler = new Set(_ORA_GRUPLAR.filter(g => gruplar.includes(g.id)).flatMap(g => g.tipler));
  const konular = typeof _raBolumleri === 'function' ? _raBolumleri() : [];
  const konuBul = ad => {
    const a = String(ad || '').trim();
    if (!a) return '';
    const anahtar = typeof kazaBolumAnahtari === 'function' ? kazaBolumAnahtari(a) : a.toLocaleLowerCase('tr');
    return konular.find(k => (typeof kazaBolumAnahtari === 'function' ? kazaBolumAnahtari(k) : k.toLocaleLowerCase('tr')) === anahtar) || a;
  };
  return olayKayitlariTumunuGetir()
    .filter(k => String(k.kazaTarihi || '').slice(0, 4) === String(yil) && tipler.has(k.olayTipi))
    .sort((a, b) => String(a.kazaTarihi).localeCompare(String(b.kazaTarihi)))
    .map(k => {
      const kazaMi = _ORA_KAZA_TIPLERI.includes(k.olayTipi);
      const aksiyonlar = (k.aksiyonlar || []).filter(a => a && (a.duzelticiFaaliyet || a.baslik));
      const planlanan = aksiyonlar.map(a => a.duzelticiFaaliyet || a.baslik).join('\n');
      const O = Number(k.fkO) || (kazaMi ? 6 : 3);
      const F = Number(k.fkF) || 3;
      const S = Number(k.fkS) || _oraSiddetOner(k, kazaMi);
      const sonuc = kazaMi
        ? [k.yaralanmaTuru, k.yaralananUzuv ? `(${k.yaralananUzuv})` : '', Number(k.kayipGun) > 0 ? `— ${k.kayipGun} gün iş günü kaybı` : ''].filter(Boolean).join(' ')
        : (k.potansiyelSonuc || '');
      const tur = kazaMi ? 'İş kazası' : k.olayTipi;
      const bolum = k.kazaBolumu || k.bolum || '';
      return {
        kayit: k, sec: !riskeAktarilanRiskNo('olay-kaza', k.id),
        oncekiRiskNo: riskeAktarilanRiskNo('olay-kaza', k.id),
        tur, konu: konuBul(bolum), altBolum: bolum,
        yer: k.kazaYeri || bolum || '-',
        faaliyet: _oraTemiz(k.isTanimi) || (kazaMi ? 'Kaza sırasında yapılan iş' : 'Olayın yaşandığı faaliyet'),
        tehlike: _oraKisalt([k.analizNeden ? 'Kök neden: ' + k.analizNeden : '', k.aciklama || k.analizNe || ''].filter(Boolean).join(' — ') || k.olayTipi, 600),
        risk: sonuc ? `${tur}: ${_oraTemiz(sonuc)}` : (kazaMi ? `${tur} — yaralanma` : `${tur} — yaralanma / iş kazası olasılığı`),
        onlem: '',
        planlanan, sorumlu: (aksiyonlar.find(a => a.sorumlu) || {}).sorumlu || '', termin: (aksiyonlar.find(a => /^\d{4}-\d{2}-\d{2}$/.test(a.termin || '')) || {}).termin || '',
        O, F, S,
        foto: ((k.olayYeriFotograflari || []).find(f => f && f.url) || {}).url || ''
      };
    });
}

function _oraPuan(o, f, s) {
  const rp = Math.round(Number(o) * Number(f) * Number(s) * 10) / 10;
  const d = (typeof _RA_DUZEYLER !== 'undefined' ? _RA_DUZEYLER : [[400, 'Tolerans Gösterilemez'], [200, 'Esaslı Risk'], [70, 'Önemli Risk'], [20, 'Olası Risk'], [-Infinity, 'Önemsiz Risk']]).find(([min]) => rp > min)[1];
  return { rp, duzey: d };
}

function _oraPencereKur() {
  if (document.getElementById('oraKatman')) return;
  const k = document.createElement('div');
  k.className = 'modal-katman'; k.id = 'oraKatman';
  const buYil = new Date().getFullYear();
  const yillar = []; for (let y = buYil; y >= buYil - 5; y--) yillar.push(y);
  k.innerHTML = `
    <div class="modal-kutu" style="max-width:1200px; position:relative;">
      <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
        <h3 style="margin:0; flex:1;">⚠️ Olaylardan Risk Analizi</h3>
        <label style="font-size:13px; font-weight:600; margin:0;">Olay yılı <select id="oraYil" style="width:auto; display:inline-block; margin:0 0 0 6px;">${yillar.map(y => `<option>${y}</option>`).join('')}</select></label>
        <button type="button" class="tablo-buton" id="oraKapatX">✕</button>
      </div>
      <div style="display:flex; gap:14px; flex-wrap:wrap; align-items:center; margin:8px 0;">
        ${_ORA_GRUPLAR.map(g => `<label style="display:flex; gap:6px; align-items:center; font-weight:400; margin:0;"><input type="checkbox" data-ora-grup="${g.id}" checked style="width:auto; margin:0;"> ${g.ad}</label>`).join('')}
        <span style="flex:1;"></span>
        <label style="font-size:12.5px; margin:0;">Tümünün Tesis/Konusu <input type="text" id="oraTopluKonu" list="oraKonuListesi" placeholder="boş: her olayın bölümü" style="width:220px; display:inline-block; margin:0 0 0 6px;"></label>
        <button type="button" class="tablo-buton" id="oraTopluKonuUygula">Uygula</button>
      </div>
      <datalist id="oraKonuListesi"></datalist>
      <p id="oraBilgi" style="font-size:12.5px; color:var(--metin-soluk); margin:0 0 8px;"></p>
      <div id="oraListe" style="max-height:60vh; overflow:auto;"></div>
      <div id="oraHata" style="color:var(--hata, #b91c1c); font-size:13px; min-height:18px;"></div>
      <div class="modal-eylemler">
        <span id="oraSecimSayisi" style="font-size:13px; margin-right:auto;"></span>
        <button type="button" class="ikincil" id="oraIptal">Kapat</button>
        <button type="button" class="birincil" id="oraAktar" style="width:auto;">Seçilenleri Risk Değerlendirmesine Aktar</button>
      </div>
    </div>`;
  document.body.appendChild(k);
  const yenile = () => { _oraHazirla(); };
  document.getElementById('oraYil').addEventListener('change', yenile);
  k.querySelectorAll('[data-ora-grup]').forEach(c => c.addEventListener('change', yenile));
  document.getElementById('oraKapatX').addEventListener('click', () => k.classList.remove('acik'));
  document.getElementById('oraIptal').addEventListener('click', () => k.classList.remove('acik'));
  document.getElementById('oraAktar').addEventListener('click', _oraAktar);
  document.getElementById('oraTopluKonuUygula').addEventListener('click', () => {
    const v = document.getElementById('oraTopluKonu').value.trim();
    if (!v) return;
    document.querySelectorAll('#oraListe [data-ora-alan="konu"]').forEach(i => { i.value = v; });
  });
  document.getElementById('oraListe').addEventListener('change', e => {
    const kart = e.target.closest('[data-ora]');
    if (!kart) return;
    if (e.target.matches('[data-ora-puan]')) {
      const p = _oraPuan(kart.querySelector('[data-ora-alan="O"]').value, kart.querySelector('[data-ora-alan="F"]').value, kart.querySelector('[data-ora-alan="S"]').value);
      kart.querySelector('[data-ora-rp]').textContent = `RP ${p.rp} — ${p.duzey}`;
    }
    _oraSecimSayisiniYaz();
  });
}

function olaylardanRiskAnaliziAc() {
  _oraPencereKur();
  document.getElementById('oraYil').value = String(new Date().getFullYear());
  _oraHazirla();
  document.getElementById('oraKatman').classList.add('acik');
}

function _oraSecimSayisiniYaz() {
  const n = document.querySelectorAll('#oraListe [data-ora-sec]:checked').length;
  document.getElementById('oraSecimSayisi').textContent = `${n} risk seçili`;
  document.getElementById('oraAktar').disabled = !n;
}

function _oraHazirla() {
  const yil = document.getElementById('oraYil').value;
  const gruplar = Array.from(document.querySelectorAll('[data-ora-grup]:checked')).map(c => c.getAttribute('data-ora-grup'));
  _oraOneriler = _oraOnerileriUret(yil, gruplar);
  const hedefYil = typeof _raHedefYil === 'function' ? _raHedefYil() : '';
  document.getElementById('oraKonuListesi').innerHTML = (typeof _raBolumleri === 'function' ? _raBolumleri() : []).map(b => `<option value="${_oraK(b)}">`).join('');
  const sayilar = _ORA_GRUPLAR.map(g => `${g.ad}: ${_oraOneriler.filter(o => g.tipler.includes(o.kayit.olayTipi)).length}`).join(' · ');
  document.getElementById('oraBilgi').innerHTML = `${_oraK(yil)} yılı olaylarından ${_oraOneriler.length} risk önerisi (${_oraK(sayilar)}). Seçilenler Risk Değerlendirmesi'nin <b>${_oraK(hedefYil)}</b> yılına aktarılır. O/F/Ş değerleri öneridir — özellikle Frekans'ı işin sıklığına göre düzeltin. Daha önce aktarılanlar işaretsiz gelir.`;
  const secenek = (liste, deger) => liste.map(([d, e]) => `<option value="${d}" ${Number(d) === Number(deger) ? 'selected' : ''}>${d} - ${_oraK(e)}</option>`).join('');
  const OL = typeof _RA_OLASILIK !== 'undefined' ? _RA_OLASILIK : [], FR = typeof _RA_FREKANS !== 'undefined' ? _RA_FREKANS : [], SI = typeof _RA_SIDDET !== 'undefined' ? _RA_SIDDET : [];
  const alan = (ad, etiket, deger, satir) => `<label style="margin:0; font-size:11.5px; color:var(--metin-soluk);">${etiket}${satir ? `<textarea data-ora-alan="${ad}" rows="${satir}" style="margin:2px 0 6px; font-size:12.5px;">${_oraK(deger)}</textarea>` : `<input type="text" data-ora-alan="${ad}" value="${_oraK(deger)}" style="margin:2px 0 6px; font-size:12.5px;">`}</label>`;
  document.getElementById('oraListe').innerHTML = _oraOneriler.length ? _oraOneriler.map((o, i) => {
    const p = _oraPuan(o.O, o.F, o.S);
    const renk = o.tur === 'İş kazası' ? '#b91c1c' : o.kayit.olayTipi === 'Ramak Kala' ? '#b45309' : '#1d4ed8';
    return `<div data-ora="${i}" style="border:1px solid var(--kenarlik); border-left:4px solid ${renk}; border-radius:8px; padding:8px 10px; margin-bottom:8px;">
      <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap; margin-bottom:6px;">
        <input type="checkbox" data-ora-sec ${o.sec ? 'checked' : ''} style="width:auto; margin:0;">
        <b>${_oraK(o.kayit.kayitNo || '')}</b>
        <span class="genel-rozet" style="background:#f1f5f9; color:${renk};">${_oraK(o.kayit.olayTipi)}</span>
        <span style="font-size:12.5px;">${_oraK(typeof gunAyYil === 'function' ? gunAyYil(o.kayit.kazaTarihi) : o.kayit.kazaTarihi)} · ${_oraK(o.altBolum || '-')}${o.kayit.adSoyad ? ' · ' + _oraK(o.kayit.adSoyad) : ''}</span>
        ${o.oncekiRiskNo ? `<span class="genel-rozet rozet-yaklasiyor">Daha önce aktarıldı: ${_oraK(o.oncekiRiskNo)}</span>` : ''}
        <span data-ora-rp style="margin-left:auto; font-weight:600; font-size:12.5px;">RP ${p.rp} — ${_oraK(p.duzey)}</span>
      </div>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(230px, 1fr)); gap:0 10px;">
        ${alan('konu', 'Tesis/Konu', o.konu)}${alan('altBolum', 'Bölüm', o.altBolum)}${alan('yer', 'Yer / Ekipman', o.yer)}${alan('faaliyet', 'Faaliyet', o.faaliyet)}
      </div>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:0 10px;">
        ${alan('tehlike', 'Tehlike', o.tehlike, 2)}${alan('risk', 'Risk', o.risk, 2)}${alan('onlem', 'Mevcut önlemler', o.onlem, 2)}${alan('planlanan', 'Planlanan / yapılacak önlem', o.planlanan, 2)}
      </div>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:0 10px;">
        <label style="margin:0; font-size:11.5px; color:var(--metin-soluk);">Olasılık (O)<select data-ora-alan="O" data-ora-puan style="margin:2px 0 6px; font-size:12.5px;">${secenek(OL, o.O)}</select></label>
        <label style="margin:0; font-size:11.5px; color:var(--metin-soluk);">Frekans (F)<select data-ora-alan="F" data-ora-puan style="margin:2px 0 6px; font-size:12.5px;">${secenek(FR, o.F)}</select></label>
        <label style="margin:0; font-size:11.5px; color:var(--metin-soluk);">Şiddet (Ş)<select data-ora-alan="S" data-ora-puan style="margin:2px 0 6px; font-size:12.5px;">${secenek(SI, o.S)}</select></label>
        ${alan('sorumlu', 'Sorumlu', o.sorumlu)}
      </div>
    </div>`;
  }).join('') : `<div class="bos-durum gorunur">${_oraK(yil)} yılında seçili türde olay kaydı yok.</div>`;
  _oraSecimSayisiniYaz();
}

async function _oraAktar() {
  const hata = document.getElementById('oraHata');
  hata.textContent = '';
  const kartlar = Array.from(document.querySelectorAll('#oraListe [data-ora]')).filter(k => k.querySelector('[data-ora-sec]').checked);
  if (!kartlar.length) { hata.textContent = 'Aktarılacak risk seçin.'; return; }
  const deger = (kart, ad) => (kart.querySelector(`[data-ora-alan="${ad}"]`) || {}).value || '';
  const eksik = kartlar.filter(k => !deger(k, 'konu').trim() || !deger(k, 'tehlike').trim() || !deger(k, 'risk').trim());
  if (eksik.length) { hata.textContent = `${eksik.length} seçili satırda Tesis/Konu, Tehlike ya da Risk boş.`; eksik[0].scrollIntoView({ block: 'center' }); return; }

  const anahtar = tenantAnahtar('risk_kayitlari');
  const mevcut = oku(anahtar, []) || [];
  const yil = _raHedefYil();
  const yeniler = [];
  kartlar.forEach(kart => {
    const o = _oraOneriler[Number(kart.getAttribute('data-ora'))];
    const k = o.kayit;
    const bolum = deger(kart, 'konu').trim();
    const planlanan = deger(kart, 'planlanan').trim();
    const O = deger(kart, 'O'), F = deger(kart, 'F'), S = deger(kart, 'S');
    yeniler.push({
      id: rastgeleId(), yil,
      riskNo: _raRiskNoUret(bolum, mevcut.concat(yeniler), yil),
      yontem: 'Fine-Kinney',
      bolum, altBolum: deger(kart, 'altBolum').trim(), yer: deger(kart, 'yer').trim() || '-', faaliyet: deger(kart, 'faaliyet').trim() || '-',
      tehlike: deger(kart, 'tehlike').trim(), risk: deger(kart, 'risk').trim(), onlem: deger(kart, 'onlem').trim(),
      O, F, S,
      fotoOncesi: o.foto || '',
      planlanan, On: planlanan ? '1' : '', Fn: planlanan ? F : '', Sn: planlanan ? S : '', fotoSonrasi: '',
      sorumlu: deger(kart, 'sorumlu').trim(), termin: o.termin || '', durum: 'Açık',
      tespit: `${k.olayTipi} (${k.kayitNo || ''} — ${typeof gunAyYil === 'function' ? gunAyYil(k.kazaTarihi) : k.kazaTarihi})`,
      olusturmaTarihi: new Date().toISOString(),
      haritaTesisId: '', haritaX: '', haritaY: '',
      kaynak: { modul: 'olay-kaza', modulAdi: k.olayTipi || 'Olay / Kaza', id: k.id, etiket: k.kayitNo || '' }
    });
  });
  const dugme = document.getElementById('oraAktar');
  dugme.disabled = true;
  try {
    const sonuc = await yazVeSonucuGetir(anahtar, mevcut.concat(yeniler));
    if (!sonuc.basarili) { hata.textContent = 'Kaydedilemedi (bulut yazımı başarısız). Lütfen tekrar deneyin.'; return; }
    document.getElementById('oraKatman').classList.remove('acik');
    const konular = Array.from(new Set(yeniler.map(r => r.bolum)));
    alert(`${yeniler.length} risk Risk Değerlendirmesi'nin ${yil} yılına aktarıldı (${konular.join(', ')}).\nRisk numaraları: ${yeniler.map(r => r.riskNo).join(', ')}`);
    if (typeof kayitlariCiz === 'function') kayitlariCiz((document.getElementById('aramaKutusu') || {}).value || '');
  } finally {
    dugme.disabled = false;
  }
}
