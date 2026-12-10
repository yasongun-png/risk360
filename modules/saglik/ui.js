// Sağlık Birimi arayüzü: Muayene Takibi, Muayene Kayıtları, Revir, Aşı, Özet.

let _sgFirma = null;
let _sgKullanici = null;
let _sgSekme = 'takip';
let _sgMuayeneId = null, _sgRevirId = null, _sgAsiId = null;
let _sgMuayeneBelge = '';

function _sgK(m) { return String(m == null ? '' : m).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function _sgT(iso) { return iso ? gunAyYil(iso) : '—'; }
function _sgEl(id) { return document.getElementById(id); }
function _sgSecenekler(sel, liste, bos) {
  sel.innerHTML = (bos != null ? `<option value="">${_sgK(bos)}</option>` : '') + liste.map(x => `<option>${_sgK(x)}</option>`).join('');
}
function _sgRozet(metin) {
  const sinif = {
    'Geçerli': 'sg-gecerli', 'Yaklaşıyor': 'sg-yaklasiyor', 'Gecikmiş': 'sg-gecikmis', 'Kayıt Yok': 'sg-kayit-yok',
    'Çalışmaya Elverişli': 'sg-elverisli', 'Kısıtlı Elverişli': 'sg-kisitli', 'Elverişsiz': 'sg-elverissiz', 'Ek Tetkik Bekleniyor': 'sg-ek-tetkik',
    'Yapıldı': 'sg-yapildi', 'Reddetti': 'sg-reddetti', 'Tıbbi Engel': 'sg-engel',
    'İşe Döndü': 'sg-gecerli', 'İstirahat Verildi': 'sg-yaklasiyor', 'Hastaneye Sevk': 'sg-gecikmis', 'Evine Gönderildi': 'sg-yaklasiyor', 'Gözlem': 'sg-kayit-yok'
  }[metin] || 'sg-kayit-yok';
  return `<span class="sg-rozet ${sinif}">${_sgK(metin)}</span>`;
}
function _sgBos(id, goster, metin) {
  const el = _sgEl(id);
  el.textContent = metin || 'Kayıt yok.';
  el.classList.toggle('gorunur', !!goster);
  el.style.display = goster ? '' : 'none';
}
function _sgYazabilir() { return kullaniciEklemeYapabilirMi(_sgKullanici, 'saglik'); }
function _sgSilebilir() { return kullaniciSilebilirMi(_sgKullanici); }
function _sgPersonelSecenekleri(sel) {
  const liste = personelleriGetir('', false).slice().sort((a, b) => a.adSoyad.localeCompare(b.adSoyad, 'tr'));
  sel.innerHTML = '<option value="">— Listede yok / elle yaz —</option>' + liste.map(p => `<option value="${_sgK(p.id)}">${_sgK(p.adSoyad)}${p.sicilNo ? ' (' + _sgK(p.sicilNo) + ')' : ''}${p.bolum ? ' — ' + _sgK(p.bolum) : ''}</option>`).join('');
}
function _sgHatalariGoster(onek, hatalar) {
  document.querySelectorAll(`[id^="${onek}"][id$="Hata"]`).forEach(el => { el.textContent = ''; });
  Object.keys(hatalar || {}).forEach(alan => {
    const el = _sgEl(onek + alan.charAt(0).toUpperCase() + alan.slice(1) + 'Hata') || _sgEl(onek + 'GenelHata');
    if (el) el.textContent = (el.textContent ? el.textContent + ' ' : '') + hatalar[alan];
  });
}
function _sgModal(id, ac) { _sgEl(id).classList.toggle('acik', !!ac); }

// ---------------- BAŞLAT ----------------

function saglikSayfasiniBaslat(firma, kullanici) {
  _sgFirma = firma;
  _sgKullanici = kullanici;

  document.querySelectorAll('#sgSekmeler button').forEach(b => b.addEventListener('click', () => sgSekmeGoster(b.dataset.sekme)));

  _sgSecenekler(_sgEl('sgmTur'), SG_MUAYENE_TURLERI);
  _sgSecenekler(_sgEl('sgmSonuc'), SG_MUAYENE_SONUCLARI);
  _sgSecenekler(_sgEl('sgMuayeneTurFiltre'), SG_MUAYENE_TURLERI, 'Tüm Türler');
  _sgSecenekler(_sgEl('sgMuayeneSonucFiltre'), SG_MUAYENE_SONUCLARI, 'Tüm Sonuçlar');
  _sgSecenekler(_sgEl('sgrSikayetGrubu'), SG_SIKAYET_GRUPLARI, '— Seçin —');
  _sgSecenekler(_sgEl('sgrSonuc'), SG_REVIR_SONUCLARI);
  _sgSecenekler(_sgEl('sgRevirSonucFiltre'), SG_REVIR_SONUCLARI, 'Tüm Sonuçlar');
  _sgSecenekler(_sgEl('sgaTur'), SG_ASI_TURLERI);
  _sgSecenekler(_sgEl('sgaDurum'), SG_ASI_DURUMLARI);
  _sgSecenekler(_sgEl('sgtDurum'), SG_ASI_DURUMLARI);
  _sgSecenekler(_sgEl('sgAsiTurFiltre'), SG_ASI_TURLERI, 'Tüm Aşılar');
  _sgEl('sgmTetkikler').innerHTML = SG_TETKIKLER.map((t, i) => `<label><input type="checkbox" value="${_sgK(t)}" id="sgmTetkik${i}"> ${_sgK(t)}</label>`).join('');
  _sgEl('sgmBelgeAlani').innerHTML = belgeYukleyiciHtml('sgmBelge', 'İmzalı Muayene Formu (EK-2)');
  belgeYukleyiciBagla('sgmBelge', async dosya => {
    try { _sgMuayeneBelge = await belgeDosyasiIsle(dosya, _sgFirma ? _sgFirma.slug : ''); _sgBelgeOnizle(); }
    catch (h) { alert(h.message || 'Belge yüklenemedi.'); }
  });

  const tehlike = (firma && firma.tehlikeSinifi) || 'Tehlikeli';
  _sgEl('sgPeriyotNotu').textContent = `Firma tehlike sınıfı: ${tehlike} → periyodik muayene en geç ${sgPeriyotYili(tehlike)} yılda bir (işyeri hekimi daha kısa süre belirleyebilir). ${SG_YAKLASIYOR_GUN} gün içinde dolacaklar "Yaklaşıyor" görünür.`;

  // Takip
  _sgEl('sgTakipArama').addEventListener('input', sgTakipCiz);
  _sgEl('sgTakipDurum').addEventListener('change', sgTakipCiz);
  _sgEl('sgTakipExcelBtn').addEventListener('click', () => excelDisaAktar(_sgTakipSatirlari().map(_sgTakipDuz), SG_TAKIP_KOLONLARI, 'muayene_takibi.xlsx'));
  _sgEl('sgTakipYazdirBtn').addEventListener('click', () => raporListesiYazdir('Periyodik Muayene Takip Listesi', (_sgFirma ? _sgFirma.ad : '') + ' — ' + gunAyYil(_sgBugun()), SG_TAKIP_KOLONLARI, _sgTakipSatirlari().map(_sgTakipDuz)));

  // Muayene
  ['sgMuayeneArama', 'sgMuayeneTurFiltre', 'sgMuayeneSonucFiltre'].forEach(id => _sgEl(id).addEventListener(id === 'sgMuayeneArama' ? 'input' : 'change', sgMuayeneCiz));
  _sgEl('sgMuayeneYeniBtn').addEventListener('click', () => sgMuayeneModalAc(null));
  _sgEl('sgMuayeneExcelBtn').addEventListener('click', () => excelDisaAktar(sgMuayeneleriGetir('', {}).map(_sgMuayeneDuz), SG_MUAYENE_KOLONLARI, 'muayene_kayitlari.xlsx'));
  _sgEl('sgMuayeneSablonBtn').addEventListener('click', () => excelSablonIndir(SG_MUAYENE_KOLONLARI.filter(k => k.anahtar !== 'belgeVar'), 'muayene_sablonu.xlsx'));
  _sgEl('sgMuayeneIceBtn').addEventListener('click', () => _sgEl('sgMuayeneIceDosya').click());
  _sgEl('sgMuayeneIceDosya').addEventListener('change', e => _sgIceAktar(e, 'muayene'));
  _sgEl('sgmPersonel').addEventListener('change', _sgPersonelDegisti('sgm'));
  _sgEl('sgmTarih').addEventListener('change', _sgSonrakiOner);
  _sgEl('sgmTur').addEventListener('change', _sgSonrakiOner);
  _sgEl('sgmKaydetBtn').addEventListener('click', sgMuayeneKaydetTikla);
  ['sgmIptalBtn', 'sgmKapatBtn'].forEach(id => _sgEl(id).addEventListener('click', sgMuayeneModalKapat));

  // Revir
  ['sgRevirArama', 'sgRevirAy', 'sgRevirSonucFiltre'].forEach(id => _sgEl(id).addEventListener(id === 'sgRevirArama' ? 'input' : 'change', sgRevirCiz));
  _sgEl('sgRevirYeniBtn').addEventListener('click', () => sgRevirModalAc(null));
  _sgEl('sgRevirExcelBtn').addEventListener('click', () => excelDisaAktar(_sgRevirListesi().map(_sgRevirDuz), SG_REVIR_KOLONLARI, 'revir_basvurulari.xlsx'));
  _sgEl('sgRevirYazdirBtn').addEventListener('click', () => raporListesiYazdir('Revir Başvuru Defteri', (_sgFirma ? _sgFirma.ad : '') + (_sgEl('sgRevirAy').value ? ' — ' + _sgEl('sgRevirAy').value : ''), SG_REVIR_KOLONLARI, _sgRevirListesi().map(_sgRevirDuz)));
  _sgEl('sgrPersonel').addEventListener('change', _sgPersonelDegisti('sgr'));
  _sgEl('sgrIsKazasi').addEventListener('change', () => { _sgEl('sgrIsKazasiNot').style.display = _sgEl('sgrIsKazasi').checked ? '' : 'none'; });
  _sgEl('sgrKaydetBtn').addEventListener('click', sgRevirKaydetTikla);
  ['sgrIptalBtn', 'sgrKapatBtn'].forEach(id => _sgEl(id).addEventListener('click', sgRevirModalKapat));

  // Aşı
  _sgEl('sgSezon').addEventListener('change', sgAsiCiz);
  ['sgAsiArama', 'sgAsiTurFiltre'].forEach(id => _sgEl(id).addEventListener(id === 'sgAsiArama' ? 'input' : 'change', _sgAsiListesiCiz));
  _sgEl('sgAsiYeniBtn').addEventListener('click', () => sgAsiModalAc(null));
  _sgEl('sgAsiTopluBtn').addEventListener('click', sgTopluAsiAc);
  _sgEl('sgAsiExcelBtn').addEventListener('click', () => excelDisaAktar(sgAsilariGetir('', {}).map(_sgAsiDuz), SG_ASI_KOLONLARI, 'asi_kayitlari.xlsx'));
  _sgEl('sgAsiSablonBtn').addEventListener('click', () => excelSablonIndir(SG_ASI_KOLONLARI.filter(k => k.anahtar !== 'sezon'), 'asi_sablonu.xlsx'));
  _sgEl('sgAsiIceBtn').addEventListener('click', () => _sgEl('sgAsiIceDosya').click());
  _sgEl('sgAsiIceDosya').addEventListener('change', e => _sgIceAktar(e, 'asi'));
  _sgEl('sgGripHepsi').addEventListener('change', e => {
    document.querySelectorAll('#sgGripGovde input[type=checkbox]').forEach(c => { if (!c.disabled) c.checked = e.target.checked; });
  });
  _sgEl('sgaPersonel').addEventListener('change', _sgPersonelDegisti('sga'));
  _sgEl('sgaKaydetBtn').addEventListener('click', sgAsiKaydetTikla);
  ['sgaIptalBtn', 'sgaKapatBtn'].forEach(id => _sgEl(id).addEventListener('click', sgAsiModalKapat));
  _sgEl('sgtKaydetBtn').addEventListener('click', sgTopluAsiKaydetTikla);
  ['sgtIptalBtn', 'sgtKapatBtn'].forEach(id => _sgEl(id).addEventListener('click', () => _sgModal('sgTopluKatman', false)));

  // Özet
  const buYil = new Date().getFullYear();
  _sgEl('sgOzetYil').innerHTML = [buYil, buYil - 1, buYil - 2, buYil - 3].map(y => `<option>${y}</option>`).join('');
  _sgEl('sgOzetYil').addEventListener('change', sgOzetCiz);
  _sgEl('sgOzetYazdirBtn').addEventListener('click', () => window.print());

  if (!_sgYazabilir()) {
    ['sgMuayeneYeniBtn', 'sgMuayeneIceBtn', 'sgRevirYeniBtn', 'sgAsiYeniBtn', 'sgAsiTopluBtn', 'sgAsiIceBtn'].forEach(id => { _sgEl(id).style.display = 'none'; });
  }

  sgSekmeGoster('takip');
}

function sgSekmeGoster(ad) {
  _sgSekme = ad;
  document.querySelectorAll('#sgSekmeler button').forEach(b => b.classList.toggle('sekme-seciliDegil', b.dataset.sekme !== ad));
  ['takip', 'muayene', 'revir', 'asi', 'ozet'].forEach(s => { _sgEl('bolum-' + s).style.display = s === ad ? '' : 'none'; });
  sgYenidenCiz();
}

function sgYenidenCiz() {
  if (_sgSekme === 'takip') sgTakipCiz();
  else if (_sgSekme === 'muayene') sgMuayeneCiz();
  else if (_sgSekme === 'revir') sgRevirCiz();
  else if (_sgSekme === 'asi') sgAsiCiz();
  else sgOzetCiz();
}

function _sgPersonelDegisti(onek) {
  return () => {
    const secili = _sgEl(onek + 'Personel').value;
    const ad = _sgEl(onek + 'AdSoyad');
    ad.disabled = !!secili;
    if (secili) ad.value = '';
  };
}

// ---------------- MUAYENE TAKİBİ ----------------

const SG_TAKIP_KOLONLARI = [
  { anahtar: 'sicilNo', baslik: 'Sicil No' }, { anahtar: 'adSoyad', baslik: 'Ad Soyad' }, { anahtar: 'bolum', baslik: 'Bölüm' },
  { anahtar: 'sonTarih', baslik: 'Son Muayene' }, { anahtar: 'tur', baslik: 'Tür' }, { anahtar: 'sonuc', baslik: 'Sonuç' },
  { anahtar: 'sonraki', baslik: 'Sonraki Muayene' }, { anahtar: 'durum', baslik: 'Durum' }
];
function _sgTakipDuz(s) {
  return { sicilNo: s.personel.sicilNo || '', adSoyad: s.personel.adSoyad, bolum: s.personel.bolum || '', sonTarih: s.son ? gunAyYil(s.son.tarih) : '', tur: s.son ? s.son.tur : '', sonuc: s.son ? s.son.sonuc : '', sonraki: s.son && s.son.sonrakiTarih ? gunAyYil(s.son.sonrakiTarih) : '', durum: s.durum };
}
function _sgTakipSatirlari() {
  const ara = _sgEl('sgTakipArama').value.trim().toLocaleLowerCase('tr');
  const durum = _sgEl('sgTakipDurum').value;
  return sgPersonelMuayeneDurumlari().filter(s =>
    (!durum || s.durum === durum) &&
    (!ara || [s.personel.adSoyad, s.personel.sicilNo, s.personel.bolum].some(x => String(x || '').toLocaleLowerCase('tr').includes(ara))));
}

function sgTakipCiz() {
  const hepsi = sgPersonelMuayeneDurumlari();
  const say = d => hepsi.filter(s => s.durum === d).length;
  const kart = (e, d) => `<div class="istatistik-kutu"><span>${e}</span><b>${d}</b></div>`;
  _sgEl('sgTakipKartlari').innerHTML = kart('Aktif Personel', hepsi.length) + kart('Geçerli', say('Geçerli')) + kart('Yaklaşıyor (' + SG_YAKLASIYOR_GUN + ' gün)', say('Yaklaşıyor')) + kart('Gecikmiş', say('Gecikmiş')) + kart('Muayene Kaydı Yok', say('Kayıt Yok'));
  const satirlar = _sgTakipSatirlari();
  _sgEl('sgTakipGovde').innerHTML = satirlar.map(s => `
    <tr>
      <td>${_sgK(s.personel.sicilNo || '—')}</td>
      <td>${_sgK(s.personel.adSoyad)}</td>
      <td>${_sgK(s.personel.bolum || '—')}</td>
      <td>${s.son ? _sgT(s.son.tarih) : '—'}</td>
      <td>${s.son ? _sgK(s.son.tur) + '<br>' + _sgRozet(s.son.sonuc) : '—'}${s.son && s.son.kisitlama ? `<div style="font-size:11.5px; color:#92400e;">⚠ ${_sgK(s.son.kisitlama)}</div>` : ''}</td>
      <td>${s.son && s.son.sonrakiTarih ? _sgT(s.son.sonrakiTarih) : '—'}</td>
      <td>${_sgRozet(s.durum)}</td>
      <td>${_sgYazabilir() ? `<button type="button" class="tablo-buton" data-muayene-ekle="${_sgK(s.personel.id)}">+ Muayene</button>` : ''}</td>
    </tr>`).join('');
  _sgBos('sgTakipBos', !satirlar.length, hepsi.length ? 'Filtreye uyan personel yok.' : 'Personel modülünde aktif personel yok. Önce personel ekleyin.');
  _sgEl('sgTakipGovde').querySelectorAll('[data-muayene-ekle]').forEach(b => b.addEventListener('click', () => sgMuayeneModalAc(null, b.dataset.muayeneEkle)));
}

// ---------------- MUAYENE KAYITLARI ----------------

const SG_MUAYENE_KOLONLARI = [
  { anahtar: 'tarih', baslik: 'Muayene Tarihi', esanlamlar: ['Tarih'] },
  { anahtar: 'sicilNo', baslik: 'Sicil No' },
  { anahtar: 'adSoyad', baslik: 'Ad Soyad', esanlamlar: ['Personel', 'Adı Soyadı'] },
  { anahtar: 'bolum', baslik: 'Bölüm' },
  { anahtar: 'tur', baslik: 'Muayene Türü', esanlamlar: ['Tür'] },
  { anahtar: 'sonuc', baslik: 'Sonuç' },
  { anahtar: 'kisitlama', baslik: 'Kısıtlama / Öneri', esanlamlar: ['Kısıtlama', 'Öneri'] },
  { anahtar: 'tetkikler', baslik: 'Tetkikler' },
  { anahtar: 'tetkikNotu', baslik: 'Tetkik Notu' },
  { anahtar: 'hekim', baslik: 'İşyeri Hekimi', esanlamlar: ['Hekim'] },
  { anahtar: 'sonrakiTarih', baslik: 'Sonraki Muayene', esanlamlar: ['Sonraki Muayene Tarihi'] },
  { anahtar: 'notlar', baslik: 'Notlar' },
  { anahtar: 'belgeVar', baslik: 'Belge' }
];
function _sgMuayeneDuz(m) {
  return Object.assign({}, m, { tarih: gunAyYil(m.tarih), sonrakiTarih: m.sonrakiTarih ? gunAyYil(m.sonrakiTarih) : '', tetkikler: (m.tetkikler || []).join(', '), belgeVar: m.belge ? 'Var' : '' });
}

function sgMuayeneCiz() {
  const l = sgMuayeneleriGetir(_sgEl('sgMuayeneArama').value, { tur: _sgEl('sgMuayeneTurFiltre').value, sonuc: _sgEl('sgMuayeneSonucFiltre').value });
  _sgEl('sgMuayeneGovde').innerHTML = l.map(m => `
    <tr>
      <td>${_sgT(m.tarih)}</td>
      <td>${_sgK(m.adSoyad)}${m.sicilNo ? `<div style="font-size:11px; color:var(--metin-soluk);">${_sgK(m.sicilNo)}</div>` : ''}</td>
      <td>${_sgK(m.bolum || '—')}</td>
      <td>${_sgK(m.tur)}</td>
      <td>${_sgRozet(m.sonuc)}${m.kisitlama ? `<div style="font-size:11.5px; color:#92400e;">⚠ ${_sgK(m.kisitlama)}</div>` : ''}</td>
      <td style="font-size:12px;">${_sgK((m.tetkikler || []).join(', ') || '—')}</td>
      <td>${m.sonrakiTarih ? _sgT(m.sonrakiTarih) : '—'}</td>
      <td>${_sgK(m.hekim || '—')}</td>
      <td>${m.belge ? `<a href="#" data-belge="${_sgK(m.id)}">📄 Aç</a>` : '—'}</td>
      <td style="white-space:nowrap;">
        <button type="button" class="tablo-buton" data-duzenle="${_sgK(m.id)}">${_sgYazabilir() ? 'Düzenle' : 'Görüntüle'}</button>
        ${_sgSilebilir() ? `<button type="button" class="tablo-buton sil" data-sil="${_sgK(m.id)}">Sil</button>` : ''}
      </td>
    </tr>`).join('');
  _sgBos('sgMuayeneBos', !l.length, sgMuayeneleriTumunuGetir().length ? 'Filtreye uyan muayene yok.' : 'Henüz muayene kaydı yok. "+ Yeni Muayene" ile ekleyin ya da Excel şablonuyla toplu aktarın.');
  const g = _sgEl('sgMuayeneGovde');
  g.querySelectorAll('[data-duzenle]').forEach(b => b.addEventListener('click', () => sgMuayeneModalAc(b.dataset.duzenle)));
  g.querySelectorAll('[data-belge]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const m = sgMuayeneleriTumunuGetir().find(x => x.id === a.dataset.belge);
    belgeDosyasiniAc(m && m.belge);
  }));
  g.querySelectorAll('[data-sil]').forEach(b => b.addEventListener('click', async () => {
    const m = sgMuayeneleriTumunuGetir().find(x => x.id === b.dataset.sil);
    if (!m || !(await onayModali(`${m.adSoyad} — ${gunAyYil(m.tarih)} tarihli ${m.tur} muayenesi silinsin mi?`))) return;
    if (sgMuayeneSil(m.id).basarili) sgMuayeneCiz();
  }));
}

