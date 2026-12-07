// Kontrol / ölçüm firmasına verilecek listeler:
//  - Periyodik kontrol ekipman listesi (kategori, bölüm, durum ve tarih süzgeçli)
//  - İş hijyeni ölçüm noktası listesi (önceki raporlardaki yer / görev noktaları)
// Çıktı: Yazdır (PDF) ve Excel. Muayene firmasından teklif / iş emri istemek için.

function _flKacir(v) { return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }

function _flModalAc(html) {
  let katman = document.getElementById('flModalKatman');
  if (!katman) {
    katman = document.createElement('div');
    katman.className = 'modal-katman'; katman.id = 'flModalKatman';
    katman.innerHTML = '<div class="modal-kutu" id="flModalKutu" style="max-width:720px;"></div>';
    document.body.appendChild(katman);
  }
  document.getElementById('flModalKutu').innerHTML = html + '<button type="button" class="tablo-buton" id="flKapat" style="position:absolute; top:20px; right:24px;">✕</button>';
  document.getElementById('flKapat').onclick = _flModalKapat;
  katman.classList.add('acik');
}
function _flModalKapat() { const k = document.getElementById('flModalKatman'); if (k) k.classList.remove('acik'); }

function _flCokluSecim(id, secenekler) {
  return `<div id="${id}" class="fl-coklu">${secenekler.map(s => `<label><input type="checkbox" value="${_flKacir(s)}" style="width:auto;margin:0;"> ${_flKacir(s)}</label>`).join('')}</div>`;
}
function _flSecilenler(id) { return Array.from(document.querySelectorAll(`#${id} input:checked`)).map(c => c.value); }

// ===================== EKİPMAN LİSTESİ =====================

function _flEkipmanSatirlari(f) {
  const kontroller = periyodikKontrolTumunuGetir();
  const sonKontrol = {};
  kontroller.forEach(k => { if (!sonKontrol[k.ekipmanId] || k.kontrolTarihi > sonKontrol[k.ekipmanId].kontrolTarihi) sonKontrol[k.ekipmanId] = k; });
  let liste = periyodikEkipmanlariGetir('', {}).filter(e => !['Pasif', 'Hurda'].includes(e.durum));
  if (f.kategoriler.length) liste = liste.filter(e => f.kategoriler.includes(e.kategori));
  if (f.bolumler.length) liste = liste.filter(e => f.bolumler.includes(e.bolum));
  if (f.durumlar.length) liste = liste.filter(e => f.durumlar.includes(e.durumGoruntu) || (f.durumlar.includes('Kontrol kaydı yok') && !e.sonKontrolTarihi));
  if (f.sonTarih) liste = liste.filter(e => !e.sonrakiKontrolTarihi || e.sonrakiKontrolTarihi <= f.sonTarih);
  liste.sort((a, b) => String(a.kategori).localeCompare(String(b.kategori), 'tr') || String(a.bolum).localeCompare(String(b.bolum), 'tr') || String(a.ekipmanNo).localeCompare(String(b.ekipmanNo)));
  return liste.map((e, i) => {
    const k = sonKontrol[e.id];
    return {
      sira: i + 1, ekipmanNo: e.ekipmanNo, ad: e.ad, kategori: e.kategori,
      markaModel: [e.marka, e.model].filter(Boolean).join(' / '), seriNo: e.seriNo, imalYili: e.imalYili,
      yer: [e.bolum, e.lokasyon].filter(Boolean).join(' / '), periyot: e.periyotAy ? e.periyotAy + ' ay' : '',
      sonKontrol: e.sonKontrolTarihi ? gunAyYil(e.sonKontrolTarihi) : '', sonSonuc: k ? k.sonuc : '', sonFirma: k ? k.firma : '', sonRapor: k ? k.raporNo : '',
      sonraki: e.sonrakiKontrolTarihi ? gunAyYil(e.sonrakiKontrolTarihi) : '', durum: e.durumGoruntu, teknik: e.notlar || ''
    };
  });
}

