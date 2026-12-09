// Günlük Risk İncelemesi.
// Kullanıcı isteği (2026-11-18): "uygulama her gün 10 riski incelemem için
// bana göstersin, açılan sayfada riskleri düzenleyebileyim kullanıcı dostu
// bir şekilde, incelenenleri takip etsin, onaylı olsun onlar" + "en son yılın
// risklerini".
//
// - Her gün en son değerlendirme yılının henüz onaylanmamış risklerinden 10
//   tanesi (en yüksek düzeyden başlayarak) günün listesine alınır; liste gün
//   içinde sabittir (firma bazında tenantAnahtar('risk_gunluk_inceleme')).
// - Kartlarda risk doğrudan düzenlenir; "Kaydet ve Onayla" ile risk kaydına
//   inceleme: { onayli, tarih, kullanici, kullaniciId } yazılır.
// - İncelenenler listesi ve yıl geneli ilerleme (onaylı / toplam) tutulur.
//
// Kullanıcı isteği (2026-11-21): "günlük inceleme her yıl için ayrı ayrı
// olsun 10 adet sadece 2027 için değil ve tüm riskler bittikten sonra tekrar
// baştan başlasın döngü sürekli olsun".
// - Günün listesi her değerlendirme yılı (dönemler dahil) için ayrı tutulur:
//   { tarih, yillar: { '<yıl>': { idler, atlananlar } } }. Ekranda üstteki yıl
//   çubuğunda seçili yıl gösterilir; sekme sayacı tüm yılların toplamıdır.
// - Tur (döngü): onaylanan riske inceleme.tur yazılır (eski kayıtlarda yok =
//   1. tur). M = o yılda tamamlanan en yüksek tur. Yılın tüm riskleri M'yi
//   tamamladıysa geçerli tur M+1'dir (hepsi yeniden "İncelenecek" olur),
//   tamamlamayan varsa geçerli tur M'dir. Sonradan eklenen risk ya da geri
//   alınan onay turu geriye düşürmez. Ayrı bir sayaç tutulmadığı için cihazlar
//   arasında tutarsızlık oluşmaz. Bugün onaylanan risk, tur o gün dönse bile
//   bugün için onaylı sayılır (günün listesi birden sıfırlanmasın).

const RISK_GUNLUK_HEDEF = 10;

function _inBugun() { return new Date().toISOString().slice(0, 10); }
function _inK(v) { return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }
function _inAnahtar() { return tenantAnahtar('risk_gunluk_inceleme'); }

// Ekranda gösterilen yıl: risk sayfasının üstündeki yıl çubuğunda seçili yıl.
function riskIncelemeYili() { return riskAktifYil(); }

// İncelemeye girecek yıllar: içinde iptal edilmemiş risk bulunan yıllar.
function riskIncelemeYillari() {
  const dolu = new Set(riskTumunuGetir().filter(r => r.durum !== 'İptal').map(riskYili));
  return riskYillariListesi().filter(y => dolu.has(y));
}

function _inTamamlananTur(r) { return r && r.inceleme && r.inceleme.onayli ? (Number(r.inceleme.tur) || 1) : 0; }
function _inBugunOnaylandiMi(r) { return !!(r && r.inceleme && r.inceleme.onayli && r.inceleme.tarih === _inBugun()); }

// Yıl → { enAz, enCok } tamamlanan tur. Risk listesi her satırda
// riskOnayliMi çağırdığı için kısa süre önbelleğe alınır; onay/geri alma/silme
// sonrası hemen sıfırlanır.
let _inTurOnbellek = null;
function _inTurOnbellekSifirla() { _inTurOnbellek = null; }
function riskIncelemeTuru(yil) {
  const simdi = Date.now();
  if (!_inTurOnbellek || simdi - _inTurOnbellek.zaman > 1000) {
    const yillar = {};
    riskTumunuGetir().forEach(r => {
      if (r.durum === 'İptal') return;
      const y = String(riskYili(r));
      const t = _inTamamlananTur(r);
      const o = yillar[y] || (yillar[y] = { enAz: t, enCok: t });
      o.enAz = Math.min(o.enAz, t);
      o.enCok = Math.max(o.enCok, t);
    });
    _inTurOnbellek = { zaman: simdi, yillar };
  }
  const o = _inTurOnbellek.yillar[String(yil)];
  if (!o) return 1;
  return o.enAz >= o.enCok ? o.enCok + 1 : o.enCok;
}

// "Bu turda onaylı" (ya da bugün onaylandı).
function riskOnayliMi(r) {
  if (!r || !r.inceleme || !r.inceleme.onayli) return false;
  return _inTamamlananTur(r) >= riskIncelemeTuru(riskYili(r)) || _inBugunOnaylandiMi(r);
}

function _inAdaylar(yil, haric) {
  const goreli = r => r.RP1 / (r.yontem === '5x5' ? 25 : 1000);
  return riskTumunuGetir()
    .filter(r => riskYili(r) === yil && r.durum !== 'İptal' && !riskOnayliMi(r) && !haric.has(r.id))
    .map(_riskiZenginlestir)
    .sort((a, b) => (riskSeviyesiSirasi(b.duzey1) - riskSeviyesiSirasi(a.duzey1)) || (goreli(b) - goreli(a)) ||
      String(a.riskNo || '').localeCompare(String(b.riskNo || ''), 'tr', { numeric: true }));
}

// Kayıtlı günlük liste; gün değişince boş başlar. Eski biçim ({ yil, idler })
// bugünküyse o yılın listesi olarak korunur.
function _inGunlukKayit() {
  const bugun = _inBugun();
  let k = oku(_inAnahtar(), null);
  if (k && k.tarih === bugun && !k.yillar && k.yil != null) {
    k = { tarih: bugun, yillar: { [String(k.yil)]: { idler: k.idler || [], atlananlar: k.atlananlar || [] } } };
  }
  if (!k || k.tarih !== bugun || !k.yillar) k = { tarih: bugun, yillar: {} };
  return k;
}