function _sgBelgeOnizle() {
  _sgEl('sgmBelgeOnizleme').innerHTML = belgeOnizlemeHtml('sgmBelge', !!_sgMuayeneBelge);
  if (_sgMuayeneBelge) {
    _sgEl('sgmBelgeAcLink').addEventListener('click', e => { e.preventDefault(); belgeDosyasiniAc(_sgMuayeneBelge); });
    _sgEl('sgmBelgeKaldirBtn').addEventListener('click', () => { _sgMuayeneBelge = ''; _sgBelgeOnizle(); });
  }
}

let _sgSonrakiElle = false;
function _sgSonrakiOner() {
  const tarih = _sgEl('sgmTarih').value, tur = _sgEl('sgmTur').value;
  const tehlike = (_sgFirma && _sgFirma.tehlikeSinifi) || 'Tehlikeli';
  const oneri = sgSonrakiMuayeneOner(tarih, tur, tehlike);
  if (!_sgSonrakiElle || !_sgEl('sgmSonraki').value) _sgEl('sgmSonraki').value = oneri;
  _sgEl('sgmSonrakiNot').textContent = tur === 'İşten Ayrılış' ? 'İşten ayrılış muayenesinde sonraki tarih yok.' : `Öneri: ${tehlike} → ${sgPeriyotYili(tehlike)} yıl${oneri ? ' (' + gunAyYil(oneri) + ')' : ''}. Hekim daha kısa süre belirlediyse değiştirin.`;
}