const _FL_EKIPMAN_KOLONLARI = [
  { baslik: 'Sıra', anahtar: 'sira' }, { baslik: 'Ekipman No', anahtar: 'ekipmanNo' }, { baslik: 'Ekipman', anahtar: 'ad' }, { baslik: 'Kategori', anahtar: 'kategori' },
  { baslik: 'Marka / Model', anahtar: 'markaModel' }, { baslik: 'Seri No', anahtar: 'seriNo' }, { baslik: 'İmal Yılı', anahtar: 'imalYili' },
  { baslik: 'Bölüm / Yer', anahtar: 'yer' }, { baslik: 'Periyot', anahtar: 'periyot' }, { baslik: 'Son Kontrol', anahtar: 'sonKontrol' },
  { baslik: 'Son Sonuç', anahtar: 'sonSonuc' }, { baslik: 'Sonraki Kontrol', anahtar: 'sonraki' }, { baslik: 'Teknik Bilgi / Kapasite', anahtar: 'teknik' }
];
const _FL_EKIPMAN_EK_KOLONLAR = [{ baslik: 'Son Kontrol Firması', anahtar: 'sonFirma' }, { baslik: 'Son Rapor No', anahtar: 'sonRapor' }, { baslik: 'Durum', anahtar: 'durum' }];