// Bir yılın günlük listesi: { yil, tarih, idler, atlananlar }. O gün o yıl
// için ilk istendiğinde kurulur.
function riskGunlukListeGetir(yil) {
  if (yil === undefined) yil = riskIncelemeYili();
  const k = _inGunlukKayit();
  const anahtar = String(yil);
  let l = k.yillar[anahtar];
  let degisti = false;
  if (!l) {
    l = { idler: _inAdaylar(yil, new Set()).slice(0, RISK_GUNLUK_HEDEF).map(r => r.id), atlananlar: [] };
    k.yillar[anahtar] = l;
    degisti = true;
  } else {
    const mevcutIdler = new Set(riskTumunuGetir().map(r => r.id));
    if ((l.idler || []).some(id => !mevcutIdler.has(id))) { l.idler = l.idler.filter(id => mevcutIdler.has(id)); degisti = true; }
  }
  if (degisti) yaz(_inAnahtar(), k);
  return { yil, tarih: k.tarih, idler: (l.idler || []).slice(), atlananlar: (l.atlananlar || []).slice(), silinenler: (l.silinenler || []).slice() };
}

function _inListeKaydet(liste) {
  const k = _inGunlukKayit();
  k.yillar[String(liste.yil)] = { idler: liste.idler, atlananlar: liste.atlananlar || [], silinenler: liste.silinenler || [] };
  yaz(_inAnahtar(), k);
}

// Yıl yıl bugün kalan (onaylanmamış) risk sayısı — sekme sayacı ve afiş için.
function riskGunlukKalanlar() {
  return riskIncelemeYillari().map(y => {
    const gl = riskGunlukListeGetir(y);
    return { yil: y, kalan: gl.idler.map(id => riskIdIleGetirRepo(id)).filter(r => r && !riskOnayliMi(r)).length };
  });
}

function riskGunlukListeyeEkle(adet) {
  const kayit = riskGunlukListeGetir();
  const haric = new Set(kayit.idler.concat(kayit.atlananlar || []));
  const yeni = _inAdaylar(kayit.yil, haric).slice(0, adet || RISK_GUNLUK_HEDEF).map(r => r.id);
  kayit.idler = kayit.idler.concat(yeni);
  _inListeKaydet(kayit);
  return yeni.length;
}

// Kullanıcı isteği (2026-11-20): "burada istersem riski tamamen sil butonu
// olsun, silebileyim kontrol ederken" — risk kaydı silinir (riskSil), günün
// listesinde yerine sıradaki onaylanmamış risk gelir.
// Kullanıcı isteği (2026-12-09): "günlük risk incelemesinde incelediğim riski
// silersem bu da günlük 10 riskin içinde olsun" — silinen risk günün
// listesinden çıkar ama yerine yenisi GELMEZ; günün "silinenler" listesine
// (riskNo/tehlike özetiyle) yazılır ve bugünkü sayıda incelenmiş sayılır.
function riskGunlukSil(id) {
  // Liste silmeden ÖNCE alınır: sonra okunursa silinen id listeden zaten
  // atılmış olur.
  const r0 = riskIdIleGetirRepo(id);
  const kayit = riskGunlukListeGetir(r0 ? riskYili(r0) : undefined);
  const s = riskSil(id);
  if (!s.basarili) return s;
  _inTurOnbellekSifirla();
  const listedeydi = kayit.idler.includes(id);
  kayit.idler = kayit.idler.filter(x => x !== id);
  kayit.atlananlar = (kayit.atlananlar || []).filter(x => x !== id);
  if (listedeydi && r0) {
    const k = oturumdakiKullanici ? oturumdakiKullanici() : null;
    kayit.silinenler = (kayit.silinenler || []).filter(x => x.id !== id).concat([{
      id, riskNo: r0.riskNo || '', tehlike: r0.tehlike || '', bolum: r0.bolum || '',
      zaman: new Date().toISOString(), kullanici: (k && k.adSoyad) || ''
    }]);
  }
  _inListeKaydet(kayit);
  return { basarili: true };
}

// Riski bugünkü listeden çıkarıp yerine sıradaki adayı koyar.
function riskGunlukAtla(id) {
  const r0 = riskIdIleGetirRepo(id);
  const kayit = riskGunlukListeGetir(r0 ? riskYili(r0) : undefined);
  kayit.atlananlar = Array.from(new Set((kayit.atlananlar || []).concat([id])));
  const haric = new Set(kayit.idler.concat(kayit.atlananlar));
  const yerine = _inAdaylar(kayit.yil, haric)[0];
  kayit.idler = kayit.idler.flatMap(x => x === id ? (yerine ? [yerine.id] : []) : [x]);
  _inListeKaydet(kayit);
  return yerine || null;
}

function riskOnayla(id) {
  const k = oturumdakiKullanici ? oturumdakiKullanici() : null;
  const r = riskIdIleGetirRepo(id);
  const tur = r ? riskIncelemeTuru(riskYili(r)) : 1;
  const s = riskGuncelleRepo(id, { inceleme: { onayli: true, tur, tarih: _inBugun(), zaman: new Date().toISOString(), kullanici: (k && k.adSoyad) || '', kullaniciId: (k && k.id) || '' } });
  _inTurOnbellekSifirla();
  return s;
}