function sgMuayeneModalAc(id, personelId) {
  const m = id ? sgMuayeneleriTumunuGetir().find(x => x.id === id) : null;
  _sgMuayeneId = m ? m.id : null;
  _sgPersonelSecenekleri(_sgEl('sgmPersonel'));
  _sgEl('sgMuayeneBaslik').textContent = m ? 'Muayene Kaydı' : 'Yeni Muayene';
  _sgEl('sgmPersonel').value = m ? (m.personelId || '') : (personelId || '');
  _sgEl('sgmAdSoyad').value = m && !m.personelId ? m.adSoyad : '';
  _sgPersonelDegisti('sgm')();
  _sgEl('sgmTarih').value = m ? m.tarih : _sgBugun();
  _sgEl('sgmTur').value = m ? m.tur : 'Periyodik';
  _sgEl('sgmSonuc').value = m ? m.sonuc : 'Çalışmaya Elverişli';
  _sgEl('sgmKisitlama').value = m ? m.kisitlama : '';
  _sgEl('sgmTetkikNotu').value = m ? m.tetkikNotu : '';
  _sgEl('sgmHekim').value = m ? m.hekim : _sgSonHekim();
  _sgEl('sgmNotlar').value = m ? m.notlar : '';
  SG_TETKIKLER.forEach((t, i) => { _sgEl('sgmTetkik' + i).checked = !!(m && (m.tetkikler || []).includes(t)); });
  _sgMuayeneBelge = m ? (m.belge || '') : '';
  _sgBelgeOnizle();
  _sgSonrakiElle = !!m;
  _sgEl('sgmSonraki').value = m ? (m.sonrakiTarih || '') : '';
  _sgSonrakiOner();
  _sgEl('sgmSonraki').oninput = () => { _sgSonrakiElle = true; };
  _sgHatalariGoster('sgm', {});
  _sgEl('sgmKaydetBtn').style.display = _sgYazabilir() ? '' : 'none';
  _sgModal('sgMuayeneKatman', true);
}