function periyodikFirmaListesiAc() {
  const ekipmanlar = periyodikEkipmanTumunuGetir();
  const kategoriler = [...new Set(ekipmanlar.map(e => e.kategori).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
  const bolumler = [...new Set(ekipmanlar.map(e => e.bolum).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
  const durumlar = ['Süresi Geçti', 'Yaklaşıyor', 'Uygun Değil', 'Aktif', 'Kontrol kaydı yok'];
  const ucAySonra = periyodikTarihAyEkle(bugunIso(), 3);
  _flModalAc(`
    <h3>Kontrol Firması Ekipman Listesi</h3>
    <p style="font-size:12.5px;color:var(--metin-soluk);margin-top:-8px;">Muayene firmasından teklif veya iş emri için ekipman listesi hazırlar. Seçim yapmadığınız süzgeç "tümü" sayılır; pasif/hurda ekipmanlar listeye girmez.</p>
    <div class="form-bolum-baslik">Kategori</div>${_flCokluSecim('flKat', kategoriler)}
    <div class="form-bolum-baslik">Bölüm</div>${_flCokluSecim('flBol', bolumler)}
    <div class="form-bolum-baslik">Durum</div>${_flCokluSecim('flDur', durumlar)}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:0 12px;margin-top:8px;">
      <div><label>Sonraki kontrolü şu tarihe kadar olanlar</label><input type="date" id="flSonTarih" placeholder=""><div style="font-size:11px;color:var(--metin-soluk);margin-top:-8px;">Boş: tarih süzgeci yok. <a href="#" id="flUcAy">3 ay içinde</a></div></div>
      <div><label>Liste başlığı</label><input id="flBaslik" value="Periyodik Kontrol Ekipman Listesi"></div>
    </div>
    <label>Firmaya not (listenin üstüne yazılır)</label><textarea id="flNot" rows="2" placeholder="ör. Aşağıdaki ekipmanların periyodik kontrolleri için teklifinizi rica ederiz."></textarea>
    <label style="display:flex;gap:6px;align-items:center;font-weight:500;"><input type="checkbox" id="flEkKolon" style="width:auto;margin:0;"> Son kontrol firması, rapor no ve durum sütunlarını da ekle</label>
    <div id="flSayi" style="font-size:13px;font-weight:700;margin:8px 0;"></div>
    <div style="display:flex;gap:8px;"><button type="button" class="birincil" id="flYazdir" style="width:auto;">🖨 Yazdır / PDF</button><button type="button" class="ikincil" id="flExcel">Excel</button></div>`);
  const filtre = () => ({ kategoriler: _flSecilenler('flKat'), bolumler: _flSecilenler('flBol'), durumlar: _flSecilenler('flDur'), sonTarih: document.getElementById('flSonTarih').value });
  const say = () => { document.getElementById('flSayi').textContent = _flEkipmanSatirlari(filtre()).length + ' ekipman listelenecek'; };
  document.querySelectorAll('#flModalKutu input').forEach(i => i.addEventListener('change', say));
  document.getElementById('flUcAy').onclick = e => { e.preventDefault(); document.getElementById('flSonTarih').value = ucAySonra; say(); };
  say();
  const kolonlar = () => document.getElementById('flEkKolon').checked ? _FL_EKIPMAN_KOLONLARI.concat(_FL_EKIPMAN_EK_KOLONLAR) : _FL_EKIPMAN_KOLONLARI;
  const altBilgi = () => {
    const firma = (aktifFirmaGetir() || {}).ad || '';
    const not = document.getElementById('flNot').value.trim();
    return `${_flKacir(firma)} · Liste tarihi ${gunAyYil(bugunIso())}${not ? '<br>' + _flKacir(not) : ''}`;
  };
  document.getElementById('flYazdir').onclick = () => {
    const s = _flEkipmanSatirlari(filtre());
    if (!s.length) { alert('Seçime uyan ekipman yok.'); return; }
    _flModalKapat();
    raporListesiYazdir(document.getElementById('flBaslik').value.trim() || 'Periyodik Kontrol Ekipman Listesi', altBilgi(), kolonlar(), s);
  };
  document.getElementById('flExcel').onclick = () => {
    const s = _flEkipmanSatirlari(filtre());
    if (!s.length) { alert('Seçime uyan ekipman yok.'); return; }
    excelDisaAktar(s, kolonlar(), 'kontrol_firmasi_ekipman_listesi.xlsx');
  };
}

// ===================== İŞ HİJYENİ ÖLÇÜM NOKTALARI =====================

// Önceki ölçümlerden benzersiz ölçüm noktaları: kişisel parametrelerde yer + görev,
// ortam parametrelerinde yer + nokta tanımı (görev alanı). Her noktanın en son ölçümü esas alınır.
function _flHijyenNoktalari(f) {
  const noktalar = new Map();
  hijyenOlcumleriTumunuGetir().forEach(o => {
    if (f.parametreler.length && !f.parametreler.includes(o.parametre)) return;
    const p = hijyenParametreBilgisi(o.parametre);
    const yer = String(o.yer || '').trim(), gorev = String(o.gorev || '').trim();
    const anahtar = [o.parametre, yer.toLocaleLowerCase('tr'), gorev.toLocaleLowerCase('tr')].join('|');
    const n = noktalar.get(anahtar);
    if (!n) noktalar.set(anahtar, { o, adet: 1, p, uygunDegil: o.uygunluk === 'Uygun Değil' ? 1 : 0 });
    else {
      n.adet++; if (o.uygunluk === 'Uygun Değil') n.uygunDegil++;
      if (String(o.tarih) > String(n.o.tarih)) n.o = o;
    }
  });
  let liste = [...noktalar.values()];
  if (f.sadeceUygunDegil) liste = liste.filter(n => n.o.uygunluk === 'Uygun Değil' || n.o.uygunluk === 'Eylem Değeri Aşıldı');
  liste.sort((a, b) => HIJYEN_PARAMETRELERI.indexOf(a.p) - HIJYEN_PARAMETRELERI.indexOf(b.p) || String(a.o.yer).localeCompare(String(b.o.yer), 'tr', { numeric: true }) || String(a.o.gorev).localeCompare(String(b.o.gorev), 'tr'));
  if (f.ozet) {
    // Alan bazında özet: "AS Gübre Giriş-3" → "AS Gübre Giriş"; aynı parametre + alan tek satır, nokta sayısıyla
    const alanlar = new Map();
    liste.forEach(n => {
      const alan = String(n.o.yer || '').replace(/[\s-]*\d+$/, '').trim() || String(n.o.yer || '');
      const anahtar = n.p.anahtar + '|' + alan.toLocaleLowerCase('tr');
      const a = alanlar.get(anahtar) || { p: n.p, alan, nokta: 0, ud: 0, son: '', gorevler: new Set() };
      a.nokta++; if (n.o.uygunluk === 'Uygun Değil' || n.o.uygunluk === 'Eylem Değeri Aşıldı') a.ud++;
      if (String(n.o.tarih || '') > a.son) a.son = String(n.o.tarih || '');
      if (n.o.gorev) a.gorevler.add(n.o.gorev);
      alanlar.set(anahtar, a);
    });
    return [...alanlar.values()].map((a, i) => ({
      sira: i + 1, parametre: a.p.ad, yontem: a.p.kisisel ? 'Kişisel' : 'Ortam', yer: a.alan, nokta: [...a.gorevler].join(', '),
      noktaSayisi: a.nokta, oncekiTarih: a.son ? gunAyYil(a.son) : '', udSayisi: a.ud
    }));
  }
  return liste.map((n, i) => ({
    sira: i + 1, parametre: n.p.ad, yer: n.o.yer || '', nokta: n.o.gorev || '', yontem: n.p.kisisel ? 'Kişisel' : 'Ortam',
    oncekiTarih: n.o.tarih ? gunAyYil(n.o.tarih) : '', oncekiDeger: n.o.deger ? `${n.o.deger} ${n.o.birim || n.p.birim}` : '', sinir: n.o.sinir ? `${n.o.sinir} ${n.o.birim || n.p.birim}` : '',
    oncekiSonuc: n.o.uygunluk || '', adet: n.adet, personel: n.o.personel || '', referans: n.o.referans || n.p.mevzuat || ''
  }));
}

function hijyenNoktaListesiAc() {
  const olcumler = hijyenOlcumleriTumunuGetir();
  const varolan = new Set(olcumler.map(o => o.parametre));
  const parametreler = HIJYEN_PARAMETRELERI.filter(p => varolan.has(p.anahtar));
  _flModalAc(`
    <h3>İş Hijyeni Ölçüm Noktası Listesi</h3>
    <p style="font-size:12.5px;color:var(--metin-soluk);margin-top:-8px;">Önceki ölçüm raporlarındaki yer ve görev/nokta bilgilerinden tekrarsız nokta listesi çıkarır; her noktada en son ölçümün değeri ve sonucu gösterilir. Laboratuvardan yeni ölçüm teklifi istemek için kullanılır.</p>
    <div class="form-bolum-baslik">Parametre</div>
    <div id="flPar" class="fl-coklu">${parametreler.map(p => `<label><input type="checkbox" value="${p.anahtar}" style="width:auto;margin:0;"> ${_flKacir(p.ad)}</label>`).join('')}</div>
    <div class="form-bolum-baslik">Liste biçimi</div>
    <div style="display:flex;gap:16px;flex-wrap:wrap;font-size:13px;">
      <label style="display:flex;gap:6px;align-items:center;font-weight:500;margin:0;"><input type="radio" name="flHjBicim" value="ozet" checked style="width:auto;margin:0;"> Alan bazında özet (nokta sayılı)</label>
      <label style="display:flex;gap:6px;align-items:center;font-weight:500;margin:0;"><input type="radio" name="flHjBicim" value="detay" style="width:auto;margin:0;"> Nokta bazında detay (önceki değerlerle)</label>
    </div>
    <label style="display:flex;gap:6px;align-items:center;font-weight:500;margin-top:8px;"><input type="checkbox" id="flHjUd" style="width:auto;margin:0;"> Yalnızca son ölçümü uygun olmayan / eylem değerini aşan noktalar</label>
    <label style="display:flex;gap:6px;align-items:center;font-weight:500;"><input type="checkbox" id="flHjPer" style="width:auto;margin:0;"> Son ölçülen personel sütununu ekle (detay listede, kişisel ölçümler)</label>
    <label>Liste başlığı</label><input id="flHjBaslik" value="İş Hijyeni Ölçüm Noktası Listesi">
    <label>Laboratuvara not</label><textarea id="flHjNot" rows="2" placeholder="ör. Aşağıdaki noktalarda ölçüm yapılması için teklifinizi rica ederiz."></textarea>
    <div id="flHjSayi" style="font-size:13px;font-weight:700;margin:8px 0;"></div>
    <div style="display:flex;gap:8px;"><button type="button" class="birincil" id="flHjYazdir" style="width:auto;">🖨 Yazdır / PDF</button><button type="button" class="ikincil" id="flHjExcel">Excel</button></div>`);
  const ozetMi = () => (document.querySelector('input[name="flHjBicim"]:checked') || {}).value !== 'detay';
  const filtre = () => ({ parametreler: _flSecilenler('flPar'), sadeceUygunDegil: document.getElementById('flHjUd').checked, ozet: ozetMi() });
  const say = () => {
    const s = _flHijyenNoktalari(filtre());
    const ozet = {}; s.forEach(x => { ozet[x.parametre] = (ozet[x.parametre] || 0) + (x.noktaSayisi || 1); });
    const toplam = s.reduce((t, x) => t + (x.noktaSayisi || 1), 0);
    document.getElementById('flHjSayi').innerHTML = `${toplam} ölçüm noktası${ozetMi() ? ` · ${s.length} alan satırı` : ''}<div style="font-weight:400;font-size:12px;color:var(--metin-soluk);">${Object.entries(ozet).map(([k, v]) => `${_flKacir(k)}: ${v}`).join(' · ')}</div>`;
  };
  document.querySelectorAll('#flModalKutu input').forEach(i => i.addEventListener('change', say));
  say();
  const kolonlar = () => {
    if (ozetMi()) return [{ baslik: 'Sıra', anahtar: 'sira' }, { baslik: 'Parametre', anahtar: 'parametre' }, { baslik: 'Ölçüm Tipi', anahtar: 'yontem' },
      { baslik: 'Ölçüm Alanı', anahtar: 'yer' }, { baslik: 'Görev / Nokta', anahtar: 'nokta' }, { baslik: 'Nokta Sayısı', anahtar: 'noktaSayisi' },
      { baslik: 'Önceki Ölçüm', anahtar: 'oncekiTarih' }, { baslik: 'Uygun Olmayan Nokta', anahtar: 'udSayisi' }];
    const k = [{ baslik: 'Sıra', anahtar: 'sira' }, { baslik: 'Parametre', anahtar: 'parametre' }, { baslik: 'Ölçüm Tipi', anahtar: 'yontem' }, { baslik: 'Ölçüm Yeri', anahtar: 'yer' },
      { baslik: 'Görev / Nokta', anahtar: 'nokta' }, { baslik: 'Önceki Ölçüm', anahtar: 'oncekiTarih' }, { baslik: 'Önceki Değer', anahtar: 'oncekiDeger' },
      { baslik: 'Sınır', anahtar: 'sinir' }, { baslik: 'Önceki Sonuç', anahtar: 'oncekiSonuc' }, { baslik: 'Ölçüm Sayısı', anahtar: 'adet' }];
    if (document.getElementById('flHjPer').checked) k.push({ baslik: 'Son Ölçülen Personel', anahtar: 'personel' });
    return k;
  };
  const altBilgi = () => {
    const not = document.getElementById('flHjNot').value.trim();
    return `${_flKacir((aktifFirmaGetir() || {}).ad || '')} · Liste tarihi ${gunAyYil(bugunIso())}${not ? '<br>' + _flKacir(not) : ''}`;
  };
  document.getElementById('flHjYazdir').onclick = () => {
    const s = _flHijyenNoktalari(filtre());
    if (!s.length) { alert('Seçime uyan ölçüm noktası yok.'); return; }
    _flModalKapat();
    raporListesiYazdir(document.getElementById('flHjBaslik').value.trim() || 'İş Hijyeni Ölçüm Noktası Listesi', altBilgi(), kolonlar(), s);
  };
  document.getElementById('flHjExcel').onclick = () => {
    const s = _flHijyenNoktalari(filtre());
    if (!s.length) { alert('Seçime uyan ölçüm noktası yok.'); return; }
    excelDisaAktar(s, kolonlar(), 'is_hijyeni_olcum_noktalari.xlsx');
  };
}

(function _flBagla() {
  const e = document.getElementById('pkFirmaListeBtn'); if (e) e.addEventListener('click', periyodikFirmaListesiAc);
  const h = document.getElementById('hjNoktaListeBtn'); if (h) h.addEventListener('click', hijyenNoktaListesiAc);
})();