// Onay geri alınınca risk geçerli turda yeniden incelenecek olur. 2. turdan
// itibaren önceki tur tamamlanmış sayılmaya devam eder; inceleme tamamen
// silinseydi yıl bir önceki tura düşebilir, diğer riskler onaylı görünürdü.
function riskOnayiGeriAl(id) {
  const r = riskIdIleGetirRepo(id);
  const tur = r ? riskIncelemeTuru(riskYili(r)) : 1;
  const s = riskGuncelleRepo(id, { inceleme: tur > 1 ? { onayli: true, tur: tur - 1, tarih: '', zaman: '', kullanici: '', kullaniciId: '' } : null });
  _inTurOnbellekSifirla();
  return s;
}

function riskIncelemeIstatistik(yil) {
  if (yil === undefined) yil = riskIncelemeYili();
  const liste = riskTumunuGetir().filter(r => riskYili(r) === yil && r.durum !== 'İptal');
  const onayli = liste.filter(riskOnayliMi);
  const kayit = riskGunlukListeGetir(yil);
  const bugunkuler = kayit.idler.map(id => liste.find(r => r.id === id)).filter(Boolean);
  // Bugün silinen riskler günün listesinde incelenmiş sayılır.
  const silinen = (kayit.silinenler || []).length;
  return {
    yil, tur: riskIncelemeTuru(yil), toplam: liste.length, onayli: onayli.length,
    bugunToplam: bugunkuler.length + silinen, bugunOnayli: bugunkuler.filter(riskOnayliMi).length + silinen, bugunSilinen: silinen,
    bugunOnaylanan: liste.filter(_inBugunOnaylandiMi).length
  };
}

// ===================== EKRAN =====================

let _inGecmisAcik = false;
const _inAcikKartlar = new Set();

function _inSecenekler(liste, secili) {
  return '<option value="">—</option>' + liste.map(s => `<option value="${s.deger}" ${String(secili) === String(s.deger) ? 'selected' : ''}>${_inK(s.etiket)}</option>`).join('');
}

function _inOlcekler(yontem) {
  return yontem === '5x5'
    ? { O: MATRIS_OLASILIK_SECENEKLERI, F: null, S: MATRIS_SIDDET_SECENEKLERI }
    : { O: OLASILIK_SECENEKLERI, F: FREKANS_SECENEKLERI, S: SIDDET_SECENEKLERI };
}

function _inPuanHtml(o, f, s, yontem) {
  const tamam = yontem === '5x5' ? (o && s) : (o && f && s);
  if (!tamam) return '<span class="in-bilgi">Puan için değerleri seçin</span>';
  const rp = riskPuaniHesapla(o, f, s, yontem);
  const d = riskDuzeyiGetir(rp, yontem);
  return `<b>${rp}</b> <span class="duzey-rozet duzey-${slugOlustur(d.etiket)}">${_inK(d.etiket)}</span>`;
}

// Kullanıcı isteği (2026-11-20): "günlük risk analizi kontrolünde istersem
// bölüm değiştirebilmek istiyorum" — kartta konu (o yılın konuları) ve bölüm
// (yıldaki bölüm adları + firma bölümleri) düzenlenebilir.
// mud verilirse o müdürlüğün (ve bölümü olmayan) tesisleri; seçili tesis her zaman kalır.
function _inKonuSecenekleri(r, mud, secili) {
  const yil = riskYili(r);
  const sec = secili === undefined ? r.bolum : secili;
  const adlar = new Set(bolumleriTumunuGetir().filter(b => riskYili(b) === yil).map(b => b.ad));
  riskTumunuGetir().forEach(x => { if (riskYili(x) === yil && x.bolum) adlar.add(x.bolum); });
  let liste = Array.from(adlar);
  if (mud) liste = liste.filter(ad => { const m = riskKonuMudurlugu(ad, yil); return !m || m === mud; });
  if (sec && !liste.includes(sec)) liste.push(sec);
  return liste.sort((a, b) => a.localeCompare(b, 'tr'))
    .map(ad => `<option value="${_inK(ad)}" ${ad === sec ? 'selected' : ''}>${_inK(ad)}</option>`).join('');
}

function _inMudurlukSecenekleri(r) {
  const m = riskKonuMudurlugu(r.bolum, riskYili(r));
  return '<option value="">— Tüm bölümler —</option>' + riskMudurlukleri(riskYili(r)).map(x => `<option value="${_inK(x)}" ${x === m ? 'selected' : ''}>${_inK(x)}</option>`).join('');
}

// Kullanıcı isteği (2026-11-20): "günlük kontrole fotoğraf ekleme ... de
// ekle". Fotoğraf gizli alana (data-in-alan) yazılır, Kaydet ile risk kaydına
// geçer; kart yeniden çizilmeden önizleme güncellenir (diğer alanlardaki
// kaydedilmemiş değişiklikler kaybolmasın diye).
function _inFotoAlaniHtml(id, alanAdi, etiket, url) {
  return `<div class="in-alan" data-in-foto="${alanAdi}"><span>${etiket}</span>
    <input type="hidden" data-in-alan="${alanAdi}" value="${_inK(url || '')}">
    <div class="in-foto-onizleme" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-top:4px;">
      ${url ? `<img data-foto-ref="${_inK(url)}" alt="${_inK(etiket)}" style="width:84px; height:84px; object-fit:cover; border-radius:8px; border:1px solid var(--kenarlik);">` : '<span style="font-size:12px; color:var(--metin-soluk);">Fotoğraf yok</span>'}
      <label class="tablo-buton" style="cursor:pointer; margin:0;">📷 ${url ? 'Değiştir' : 'Fotoğraf ekle'}<input type="file" accept="image/*" capture="environment" data-in-foto-sec="${alanAdi}" data-id="${id}" style="display:none;"></label>
      ${url ? `<button type="button" class="tablo-buton sil" data-in-foto-sil="${alanAdi}">Kaldır</button>` : ''}
    </div>
  </div>`;
}