function _sgSonHekim() {
  const son = sgMuayeneleriTumunuGetir().filter(m => m.hekim).sort((a, b) => (b.olusturmaTarihi || '').localeCompare(a.olusturmaTarihi || ''))[0];
  return son ? son.hekim : '';
}

function sgMuayeneModalKapat() { _sgModal('sgMuayeneKatman', false); _sgMuayeneId = null; }

function sgMuayeneKaydetTikla() {
  const v = {
    personelId: _sgEl('sgmPersonel').value,
    adSoyad: _sgEl('sgmAdSoyad').value,
    tarih: _sgEl('sgmTarih').value,
    tur: _sgEl('sgmTur').value,
    sonuc: _sgEl('sgmSonuc').value,
    kisitlama: _sgEl('sgmKisitlama').value,
    tetkikler: SG_TETKIKLER.filter((t, i) => _sgEl('sgmTetkik' + i).checked),
    tetkikNotu: _sgEl('sgmTetkikNotu').value,
    hekim: _sgEl('sgmHekim').value,
    sonrakiTarih: _sgEl('sgmSonraki').value,
    notlar: _sgEl('sgmNotlar').value,
    belge: _sgMuayeneBelge
  };
  if (_sgMuayeneId) {
    const eski = sgMuayeneleriTumunuGetir().find(x => x.id === _sgMuayeneId);
    if (eski) v.olusturmaTarihi = eski.olusturmaTarihi;
  }
  const s = sgMuayeneKaydet(v, _sgMuayeneId);
  if (!s.basarili) { _sgHatalariGoster('sgm', s.hatalar); return; }
  sgMuayeneModalKapat();
  sgYenidenCiz();
}

// ---------------- REVİR ----------------

const SG_REVIR_KOLONLARI = [
  { anahtar: 'tarih', baslik: 'Tarih' }, { anahtar: 'saat', baslik: 'Saat' }, { anahtar: 'adSoyad', baslik: 'Ad Soyad' }, { anahtar: 'bolum', baslik: 'Bölüm' },
  { anahtar: 'sikayetGrubu', baslik: 'Şikayet Grubu' }, { anahtar: 'sikayet', baslik: 'Şikayet' }, { anahtar: 'bulgu', baslik: 'Bulgu / Ön Tanı' },
  { anahtar: 'islem', baslik: 'Yapılan İşlem' }, { anahtar: 'ilac', baslik: 'Verilen İlaç' }, { anahtar: 'sonuc', baslik: 'Sonuç' },
  { anahtar: 'istirahatGun', baslik: 'İstirahat (gün)' }, { anahtar: 'isKazasi', baslik: 'İş Kazası' }, { anahtar: 'uygulayan', baslik: 'Uygulayan' }
];
function _sgRevirDuz(r) { return Object.assign({}, r, { tarih: gunAyYil(r.tarih), istirahatGun: r.istirahatGun == null ? '' : r.istirahatGun, isKazasi: r.isKazasiMi ? 'Evet' : '' }); }
function _sgRevirListesi() { return sgReviriGetir(_sgEl('sgRevirArama').value, { ay: _sgEl('sgRevirAy').value, sonuc: _sgEl('sgRevirSonucFiltre').value }); }

function sgRevirCiz() {
  const l = _sgRevirListesi();
  _sgEl('sgRevirGovde').innerHTML = l.map(r => `
    <tr>
      <td style="white-space:nowrap;">${_sgT(r.tarih)}${r.saat ? ' ' + _sgK(r.saat) : ''}</td>
      <td>${_sgK(r.adSoyad)}${r.isKazasiMi ? ' <span class="sg-rozet sg-gecikmis">İş kazası</span>' : ''}</td>
      <td>${_sgK(r.bolum || '—')}</td>
      <td>${r.sikayetGrubu ? `<b style="font-size:12px;">${_sgK(r.sikayetGrubu)}</b><br>` : ''}${_sgK(r.sikayet)}</td>
      <td style="font-size:12.5px;">${_sgK(r.islem || '—')}${r.ilac ? `<div style="color:var(--metin-soluk);">💊 ${_sgK(r.ilac)}</div>` : ''}</td>
      <td>${_sgRozet(r.sonuc)}</td>
      <td>${r.istirahatGun ? r.istirahatGun + ' gün' : '—'}</td>
      <td style="white-space:nowrap;">
        <button type="button" class="tablo-buton" data-duzenle="${_sgK(r.id)}">${_sgYazabilir() ? 'Düzenle' : 'Görüntüle'}</button>
        ${_sgSilebilir() ? `<button type="button" class="tablo-buton sil" data-sil="${_sgK(r.id)}">Sil</button>` : ''}
      </td>
    </tr>`).join('');
  _sgBos('sgRevirBos', !l.length, sgReviriTumunuGetir().length ? 'Filtreye uyan başvuru yok.' : 'Henüz revir başvurusu yok. "+ Yeni Başvuru" ile ekleyin.');
  const g = _sgEl('sgRevirGovde');
  g.querySelectorAll('[data-duzenle]').forEach(b => b.addEventListener('click', () => sgRevirModalAc(b.dataset.duzenle)));
  g.querySelectorAll('[data-sil]').forEach(b => b.addEventListener('click', async () => {
    const r = sgReviriTumunuGetir().find(x => x.id === b.dataset.sil);
    if (!r || !(await onayModali(`${r.adSoyad} — ${gunAyYil(r.tarih)} tarihli revir başvurusu silinsin mi?`))) return;
    if (sgRevirSil(r.id).basarili) sgRevirCiz();
  }));
}

function sgRevirModalAc(id) {
  const r = id ? sgReviriTumunuGetir().find(x => x.id === id) : null;
  _sgRevirId = r ? r.id : null;
  _sgPersonelSecenekleri(_sgEl('sgrPersonel'));
  _sgEl('sgRevirBaslik').textContent = r ? 'Revir Başvurusu' : 'Yeni Revir Başvurusu';
  _sgEl('sgrPersonel').value = r ? (r.personelId || '') : '';
  _sgEl('sgrAdSoyad').value = r && !r.personelId ? r.adSoyad : '';
  _sgPersonelDegisti('sgr')();
  const simdi = new Date();
  _sgEl('sgrTarih').value = r ? r.tarih : _sgBugun();
  _sgEl('sgrSaat').value = r ? r.saat : String(simdi.getHours()).padStart(2, '0') + ':' + String(simdi.getMinutes()).padStart(2, '0');
  _sgEl('sgrSikayetGrubu').value = r ? (r.sikayetGrubu || '') : '';
  _sgEl('sgrBolum').value = r ? r.bolum : '';
  _sgEl('sgrSikayet').value = r ? r.sikayet : '';
  _sgEl('sgrBulgu').value = r ? r.bulgu : '';
  _sgEl('sgrIslem').value = r ? r.islem : '';
  _sgEl('sgrIlac').value = r ? r.ilac : '';
  _sgEl('sgrSonuc').value = r ? r.sonuc : 'İşe Döndü';
  _sgEl('sgrIstirahat').value = r && r.istirahatGun != null ? r.istirahatGun : '';
  _sgEl('sgrIsKazasi').checked = !!(r && r.isKazasiMi);
  _sgEl('sgrIsKazasiNot').style.display = _sgEl('sgrIsKazasi').checked ? '' : 'none';
  _sgEl('sgrUygulayan').value = r ? r.uygulayan : '';
  _sgHatalariGoster('sgr', {});
  _sgEl('sgrKaydetBtn').style.display = _sgYazabilir() ? '' : 'none';
  _sgModal('sgRevirKatman', true);
}