function _inFotoOnizlemeYenile(kutu, url) {
  const alanAdi = kutu.getAttribute('data-in-foto');
  const etiket = kutu.querySelector('span').textContent;
  const id = (kutu.closest('[data-in-kart]') || {}).getAttribute ? kutu.closest('[data-in-kart]').getAttribute('data-in-kart') : '';
  const yeni = document.createElement('div');
  yeni.innerHTML = _inFotoAlaniHtml(id, alanAdi, etiket, url);
  kutu.replaceWith(yeni.firstElementChild);
  if (typeof fotoReferanslariCoz === 'function') fotoReferanslariCoz(document.getElementById('inKart_' + id));
}

// Uygunsuzluk modülündeki "İlgili Yasal Şartlar" çoklu seçimi ile aynı (bkz. model.js RISK_YASAL_SART_LISTESI).
function _inYasalSecenekleri(secili) {
  const liste = Array.isArray(secili) ? secili : [];
  const tum = liste.filter(s => !RISK_YASAL_SART_LISTESI.includes(s)).concat(RISK_YASAL_SART_LISTESI);
  return tum.map(m => `<option value="${_inK(m)}" ${liste.includes(m) ? 'selected' : ''}>${_inK(m)}</option>`).join('');
}

function _inBolumListesiHtml(yil) {
  const adlar = new Set();
  riskTumunuGetir().forEach(x => { if (riskYili(x) === yil) { const b = riskBolumGoruntu(x); if (b) adlar.add(b); } });
  const firma = typeof aktifFirmaGetir === 'function' ? aktifFirmaGetir() : null;
  ((firma && firma.bolumler) || []).forEach(b => { if (b) adlar.add(String(b).trim()); });
  return `<datalist id="inBolumListesi">${Array.from(adlar).sort((a, b) => a.localeCompare(b, 'tr')).map(a => `<option value="${_inK(a)}">`).join('')}</datalist>`;
}