function sgRevirModalKapat() { _sgModal('sgRevirKatman', false); _sgRevirId = null; }

function sgRevirKaydetTikla() {
  const v = {
    personelId: _sgEl('sgrPersonel').value, adSoyad: _sgEl('sgrAdSoyad').value,
    tarih: _sgEl('sgrTarih').value, saat: _sgEl('sgrSaat').value,
    sikayetGrubu: _sgEl('sgrSikayetGrubu').value, bolum: _sgEl('sgrBolum').value,
    sikayet: _sgEl('sgrSikayet').value, bulgu: _sgEl('sgrBulgu').value, islem: _sgEl('sgrIslem').value, ilac: _sgEl('sgrIlac').value,
    sonuc: _sgEl('sgrSonuc').value, istirahatGun: _sgEl('sgrIstirahat').value,
    isKazasiMi: _sgEl('sgrIsKazasi').checked, uygulayan: _sgEl('sgrUygulayan').value
  };
  if (_sgRevirId) {
    const eski = sgReviriTumunuGetir().find(x => x.id === _sgRevirId);
    if (eski) v.olusturmaTarihi = eski.olusturmaTarihi;
  }
  const s = sgRevirKaydet(v, _sgRevirId);
  if (!s.basarili) { _sgHatalariGoster('sgr', s.hatalar); return; }
  sgRevirModalKapat();
  sgYenidenCiz();
}

// ---------------- AŞI ----------------

const SG_ASI_KOLONLARI = [
  { anahtar: 'tarih', baslik: 'Tarih' }, { anahtar: 'sezon', baslik: 'Sezon' },
  { anahtar: 'sicilNo', baslik: 'Sicil No' }, { anahtar: 'adSoyad', baslik: 'Ad Soyad', esanlamlar: ['Personel'] }, { anahtar: 'bolum', baslik: 'Bölüm' },
  { anahtar: 'asiTuru', baslik: 'Aşı', esanlamlar: ['Aşı Türü'] }, { anahtar: 'doz', baslik: 'Doz' }, { anahtar: 'durum', baslik: 'Durum' },
  { anahtar: 'lotNo', baslik: 'Lot No', esanlamlar: ['Seri No', 'Lot / Seri No'] }, { anahtar: 'sonrakiDozTarihi', baslik: 'Sonraki Doz', esanlamlar: ['Sonraki Doz Tarihi'] },
  { anahtar: 'uygulayan', baslik: 'Uygulayan' }, { anahtar: 'notlar', baslik: 'Notlar' }
];
function _sgAsiDuz(a) {
  const p = a.personelId && typeof personelIdIleGetirRepo === 'function' ? personelIdIleGetirRepo(a.personelId) : null;
  return Object.assign({}, a, { tarih: gunAyYil(a.tarih), sezon: a.asiTuru === 'Grip (İnfluenza)' ? sgAsiSezonu(a.tarih) : '', sicilNo: p ? (p.sicilNo || '') : '', sonrakiDozTarihi: a.sonrakiDozTarihi ? gunAyYil(a.sonrakiDozTarihi) : '' });
}

function sgAsiCiz() {
  const sel = _sgEl('sgSezon');
  const onceki = sel.value;
  const sezonlar = sgSezonlariGetir();
  sel.innerHTML = sezonlar.map(s => `<option>${s}</option>`).join('');
  sel.value = sezonlar.includes(onceki) ? onceki : sezonlar[0];
  const k = sgGripKapsamasi(sel.value);
  const kart = (e, d) => `<div class="istatistik-kutu"><span>${e}</span><b>${d}</b></div>`;
  _sgEl('sgGripKartlari').innerHTML = kart('Aşılanma Oranı', '%' + k.oran) + kart('Yapıldı', k.yapildi) + kart('Reddetti', k.reddetti) + kart('Tıbbi Engel', k.engel) + kart('Kayıt Yok', k.kayitYok) + (k.personelDisi ? kart('Personel Dışı', k.personelDisi) : '');
  _sgEl('sgGripHepsi').checked = false;
  _sgEl('sgGripGovde').innerHTML = k.satirlar.map(s => `
    <tr>
      <td><input type="checkbox" value="${_sgK(s.personel.id)}" style="width:auto; margin:0;" ${s.kayit || !_sgYazabilir() ? 'disabled' : ''}></td>
      <td>${_sgK(s.personel.sicilNo || '—')}</td>
      <td>${_sgK(s.personel.adSoyad)}</td>
      <td>${_sgK(s.personel.bolum || '—')}</td>
      <td>${_sgRozet(s.durum)}</td>
      <td>${s.kayit ? _sgT(s.kayit.tarih) : '—'}</td>
      <td>${s.kayit ? _sgK(s.kayit.lotNo || '—') : '—'}</td>
    </tr>`).join('');
  _sgBos('sgGripBos', !k.satirlar.length, 'Personel modülünde aktif personel yok.');
  _sgAsiListesiCiz();
}

function _sgAsiListesiCiz() {
  const l = sgAsilariGetir(_sgEl('sgAsiArama').value, { asiTuru: _sgEl('sgAsiTurFiltre').value });
  _sgEl('sgAsiGovde').innerHTML = l.map(a => `
    <tr>
      <td>${_sgT(a.tarih)}</td>
      <td>${_sgK(a.adSoyad)}</td>
      <td>${_sgK(a.bolum || '—')}</td>
      <td>${_sgK(a.asiTuru)}${a.asiTuru === 'Grip (İnfluenza)' ? `<div style="font-size:11px; color:var(--metin-soluk);">${sgAsiSezonu(a.tarih)}</div>` : ''}</td>
      <td>${_sgK(a.doz || '—')}</td>
      <td>${_sgRozet(a.durum)}</td>
      <td>${_sgK(a.lotNo || '—')}</td>
      <td>${a.sonrakiDozTarihi ? _sgT(a.sonrakiDozTarihi) : '—'}</td>
      <td>${_sgK(a.uygulayan || '—')}</td>
      <td style="white-space:nowrap;">
        <button type="button" class="tablo-buton" data-duzenle="${_sgK(a.id)}">${_sgYazabilir() ? 'Düzenle' : 'Görüntüle'}</button>
        ${_sgSilebilir() ? `<button type="button" class="tablo-buton sil" data-sil="${_sgK(a.id)}">Sil</button>` : ''}
      </td>
    </tr>`).join('');
  _sgBos('sgAsiBos', !l.length, sgAsilariTumunuGetir().length ? 'Filtreye uyan aşı kaydı yok.' : 'Henüz aşı kaydı yok.');
  const g = _sgEl('sgAsiGovde');
  g.querySelectorAll('[data-duzenle]').forEach(b => b.addEventListener('click', () => sgAsiModalAc(b.dataset.duzenle)));
  g.querySelectorAll('[data-sil]').forEach(b => b.addEventListener('click', async () => {
    const a = sgAsilariTumunuGetir().find(x => x.id === b.dataset.sil);
    if (!a || !(await onayModali(`${a.adSoyad} — ${gunAyYil(a.tarih)} tarihli ${a.asiTuru} kaydı silinsin mi?`))) return;
    if (sgAsiSil(a.id).basarili) sgAsiCiz();
  }));
}

function sgAsiModalAc(id) {
  const a = id ? sgAsilariTumunuGetir().find(x => x.id === id) : null;
  _sgAsiId = a ? a.id : null;
  _sgPersonelSecenekleri(_sgEl('sgaPersonel'));
  _sgEl('sgAsiBaslik').textContent = a ? 'Aşı Kaydı' : 'Yeni Aşı Kaydı';
  _sgEl('sgaPersonel').value = a ? (a.personelId || '') : '';
  _sgEl('sgaAdSoyad').value = a && !a.personelId ? a.adSoyad : '';
  _sgPersonelDegisti('sga')();
  _sgEl('sgaTur').value = a ? a.asiTuru : 'Grip (İnfluenza)';
  _sgEl('sgaDurum').value = a ? a.durum : 'Yapıldı';
  _sgEl('sgaTarih').value = a ? a.tarih : _sgBugun();
  _sgEl('sgaDoz').value = a ? a.doz : '';
  _sgEl('sgaLot').value = a ? a.lotNo : '';
  _sgEl('sgaSonraki').value = a ? a.sonrakiDozTarihi : '';
  _sgEl('sgaUygulayan').value = a ? a.uygulayan : '';
  _sgEl('sgaNotlar').value = a ? a.notlar : '';
  _sgHatalariGoster('sga', {});
  _sgEl('sgaKaydetBtn').style.display = _sgYazabilir() ? '' : 'none';
  _sgModal('sgAsiKatman', true);
}

function sgAsiModalKapat() { _sgModal('sgAsiKatman', false); _sgAsiId = null; }

function sgAsiKaydetTikla() {
  const v = {
    personelId: _sgEl('sgaPersonel').value, adSoyad: _sgEl('sgaAdSoyad').value,
    asiTuru: _sgEl('sgaTur').value, durum: _sgEl('sgaDurum').value, tarih: _sgEl('sgaTarih').value,
    doz: _sgEl('sgaDoz').value, lotNo: _sgEl('sgaLot').value, sonrakiDozTarihi: _sgEl('sgaSonraki').value,
    uygulayan: _sgEl('sgaUygulayan').value, notlar: _sgEl('sgaNotlar').value
  };
  if (_sgAsiId) {
    const eski = sgAsilariTumunuGetir().find(x => x.id === _sgAsiId);
    if (eski) v.olusturmaTarihi = eski.olusturmaTarihi;
  }
  const s = sgAsiKaydet(v, _sgAsiId);
  if (!s.basarili) { _sgHatalariGoster('sga', s.hatalar); return; }
  sgAsiModalKapat();
  sgAsiCiz();
}

function _sgSeciliGripPersonelleri() {
  return Array.from(document.querySelectorAll('#sgGripGovde input[type=checkbox]:checked')).map(c => c.value);
}

function sgTopluAsiAc() {
  const secili = _sgSeciliGripPersonelleri();
  if (!secili.length) { alert('Önce "Grip aşısı kapsaması" tablosundan aşı yapılan personeli işaretleyin (başlıktaki kutu, kaydı olmayanların hepsini seçer).'); return; }
  _sgEl('sgtBilgi').textContent = `${secili.length} personele ${_sgEl('sgSezon').value} sezonu grip aşısı kaydı açılacak.`;
  _sgEl('sgtTarih').value = _sgBugun();
  _sgEl('sgtDurum').value = 'Yapıldı';
  _sgEl('sgtLot').value = '';
  _sgEl('sgtUygulayan').value = '';
  _sgEl('sgtHata').textContent = '';
  _sgModal('sgTopluKatman', true);
}

async function sgTopluAsiKaydetTikla() {
  const tarih = _sgEl('sgtTarih').value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tarih)) { _sgEl('sgtHata').textContent = 'Tarih zorunludur.'; return; }
  const btn = _sgEl('sgtKaydetBtn');
  btn.disabled = true;
  try {
    const s = await sgAsiTopluKaydet(_sgSeciliGripPersonelleri(), { asiTuru: 'Grip (İnfluenza)', tarih, durum: _sgEl('sgtDurum').value, lotNo: _sgEl('sgtLot').value, uygulayan: _sgEl('sgtUygulayan').value, doz: '1' });
    if (!s.basarili) { _sgEl('sgtHata').textContent = 'Kayıt yazılamadı. Bağlantınızı kontrol edip tekrar deneyin.'; return; }
    _sgModal('sgTopluKatman', false);
    _sgEl('sgSezon').value = sgAsiSezonu(tarih);
    sgAsiCiz();
    alert(`${s.eklenen} aşı kaydı eklendi.` + (s.atlanan ? ` ${s.atlanan} kişi bu sezon zaten kayıtlı olduğu için atlandı.` : ''));
  } finally {
    btn.disabled = false;
  }
}

// ---------------- EXCEL İÇE AKTAR ----------------