function _inKartHtml(r) {
  const z = _riskiZenginlestir(r);
  const onayli = riskOnayliMi(r);
  const acik = _inAcikKartlar.has(r.id) || !onayli;
  const olc = _inOlcekler(z.yontem);
  const alan = (ad, etiket, deger, satir) => `<label class="in-alan"><span>${etiket}</span>${satir
    ? `<textarea rows="${satir}" data-in-alan="${ad}">${_inK(deger)}</textarea>`
    : `<input type="text" data-in-alan="${ad}" value="${_inK(deger)}">`}</label>`;
  const secim = (ad, etiket, liste, deger) => liste ? `<label class="in-alan"><span>${etiket}</span><select data-in-alan="${ad}">${_inSecenekler(liste, deger)}</select></label>` : '';
  const ust = `
    <div class="in-kart-bas" data-in-ac="${r.id}">
      <div>
        <div class="in-baslik">${_inK(z.riskNo)} <span class="duzey-rozet duzey-${slugOlustur(z.duzey1)}">${_inK(z.duzey1)}</span> <span class="in-rp">RP1 ${z.RP1}</span></div>
        <div class="in-bilgi">${_inK(z.bolum)}${riskBolumGoruntu(z) && riskBolumGoruntu(z) !== z.bolum ? ' · ' + _inK(riskBolumGoruntu(z)) : ''} · ${_inK(z.yer)}</div>
        ${acik ? '' : `<div class="in-ozet">${_inK(z.tehlike)}</div>`}
      </div>
      <div>${onayli
        ? `<span class="genel-rozet rozet-uygun">✓ Onaylı · ${_inK(gunAyYil(r.inceleme.tarih))}${r.inceleme.kullanici ? ' · ' + _inK(r.inceleme.kullanici) : ''}</span>`
        : '<span class="genel-rozet rozet-acik">İncelenecek</span>'}</div>
    </div>`;
  if (!acik) return `<div class="in-kart onayli" id="inKart_${r.id}">${ust}</div>`;
  return `<div class="in-kart${onayli ? ' onayli' : ''}" id="inKart_${r.id}" data-in-kart="${r.id}">
    ${ust}
    <div class="in-govde">
      <div class="in-izgara">
        <label class="in-alan"><span>Bölüm (Müdürlük)</span><select data-in-mudurluk="1">${_inMudurlukSecenekleri(r)}</select></label>
        <label class="in-alan"><span>Tesis/Konu</span><select data-in-alan="bolum">${_inKonuSecenekleri(r)}</select></label>
      </div>
      <div class="in-izgara">
        <label class="in-alan"><span>Lokasyon</span><datalist id="inBolumListesi_${r.id}">${riskBolumOnerileri(r.bolum, riskYili(r)).map(b => `<option value="${_inK(b)}">`).join('')}</datalist><input type="text" data-in-alan="altBolum" list="inBolumListesi_${r.id}" autocomplete="off" value="${_inK(z.altBolum || '')}" placeholder="${_inK(z.altBolum ? 'Listeden seçin ya da yazın' : (z.bolum || 'Listeden seçin ya da yazın'))}"></label>
      </div>
      <div class="in-izgara">
        ${alan('yer', 'Yer / Ekipman', z.yer)}
        ${alan('faaliyet', 'Faaliyet', z.faaliyet)}
      </div>
      ${alan('tehlike', 'Tehlike', z.tehlike, 2)}
      ${alan('risk', 'Risk', z.risk, 2)}
      ${alan('onlem', 'Mevcut (Alınmış) Önlemler', z.onlem, 2)}
      <label class="in-alan"><span>İlgili Yasal Şartlar <span style="font-weight:400;">(Ctrl / Cmd ile çoklu seçim)</span></span><select multiple size="5" data-in-yasal="1">${_inYasalSecenekleri(z.yasalSartlar)}</select></label>
      ${alan('yasalSart', 'İlgili Yasal Şart – Serbest Açıklama / Madde', z.yasalSart || '')}
      <div class="in-bolum-baslik">Mevcut durum puanı — <span data-in-puan="1">${_inPuanHtml(z.O, z.F, z.S, z.yontem)}</span></div>
      <div class="in-izgara in-uclu">
        ${secim('O', 'Olasılık', olc.O, z.O)}${secim('F', 'Frekans', olc.F, z.F)}${secim('S', 'Şiddet', olc.S, z.S)}
      </div>
      ${alan('planlanan', 'Alınacak Önlem / Planlanan Faaliyet', z.planlanan, 2)}
      <div class="in-bolum-baslik">Önlem sonrası puan — <span data-in-puan="2">${_inPuanHtml(z.On, z.Fn, z.Sn, z.yontem)}</span></div>
      <div class="in-izgara in-uclu">
        ${secim('On', 'Olasılık', olc.O, z.On)}${secim('Fn', 'Frekans', olc.F, z.Fn)}${secim('Sn', 'Şiddet', olc.S, z.Sn)}
      </div>
      <label class="in-alan"><span>Sorumlu <span style="font-weight:400;">(yazın ya da aşağıdan bölüm seçin; birden çok seçilebilir)</span></span><input type="text" id="inSorumlu_${r.id}" data-in-alan="sorumlu" value="${_inK(z.sorumlu)}"><div id="inSorumluBtn_${r.id}" class="in-sorumlu-btn"></div></label>
      <div class="in-izgara">
        <label class="in-alan"><span>Termin</span>
          <select data-in-termin="tur">${riskTerminSecenekleriHtml(z.termin)}</select>
          <input type="date" data-in-termin="tarih" value="${_inK(riskTerminTarihMi(z.termin) ? z.termin : '')}" style="margin-top:4px;${riskTerminTuru(z.termin) === 'tarih' ? '' : ' display:none;'}">
          <input type="text" data-in-termin="metin" placeholder="ör. Her bakım öncesi" value="${_inK(riskTerminTuru(z.termin) === 'diger' ? z.termin : '')}" style="margin-top:4px;${riskTerminTuru(z.termin) === 'diger' ? '' : ' display:none;'}">
        </label>
        <label class="in-alan"><span>Durum</span><select data-in-alan="durum">${RISK_DURUMLARI.filter(d => d !== 'Gecikmiş').map(d => `<option ${z.durum === d ? 'selected' : ''}>${d}</option>`).join('')}</select></label>
      </div>
      <div class="in-izgara">${_inFotoAlaniHtml(r.id, 'fotoOncesi', 'Öncesi Fotoğrafı', z.fotoOncesi)}${_inFotoAlaniHtml(r.id, 'fotoSonrasi', 'Sonrası Fotoğrafı', z.fotoSonrasi)}</div>
      <div class="in-hata" data-in-hata="1"></div>
      <div class="in-eylemler">
        ${onayli
          ? `<button type="button" class="ikincil" data-in-kaydet="${r.id}">💾 Değişiklikleri Kaydet</button><button type="button" class="ikincil" data-in-geri="${r.id}">↺ Onayı Geri Al</button>`
          : `<button type="button" class="birincil" data-in-onayla="${r.id}">✓ Kaydet ve Onayla</button><button type="button" class="ikincil" data-in-kaydet="${r.id}">💾 Sadece Kaydet</button><button type="button" class="ikincil" data-in-atla="${r.id}" title="Bugünün listesinden çıkar, yerine sıradakini getir">Atla</button>`}
        <button type="button" class="tablo-buton" data-in-form="${r.id}" title="Fotoğraf, harita ve tüm alanlar için tam formu açar">Tam formda aç</button>
        <button type="button" class="tablo-buton" data-in-tasi="${r.id}" title="Bu riski başka bir tesis/konuya taşır ya da kopyalar">📦 Taşı / Kopyala</button>
        <button type="button" class="tablo-buton sil" data-in-sil="${r.id}" title="Bu risk kaydını tamamen siler; bugünkü listede incelenmiş sayılır" style="margin-left:auto;">🗑 Riski Sil</button>
      </div>
    </div>
  </div>`;
}