function _sgPersoneliBul(satir) {
  const tumu = personelleriGetir('', false).concat(personelleriGetir('', true));
  const sicil = String(satir.sicilNo || '').trim();
  const ad = String(satir.adSoyad || '').trim().toLocaleLowerCase('tr');
  return (sicil && tumu.find(p => String(p.sicilNo || '').trim() === sicil)) || (ad && tumu.find(p => p.adSoyad.toLocaleLowerCase('tr') === ad)) || null;
}

function _sgSecimEsle(deger, liste) {
  const d = String(deger || '').trim().toLocaleLowerCase('tr');
  if (!d) return '';
  return liste.find(x => x.toLocaleLowerCase('tr') === d) || liste.find(x => x.toLocaleLowerCase('tr').startsWith(d) || d.startsWith(x.toLocaleLowerCase('tr').split(' ')[0])) || '';
}

function _sgIceAktar(e, tip) {
  const dosya = e.target.files[0];
  e.target.value = '';
  if (!dosya) return;
  const kolonlar = tip === 'muayene' ? SG_MUAYENE_KOLONLARI : SG_ASI_KOLONLARI;
  const tehlike = (_sgFirma && _sgFirma.tehlikeSinifi) || 'Tehlikeli';
  excelIceAktar(dosya, kolonlar, (satirlar, hataMesaji) => {
    if (hataMesaji) { alert(hataMesaji); return; }
    const ekle = satir => {
      const p = _sgPersoneliBul(satir);
      const ortak = { personelId: p ? p.id : '', adSoyad: p ? p.adSoyad : satir.adSoyad, sicilNo: satir.sicilNo, bolum: satir.bolum, tarih: excelTarihiNormallestir(satir.tarih) };
      if (tip === 'muayene') {
        const tur = _sgSecimEsle(satir.tur, SG_MUAYENE_TURLERI) || 'Periyodik';
        const tetkikler = String(satir.tetkikler || '').split(/[,;]/).map(t => _sgSecimEsle(t, SG_TETKIKLER)).filter(Boolean);
        const sonraki = excelTarihiNormallestir(satir.sonrakiTarih) || sgSonrakiMuayeneOner(ortak.tarih, tur, tehlike);
        return sgMuayeneKaydet(Object.assign(ortak, { tur, sonuc: _sgSecimEsle(satir.sonuc, SG_MUAYENE_SONUCLARI) || 'Çalışmaya Elverişli', kisitlama: satir.kisitlama, tetkikler, tetkikNotu: satir.tetkikNotu, hekim: satir.hekim, sonrakiTarih: sonraki, notlar: satir.notlar }), null);
      }
      return sgAsiKaydet(Object.assign(ortak, { asiTuru: _sgSecimEsle(satir.asiTuru, SG_ASI_TURLERI) || (satir.asiTuru ? 'Diğer' : 'Grip (İnfluenza)'), durum: _sgSecimEsle(satir.durum, SG_ASI_DURUMLARI) || 'Yapıldı', doz: satir.doz, lotNo: satir.lotNo, sonrakiDozTarihi: excelTarihiNormallestir(satir.sonrakiDozTarihi), uygulayan: satir.uygulayan, notlar: satir.notlar }), null);
    };
    const sonuc = excelToplulIceAktarSonucOzetle(satirlar, ekle);
    alert(excelIceAktarOzetMesaji(sonuc));
    sgYenidenCiz();
  });
}

// ---------------- ÖZET ----------------

function sgOzetCiz() {
  const o = sgOzetHesapla(_sgEl('sgOzetYil').value);
  const kart = (e, d) => `<div class="istatistik-kutu"><span>${e}</span><b>${d}</b></div>`;
  const dagilim = (baslik, satirlar) => `
    <div class="kart" style="margin-bottom:14px;">
      <h3 style="margin:0 0 8px; font-size:14px;">${baslik}</h3>
      ${satirlar.length ? satirlar.map(([k, v]) => `<div style="display:flex; justify-content:space-between; font-size:13px; padding:6px 0; border-bottom:1px solid var(--kenarlik);"><span>${_sgK(k)}</span><strong>${v}</strong></div>`).join('') : '<div style="font-size:13px; color:var(--metin-soluk);">Veri yok.</div>'}
    </div>`;
  const enCok = Math.max(1, ...o.aylik);
  const aylar = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  _sgEl('sgOzetKutusu').innerHTML = `
    <h3 style="font-size:14px; margin:6px 0;">Muayene durumu (bugün itibarıyla)</h3>
    <div class="istatistik-grid">
      ${kart('Aktif Personel', o.personel)}${kart('Muayenesi Geçerli', o.gecerli)}${kart('Yaklaşıyor', o.yaklasiyor)}${kart('Gecikmiş', o.gecikmis)}${kart('Kaydı Yok', o.kayitYok)}
    </div>
    <h3 style="font-size:14px; margin:16px 0 6px;">${o.yil} yılı</h3>
    <div class="istatistik-grid">
      ${kart('Yapılan Muayene', o.muayeneSayisi)}${kart('Kısıtlı / Elverişsiz', o.kisitli)}${kart('Revir Başvurusu', o.revirSayisi)}${kart('Verilen İstirahat (gün)', o.istirahatGun)}${kart('Hastaneye Sevk', o.sevk)}${kart('İş Kazası Kaynaklı', o.isKazasi)}
    </div>
    <div class="kart" style="margin:14px 0;">
      <h3 style="margin:0 0 8px; font-size:14px;">Aylık revir başvurusu</h3>
      <div class="sg-cubuk">${o.aylik.map(v => `<div style="height:${Math.round(v * 100 / enCok)}%;"><span>${v || ''}</span></div>`).join('')}</div>
      <div class="sg-cubuk-etiket">${aylar.map(a => `<span>${a}</span>`).join('')}</div>
    </div>
    <div class="modul-grid" style="grid-template-columns: repeat(auto-fill, minmax(260px,1fr));">
      <div>${dagilim('Şikayet gruplarına göre', o.sikayetler)}</div>
      <div>${dagilim('Bölümlere göre revir başvurusu', o.bolumler)}</div>
      <div>${dagilim('Muayene türlerine göre', o.muayeneTurleri)}</div>
    </div>
    <div class="kart">
      <h3 style="margin:0 0 8px; font-size:14px;">Grip aşısı — ${sgAsiSezonu(_sgBugun())} sezonu</h3>
      <div style="font-size:13px;">Aşılanma oranı <b>%${o.grip.oran}</b> (${o.grip.yapildi} / ${o.grip.toplam}) · Reddeden ${o.grip.reddetti} · Tıbbi engel ${o.grip.engel} · Kaydı yok ${o.grip.kayitYok}</div>
    </div>`;
}