function riskIncelemeCiz() {
  const kutu = document.getElementById('incelemeBolumu');
  if (!kutu) return;
  const kayit = riskGunlukListeGetir();
  const ist = riskIncelemeIstatistik();
  const riskler = kayit.idler.map(id => riskIdIleGetirRepo(id)).filter(Boolean);
  const kalan = riskler.filter(r => !riskOnayliMi(r)).length;
  const silinenler = kayit.silinenler || [];
  const yuzde = (a, b) => b ? Math.round(a * 100 / b) : 0;
  const gecmis = _inGecmisAcik ? riskTumunuGetir().filter(r => riskYili(r) === ist.yil && riskOnayliMi(r) && r.inceleme.tarih)
    .sort((a, b) => (b.inceleme.zaman || b.inceleme.tarih || '').localeCompare(a.inceleme.zaman || a.inceleme.tarih || '')) : [];
  const haric = new Set(kayit.idler.concat(kayit.atlananlar || []));
  const dahaVar = _inAdaylar(ist.yil, haric).length > 0;
  // Yıl çipleri: her yılın bugünkü kalan sayısı; tıklanınca o yıla geçilir.
  const kalanlar = riskGunlukKalanlar();
  const yilCipleri = kalanlar.length > 1 ? `<div class="in-yillar" style="display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin-bottom:10px;">
      <span class="in-bilgi">Yıllar:</span>
      ${kalanlar.map(k => `<button type="button" class="${k.yil === ist.yil ? '' : 'sekme-seciliDegil'}" data-in-yil="${k.yil}" style="width:auto; padding:4px 10px;">${k.yil} ${k.kalan ? `<span class="in-sayac">${k.kalan}</span>` : '✓'}</button>`).join('')}
    </div>` : '';

  kutu.innerHTML = _inBolumListesiHtml(ist.yil) + yilCipleri + `
    <div class="in-ust">
      <div class="in-ilerleme">
        <div class="in-ilerleme-baslik"><b>Bugün (${_inK(gunAyYil(_inBugun()))})</b><span>${ist.bugunOnayli} / ${ist.bugunToplam} onaylandı</span></div>
        <div class="in-cubuk"><div style="width:${yuzde(ist.bugunOnayli, ist.bugunToplam)}%"></div></div>
      </div>
      <div class="in-ilerleme">
        <div class="in-ilerleme-baslik"><b>${ist.yil} değerlendirmesi · ${ist.tur}. tur</b><span>${ist.onayli} / ${ist.toplam} risk onaylı (%${yuzde(ist.onayli, ist.toplam)})</span></div>
        <div class="in-cubuk yesil"><div style="width:${yuzde(ist.onayli, ist.toplam)}%"></div></div>
      </div>
      <div class="in-ust-eylemler">
        <button type="button" class="ikincil" id="inDahaBtn" ${dahaVar ? '' : 'disabled'}>+ ${RISK_GUNLUK_HEDEF} risk daha</button>
        <button type="button" class="ikincil" id="inGecmisBtn">${_inGecmisAcik ? 'Günün listesine dön' : `📋 İncelenenler (${ist.onayli})`}</button>
      </div>
    </div>
    <p class="in-bilgi" style="margin:6px 0 12px;">Her gün her değerlendirme yılı için, o yılın bu turda henüz onaylanmamış risklerinden ${RISK_GUNLUK_HEDEF} tanesi en yüksek risk düzeyinden başlayarak listelenir (yılı üstten seçin). Alanları düzenleyip <b>Kaydet ve Onayla</b>'ya basın. Yılın tüm riskleri onaylanınca inceleme baştan başlar (yeni tur).</p>
    ${_inGecmisAcik ? _inGecmisHtml(gecmis) : ((riskler.length || silinenler.length)
      ? (kalan ? '' : `<div class="in-tamam">🎉 Bugünün ${riskler.length + silinenler.length} riski incelendi${silinenler.length ? ` (${riskler.length} onaylandı, ${silinenler.length} silindi)` : ''}.${dahaVar ? ` İsterseniz "+${RISK_GUNLUK_HEDEF} risk daha" ile devam edebilirsiniz.` : ''}</div>`) + riskler.map(_inKartHtml).join('') + silinenler.map(_inSilinenKartHtml).join('')
      : `<div class="in-tamam">${ist.toplam ? `${ist.yil} yılı için bugün incelenecek risk kalmadı.` : `${ist.yil} yılında henüz risk kaydı yok.`}</div>`)}`;

  if (typeof fotoReferanslariCoz === 'function') fotoReferanslariCoz(kutu);
  // Sorumlu: Uygunsuzluk'taki gibi firma bölümlerinden hızlı seçim (core/bolum-butonlari.js).
  if (typeof bolumButonlariCiz === 'function') {
    riskler.forEach(r => { if (document.getElementById('inSorumluBtn_' + r.id)) bolumButonlariCiz('inSorumluBtn_' + r.id, 'inSorumlu_' + r.id, 'tekli'); });
  }
  _riskIncelemeSekmeEtiketi();
}

// Bugün incelenip silinen risk: günün listesinde incelenmiş sayılır.
function _inSilinenKartHtml(s) {
  const saat = s.zaman ? new Date(s.zaman).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : '';
  return `<div class="in-kart onayli" style="opacity:.75;">
    <div class="in-kart-bas" style="cursor:default;">
      <div>
        <div class="in-baslik" style="text-decoration:line-through;">${_inK(s.riskNo || 'Risk')}</div>
        <div class="in-bilgi">${_inK(s.bolum || '')}</div>
        <div class="in-ozet">${_inK(s.tehlike || '')}</div>
      </div>
      <div><span class="genel-rozet rozet-uygun">🗑 İncelendi · Silindi${saat ? ' · ' + _inK(saat) : ''}${s.kullanici ? ' · ' + _inK(s.kullanici) : ''}</span></div>
    </div>
  </div>`;
}

function _inGecmisHtml(liste) {
  if (!liste.length) return '<div class="in-tamam">Henüz onaylanmış risk yok.</div>';
  const gunler = {};
  liste.forEach(r => { (gunler[r.inceleme.tarih] = gunler[r.inceleme.tarih] || []).push(r); });
  return Object.keys(gunler).sort().reverse().map(g => `
    <div class="in-gun-baslik">${_inK(gunAyYil(g))} — ${gunler[g].length} risk</div>
    <div class="tablo-scroll"><table class="veri-tablosu">
      <thead><tr><th>Risk No</th><th>Tesis/Konu</th><th>Tehlike</th><th>Düzey</th><th>Onaylayan</th><th></th></tr></thead>
      <tbody>${gunler[g].map(r => { const z = _riskiZenginlestir(r); return `<tr>
        <td>${_inK(z.riskNo)}</td><td>${_inK(z.bolum)}</td><td>${_inK(z.tehlike)}</td>
        <td><span class="duzey-rozet duzey-${slugOlustur(z.duzey1)}">${_inK(z.duzey1)}</span></td>
        <td>${_inK(r.inceleme.kullanici || '-')}</td>
        <td><button class="tablo-buton" data-in-form="${r.id}">Aç</button> <button class="tablo-buton" data-in-geri="${r.id}">Onayı geri al</button></td>
      </tr>`; }).join('')}</tbody>
    </table></div>`).join('');
}

function _inKarttanVeri(kart) {
  const v = {};
  kart.querySelectorAll('[data-in-alan]').forEach(el => { v[el.getAttribute('data-in-alan')] = el.value; });
  const yasal = kart.querySelector('[data-in-yasal]');
  if (yasal) v.yasalSartlar = Array.from(yasal.selectedOptions).map(o => o.value);
  const t = ad => { const el = kart.querySelector(`[data-in-termin="${ad}"]`); return el ? el.value : ''; };
  v.termin = riskTerminBirlestir(t('tur'), t('tarih'), t('metin'));
  return v;
}

function _inKaydet(id, onayla) {
  const kart = document.getElementById('inKart_' + id);
  const mevcut = riskIdIleGetirRepo(id);
  if (!kart || !mevcut) return;
  const veri = Object.assign({}, mevcut, _inKarttanVeri(kart));
  const sonuc = riskGuncelle(id, veri);
  // Tesisin bölümü yoksa kartta seçilen bölüme (müdürlük) bağlanır.
  const mudSec = kart.querySelector('[data-in-mudurluk]');
  if (sonuc.basarili && mudSec && mudSec.value && veri.bolum && !riskKonuMudurlugu(veri.bolum, riskYili(mevcut))) bolumMudurlukAyarla(veri.bolum, mudSec.value, riskYili(mevcut));
  const hataKutu = kart.querySelector('[data-in-hata]');
  if (!sonuc.basarili) {
    hataKutu.textContent = 'Eksik alanlar: ' + Object.values(sonuc.hatalar).join(' ');
    return;
  }
  if (onayla) { riskOnayla(id); _inAcikKartlar.delete(id); }
  if (typeof _bolumFiltreDoldur === 'function') _bolumFiltreDoldur();
  riskIncelemeCiz();
  if (!onayla) { const yeni = document.getElementById('inKart_' + id); if (yeni) { const h = yeni.querySelector('[data-in-hata]'); if (h) { h.style.color = 'var(--basari)'; h.textContent = '✓ Kaydedildi'; } } }
}

function _riskIncelemeSekmeEtiketi() {
  const btn = document.getElementById('sekmeInceleme');
  if (!btn) return;
  const kalanlar = riskGunlukKalanlar().filter(k => k.kalan);
  const kalan = kalanlar.reduce((t, k) => t + k.kalan, 0);
  btn.innerHTML = `Günlük İnceleme ${kalan ? `<span class="in-sayac">${kalan}</span>` : '✓'}`;
  const afis = document.getElementById('incelemeAfisi');
  if (afis) {
    afis.style.display = kalan && _riskGorunum !== 'inceleme' ? '' : 'none';
    afis.querySelector('[data-in-afis-metin]').textContent = `Bugün incelemeniz gereken ${kalan} risk var (${kalanlar.map(k => `${k.yil}: ${k.kalan}`).join(' · ')}).`;
  }
}

function riskIncelemeBaslat() {
  const kutu = document.getElementById('incelemeBolumu');
  kutu.addEventListener('click', async e => {
    const b = e.target.closest('button');
    const bas = e.target.closest('[data-in-ac]');
    if (!b && bas) {
      const id = bas.getAttribute('data-in-ac');
      const r = riskIdIleGetirRepo(id);
      if (r && riskOnayliMi(r)) { if (_inAcikKartlar.has(id)) _inAcikKartlar.delete(id); else _inAcikKartlar.add(id); riskIncelemeCiz(); }
      return;
    }
    if (!b) return;
    if (b.hasAttribute('data-in-foto-sil')) {
      const kutu = b.closest('[data-in-foto]');
      if (kutu) _inFotoOnizlemeYenile(kutu, '');
      return;
    }
    if (b.hasAttribute('data-in-yil')) { const y = Number(b.getAttribute('data-in-yil')); if (typeof _riskYilSec === 'function') _riskYilSec(y); else { riskAktifYilAyarla(y); riskIncelemeCiz(); } return; }
    if (b.id === 'inDahaBtn') { const n = riskGunlukListeyeEkle(RISK_GUNLUK_HEDEF); if (!n) alert('Onaylanmamış başka risk kalmadı.'); riskIncelemeCiz(); return; }
    if (b.id === 'inGecmisBtn') { _inGecmisAcik = !_inGecmisAcik; riskIncelemeCiz(); return; }
    const id = b.getAttribute('data-in-onayla') || b.getAttribute('data-in-kaydet') || b.getAttribute('data-in-atla') || b.getAttribute('data-in-geri') || b.getAttribute('data-in-form') || b.getAttribute('data-in-sil') || b.getAttribute('data-in-tasi');
    if (!id) return;
    // Kullanıcı isteği (2026-12-09): "günlük risk kontrolünde risklere taşıma
    // özelliği de ekle" — risk listesindeki Taşı / Kopyala penceresi tek risk
    // için açılır; işlem bitince günlük liste yeniden çizilir (bkz. ui.js).
    if (b.hasAttribute('data-in-tasi')) {
      const r = riskIdIleGetirRepo(id);
      if (!r) return;
      const hedefler = bolumleriGetir().filter(x => x.ad !== r.bolum);
      if (!hedefler.length) { alert('Taşınacak başka tesis/konu yok. Önce Risk Listesi\'nden yeni tesis/konu ekleyin.'); return; }
      _riskTasinacakIdler = [id];
      document.getElementById('topluTasiSayisi').textContent = `${r.riskNo || 'Risk'} — "${r.bolum || '-'}" konusundaki bu risk. Kartta kaydedilmemiş değişiklik varsa önce kaydedin.`;
      document.getElementById('topluTasiBolum').innerHTML = hedefler.map(x => `<option value="${_inK(x.ad)}">${_inK(x.ad)}</option>`).join('');
      document.getElementById('topluTasiIslem').value = 'tasi';
      document.getElementById('topluTasiKatman').classList.add('acik');
      return;
    }
    if (b.hasAttribute('data-in-sil')) {
      const r = riskIdIleGetirRepo(id);
      if (!r || !(await onayModali(`${r.riskNo || 'Bu'} risk kaydı tamamen silinsin mi? (${(r.tehlike || '').slice(0, 80)}) Aynı yıldaki numaralar boşluk kalmayacak şekilde yeniden sıralanır.`, 'Sil'))) return;
      const s = riskGunlukSil(id);
      if (!s.basarili) { alert(s.hata || 'Silinemedi.'); return; }
      _inAcikKartlar.delete(id);
      if (typeof _bolumFiltreDoldur === 'function') _bolumFiltreDoldur();
      riskIncelemeCiz();
      return;
    }
    if (b.hasAttribute('data-in-onayla')) _inKaydet(id, true);
    else if (b.hasAttribute('data-in-kaydet')) _inKaydet(id, false);
    else if (b.hasAttribute('data-in-atla')) { if (!riskGunlukAtla(id)) alert('Yerine getirilecek başka onaylanmamış risk yok.'); riskIncelemeCiz(); }
    else if (b.hasAttribute('data-in-geri')) {
      if (await onayModali('Bu riskin onayı geri alınsın mı? Risk tekrar incelenecekler arasına girer.', 'Geri Al')) { riskOnayiGeriAl(id); riskIncelemeCiz(); }
    } else if (b.hasAttribute('data-in-form')) {
      const r = riskIdIleGetirRepo(id);
      if (r) modalAc(r);
    }
  });
  kutu.addEventListener('change', async e => {
    const el = e.target;
    if (el.hasAttribute && el.hasAttribute('data-in-foto-sec')) {
      const dosya = el.files && el.files[0];
      el.value = '';
      if (!dosya) return;
      const fotoKutu = el.closest('[data-in-foto]');
      const etiket = el.closest('label');
      if (etiket) etiket.firstChild.textContent = '⏳ Yükleniyor… ';
      try {
        const sonuc = await fotoYukle(dosya, 'risk/' + el.getAttribute('data-id'));
        _inFotoOnizlemeYenile(fotoKutu, sonuc.url);
        const kart = document.getElementById('inKart_' + el.getAttribute('data-id'));
        const h = kart && kart.querySelector('[data-in-hata]');
        if (h) { h.style.color = 'var(--metin-soluk)'; h.textContent = 'Fotoğraf eklendi — kaydetmeyi unutmayın.'; }
      } catch (hata) {
        alert(hata.message || 'Fotoğraf yüklenemedi.');
        if (etiket) etiket.firstChild.textContent = '📷 Fotoğraf ekle';
      }
      return;
    }
    // Bölüm (müdürlük) değişince Tesis/Konu listesi o müdürlüğe göre süzülür.
    if (el.hasAttribute && el.hasAttribute('data-in-mudurluk')) {
      const kart = el.closest('[data-in-kart]');
      const r = riskIdIleGetirRepo(kart.getAttribute('data-in-kart'));
      const ts = kart.querySelector('[data-in-alan="bolum"]');
      if (r && ts) ts.innerHTML = _inKonuSecenekleri(r, el.value, ts.value);
      return;
    }
    // Tesis/Konu değişince lokasyon önerileri o tesisin lokasyonları olur; bölümü varsa Bölüm de ona geçer.
    if (el.getAttribute && el.getAttribute('data-in-alan') === 'bolum') {
      const kart = el.closest('[data-in-kart]');
      const r = riskIdIleGetirRepo(kart.getAttribute('data-in-kart'));
      const ms = kart.querySelector('[data-in-mudurluk]');
      const m = r ? riskKonuMudurlugu(el.value, riskYili(r)) : '';
      if (ms && m) ms.value = m;
      const dl = document.getElementById('inBolumListesi_' + kart.getAttribute('data-in-kart'));
      if (dl) dl.innerHTML = riskBolumOnerileri(el.value, r ? riskYili(r) : null).map(b => `<option value="${_inK(b)}">`).join('');
      return;
    }
    if (el.getAttribute && el.getAttribute('data-in-termin') === 'tur') {
      const kap = el.closest('label');
      if (el.value.charAt(0) === '+') { kap.querySelector('[data-in-termin="tarih"]').value = riskTerminSuredenTarih(el.value); el.value = 'tarih'; }
      kap.querySelector('[data-in-termin="tarih"]').style.display = el.value === 'tarih' ? '' : 'none';
      kap.querySelector('[data-in-termin="metin"]').style.display = el.value === 'diger' ? '' : 'none';
      return;
    }
    const ad = el.getAttribute && el.getAttribute('data-in-alan');
    if (!['O', 'F', 'S', 'On', 'Fn', 'Sn'].includes(ad)) return;
    const kart = el.closest('[data-in-kart]');
    const r = riskIdIleGetirRepo(kart.getAttribute('data-in-kart'));
    const v = _inKarttanVeri(kart);
    const yontem = r && r.yontem === '5x5' ? '5x5' : 'Fine-Kinney';
    kart.querySelector('[data-in-puan="1"]').innerHTML = _inPuanHtml(v.O, v.F, v.S, yontem);
    kart.querySelector('[data-in-puan="2"]').innerHTML = _inPuanHtml(v.On, v.Fn, v.Sn, yontem);
  });
  document.getElementById('sekmeInceleme').addEventListener('click', () => gorunumDegistir('inceleme'));
  document.getElementById('incelemeAfisBtn').addEventListener('click', () => gorunumDegistir('inceleme'));
  _riskIncelemeSekmeEtiketi();
}
