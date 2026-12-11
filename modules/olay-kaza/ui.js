// Olay/Kaza ekranının DOM işlemleri.

let _okGorunum = 'kayitlar';
// Kullanıcı isteği: "iş kazaları ayrı dursun, ramak kala ayrı, tehlike
// bildirimi ayrı" — kayıt listesi olay tipine göre sekmelere bölündü.
// Kayıt verisi/istatistikler değişmez; yalnızca liste süzülür.
let _okKategori = 'is-kazasi';
const _OK_BILDIRIM_TIPLERI = ['Ramak Kala', 'Tehlike Bildirimi'];
const OK_KATEGORILER = {
  'is-kazasi': { ad: 'İş Kazaları', sekme: 'sekmeIsKazasi', suzgec: t => OLAY_KISI_ZORUNLU_TIPLERI.includes(t), bos: 'Kayıtlı iş kazası yok.' },
  'ramak-kala': { ad: 'Ramak Kala', sekme: 'sekmeRamakKala', suzgec: t => t === 'Ramak Kala', varsayilanTip: 'Ramak Kala', bos: 'Kayıtlı ramak kala bildirimi yok.' },
  'tehlike': { ad: 'Tehlike Bildirimi', sekme: 'sekmeTehlike', suzgec: t => t === 'Tehlike Bildirimi', varsayilanTip: 'Tehlike Bildirimi', bos: 'Kayıtlı tehlike bildirimi yok.' },
  'diger': { ad: 'Diğer Olaylar', sekme: 'sekmeDiger', suzgec: t => !OLAY_KISI_ZORUNLU_TIPLERI.includes(t) && !_OK_BILDIRIM_TIPLERI.includes(t), bos: 'Kayıtlı başka olay (maddi hasar, çevre, acil durum) yok.' },
  'tumu': { ad: 'Tümü', sekme: 'sekmeTumu', suzgec: null, bos: 'Eşleşen kayıt bulunamadı.' }
};
function okKategoriBul(tip) {
  return Object.keys(OK_KATEGORILER).find(k => k !== 'tumu' && OK_KATEGORILER[k].suzgec(tip)) || 'diger';
}
let _duzenlenenKayitId = null;
let _aksiyonTaslak = [];
let _kronolojiTaslak = [];
let _tanikTaslak = [];
let _ekipUyeTaslak = [];
let _ekipPersonelleri = [];
let _olayFotograflari = [];
let _olayImzaliBelge = '';

// Olay yeri fotoğrafları önizlemesi — kurul modülündeki _kararFotoEkOnizlemeCiz
// ile aynı desen (bkz. modules/kurul/toplanti-ui.js), en fazla 3 fotoğraf.
// İlgili Mevzuat — MEVZUAT_LISTESI'nden checkbox ızgarası üretir; kayıt hâlâ
// tek bir newline-join string (ilgiliMevzuat) olarak saklanır, listede
// olmayan maddeler "Diğer" kutusunda ayrıca tutulur (bkz. model.js MEVZUAT_LISTESI).
function _mevzuatKutulariOlustur() {
  const kutu = document.getElementById('mevzuatListesi');
  kutu.innerHTML = MEVZUAT_LISTESI.map(m => `
    <label style="display:flex; align-items:flex-start; gap:6px; font-weight:400; font-size:13px; margin:0;">
      <input type="checkbox" data-mevzuat-kutu value="${m.replace(/"/g, '&quot;')}" style="width:auto; margin-top:3px;">
      <span>${m}</span>
    </label>
  `).join('');
}

function _mevzuatSeciliDoldur(satirlar) {
  const kutuListesi = new Set(MEVZUAT_LISTESI);
  document.querySelectorAll('#mevzuatListesi [data-mevzuat-kutu]').forEach(kutu => {
    kutu.checked = satirlar.includes(kutu.value);
  });
  document.getElementById('ilgiliMevzuatDiger').value = satirlar.filter(s => !kutuListesi.has(s)).join('\n');
}

function _mevzuatSecilenleriTopla() {
  const secilen = Array.from(document.querySelectorAll('#mevzuatListesi [data-mevzuat-kutu]:checked')).map(k => k.value);
  const diger = document.getElementById('ilgiliMevzuatDiger').value.split('\n').map(s => s.trim()).filter(Boolean);
  return secilen.concat(diger).join('\n');
}

function _olayFotoOnizlemeCiz() {
  const kutu = document.getElementById('olayFotoOnizleme');
  kutu.innerHTML = _olayFotograflari.map((f, i) => `
    <div style="display:inline-flex; flex-direction:column; align-items:center; gap:4px; width:170px; margin:0 10px 10px 0; vertical-align:top;">
      <img data-foto-ref="${f.url}" style="width:64px; height:64px; object-fit:cover; border-radius:8px; border:1px solid var(--kenarlik);">
      <input type="text" data-foto-aciklama="${i}" placeholder="Açıklama" value="${_okKacir(f.aciklama || '')}" style="width:100%; margin:0; font-size:12px;">
      <button type="button" data-foto-kaldir="${i}" class="tablo-buton sil">Kaldır</button>
    </div>
  `).join('') + (_olayFotograflari.length ? '' : '<div style="font-size:12px; color:var(--metin-soluk);">Henüz fotoğraf eklenmedi.</div>')
    + (_olayFotograflari.length >= 3 ? '<div style="font-size:12px; color:var(--metin-soluk);">En fazla 3 fotoğraf eklenebilir.</div>' : '');
  // Kullanıcı isteği: "olay yeri fotolarının altına açıklama ekleyebilmeliyim".
  kutu.querySelectorAll('[data-foto-aciklama]').forEach(el => {
    el.addEventListener('input', () => { _olayFotograflari[Number(el.getAttribute('data-foto-aciklama'))].aciklama = el.value; });
  });
  kutu.querySelectorAll('[data-foto-kaldir]').forEach(btn => {
    btn.addEventListener('click', () => {
      _olayFotograflari.splice(Number(btn.getAttribute('data-foto-kaldir')), 1);
      _olayFotoOnizlemeCiz();
    });
  });
  fotoReferanslariCoz(kutu);
}

// İş Planım'a hatırlatma (core/plana-ekle.js). Bitiş: açık aksiyonların en yakın
// termini; açıklamada açık aksiyonlar listelenir.
function _okPlanaEkleButonu(k) {
  if (typeof planaEkleButonHtml !== 'function') return '';
  const acikAksiyonlar = (k.aksiyonlar || []).filter(a => a.durum !== 'Tamamlandı' && a.durum !== 'İptal');
  const terminler = acikAksiyonlar.map(a => a.termin).filter(Boolean).sort();
  const ozet = String((typeof olayAciklamaOnEkiTemizle === 'function' ? olayAciklamaOnEkiTemizle(k.aciklama) : k.aciklama) || k.olayOzeti || '').replace(/\s+/g, ' ').trim();
  return planaEkleButonHtml({
    anahtar: 'olay-kaza:' + k.id,
    baslik: [k.kayitNo, [typeof kazaTipiGorunen === 'function' ? kazaTipiGorunen(k.olayTipi) : k.olayTipi, k.bolum].filter(Boolean).join(' / '), ozet.length > 120 ? ozet.slice(0, 117) + '…' : ozet].filter(Boolean).join(' — '),
    aciklama: [
      k.kazaTarihi ? 'Olay tarihi: ' + gunAyYil(k.kazaTarihi) : '',
      k.adSoyad ? 'Kazazede: ' + k.adSoyad : '',
      ...acikAksiyonlar.map(a => '• ' + [a.baslik, a.duzelticiFaaliyet, a.sorumlu ? 'Sorumlu: ' + a.sorumlu : '', a.termin ? 'Termin: ' + gunAyYil(a.termin) : ''].filter(Boolean).join(' — '))
    ].filter(Boolean).join('\n'),
    bitis: terminler[0] || '',
    kaynak: 'Olay / Kaza' + (k.kayitNo ? ' · ' + k.kayitNo : '')
  });
}

function okRozetSinifAdi(durum) {
  if (durum === 'Kapalı') return 'tamamlandi';
  return 'planlandi';
}

function _jsonDosyaOlarakIndir(veri, dosyaAdi) {
  const blob = new Blob([JSON.stringify(veri, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = dosyaAdi;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Eski "KazaPaneli" aracının JSON yedeğiyle uyumlu (schema: "bagfas-kaza-v3"):
// { meta:{...}, settings:{...}, accidents:[...] }. Alan adları risk360'ınkiyle
// neredeyse birebir aynı; tek farklar fkP (-> fkO), createdAt (-> olusturmaTarihi)
// ve why5'in bazı kayıtlarda 5'ten az eleman taşıyabilmesi. "id" (ör. "KZ-2026-001")
// hem benzersiz kimlik hem de kayıt no olarak korunur — tekrar yüklendiğinde
// aynı kayıtlar id eşleşmesiyle otomatik atlanır.
function _eskiKazaPaneliKaydiEsle(r) {
  const why5 = Array.isArray(r.why5) ? r.why5.slice(0, 5) : [];
  while (why5.length < 5) why5.push('');
  return Object.assign({}, r, {
    id: r.id || undefined,
    kayitNo: r.id || r.kayitNo || '',
    fkO: r.fkP != null ? r.fkP : (r.fkO || ''),
    olusturmaTarihi: r.createdAt || r.olusturmaTarihi || new Date().toISOString(),
    why5
  });
}

// Kullanıcı isteği: "üretilen ör. olay araştırma raporu imzalı pdf halini
// yükleyebileyim" (bkz. core/belge-yukle.js).
function _olayBelgeOnizlemeCiz() {
  document.getElementById('okBelgeOnizleme').innerHTML = belgeOnizlemeHtml('okBelge', !!_olayImzaliBelge);
  if (_olayImzaliBelge) {
    document.getElementById('okBelgeAcLink').addEventListener('click', e => { e.preventDefault(); belgeDosyasiniAc(_olayImzaliBelge); });
    document.getElementById('okBelgeKaldirBtn').addEventListener('click', () => { _olayImzaliBelge = ''; _olayBelgeOnizlemeCiz(); });
  }
}

function olayKazaSayfasiniBaslat() {
  Object.keys(OK_KATEGORILER).forEach(kat => {
    document.getElementById(OK_KATEGORILER[kat].sekme).addEventListener('click', () => okKategoriSec(kat));
  });
  document.getElementById('sekmeRCA').addEventListener('click', () => gorunumDegistir('rca'));

  document.getElementById('okBelgeAlani').innerHTML = belgeYukleyiciHtml('okBelge', 'İmzalı Olay Araştırma Raporu');
  belgeYukleyiciBagla('okBelge', async dosya => {
    try {
      const firma = aktifFirmaGetir();
      _olayImzaliBelge = await belgeDosyasiIsle(dosya, firma ? firma.slug : '');
      _olayBelgeOnizlemeCiz();
    } catch (hata) {
      alert(hata.message || 'Belge yüklenemedi.');
    }
  });

  _mevzuatKutulariOlustur();
  document.getElementById('yeniKayitBtn').addEventListener('click', () => kayitModalAc());
  document.getElementById('modalKapatBtn').addEventListener('click', kayitModalKapat);
  document.getElementById('modalIptalBtn').addEventListener('click', kayitModalKapat);
  document.getElementById('kayitForm').addEventListener('submit', formGonderildi);
  document.getElementById('olayFotoDosya').addEventListener('change', async e => {
    const dosya = e.target.files[0];
    e.target.value = '';
    if (!dosya) return;
    if (_olayFotograflari.length >= 3) { alert('Bu kayda zaten 3 fotoğraf eklenmiş. Fazlası eklenemez.'); return; }
    try {
      const sonuc = await fotoYukle(dosya, 'olay-kaza/' + (_duzenlenenKayitId || 'gecici'));
      _olayFotograflari.push({ url: sonuc.url });
      _olayFotoOnizlemeCiz();
    } catch (hata) {
      alert(hata.message || 'Fotoğraf yüklenemedi.');
    }
  });
  document.getElementById('aramaKutusu').addEventListener('input', e => kayitlariCiz(e.target.value));
  document.getElementById('olayTipiFiltre').addEventListener('change', () => kayitlariCiz(document.getElementById('aramaKutusu').value));
  document.getElementById('durumFiltre').addEventListener('change', () => kayitlariCiz(document.getElementById('aramaKutusu').value));
  // Sahadaki barkodu okutunca açılan AYNI sayfa (ramak-kala-bildir.html) —
  // kullanıcı isteği: ofisten/masabaşından da aynı basit formla bildirim
  // girilebilsin, tam kaza formunu doldurmaya gerek kalmasın. Yeni sekmede
  // açılır ki liste ekranındaki mevcut filtre/arama durumu kaybolmasın.
  document.getElementById('ramakKalaBildirBtn').addEventListener('click', () => {
    const firma = aktifFirmaGetir();
    if (!firma) return;
    window.open('../../ramak-kala-bildir.html?firma=' + encodeURIComponent(firma.slug), '_blank');
  });

  document.getElementById('temelOlayTipi').addEventListener('change', _okKisiBolumleriniGuncelle);
  document.getElementById('kisiPersonelId').addEventListener('change', kisiPersonelSecildi);
  ['fkO', 'fkF', 'fkS'].forEach(id => document.getElementById(id).addEventListener('change', fineKinneyHesabiCiz));
  document.getElementById('aksiyonEkleBtn').addEventListener('click', aksiyonSatiriEkle);
  document.getElementById('kronolojiEkleBtn').addEventListener('click', kronolojiSatiriEkle);
  document.getElementById('tanikEkleBtn').addEventListener('click', tanikSatiriEkle);
  document.getElementById('ekipUyeEkleBtn').addEventListener('click', ekipUyeSatiriEkle);

  // Kayıt formu çok kalabalık geldiği için bölümler katlanabilir yapıldı —
  // veri modeli/doğrulama/PDF raporu hiç değişmedi, sadece Temel Bilgiler/
  // Kişi Bilgileri/Olay Anlatımı (zorunlu alanları taşıyanlar) açık başlar,
  // gerçek bir kaza araştırmasında ikincil sayılan bölümler (sınıflandırma,
  // Fine-Kinney, kök neden, Bowtie, aksiyonlar, kapanış) kapalı başlar.
  document.querySelectorAll('#kayitForm [data-bolum-toggle]').forEach(baslik => {
    baslik.addEventListener('click', () => {
      baslik.classList.toggle('kapali');
      const icerik = baslik.nextElementSibling;
      if (icerik && icerik.classList.contains('form-bolum-icerik')) icerik.classList.toggle('kapali');
    });
  });

  document.getElementById('calismaSaatiYil').addEventListener('change', () => {
    _calismaSaatiSeciliYil = document.getElementById('calismaSaatiYil').value;
    calismaSaatiTablosunuCiz();
  });
  document.getElementById('calismaSaatiTabloGovde').addEventListener('change', calismaSaatiKaydet);

  document.getElementById('sablonIndirBtn').addEventListener('click', () => {
    olaySablonIndir();
  });
  document.getElementById('disaAktarBtn').addEventListener('click', () => {
    // Açık sekmenin kayıtları (filtre/arama hariç); "Tümü" sekmesinde hepsi.
    olayExcelDisaAktar(olayKayitlariniGetir('', { tipSuzgeci: OK_KATEGORILER[_okKategori].suzgec }));
  });
  document.getElementById('listeYazdirBtn').addEventListener('click', () => {
    const baslik = _okKategori === 'tumu' ? 'Olay / Kaza Kayıtları' : OK_KATEGORILER[_okKategori].ad + ' Listesi';
    raporListesiYazdir(baslik, '', OLAY_EXPORT_KOLONLARI, olayKayitlariniGetir(document.getElementById('aramaKutusu').value, _okFiltreler()));
  });
  document.getElementById('iceAktarBtn').addEventListener('click', () => document.getElementById('iceAktarDosya').click());
  document.getElementById('iceAktarDosya').addEventListener('change', e => {
    const dosya = e.target.files[0];
    olayExcelIceAktar(dosya, (sonuc, hataMesaji) => {
      e.target.value = '';
      if (hataMesaji) { alert(hataMesaji); return; }
      alert(excelIceAktarOzetMesaji(sonuc));
      kayitlariCiz(document.getElementById('aramaKutusu').value);
    });
  });

  document.getElementById('jsonDisaAktarBtn').addEventListener('click', () => {
    const veri = olayKayitlariniJsonaAktar(document.getElementById('aramaKutusu').value, _okFiltreler());
    _jsonDosyaOlarakIndir(veri, 'olay_kaza_kayitlari.json');
  });
  document.getElementById('formAyarlariBtn').addEventListener('click', () => formAyarlariModalAc('olay-kaza', 'Olay / Kaza Takibi'));
  document.getElementById('bolumStdBtn').addEventListener('click', bolumStandartlastirmaAc);
  const _noBtn = document.getElementById('yenidenNumaralaBtn');
  if (_noBtn) _noBtn.addEventListener('click', yenidenNumaralandirmaAc);
  document.getElementById('bolumStdKapatBtn').addEventListener('click', bolumStandartlastirmaKapat);
  document.getElementById('bolumStdIptalBtn').addEventListener('click', bolumStandartlastirmaKapat);
  document.getElementById('bolumStdUygulaBtn').addEventListener('click', bolumStandartlastirmaUygula);
  document.getElementById('bolumStdListeKaydetBtn').addEventListener('click', bolumStdListesiniKaydet);
  document.getElementById('bolumBagKaydetBtn').addEventListener('click', bolumBaglantilariniKaydet);
  document.getElementById('mudurlukEsKaydetBtn').addEventListener('click', mudurlukEslesmeleriniKaydet);
  document.getElementById('jsonIceAktarBtn').addEventListener('click', () => document.getElementById('jsonIceAktarDosya').click());
  document.getElementById('jsonIceAktarDosya').addEventListener('change', async e => {
    const dosya = e.target.files[0];
    e.target.value = '';
    if (!dosya) return;
    let veri;
    try {
      veri = JSON.parse(await dosya.text());
    } catch (hata) {
      alert('JSON dosyası okunamadı: ' + (hata.message || hata));
      return;
    }
    let kayitlar = Array.isArray(veri) ? veri : (veri.kayitlar || veri.accidents);
    if (!Array.isArray(kayitlar)) {
      alert('Tanınmayan dosya biçimi: "kayitlar" ya da "accidents" listesi bulunamadı.');
      return;
    }
    // Eski KazaPaneli aracının çıktısı (schema: "bagfas-kaza-v3") "accidents"
    // altında gelir ve birkaç alan adı farklıdır — otomatik eşlenir.
    if (!Array.isArray(veri.kayitlar) && Array.isArray(veri.accidents)) {
      kayitlar = kayitlar.map(_eskiKazaPaneliKaydiEsle);
    }
    if (!(await onayModali(`${kayitlar.length} olay/kaza kaydı içe aktarılacak. Devam edilsin mi?`, 'İçe Aktar'))) return;

    const dugme = document.getElementById('jsonIceAktarBtn');
    const eskiMetin = dugme.textContent;
    dugme.disabled = true;
    dugme.textContent = 'İçe aktarılıyor...';
    try {
      const sonuc = await olayKayitlariniJsondanIceAktar(kayitlar);
      let mesaj = `${sonuc.basarili} kayıt içe aktarıldı.`;
      if (sonuc.yinelenenSayisi > 0) mesaj += `\n${sonuc.yinelenenSayisi} kayıt zaten mevcut olduğu için atlandı.`;
      if (sonuc.basarisizSayisi > 0) mesaj += `\n${sonuc.basarisizSayisi} kayıt eklenemedi:\n` + sonuc.hatalar.slice(0, 10).join('\n');
      if (!sonuc.bulutBasarili) mesaj += '\nUYARI: Buluta yazılamadı.';
      alert(mesaj);
      kayitlariCiz(document.getElementById('aramaKutusu').value);
    } catch (hata) {
      console.error(hata);
      alert('İçe aktarım sırasında beklenmeyen bir hata oluştu: ' + (hata.message || hata));
    } finally {
      dugme.disabled = false;
      dugme.textContent = eskiMetin;
    }
  });

  gorunumDegistir('kayitlar');
}

// OLAY_IMPORT_KOLONLARI, şablon ve Excel içe aktarma: excel-aktar.js.

const OLAY_EXPORT_KOLONLARI = [
  { anahtar: 'kayitNo', baslik: 'Kayıt No' },
  { anahtar: 'olayTipi', baslik: 'Olay Tipi' },
  { anahtar: 'kazaTarihi', baslik: 'Tarih' },
  { anahtar: 'bolum', baslik: 'Çalıştığı Bölüm' },
  { anahtar: 'adSoyad', baslik: 'Ad Soyad' },
  { anahtar: 'yaralanmaTuru', baslik: 'Yaralanma Türü' },
  { anahtar: 'fkRP', baslik: 'Fine-Kinney RP' },
  { anahtar: 'durum', baslik: 'Durum' }
];

function gorunumDegistir(gorunum) {
  _okGorunum = gorunum;
  Object.keys(OK_KATEGORILER).forEach(kat => {
    document.getElementById(OK_KATEGORILER[kat].sekme).classList.toggle('sekme-seciliDegil', gorunum !== 'kayitlar' || kat !== _okKategori);
  });
  document.getElementById('sekmeRCA').classList.toggle('sekme-seciliDegil', gorunum !== 'rca');
  document.getElementById('bolum-kayitlar').style.display = gorunum === 'kayitlar' ? '' : 'none';
  document.getElementById('bolum-rca').style.display = gorunum === 'rca' ? '' : 'none';

  if (gorunum === 'kayitlar') {
    _okTipFiltresiniHazirla();
    kayitlariCiz(document.getElementById('aramaKutusu').value);
  } else rcaOzetiCiz();
}

// ==================== KAYITLAR ====================

function okKategoriSec(kat) {
  if (!OK_KATEGORILER[kat]) return;
  _okKategori = kat;
  gorunumDegistir('kayitlar');
}

// Olay Tipi açılır listesi sekmeye göre daraltılır: İş Kazaları'nda yaralanma
// tipleri, Diğer'de hasar/çevre/acil durum tipleri, Tümü'nde gruplu tam liste;
// Ramak Kala ve Tehlike Bildirimi tek tip olduğundan liste gizlenir.
function _okTipFiltresiniHazirla() {
  const secim = document.getElementById('olayTipiFiltre');
  const onceki = secim.value;
  const kac = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  let html = '<option value="">Tüm Olay Tipleri</option>';
  if (_okKategori === 'tumu') {
    html += olayTipiSecenekleriHtml('');
  } else {
    const suzgec = OK_KATEGORILER[_okKategori].suzgec;
    const tipler = OLAY_TIPLERI.filter(suzgec);
    olayKayitlariTumunuGetir().forEach(k => { if (k.olayTipi && suzgec(k.olayTipi) && !tipler.includes(k.olayTipi)) tipler.push(k.olayTipi); });
    html += tipler.map(t => `<option value="${kac(t)}">${kac(olayTipiEtiketi(t))}</option>`).join('');
  }
  secim.innerHTML = html;
  secim.value = [...secim.options].some(o => o.value === onceki) ? onceki : '';
  secim.style.display = (_okKategori === 'ramak-kala' || _okKategori === 'tehlike') ? 'none' : '';
}

function _okFiltreler() {
  return {
    olayTipi: document.getElementById('olayTipiFiltre').value,
    durum: document.getElementById('durumFiltre').value,
    tipSuzgeci: OK_KATEGORILER[_okKategori].suzgec
  };
}

function _okSekmeSayilariniCiz() {
  const tumu = olayKayitlariTumunuGetir();
  Object.keys(OK_KATEGORILER).forEach(kat => {
    const s = OK_KATEGORILER[kat].suzgec;
    const adet = s ? tumu.filter(k => s(k.olayTipi)).length : tumu.length;
    const acik = (s ? tumu.filter(k => s(k.olayTipi)) : tumu).filter(k => k.durum !== 'Kapalı').length;
    const btn = document.getElementById(OK_KATEGORILER[kat].sekme);
    const sayac = btn.querySelector('.ok-sekme-sayac');
    if (sayac) sayac.textContent = adet ? `(${adet})` : '';
    btn.title = adet ? `${adet} kayıt, ${acik} açık` : 'Kayıt yok';
  });
}

// Ramak Kala / Tehlike Bildirimi kayıtları artık barkod ile giriş
// yapılmadan (bkz. ramak-kala-bildir.html) da oluşturulabildiğinden, bölüm/
// isim gibi serbest metin alanları artık anonim/güvenilmeyen girdi
// içerebilir — tabloya yazdırılmadan önce kaçırılır (XSS'e karşı).
function _okKacir(v) {
  return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

// Olayın anlatımı (özellikle barkod ile gelen Ramak Kala/Tehlike
// Bildirimi kayıtlarında bölüm/kişi dışında tek gerçek içerik budur)
// listede hiç görünmüyordu, sadece Düzenle açılınca okunabiliyordu —
// kullanıcı isteği: "uygulama olay/kaza modül ekranında görmem lazım".
// Uygunsuzluk modülündeki .us-tanim-hucre ile aynı kırpma/tooltip deseni.
function _okAciklamaHucresiUret(k) {
  return `<div class="us-tanim-hucre" title="${_okKacir(k.aciklama)}">${_okKacir(k.aciklama) || '-'}</div>`;
}

function kayitlariCiz(aramaMetni) {
  const govde = document.getElementById('tabloGovde');
  const bosDurum = document.getElementById('bosDurum');
  const filtreler = _okFiltreler();
  const kayitlar = olayKayitlariniGetir(aramaMetni, filtreler);
  _okSekmeSayilariniCiz();
  // Ramak Kala / Tehlike Bildirimi'nde yaralanma olmaz — sütun gizlenir.
  const yaralanmasiz = _okKategori === 'ramak-kala' || _okKategori === 'tehlike';
  const tablo = govde.closest('table');
  if (tablo) tablo.classList.toggle('ok-yaralanmasiz', yaralanmasiz);

  govde.innerHTML = '';
  if (kayitlar.length === 0) {
    bosDurum.classList.add('gorunur');
    bosDurum.textContent = (aramaMetni || filtreler.olayTipi || filtreler.durum) ? 'Eşleşen kayıt bulunamadı.' : OK_KATEGORILER[_okKategori].bos;
    return;
  }
  bosDurum.classList.remove('gorunur');

  kayitlar.forEach(k => {
    const satir = document.createElement('tr');
    const fotograflar = Array.isArray(k.olayYeriFotograflari) ? k.olayYeriFotograflari : [];
    const fotoHucresi = fotograflar.length
      ? `<img data-foto-ref="${_okKacir(fotograflar[0].url)}" style="width:40px; height:40px; object-fit:cover; border-radius:6px; border:1px solid var(--kenarlik);">${fotograflar.length > 1 ? `<span style="font-size:10px; color:var(--metin-soluk);"> +${fotograflar.length - 1}</span>` : ''}`
      : '-';
    satir.innerHTML = `
      <td>${_okKacir(k.kayitNo)}</td>
      <td>${OLAY_KISI_ZORUNLU_TIPLERI.includes(k.olayTipi) ? `<span class="genel-rozet rozet-kirmizi" style="font-size:10px;">İş Kazası</span><br>${_okKacir(k.olayTipi)}` : _okKacir(k.olayTipi)}</td>
      <td>${k.kazaTarihi}${k.kazaSaati ? ' ' + k.kazaSaati : ''}</td>
      <td>${_okKacir(k.bolum)}</td>
      <td>${_okKacir(k.adSoyad)}${k.personelFirmaId ? ' <span style="font-size:11px; color:var(--metin-soluk);">(' + _okKacir(_digerFirmaAdiGetir(k.personelFirmaId)) + ')</span>' : ''}</td>
      <td>${_okAciklamaHucresiUret(k)}</td>
      <td class="ok-yaralanma-kol">${_okKacir(k.yaralanmaTuru) || '-'}</td>
      <td>${k.fkRP !== null ? k.fkRP : '-'}</td>
      <td>${fotoHucresi}</td>
      <td><span class="genel-rozet rozet-${okRozetSinifAdi(k.durum)}">${_okKacir(k.durum)}</span></td>
      <td>
        <button class="tablo-buton" data-duzenle="${k.id}">Düzenle</button>
        <button class="tablo-buton" data-rapor-word="${k.id}">Rapor Word</button>
        ${riskeAktarButonHtml('olay-kaza', k.id)}
        ${_okPlanaEkleButonu(k)}
        <button class="tablo-buton sil" data-sil="${k.id}">Sil</button>
      </td>
    `;
    govde.appendChild(satir);
  });
  fotoReferanslariCoz(govde);

  govde.querySelectorAll('[data-duzenle]').forEach(btn => btn.addEventListener('click', () => kayitModalAc(olayKaydiIdIleGetirRepo(btn.getAttribute('data-duzenle')))));
  govde.querySelectorAll('[data-rapor-word]').forEach(btn => btn.addEventListener('click', async () => {
    try { await kazaRaporuWordOlustur(btn.getAttribute('data-rapor-word')); } catch (hata) { console.error(hata); alert('Word raporu üretilemedi: ' + (hata.message || hata)); }
  }));
  govde.querySelectorAll('[data-sil]').forEach(btn => btn.addEventListener('click', async () => {
    if (await onayModali('Bu kaydı silmek istediğinize emin misiniz?', 'Sil')) { olayKaydiSil(btn.getAttribute('data-sil')); kayitlariCiz(document.getElementById('aramaKutusu').value); }
  }));
  // Risk Değerlendirmesi'ne aktarma (core/risk-aktar.js): kazadaki Fine-Kinney
  // puanları ve aksiyonların düzeltici faaliyetleri forma taşınır.
  govde.querySelectorAll('[data-riske-aktar]').forEach(btn => btn.addEventListener('click', () => {
    const k = olayKaydiIdIleGetirRepo(btn.getAttribute('data-riske-aktar'));
    if (!k) return;
    const aksiyonlar = (k.aksiyonlar || []).filter(a => a.duzelticiFaaliyet || a.baslik);
    const foto = (k.olayYeriFotograflari || []).find(f => f && f.url);
    riskeAktarModaliAc({
      modul: 'olay-kaza', modulAdi: k.olayTipi || 'Olay / Kaza', id: k.id, etiket: k.kayitNo,
      alanlar: {
        yer: k.kazaYeri || k.bolum, faaliyet: k.isTanimi || k.bolum,
        tehlike: k.aciklama || k.analizNe || '',
        risk: [k.yaralanmaTuru, k.potansiyelSonuc].filter(Boolean).join(' - ') || k.olayTipi || '',
        O: k.fkO, F: k.fkF, S: k.fkS,
        planlanan: aksiyonlar.map(a => a.duzelticiFaaliyet || a.baslik).join('\n'),
        sorumlu: (aksiyonlar.find(a => a.sorumlu) || {}).sorumlu || '',
        termin: (aksiyonlar.find(a => a.termin) || {}).termin || '',
        fotoOncesi: foto ? foto.url : ''
      },
      sonra: () => kayitlariCiz(document.getElementById('aramaKutusu').value)
    });
  }));
}

// kisiPersonelId seçim kutusundaki her <option>, personelin sicilNo/görev/işe
// giriş/bölüm/ad-soyad bilgisini data-* öznitelikleriyle ÜZERİNDE TAŞIR —
// seçim anında AYRICA bir depo okuması (senkron veya asenkron) yapılmaz.
// Bu bilinçli bir tasarım: diğer firmalardan gelen personel bulut aktifken
// (Firestore) her zaman anında/senkron okunamayabilir (bkz. core/data.js ->
// buyukVeriFirmadanOku, ağ gecikmesi veya geçici çevrimdışılık olabilir);
// liste zaten doldurulurken (bkz. digerFirmalardanPersonelleriGetir) veriyi
// bir kez başarıyla çekmişiz, o veriyi doğrudan option'a gömüp seçim anında
// tekrar bir kaynağa bel bağlamamak "sicil no ve görev gelmiyor" tipi
// senkronizasyon hatalarını kökten önler.
function _personelSecenekleriniCiz(tumPersonel, kayit) {
  const secim = document.getElementById('kisiPersonelId');
  const oncekiDeger = secim.value;
  const oncekiOption = secim.options[secim.selectedIndex];
  const oncekiFirmaId = oncekiOption ? oncekiOption.getAttribute('data-firma-id') : '';

  secim.innerHTML = '<option value="">— Personel seçiniz —</option>' +
    tumPersonel.map(p => {
      const kayitliSecim = kayit && kayit.personelId === p.id && (kayit.personelFirmaId || '') === p._firmaId;
      const kullaniciSecimi = !kayit && oncekiDeger === p.id && (oncekiFirmaId || '') === p._firmaId;
      const kacir = (v) => String(v || '').replace(/"/g, '&quot;');
      return `<option value="${p.id}" data-firma-id="${p._firmaId}" data-ad-soyad="${kacir(p.adSoyad)}" data-sicil-no="${kacir(p.sicilNo)}" data-gorev="${kacir(p.gorev)}" data-ise-giris="${kacir(p.iseGirisTarihi)}" data-bolum="${kacir(p.bolum)}" ${kayitliSecim || kullaniciSecimi ? 'selected' : ''}>${p.adSoyad} (${p.sicilNo})${p.isveren ? ' — ' + p.isveren : ''}${p._firmaAdi ? ' — ' + p._firmaAdi : ''}</option>`;
    }).join('');
}

function _digerFirmaAdiGetir(firmaId) {
  const firma = getFirmaById(firmaId);
  return firma ? firma.ad : 'diğer firma';
}

function kisiPersonelSecildi() {
  const secim = document.getElementById('kisiPersonelId');
  const o = secim.options[secim.selectedIndex];
  const varMi = o && o.value;
  document.getElementById('kisiSicilNo').value = varMi ? o.getAttribute('data-sicil-no') : '';
  document.getElementById('kisiGorev').value = varMi ? o.getAttribute('data-gorev') : '';
  document.getElementById('kisiIseGirisTarihi').value = varMi ? o.getAttribute('data-ise-giris') : '';
  if (varMi && !document.getElementById('temelBolum').value) {
    _okBolumAlaniniHazirla(o.getAttribute('data-bolum'));
  }
}

// Kullanıcı isteği: bölüm standart listeden seçilsin ("seçebileyim oradan") —
// serbest yazım kurul raporunda aynı bölümü ayrı satırlara bölüyordu. Liste
// "Bölümleri Standartlaştır" penceresinde tanımlanır; boşsa alan serbest metin
// kalır. Listede karşılığı olmayan eski bir değer "(listede yok)" diye korunur.
// elId: 'temelBolum' (Çalıştığı Bölüm) veya 'temelKazaBolumu' (Kazanın Olduğu Bölüm).
function _okBolumAlaniniHazirla(deger, elId) {
  const id = elId || 'temelBolum';
  const liste = kazaStandartBolumleri();
  const mevcut = String(deger || '').trim();
  const eski = document.getElementById(id);
  if (!liste.length) {
    if (eski.tagName !== 'INPUT') {
      const girdi = document.createElement('input');
      girdi.type = 'text';
      girdi.id = id;
      eski.replaceWith(girdi);
    }
    document.getElementById(id).value = mevcut;
    return;
  }
  let secim = eski;
  if (eski.tagName !== 'SELECT') {
    secim = document.createElement('select');
    secim.id = id;
    eski.replaceWith(secim);
  }
  const standart = mevcut ? kazaBolumStandartla(mevcut, liste) : '';
  const listedeYok = standart && !liste.includes(standart);
  secim.innerHTML = '<option value="">Seçin…</option>'
    + liste.map(b => `<option value="${_okKacir(b)}">${_okKacir(b)}</option>`).join('')
    + (listedeYok ? `<option value="${_okKacir(standart)}">${_okKacir(standart)} (listede yok)</option>` : '');
  secim.value = standart;
}

// ==================== BÖLÜM STANDARTLAŞTIRMA ====================

function bolumStandartlastirmaAc() {
  const liste = kazaStandartBolumleri();
  const yazimlar = olayKayitlariTumunuGetir().flatMap(k => [k.bolum, k.kazaBolumu]);
  // Liste henüz tanımlanmamışsa kayıtlardaki yazımlardan birleştirilmiş bir
  // öneri doldurulur — "Listeyi Kaydet"e basılana kadar kaydedilmez.
  const alan = document.getElementById('bolumStdListe');
  alan.value = (liste.length ? liste : kazaBolumOneriListesi(yazimlar)).join('\n');
  document.getElementById('bolumStdOneriNotu').textContent = liste.length ? '' : 'Liste henüz kaydedilmedi; aşağıdaki öneri kayıtlardaki yazımlardan hazırlandı — düzeltip "Listeyi Kaydet"e basın.';
  _bolumStdEslesmeleriCiz();
  _bolumBaglantilariniCiz();
  _mudurlukEslesmeleriniCiz();
  document.getElementById('bolumStdModalKatman').classList.add('acik');
}

function bolumStdListesiniKaydet() {
  const kayitli = olayStandartBolumleriniKaydet(document.getElementById('bolumStdListe').value.split('\n'));
  document.getElementById('bolumStdListe').value = kayitli.join('\n');
  document.getElementById('bolumStdOneriNotu').textContent = '';
  _bolumStdEslesmeleriCiz();
  _bolumBaglantilariniCiz();
}

// Kullanıcı (2026-12-10): "mekanik atölye de bakım onarım çalışanı aslında" —
// yer → bağlı olduğu bölüm eşlemesi (olay_kaza_ayarlari.bolumBaglantilari).
// Seçenekler: standart liste + kayıtlardaki çalıştığı bölüm yazımları.
function _bolumBaglantilariniCiz() {
  const govde = document.getElementById('bolumBagGovde');
  const liste = kazaStandartBolumleri();
  const kayitlar = olayKayitlariTumunuGetir();
  const yerler = Array.from(new Set(liste.concat(kayitlar.map(k => kazaBolumStandartla(k.kazaBolumu, liste)).filter(Boolean))))
    .sort((a, b) => a.localeCompare(b, 'tr'));
  const bolumler = Array.from(new Set(liste.concat(kayitlar.map(k => kazaBolumStandartla(k.bolum, liste)).filter(Boolean))))
    .sort((a, b) => a.localeCompare(b, 'tr'));
  const bag = kazaBolumBaglantilari();
  govde.innerHTML = yerler.length ? yerler.map(y => `<tr><td>${_okKacir(y)}</td><td><select data-bag-yer="${_okKacir(y)}" style="margin:0;">
      <option value="">— Kendisi —</option>
      ${bolumler.filter(b => b !== y).map(b => `<option value="${_okKacir(b)}" ${bag[y] === b ? 'selected' : ''}>${_okKacir(b)}</option>`).join('')}
    </select></td></tr>`).join('') : '<tr><td colspan="2">Önce standart bölüm listesini kaydedin.</td></tr>';
}

function bolumBaglantilariniKaydet() {
  const bag = {};
  document.querySelectorAll('#bolumBagGovde [data-bag-yer]').forEach(sec => { if (sec.value) bag[sec.getAttribute('data-bag-yer')] = sec.value; });
  olayBolumBaglantilariniKaydet(bag);
  _mudurlukEslesmeleriniCiz();
  alert(Object.keys(bag).length ? `${Object.keys(bag).length} bağlantı kaydedildi.` : 'Bağlantılar temizlendi.');
}

// Bölüm → müdürlük elle eşleme (olay_kaza_ayarlari.mudurlukEslesmeleri).
// Bölümler: standart liste + Personel'deki bölümler + kayıtlardaki bölümler.
function _mudurlukEslesmeleriniCiz() {
  const govde = document.getElementById('mudurlukEsGovde');
  const std = kazaStandartBolumleri();
  const mudurlukler = kazaMudurlukListesi();
  const mudurlukAnahtar = new Set(mudurlukler.map(kazaBolumAnahtari));
  const personel = oku(tenantAnahtar('personel'), []) || [];
  // Kullanıcı: "vardiya amiri bölüm değil" — bölüm adının nereden geldiği
  // (standart liste / aktif personel sayısı / kaza kaydı sayısı) satırda yazılır.
  const adlar = new Map(), kaynak = new Map();
  const say = (ham, alan) => {
    const ad = kazaBolumStandartla(ham, std);
    const a = kazaBolumAnahtari(ad);
    if (!a || mudurlukAnahtar.has(a)) return;
    if (!adlar.has(a)) adlar.set(a, ad);
    const k = kaynak.get(a) || { std: false, personel: 0, kaza: 0 };
    if (alan === 'std') k.std = true; else k[alan]++;
    kaynak.set(a, k);
  };
  std.forEach(b => say(b, 'std'));
  personel.filter(p => !p.istenCikisTarihi).forEach(p => say(p.bolum, 'personel'));
  olayKayitlariTumunuGetir().forEach(k => say(k.bolum, 'kaza'));
  const kaynakMetni = b => {
    const k = kaynak.get(kazaBolumAnahtari(b)) || {};
    return [k.std ? 'standart liste' : '', k.personel ? `${k.personel} aktif personel` : '', k.kaza ? `${k.kaza} olay/kaza kaydı` : ''].filter(Boolean).join(' · ');
  };
  const elle = (olayAyarlariGetirRepo().mudurlukEslesmeleri) || {};
  const elleA = new Map(Object.keys(elle).map(b => [kazaBolumAnahtari(b), elle[b]]));
  const otomatik = kazaMudurlukBulucu();
  const bolumler = Array.from(adlar.values()).sort((a, b) => a.localeCompare(b, 'tr'));
  // Kullanıcı: "firma yönetimi altında bölümler var, müdürlükler bunlar" —
  // seçenekler yalnızca Firma Yönetimi > Bölümler listesi (+ Risk'te tesise seçilmiş
  // müdürlükler); listede olmayan eski bir kayıt varsa o da seçenek olarak kalır.
  if (!mudurlukler.length) { govde.innerHTML = '<tr><td colspan="2">Firma Yönetimi\'nde bölüm (müdürlük) listesi tanımlı değil.</td></tr>'; return; }
  govde.innerHTML = bolumler.length ? bolumler.map(b => {
    const secili = elleA.get(kazaBolumAnahtari(b)) || '';
    const oto = secili ? '' : otomatik(b);
    const secenekler = mudurlukler.concat(secili && !mudurlukler.includes(secili) ? [secili] : []);
    return `<tr><td>${_okKacir(b)}<div style="font-size:11px; color:var(--metin-soluk);">${_okKacir(kaynakMetni(b))}</div></td><td><select data-mud-bolum="${_okKacir(b)}" style="margin:0;">
      <option value="">${oto ? 'Otomatik: ' + _okKacir(oto) : '— Seçin —'}</option>
      ${secenekler.map(m => `<option value="${_okKacir(m)}" ${secili === m ? 'selected' : ''}>${_okKacir(m)}</option>`).join('')}
    </select></td></tr>`;
  }).join('') : '<tr><td colspan="2">Henüz bölüm yok.</td></tr>';
}

function mudurlukEslesmeleriniKaydet() {
  const es = {};
  document.querySelectorAll('#mudurlukEsGovde [data-mud-bolum]').forEach(sec => { const v = sec.value.trim().replace(/\s+/g, ' '); if (v) es[sec.getAttribute('data-mud-bolum')] = v; });
  olayMudurlukEslesmeleriniKaydet(es);
  _mudurlukEslesmeleriniCiz();
  alert(Object.keys(es).length ? `${Object.keys(es).length} bölümün müdürlüğü kaydedildi.` : 'Elle eşlemeler temizlendi (otomatik kullanılacak).');
}

function _bolumStdEslesmeleriCiz() {
  const liste = kazaStandartBolumleri();
  const govde = document.getElementById('bolumStdGovde');
  const bos = document.getElementById('bolumStdBos');
  const sayilar = new Map();
  // Çalıştığı Bölüm ve Kazanın Olduğu Bölüm birlikte taranır (sayı = alan adedi).
  olayKayitlariTumunuGetir().forEach(k => [k.bolum, k.kazaBolumu].forEach(deger => {
    const ad = String(deger || '').trim();
    if (ad && !liste.includes(ad)) sayilar.set(ad, (sayilar.get(ad) || 0) + 1);
  }));
  const satirlar = Array.from(sayilar.entries()).sort((a, b) => a[0].localeCompare(b[0], 'tr'));

  govde.innerHTML = '';
  bos.classList.remove('gorunur');
  document.getElementById('bolumStdUygulaBtn').disabled = !liste.length || !satirlar.length;
  if (!liste.length) {
    bos.classList.add('gorunur');
    bos.textContent = 'Önce yukarıdaki standart bölüm listesini kaydedin.';
  } else if (!satirlar.length) {
    bos.classList.add('gorunur');
    bos.textContent = 'Tüm kayıtların bölümü zaten standart listede.';
  }
  satirlar.forEach(([ad, sayi]) => {
    const oneri = kazaBolumOnerisi(ad, liste);
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${_okKacir(ad)}</td>
      <td>${sayi}</td>
      <td><select data-std-eski="${_okKacir(ad)}" style="margin:0;">
        <option value="">— Değiştirme —</option>
        ${liste.map(b => `<option value="${_okKacir(b)}" ${b === oneri ? 'selected' : ''}>${_okKacir(b)}</option>`).join('')}
      </select></td>`;
    govde.appendChild(tr);
  });
}

function bolumStandartlastirmaKapat() {
  document.getElementById('bolumStdModalKatman').classList.remove('acik');
}

async function bolumStandartlastirmaUygula() {
  const eslesme = {};
  document.querySelectorAll('#bolumStdGovde [data-std-eski]').forEach(sec => {
    if (sec.value) eslesme[sec.getAttribute('data-std-eski')] = sec.value;
  });
  const adet = Object.keys(eslesme).length;
  if (!adet) { alert('Değiştirilecek bir yazım seçmediniz.'); return; }
  if (!(await onayModali(`${adet} farklı bölüm yazımı seçtiğiniz standart bölümlere çevrilecek. Devam edilsin mi?`, 'Uygula'))) return;
  const guncellenen = olayBolumleriniStandartla(eslesme);
  alert(`${guncellenen} bölüm alanı güncellendi.`);
  bolumStandartlastirmaKapat();
  kayitlariCiz(document.getElementById('aramaKutusu').value);
}

function _secimDoldur(elId, secenekler, seciliDeger) {
  const el = document.getElementById(elId);
  el.innerHTML = '<option value="">— Seçiniz —</option>' + secenekler.map(s => `<option ${seciliDeger === s ? 'selected' : ''}>${s}</option>`).join('');
}

function _fkSecimDoldur(elId, secenekler, seciliDeger) {
  const el = document.getElementById(elId);
  el.innerHTML = '<option value="">— Seçiniz —</option>' + secenekler.map(s => `<option value="${s.deger}" ${String(seciliDeger) === String(s.deger) ? 'selected' : ''}>${s.etiket}</option>`).join('');
}

function fineKinneyHesabiCiz() {
  const o = document.getElementById('fkO').value;
  const f = document.getElementById('fkF').value;
  const s = document.getElementById('fkS').value;
  const kutu = document.getElementById('fkHesapKutusu');

  if (!o || !f || !s) { kutu.innerHTML = 'Risk puanını görmek için Olasılık, Frekans ve Şiddet seçiniz.'; return; }

  const puan = riskPuaniHesapla(o, f, s);
  const duzey = riskDuzeyiGetir(puan);
  kutu.innerHTML = `Fine-Kinney Risk Puanı: <strong>${puan}</strong> &nbsp; <span class="duzey-rozet duzey-${slugOlustur(duzey.etiket)}">${duzey.etiket}</span>`;
}

function aksiyonSatiriEkle() {
  _aksiyonTaslak.push(aksiyonOlustur({}));
  aksiyonListesiniCiz();
}

function aksiyonListesiniCiz() {
  const kutu = document.getElementById('aksiyonListesi');
  kutu.innerHTML = _aksiyonTaslak.map(a => `
    <div style="border-bottom:1px dashed var(--kenarlik); padding-bottom:6px; margin-bottom:8px;">
    <div style="display:grid; grid-template-columns: 1.6fr 1.6fr 1fr 110px 110px 1fr 96px 32px; gap:8px; align-items:start; margin-bottom:4px;">
      <input placeholder="Uygunsuzluk Tanımı" data-aksiyon-alan="baslik" data-aksiyon-id="${a.id}" value="${a.baslik.replace(/"/g, '&quot;')}">
      <input placeholder="Düzeltici Faaliyet" data-aksiyon-alan="duzelticiFaaliyet" data-aksiyon-id="${a.id}" value="${a.duzelticiFaaliyet.replace(/"/g, '&quot;')}">
      <input placeholder="Sorumlu" data-aksiyon-alan="sorumlu" data-aksiyon-id="${a.id}" value="${a.sorumlu.replace(/"/g, '&quot;')}">
      <input type="date" data-aksiyon-alan="termin" data-aksiyon-id="${a.id}" value="${a.termin}">
      <select data-aksiyon-alan="durum" data-aksiyon-id="${a.id}">
        ${AKSIYON_DURUMLARI.map(d => `<option ${a.durum === d ? 'selected' : ''}>${d}</option>`).join('')}
      </select>
      <input placeholder="Kanıt" data-aksiyon-alan="kanit" data-aksiyon-id="${a.id}" value="${a.kanit.replace(/"/g, '&quot;')}">
      <div style="display:flex; align-items:center; gap:6px;">
        <label class="tablo-buton" style="cursor:pointer; margin:0;" title="Kanıt fotoğrafı ekle">📷<input type="file" accept="image/*" data-aksiyon-foto="${a.id}" style="display:none;"></label>
        ${a.kanitFoto ? `<span style="display:inline-flex; flex-direction:column; align-items:center;"><img data-foto-ref="${a.kanitFoto}" style="width:40px; height:40px; object-fit:cover; border-radius:6px; border:1px solid var(--kenarlik);"><button type="button" class="tablo-buton sil" data-aksiyon-foto-kaldir="${a.id}" style="font-size:10px; padding:0 4px;">Kaldır</button></span>` : ''}
      </div>
      <button type="button" class="tablo-buton sil" data-aksiyon-sil="${a.id}" title="Sil">✕</button>
    </div>
    <div style="display:grid; grid-template-columns: 1fr 1fr 2fr; gap:8px; align-items:center;">
      <select data-aksiyon-alan="onlemTuru" data-aksiyon-id="${a.id}" title="Önlemin kontrol hiyerarşisindeki yeri">
        <option value="">Önlem Türü —</option>
        ${ONLEM_TURLERI.concat(a.onlemTuru && !ONLEM_TURLERI.includes(a.onlemTuru) ? [a.onlemTuru] : []).map(t => `<option ${a.onlemTuru === t ? 'selected' : ''}>${_okKacir(t)}</option>`).join('')}
      </select>
      <input type="date" data-aksiyon-alan="etkinlikKontrolTarihi" data-aksiyon-id="${a.id}" value="${a.etkinlikKontrolTarihi || ''}" title="Etkinlik kontrol tarihi: önlemin işe yaradığının kontrol edildiği tarih">
      <span style="font-size:11px; color:var(--metin-soluk);">← Önlem türü ve etkinlik kontrol tarihi (önlemin işe yaradığı kontrol edildiğinde)</span>
    </div>
    </div>
  `).join('') || '<p style="font-size:12px; color:var(--metin-soluk);">Henüz uygunsuzluk eklenmedi.</p>';

  kutu.querySelectorAll('[data-aksiyon-alan]').forEach(el => {
    el.addEventListener('input', () => {
      const a = _aksiyonTaslak.find(x => x.id === el.getAttribute('data-aksiyon-id'));
      if (a) a[el.getAttribute('data-aksiyon-alan')] = el.value;
    });
  });
  fotoReferanslariCoz(kutu);
  kutu.querySelectorAll('[data-aksiyon-foto]').forEach(girdi => {
    girdi.addEventListener('change', async () => {
      const dosya = girdi.files[0];
      girdi.value = '';
      if (!dosya) return;
      const a = _aksiyonTaslak.find(x => x.id === girdi.getAttribute('data-aksiyon-foto'));
      if (!a) return;
      try {
        const sonuc = await fotoYukle(dosya, 'olay-kaza/aksiyon-' + (_duzenlenenKayitId || 'gecici'));
        a.kanitFoto = sonuc.url;
        aksiyonListesiniCiz();
      } catch (hata) {
        alert(hata.message || 'Fotoğraf yüklenemedi.');
      }
    });
  });
  kutu.querySelectorAll('[data-aksiyon-foto-kaldir]').forEach(btn => {
    btn.addEventListener('click', () => {
      const a = _aksiyonTaslak.find(x => x.id === btn.getAttribute('data-aksiyon-foto-kaldir'));
      if (a) { a.kanitFoto = ''; aksiyonListesiniCiz(); }
    });
  });
  kutu.querySelectorAll('[data-aksiyon-sil]').forEach(btn => {
    btn.addEventListener('click', () => {
      _aksiyonTaslak = _aksiyonTaslak.filter(a => a.id !== btn.getAttribute('data-aksiyon-sil'));
      aksiyonListesiniCiz();
    });
  });
}

// Olay Kronolojisi — aksiyon listesiyle aynı taslak-düzenle deseni.
function kronolojiSatiriEkle() {
  _kronolojiTaslak.push(kronolojiSatiriOlustur({}));
  kronolojiListesiniCiz();
}

function kronolojiListesiniCiz() {
  const kutu = document.getElementById('kronolojiListesi');
  kutu.innerHTML = _kronolojiTaslak.map(k => `
    <div style="display:grid; grid-template-columns: 110px 1fr 32px; gap:8px; align-items:start; margin-bottom:8px;">
      <input type="time" data-kronoloji-alan="saat" data-kronoloji-id="${k.id}" value="${k.saat}">
      <input placeholder="Gelişme" data-kronoloji-alan="gelisme" data-kronoloji-id="${k.id}" value="${k.gelisme.replace(/"/g, '&quot;')}">
      <button type="button" class="tablo-buton sil" data-kronoloji-sil="${k.id}" title="Sil">✕</button>
    </div>
  `).join('') || '<p style="font-size:12px; color:var(--metin-soluk);">Henüz kronoloji satırı eklenmedi.</p>';

  kutu.querySelectorAll('[data-kronoloji-alan]').forEach(el => {
    el.addEventListener('input', () => {
      const k = _kronolojiTaslak.find(x => x.id === el.getAttribute('data-kronoloji-id'));
      if (k) k[el.getAttribute('data-kronoloji-alan')] = el.value;
    });
  });
  kutu.querySelectorAll('[data-kronoloji-sil]').forEach(btn => {
    btn.addEventListener('click', () => {
      _kronolojiTaslak = _kronolojiTaslak.filter(k => k.id !== btn.getAttribute('data-kronoloji-sil'));
      kronolojiListesiniCiz();
    });
  });
}

// Tanık İfadeleri — aynı desen.
function tanikSatiriEkle() {
  _tanikTaslak.push(tanikOlustur({}));
  tanikListesiniCiz();
}

function tanikListesiniCiz() {
  const kutu = document.getElementById('tanikListesi');
  kutu.innerHTML = _tanikTaslak.map(t => `
    <div style="display:grid; grid-template-columns: 1fr 1fr 2fr 32px; gap:8px; align-items:start; margin-bottom:8px;">
      <input placeholder="Ad Soyad" data-tanik-alan="adSoyad" data-tanik-id="${t.id}" value="${t.adSoyad.replace(/"/g, '&quot;')}">
      <input placeholder="Unvan" data-tanik-alan="unvan" data-tanik-id="${t.id}" value="${t.unvan.replace(/"/g, '&quot;')}">
      <input placeholder="İfade" data-tanik-alan="ifade" data-tanik-id="${t.id}" value="${t.ifade.replace(/"/g, '&quot;')}">
      <button type="button" class="tablo-buton sil" data-tanik-sil="${t.id}" title="Sil">✕</button>
    </div>
  `).join('') || '<p style="font-size:12px; color:var(--metin-soluk);">Henüz tanık ifadesi eklenmedi.</p>';

  kutu.querySelectorAll('[data-tanik-alan]').forEach(el => {
    el.addEventListener('input', () => {
      const t = _tanikTaslak.find(x => x.id === el.getAttribute('data-tanik-id'));
      if (t) t[el.getAttribute('data-tanik-alan')] = el.value;
    });
  });
  kutu.querySelectorAll('[data-tanik-sil]').forEach(btn => {
    btn.addEventListener('click', () => {
      _tanikTaslak = _tanikTaslak.filter(t => t.id !== btn.getAttribute('data-tanik-sil'));
      tanikListesiniCiz();
    });
  });
}

// Kullanıcı isteği: "soruşturma ekip üyelerini personel modülünden çekebilmek
// istiyorum" — Ad Soyad kutusu personel listesini önerir; listede olmayan biri
// (örn. OSGB uzmanı) yine elle yazılabilir.
function _ekipPersonelListesiniCiz(liste) {
  _ekipPersonelleri = liste;
  document.getElementById('ekipPersonelListesi').innerHTML = liste.map(p =>
    `<option value="${_okKacir(p.adSoyad)}">${_okKacir([p.sicilNo, p.gorev, p.bolum, p._firmaAdi].filter(Boolean).join(' · '))}</option>`
  ).join('');
}

// Seçilen personelin görevi unvana yazılır; elle yazılmış unvan ezilmez.
function _ekipUyesiPersoneldenDoldur(u, kutu) {
  const p = _ekipPersonelleri.find(x => x.adSoyad === u.adSoyad.trim());
  if (!p || !p.gorev || (u.unvan && u.unvan !== u._otoUnvan)) return;
  u.unvan = p.gorev;
  u._otoUnvan = p.gorev;
  kutu.querySelector(`[data-ekip-alan="unvan"][data-ekip-id="${u.id}"]`).value = p.gorev;
}

// Soruşturma Ekibi — aynı desen.
function ekipUyeSatiriEkle() {
  _ekipUyeTaslak.push(olayEkipUyesiOlustur({}));
  ekipUyeListesiniCiz();
}

function ekipUyeListesiniCiz() {
  const kutu = document.getElementById('ekipUyeListesi');
  kutu.innerHTML = _ekipUyeTaslak.map(u => `
    <div style="display:grid; grid-template-columns: 1fr 1fr 32px; gap:8px; align-items:start; margin-bottom:8px;">
      <input placeholder="Personelden seçin veya yazın" list="ekipPersonelListesi" autocomplete="off" data-ekip-alan="adSoyad" data-ekip-id="${u.id}" value="${u.adSoyad.replace(/"/g, '&quot;')}">
      <input placeholder="Unvan (örn. Vardiya Amiri)" data-ekip-alan="unvan" data-ekip-id="${u.id}" value="${u.unvan.replace(/"/g, '&quot;')}">
      <button type="button" class="tablo-buton sil" data-ekip-sil="${u.id}" title="Sil">✕</button>
    </div>
  `).join('') || '<p style="font-size:12px; color:var(--metin-soluk);">Henüz ekip üyesi eklenmedi.</p>';

  kutu.querySelectorAll('[data-ekip-alan]').forEach(el => {
    el.addEventListener('input', () => {
      const u = _ekipUyeTaslak.find(x => x.id === el.getAttribute('data-ekip-id'));
      if (!u) return;
      u[el.getAttribute('data-ekip-alan')] = el.value;
      if (el.getAttribute('data-ekip-alan') === 'adSoyad') _ekipUyesiPersoneldenDoldur(u, kutu);
    });
  });
  kutu.querySelectorAll('[data-ekip-sil]').forEach(btn => {
    btn.addEventListener('click', () => {
      _ekipUyeTaslak = _ekipUyeTaslak.filter(u => u.id !== btn.getAttribute('data-ekip-sil'));
      ekipUyeListesiniCiz();
    });
  });
}

// Formda sorulan sorular olay tipine göre farklılaşsın diye (kullanıcı
// isteği) — Ramak Kala/Tehlike Bildirimi/Maddi Hasar/Çevresel Olay ve acil
// durum türü olaylarda (Yangın, Patlama vb.) yaralı olması beklenmez, bu
// yüzden "Kişi Bilgileri (Mağdur)" ve "Yaralanma Bilgileri" bölümleri hiç
// gösterilmez. Aynı ayrım zaten validation.js'te OLAY_KISI_ZORUNLU_TIPLERI
// ile "zorunlu mu" için kullanılıyordu — burada "gösterilsin mi" için de
// aynı liste kullanılır. Tip henüz seçilmemişse (yeni kayıt, boş seçim)
// bölümler görünür kalır, admin'i şaşırtacak şekilde önceden gizlenmez.
function _okKisiBolumleriniGuncelle() {
  const tip = document.getElementById('temelOlayTipi').value;
  const goster = !tip || OLAY_KISI_ZORUNLU_TIPLERI.includes(tip);
  ['kisiBilgileriBaslik', 'kisiBilgileriIcerik', 'yaralanmaBilgileriBaslik', 'yaralanmaBilgileriIcerik', 'yasalBildirimBaslik', 'yasalBildirimIcerik'].forEach(id => {
    document.getElementById(id).style.display = goster ? '' : 'none';
  });
  // Bildirene geri bildirim yalnız ramak kala / tehlike bildiriminde anlamlı.
  const bildirimMi = !tip || _OK_BILDIRIM_TIPLERI.includes(tip);
  ['geriBildirimBaslik', 'geriBildirimIcerik'].forEach(id => {
    document.getElementById(id).style.display = bildirimMi ? '' : 'none';
  });
}

function kayitModalAc(kayitHam) {
  // Model bu oturumda genişletildi (5N1K, kronoloji, tanık ifadeleri
  // vb. yeni alanlar eklendi) — bu alanlar eklenmeden ÖNCE oluşturulmuş eski
  // kayıtlarda bu alanlar hiç yok (undefined), bu da örn. kayit.kronoloji.map(...)
  // çağrısında "Cannot read properties of undefined" hatasıyla Düzenle'nin hiç
  // açılmamasına yol açıyordu. olayKaydiOlustur eksik her alana varsayılan
  // (boş dizi/metin) atadığından, eski kaydı buradan geçirmek onu güvenle
  // normalize eder; id (ve dolayısıyla düzenleme kimliği) korunur.
  const kayit = kayitHam ? olayKaydiOlustur(kayitHam) : null;
  _duzenlenenKayitId = kayit ? kayit.id : null;
  _aksiyonTaslak = kayit ? kayit.aksiyonlar.map(a => Object.assign({}, a)) : [];

  document.getElementById('modalBaslik').textContent = kayit ? (kayit.kayitNo + ' Kaydını Düzenle') : 'Yeni Olay/Kaza Kaydı';

  // Temel bilgiler
  document.getElementById('temelKayitNo').value = kayit ? (kayit.kayitNo || '') : '';
  document.getElementById('temelOlayTipi').innerHTML = '<option value="">— Seçiniz —</option>' + olayTipiSecenekleriHtml(kayit ? kayit.olayTipi : '');
  // Ramak Kala / Tehlike Bildirimi sekmesinde "+ Yeni Kayıt" o tiple açılır.
  if (!kayit && OK_KATEGORILER[_okKategori] && OK_KATEGORILER[_okKategori].varsayilanTip && _okGorunum === 'kayitlar') {
    document.getElementById('temelOlayTipi').value = OK_KATEGORILER[_okKategori].varsayilanTip;
  }
  _okKisiBolumleriniGuncelle();
  document.getElementById('temelKazaTarihi').value = kayit ? kayit.kazaTarihi : '';
  document.getElementById('temelKazaSaati').value = kayit ? kayit.kazaSaati : '';
  _okBolumAlaniniHazirla(kayit ? kayit.bolum : '');
  _okBolumAlaniniHazirla(kayit ? kayit.kazaBolumu : '', 'temelKazaBolumu');
  document.getElementById('temelKazaYeri').value = kayit ? kayit.kazaYeri : '';
  _olayFotograflari = kayit && Array.isArray(kayit.olayYeriFotograflari) ? kayit.olayYeriFotograflari.slice(0, 3).map(f => Object.assign({}, f)) : [];
  _olayFotoOnizlemeCiz();
  _olayImzaliBelge = kayit ? (kayit.imzaliBelgeUrl || '') : '';
  _olayBelgeOnizlemeCiz();

  // Kişi — kendi firmanın personeli HEMEN doldurulur; kullanıcının yönettiği
  // diğer firmalardaki personel bulut (Firestore) üzerinden tek seferlik
  // asenkron çekildiği için geldiğinde listeye eklenir (bkz.
  // digerFirmalardanPersonelleriGetir, core/data.js -> buyukVeriFirmadanOku).
  const kendiPersonel = personelleriGetir('', false).map(p => Object.assign({}, p, { _firmaId: '', _firmaAdi: '' }));
  _personelSecenekleriniCiz(kendiPersonel, kayit);
  _ekipPersonelListesiniCiz(kendiPersonel);
  digerFirmalardanPersonelleriGetir().then(digerPersonel => {
    _personelSecenekleriniCiz(kendiPersonel.concat(digerPersonel), kayit);
    _ekipPersonelListesiniCiz(kendiPersonel.concat(digerPersonel));
  });
  document.getElementById('kisiSicilNo').value = kayit ? kayit.sicilNo : '';
  document.getElementById('kisiGorev').value = kayit ? kayit.gorev : '';
  document.getElementById('kisiIseGirisTarihi').value = kayit ? kayit.iseGirisTarihi : '';
  document.getElementById('kisiYas').value = kayit && kayit.magdurYasi != null ? kayit.magdurYasi : '';

  // Olay Anlatımı (Kaza Özeti)
  document.getElementById('anlatimIsTanimi').value = kayit ? kayit.isTanimi : '';
  document.getElementById('anlatimAciklama').value = kayit ? kayit.aciklama : '';
  document.getElementById('anlatimPotansiyelSonuc').value = kayit ? kayit.potansiyelSonuc : '';
  document.getElementById('anlatimTehlikeliMadde').value = kayit ? kayit.tehlikeliMadde : '';
  document.getElementById('anlatimTanikSayisi').value = kayit && kayit.tanikSayisi != null ? kayit.tanikSayisi : '';

  // Yaralanma / Sınıflandırma
  _secimDoldur('siniflandirmaYaralanmaTuru', YARALANMA_TURLERI, kayit ? kayit.yaralanmaTuru : '');
  document.getElementById('siniflandirmaYaralananUzuv').value = kayit ? kayit.yaralananUzuv : '';
  document.getElementById('siniflandirmaKayipGun').value = kayit && kayit.kayipGun != null ? kayit.kayipGun : '';
  document.getElementById('siniflandirmaDartGun').value = kayit && kayit.dartGun != null ? kayit.dartGun : '';

  // Olay Kronolojisi
  _kronolojiTaslak = kayit ? kayit.kronoloji.map(k => Object.assign({}, k)) : [];
  kronolojiListesiniCiz();

  // Tanık İfadeleri
  _tanikTaslak = kayit ? kayit.tanikIfadeleri.map(t => Object.assign({}, t)) : [];
  tanikListesiniCiz();

  // Fine-Kinney
  _fkSecimDoldur('fkO', OLASILIK_SECENEKLERI, kayit ? kayit.fkO : '');
  _fkSecimDoldur('fkF', FREKANS_SECENEKLERI, kayit ? kayit.fkF : '');
  _fkSecimDoldur('fkS', SIDDET_SECENEKLERI, kayit ? kayit.fkS : '');
  fineKinneyHesabiCiz();

  // 5N1K Analizi
  document.getElementById('analiz5n1kNe').value = kayit ? kayit.analizNe : '';
  document.getElementById('analiz5n1kNerede').value = kayit ? kayit.analizNerede : '';
  document.getElementById('analiz5n1kNeZaman').value = kayit ? kayit.analizNeZaman : '';
  document.getElementById('analiz5n1kKim').value = kayit ? kayit.analizKim : '';
  document.getElementById('analiz5n1kNasil').value = kayit ? kayit.analizNasil : '';
  document.getElementById('analiz5n1kNeden').value = kayit ? kayit.analizNeden : '';

  // İlgili Mevzuat
  _mevzuatSeciliDoldur(kayit ? (kayit.ilgiliMevzuat || '').split('\n').map(s => s.trim()).filter(Boolean) : []);

  // Aksiyonlar (DÖF)
  aksiyonListesiniCiz();

  // Doğrudan / kök nedenler
  document.getElementById('nedenGuvensizDavranis').value = kayit ? kayit.guvensizDavranis : '';
  document.getElementById('nedenGuvensizDurum').value = kayit ? kayit.guvensizDurum : '';
  document.getElementById('nedenKokNeden').value = kayit ? kayit.kokNeden : '';

  // Yasal bildirim ve sağlık süreci
  document.getElementById('yasalSgkBildirimTarihi').value = kayit ? kayit.sgkBildirimTarihi : '';
  document.getElementById('yasalIseDonusTarihi').value = kayit ? kayit.iseDonusTarihi : '';
  document.getElementById('yasalSaglikKurulusu').value = kayit ? kayit.saglikKurulusu : '';

  // Risk değerlendirmesiyle ilişki — Riske Aktar ile aktarılmışsa risk no önerilir.
  const riskIliskiDegeri = kayit ? kayit.riskIliskisi : '';
  const riskSecenekleri = RISK_ILISKI_SECENEKLERI.includes(riskIliskiDegeri) || !riskIliskiDegeri ? RISK_ILISKI_SECENEKLERI : RISK_ILISKI_SECENEKLERI.concat([riskIliskiDegeri]);
  document.getElementById('riskIliskisi').innerHTML = '<option value="">— Seçiniz —</option>' + riskSecenekleri.map(s => `<option ${s === riskIliskiDegeri ? 'selected' : ''}>${_okKacir(s)}</option>`).join('');
  const aktarilanRiskNo = kayit && typeof riskeAktarilanRiskNo === 'function' ? riskeAktarilanRiskNo('olay-kaza', kayit.id) : null;
  document.getElementById('riskNoBaglanti').value = kayit ? (kayit.riskNoBaglanti || (aktarilanRiskNo && aktarilanRiskNo !== '✓' ? aktarilanRiskNo : '')) : '';

  // Bildirene geri bildirim
  document.getElementById('geriBildirimTarihi').value = kayit ? kayit.geriBildirimTarihi : '';
  document.getElementById('geriBildirimNotu').value = kayit ? kayit.geriBildirimNotu : '';

  // Sonuç ve Değerlendirme
  document.getElementById('sonucDegerlendirme').value = kayit ? kayit.sonucDegerlendirme : '';

  // Dağıtım / ekler — yeni kayıtta varsayılan dağıtım listesi önerilir.
  document.getElementById('raporDagitim').value = kayit ? kayit.dagitim : OLAY_VARSAYILAN_DAGITIM;
  document.getElementById('raporEkler').value = kayit ? kayit.ekler : '';

  // Rapor Bilgileri (Hazırlayan / Soruşturma Ekibi / Onaylayan)
  document.getElementById('raporHazirlayanAdi').value = kayit ? kayit.hazirlayanAdi : '';
  document.getElementById('raporHazirlayanUnvan').value = kayit ? kayit.hazirlayanUnvan : '';
  _ekipUyeTaslak = kayit ? kayit.ekipUyeleri.map(u => Object.assign({}, u)) : [];
  ekipUyeListesiniCiz();
  document.getElementById('raporOnaylayanAdi').value = kayit ? kayit.onaylayanAdi : '';
  document.getElementById('raporOnaylayanUnvan').value = kayit ? kayit.onaylayanUnvan : '';
  document.getElementById('raporKazaSinifi').value = kayit ? kayit.kazaSinifi : '';
  document.getElementById('raporSorusturmaBaslangic').value = kayit ? kayit.sorusturmaBaslangic : '';
  document.getElementById('raporSorusturmaBitis').value = kayit ? kayit.sorusturmaBitis : '';

  // Kapanış
  document.getElementById('kapanisTarihi').value = kayit ? kayit.kapanisTarihi : '';
  document.getElementById('kapanisDurum').innerHTML = OLAY_DURUMLARI.map(d => `<option ${kayit && kayit.durum === d ? 'selected' : ''}>${d}</option>`).join('');

  temizleFormHatalari();
  document.getElementById('modalKatman').classList.add('acik');
}

function kayitModalKapat() {
  document.getElementById('modalKatman').classList.remove('acik');
  _duzenlenenKayitId = null;
}

function temizleFormHatalari() {
  document.querySelectorAll('#kayitForm .alan-hatasi').forEach(el => el.textContent = '');
}

async function formGonderildi(e) {
  e.preventDefault();
  temizleFormHatalari();

  const personelSecim = document.getElementById('kisiPersonelId');
  const personelSecilenOption = personelSecim.options[personelSecim.selectedIndex];
  const personelFirmaId = (personelSecilenOption ? personelSecilenOption.getAttribute('data-firma-id') : '') || '';
  const personelAdSoyad = personelSecim.value ? personelSecilenOption.getAttribute('data-ad-soyad') : '';

  const veriler = {
    kayitNo: document.getElementById('temelKayitNo').value,
    olayTipi: document.getElementById('temelOlayTipi').value,
    kazaTarihi: document.getElementById('temelKazaTarihi').value,
    kazaSaati: document.getElementById('temelKazaSaati').value,
    bolum: document.getElementById('temelBolum').value,
    kazaBolumu: document.getElementById('temelKazaBolumu').value,
    kazaYeri: document.getElementById('temelKazaYeri').value,
    olayYeriFotograflari: _olayFotograflari,

    personelId: personelSecim.value,
    personelFirmaId: personelFirmaId,
    adSoyad: personelAdSoyad || '',
    sicilNo: document.getElementById('kisiSicilNo').value,
    gorev: document.getElementById('kisiGorev').value,
    iseGirisTarihi: document.getElementById('kisiIseGirisTarihi').value,
    magdurYasi: document.getElementById('kisiYas').value,

    isTanimi: document.getElementById('anlatimIsTanimi').value,
    aciklama: document.getElementById('anlatimAciklama').value,
    potansiyelSonuc: document.getElementById('anlatimPotansiyelSonuc').value,
    tehlikeliMadde: document.getElementById('anlatimTehlikeliMadde').value,
    tanikSayisi: document.getElementById('anlatimTanikSayisi').value,

    yaralanmaTuru: document.getElementById('siniflandirmaYaralanmaTuru').value,
    yaralananUzuv: document.getElementById('siniflandirmaYaralananUzuv').value,
    kayipGun: document.getElementById('siniflandirmaKayipGun').value,
    dartGun: document.getElementById('siniflandirmaDartGun').value,

    kronoloji: _kronolojiTaslak.filter(k => k.gelisme.trim()),
    tanikIfadeleri: _tanikTaslak.filter(t => t.adSoyad.trim() || t.ifade.trim()),

    fkO: document.getElementById('fkO').value,
    fkF: document.getElementById('fkF').value,
    fkS: document.getElementById('fkS').value,

    analizNe: document.getElementById('analiz5n1kNe').value,
    analizNerede: document.getElementById('analiz5n1kNerede').value,
    analizNeZaman: document.getElementById('analiz5n1kNeZaman').value,
    analizKim: document.getElementById('analiz5n1kKim').value,
    analizNasil: document.getElementById('analiz5n1kNasil').value,
    analizNeden: document.getElementById('analiz5n1kNeden').value,

    ilgiliMevzuat: _mevzuatSecilenleriTopla(),

    aksiyonlar: _aksiyonTaslak.filter(a => a.baslik.trim() || a.duzelticiFaaliyet.trim()),

    guvensizDavranis: document.getElementById('nedenGuvensizDavranis').value,
    guvensizDurum: document.getElementById('nedenGuvensizDurum').value,
    kokNeden: document.getElementById('nedenKokNeden').value,

    sgkBildirimTarihi: document.getElementById('yasalSgkBildirimTarihi').value,
    iseDonusTarihi: document.getElementById('yasalIseDonusTarihi').value,
    saglikKurulusu: document.getElementById('yasalSaglikKurulusu').value,

    riskIliskisi: document.getElementById('riskIliskisi').value,
    riskNoBaglanti: document.getElementById('riskNoBaglanti').value,

    geriBildirimTarihi: document.getElementById('geriBildirimTarihi').value,
    geriBildirimNotu: document.getElementById('geriBildirimNotu').value,

    sonucDegerlendirme: document.getElementById('sonucDegerlendirme').value,
    dagitim: document.getElementById('raporDagitim').value,
    ekler: document.getElementById('raporEkler').value,

    hazirlayanAdi: document.getElementById('raporHazirlayanAdi').value,
    hazirlayanUnvan: document.getElementById('raporHazirlayanUnvan').value,
    ekipUyeleri: _ekipUyeTaslak.filter(u => u.adSoyad.trim() || u.unvan.trim()),
    onaylayanAdi: document.getElementById('raporOnaylayanAdi').value,
    onaylayanUnvan: document.getElementById('raporOnaylayanUnvan').value,
    kazaSinifi: document.getElementById('raporKazaSinifi').value,
    sorusturmaBaslangic: document.getElementById('raporSorusturmaBaslangic').value,
    sorusturmaBitis: document.getElementById('raporSorusturmaBitis').value,

    kapanisTarihi: document.getElementById('kapanisTarihi').value,
    durum: document.getElementById('kapanisDurum').value,

    imzaliBelgeUrl: _olayImzaliBelge
  };

  const sonuc = _duzenlenenKayitId ? olayKaydiGuncelle(_duzenlenenKayitId, veriler) : olayKaydiEkle(veriler);
  if (!sonuc.basarili) {
    Object.keys(sonuc.hatalar).forEach(alan => {
      const hataEl = document.getElementById(alan + 'Hata');
      if (hataEl) hataEl.textContent = sonuc.hatalar[alan];
    });
    return;
  }

  kayitModalKapat();
  // Kaydedilen kayıt açık sekmede görünmüyorsa kendi sekmesine geçilir
  // (ör. İş Kazaları sekmesinden Ramak Kala kaydı girildiyse).
  const hedefKat = okKategoriBul(veriler.olayTipi);
  if (_okKategori !== 'tumu' && hedefKat !== _okKategori) okKategoriSec(hedefKat);
  else kayitlariCiz(document.getElementById('aramaKutusu').value);

  if (sonuc.uyarilar && sonuc.uyarilar.length) {
    alert('Kayıt kaydedildi, ancak şu aktarımlar tamamlanamadı:\n\n' + sonuc.uyarilar.join('\n'));
  }
}

// ==================== RCA İSTATİSTİK ====================

let _calismaSaatiSeciliYil = null;

function _calismaSaatiYillariGetir() {
  const ayarlar = olayAyarlariniGetir();
  const yillar = new Set(Object.keys(ayarlar.aylikCalismaSaatleri || {}));
  Object.keys(CALISMA_SAATI_VARSAYILAN).forEach(y => yillar.add(y));
  yillar.add(String(new Date().getFullYear()));
  return Array.from(yillar).sort();
}

function calismaSaatiTablosunuCiz() {
  const secici = document.getElementById('calismaSaatiYil');
  const yillar = _calismaSaatiYillariGetir();
  if (!_calismaSaatiSeciliYil || !yillar.includes(_calismaSaatiSeciliYil)) {
    _calismaSaatiSeciliYil = yillar[yillar.length - 1];
  }
  secici.innerHTML = yillar.map(y => `<option value="${y}" ${y === _calismaSaatiSeciliYil ? 'selected' : ''}>${y}</option>`).join('');

  const ayarlar = olayAyarlariniGetir();
  const yil = _calismaSaatiSeciliYil;
  // Bu yıl için henüz kaydedilmiş bir tablo yoksa, kullanıcının paylaştığı
  // gerçek/tahmini varsayılan değerlerle (bkz. CALISMA_SAATI_VARSAYILAN)
  // önceden doldurulur -- "Kaydet" gerekmeden görüntülenir, herhangi bir
  // hücre değiştirildiğinde otomatik kaydedilir.
  const kaynak = (ayarlar.aylikCalismaSaatleri && ayarlar.aylikCalismaSaatleri[yil]) || CALISMA_SAATI_VARSAYILAN[yil] || {};

  const govde = document.getElementById('calismaSaatiTabloGovde');
  govde.innerHTML = CALISMA_SAATI_AY_ANAHTARLARI.map(ay => {
    const veri = kaynak[ay] || { saat: '', tahmini: false };
    return `<tr>
      <td>${CALISMA_SAATI_AY_ADLARI[ay]}</td>
      <td><input type="number" step="0.5" min="0" data-cs-saat="${ay}" value="${veri.saat !== '' && veri.saat != null ? veri.saat : ''}" style="width:120px;"></td>
      <td style="text-align:center;"><input type="checkbox" data-cs-tahmini="${ay}" ${veri.tahmini ? 'checked' : ''}></td>
    </tr>`;
  }).join('');
}

function calismaSaatiKaydet() {
  const yil = _calismaSaatiSeciliYil;
  const govde = document.getElementById('calismaSaatiTabloGovde');
  const ayVerileri = {};
  CALISMA_SAATI_AY_ANAHTARLARI.forEach(ay => {
    const saatEl = govde.querySelector(`[data-cs-saat="${ay}"]`);
    const tahminiEl = govde.querySelector(`[data-cs-tahmini="${ay}"]`);
    ayVerileri[ay] = { saat: Number(saatEl.value || 0), tahmini: !!tahminiEl.checked };
  });
  olayCalismaSaatiYiliniKaydet(yil, ayVerileri);
  rcaOzetiCiz();
}

// Kullanıcı isteği: kurul raporundaki iş kazası grafikleri ve istatistikleri
// Olay/Kaza'da da olsun — aynı hesap ve grafikler (core/kaza-istatistik.js).
// Seçilen yıl bu yılsa Ocak–bu ay ve bugüne kadar, geçmiş bir yılsa tüm yıl.
// Kullanıcı isteği (2026-12-11): bölüm bazında iş kazası ısı haritası (bölüm × ay).
function _kazaIsiHaritasiHtml(kd) {
  const h = kd && kd.isiHaritasi;
  if (!h || !h.satirlar.length) return '';
  const hucre = (v, gun) => {
    const r = kazaIsiRengi(v, h.enBuyuk);
    return `<td style="text-align:center; background:#${r.zemin}; color:#${r.yazi}; font-weight:${v ? 700 : 400}; padding:6px 4px; border:1px solid #e2e8f0;" title="${v} kaza${gun ? `, ${gun} gün kayıp` : ''}">${v || '·'}${gun ? `<div style="font-size:10px; font-weight:400; opacity:.85;">${gun} g</div>` : ''}</td>`;
  };
  const kisaAy = a => a.slice(0, 3);
  return `
    <h4 style="margin:6px 0 8px;">${kd.yil} Yılı Bölüm Bazında İş Kazası Isı Haritası (Ocak–${kd.sonAyAdi})</h4>
    <div class="tablo-scroll" style="margin-bottom:6px;"><table class="veri-tablosu" style="border-collapse:collapse;">
      <thead><tr><th>Kazanın Olduğu Bölüm</th>${h.aylar.map(a => `<th style="text-align:center;">${kisaAy(a)}</th>`).join('')}<th style="text-align:center;">Toplam</th><th style="text-align:center;">Kayıp Gün</th></tr></thead>
      <tbody>
        ${h.satirlar.map(s => `<tr><td style="white-space:nowrap;">${_okKacir(s.etiket)}</td>${s.aylar.map((v, i) => hucre(v, s.gunler[i])).join('')}<td style="text-align:center; font-weight:700;">${s.toplam}</td><td style="text-align:center;">${s.kayipGun}</td></tr>`).join('')}
        <tr style="font-weight:700; background:#f1f5f9;"><td>Toplam</td>${h.ayToplam.map(v => `<td style="text-align:center;">${v}</td>`).join('')}<td style="text-align:center;">${h.toplam}</td><td style="text-align:center;">${h.satirlar.reduce((t, s) => t + s.kayipGun, 0)}</td></tr>
      </tbody>
    </table></div>
    <p style="font-size:12px; color:var(--metin-soluk); margin:0 0 14px;">Renk koyulaştıkça o bölümde o ay daha çok iş kazası olmuştur (sarı → turuncu → kırmızı). Hücredeki "g" iş günü kaybıdır.</p>`;
}

function kazaIstatistikleriniCiz() {
  const secim = document.getElementById('kazaIstYil');
  const kutu = document.getElementById('kazaIstatistikKutusu');
  const buYil = new Date().getFullYear();
  if (!secim.options.length) {
    for (let y = buYil; y >= buYil - 4; y--) secim.insertAdjacentHTML('beforeend', `<option value="${y}">${y}</option>`);
    secim.addEventListener('change', kazaIstatistikleriniCiz);
  }
  const yil = Number(secim.value) || buYil;
  const sonAy = yil === buYil ? new Date().getMonth() + 1 : 12;
  const kd = kazaIstatistikleriHesapla(yil, sonAy, yil === buYil ? bugunIso() : `${yil}-12-31`);
  if (!kd) { kutu.innerHTML = ''; return; }

  const yilEtiketleri = kd.besYil.map(y => String(y.yil));
  const trend = _yillikTrendGrafikCiz(`Yıllara Göre İş Kazası Sayısı (Ocak–${kd.sonAyAdi})`, yilEtiketleri, kd.besYil.map(y => y.kazaSayisi), '#1d4ed8', '#c7d2e5');
  const pasta = _ikiPastaGrafikCiz(`${kd.yil} Kaza / Yaralanma Türleri`, kd.yaralanmaTurleri, `${kd.yil} Yaralanan Uzuv`, kd.yaralananUzuvlar);
  const resim = g => `<img src="${g.dataUrl}" alt="" style="width:100%; max-width:900px; height:auto; display:block; margin:0 auto 14px; border:1px solid var(--kenarlik); border-radius:8px;">`;
  const tablo = (basliklar, satirlar) => `
    <div class="tablo-scroll" style="margin-bottom:14px;"><table class="veri-tablosu">
      <thead><tr>${basliklar.map(b => `<th>${b}</th>`).join('')}</tr></thead>
      <tbody>${satirlar.map(s => `<tr>${s.map(h => `<td>${_okKacir(h)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
  const kazasiz = kd.kazasizGun == null ? 'Kayıtlı iş kazası bulunmamaktadır.' : `Son iş kazası: ${gunAyYil(kd.sonKazaTarihi)} — kazasız geçen gün: ${kd.kazasizGun}`;

  kutu.innerHTML = `
    <p style="font-size:12px; color:var(--metin-soluk); margin:4px 0 10px;">Yıllar aynı aralık (Ocak–${kd.sonAyAdi}) için karşılaştırılmıştır. İş kazası = kayıp günlü kaza + kısıtlı iş / görev değişikliği + tıbbi tedavi + ilk yardım. Bölümler standart bölüm listesine göre gruplanır (🏷️ Bölümleri Standartlaştır).</p>
    ${tablo(['Gösterge', ...yilEtiketleri], [
      ['İş Kazası Sayısı', ...kd.besYil.map(y => String(y.kazaSayisi))],
      ['Kayıp Günlü Kaza', ...kd.besYil.map(y => String(y.lti))],
      ['Toplam İş Günü Kaybı', ...kd.besYil.map(y => String(y.toplamKayipGun))]
    ])}
    <p style="font-weight:700; margin:0 0 12px;">${_okKacir(kazasiz)}</p>
    ${resim(trend)}
    ${resim(pasta)}
    <h4 style="margin:6px 0 8px;">Bölüm / Birim Dağılımı</h4>
    ${kd.bolumKarsilastirma && kd.bolumKarsilastirma.yerler && kd.bolumKarsilastirma.yerler.length
      ? tablo(['Kazanın Olduğu Bölüm', 'Adet', 'Kazalı Kimin Çalışanı'], kd.bolumKarsilastirma.yerler.map(b => [b.etiket, String(b.sayi), b.kazalilarMetni]))
      : kd.bolumler.length ? tablo(['Bölüm / Birim', 'Adet'], kd.bolumler.map(b => [b.etiket, String(b.sayi)])) : '<div class="bos-durum gorunur">Kayıt yok.</div>'}
    ${_kazaIsiHaritasiHtml(kd)}
    <h4 style="margin:6px 0 8px;">${kd.yil} Yılı İş Kazaları ve Açıklamaları (Ocak–${kd.sonAyAdi})</h4>
    ${kd.kazalarTumu.length
      ? tablo(['Tarih', 'Tür', 'Yer / Birim', 'Kayıp Gün', 'Açıklama'], kd.kazalarTumu.map(k => [gunAyYil(k.tarih) || '-', k.tur, k.yer || '-', String(k.kayipGun), k.aciklama || 'Açıklama girilmemiş.']))
      : '<div class="bos-durum gorunur">Bu dönemde iş kazası kaydı yok.</div>'}
  `;
  // OSHA / Avrupa karşılaştırmalı panel (kiyas-paneli.js)
  kazaKiyasPaneliniCiz(yil, sonAy, yil === buYil ? bugunIso() : `${yil}-12-31`);
}

function rcaOzetiCiz() {
  kazaIstatistikleriniCiz();
  calismaSaatiTablosunuCiz();

  const ozet = olayRCAOzetiHesapla();
  const kart = (etiket, deger) => `<div class="istatistik-kutu"><span>${etiket}</span><b>${deger}</b></div>`;
  const dagilimHtml = (baslik, satirlar) => `
    <div class="kart" style="margin-bottom:14px;">
      <div class="card-title" style="margin-bottom:8px;"><h3 style="margin:0; font-size:14px;">${baslik}</h3></div>
      ${satirlar.length
        ? satirlar.map(([k, v]) => `<div style="display:flex; justify-content:space-between; font-size:13px; padding:6px 0; border-bottom:1px solid var(--kenarlik);"><span>${k}</span><strong>${v}</strong></div>`).join('')
        : '<div class="bos-durum gorunur">Veri yok.</div>'}
    </div>
  `;

  document.getElementById('rcaKutusu').innerHTML = `
    <div class="istatistik-grid">
      ${kart('Toplam Kayıt', ozet.toplam)}
      ${kart('Kayıt Edilebilir Olay', ozet.oranlar.kayitEdilebilir)}
      ${kart('TRIR', ozet.oranlar.TRIR.toFixed(2))}
      ${kart('LTIFR', ozet.oranlar.LTIFR.toFixed(2))}
      ${kart('Şiddet Oranı', ozet.oranlar.siddetOrani.toFixed(2))}
      ${kart('DART Oranı', ozet.oranlar.DARTOrani.toFixed(2))}
      ${kart('Açık Aksiyon', ozet.acikAksiyonSayisi)}
      ${kart('Gecikmiş Aksiyon', ozet.gecikmisAksiyonSayisi)}
    </div>

    <div class="istatistik-grid" style="grid-template-columns: repeat(6, minmax(100px,1fr));">
      ${kart('Ramak Kala', ozet.oranlar.ramakKala)}
      ${kart('İlk Yardım', ozet.oranlar.ilkYardim)}
      ${kart('Tıbbi Tedavi', ozet.oranlar.tibbi)}
      ${kart('LTI', ozet.oranlar.lti)}
      ${kart('DART', ozet.oranlar.dart)}
      ${kart('Ölüm', ozet.oranlar.olum)}
    </div>

    <div class="modul-grid" style="grid-template-columns: repeat(auto-fill, minmax(260px,1fr));">
      <div>${dagilimHtml('Çalıştığı Bölüme Göre', ozet.bolumeGore)}</div>
      <div>${dagilimHtml('Kazanın Olduğu Bölüme Göre', ozet.kazaBolumuneGore)}</div>
      <div>${dagilimHtml('Kişiye Göre', ozet.kisiyeGore)}</div>
      <div>${dagilimHtml('Olay Tipine Göre', ozet.olayTipineGore)}</div>
      <div>${dagilimHtml('Yaralanma Türüne Göre', ozet.yaralanmaTurune)}</div>
      <div>${dagilimHtml('Tehlikeli Maddeye Göre', ozet.tehlikeliMaddeyeGore)}</div>
      <div>${dagilimHtml('Aylık Trend', ozet.aylikTrend)}</div>
    </div>

    <div class="card-title" style="margin:20px 0 8px;"><h3 style="margin:0; font-size:14px;">En Yüksek Fine-Kinney Riskli Olaylar</h3></div>
    <div class="tablo-scroll">
      <table class="veri-tablosu">
        <thead><tr><th>Kayıt No</th><th>Çalıştığı Bölüm</th><th>Olay Tipi</th><th>Fine-Kinney RP</th></tr></thead>
        <tbody>
          ${ozet.yuksekRiskliler.map(k => `<tr><td>${k.kayitNo}</td><td>${k.bolum}</td><td>${k.olayTipi}</td><td>${k.fkRP}</td></tr>`).join('') || '<tr><td colspan="4">Fine-Kinney puanlanmış kayıt yok.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
}


// ---- Geriye dönük yeniden numaralandırma (2026-12-10) ----
// Önce değişecek numaraları tür tür gösterir; "Uygula" denmeden hiçbir şey
// yazılmaz (bkz. service.js olayYenidenNumaralandirVeYukselt).
function yenidenNumaralandirmaAc() {
  const o = olayYenidenNumaralandirmaOnizle();
  let katman = document.getElementById('okNoKatman');
  if (!katman) {
    katman = document.createElement('div');
    katman.id = 'okNoKatman';
    katman.className = 'modal-katman';
    document.body.appendChild(katman);
  }
  const TUR = { KZ: 'İş Kazaları (KZ)', RK: 'Ramak Kala (RK)', TB: 'Tehlike Bildirimi (TB)', OL: 'Diğer Olaylar (OL)' };
  const gruplar = {};
  o.numara.forEach(p => { const t = p.yeni.slice(0, 2); (gruplar[t] = gruplar[t] || []).push(p); });
  const tablo = Object.keys(TUR).filter(t => gruplar[t]).map(t => `
    <div style="font-weight:600; margin:12px 0 4px;">${TUR[t]} — ${gruplar[t].length} kayıt</div>
    <table class="veri-tablosu" style="font-size:12px;"><thead><tr><th>Eski No</th><th>Yeni No</th><th>Tür</th><th>Tarih</th></tr></thead><tbody>
    ${gruplar[t].sort((a, b) => a.yeni.localeCompare(b.yeni, 'tr', { numeric: true })).map(p => `<tr><td>${_okKacir(p.eski || '—')}</td><td><b>${_okKacir(p.yeni)}</b></td><td>${_okKacir(p.olayTipi)}</td><td>${_okKacir(typeof gunAyYil === 'function' ? gunAyYil(p.tarih) : p.tarih)}</td></tr>`).join('')}
    </tbody></table>`).join('');
  const bosMu = !o.numara.length && !o.rapor.length;
  katman.innerHTML = `
    <div class="modal-kutu" style="max-width:760px;">
      <h3>Numaraları Yeniden Ver</h3>
      <p style="font-size:13px; color:var(--metin-soluk);">Her tür kendi sırasıyla ve olay yılına göre numaralanır: <b>KZ01/2026</b> iş kazası, <b>RK01/2026</b> ramak kala, <b>TB01/2026</b> tehlike bildirimi, <b>OL01/2026</b> diğer olaylar. Sıra, olay tarihine ve saatine göredir. Eski numara kayıtta "eskiKayitNo" olarak saklanır; bağlı Uygunsuzluk ve Risk kayıtlarındaki numara da güncellenir.</p>
      <p style="font-size:13px;">Toplam ${o.toplam} kayıt · numarası değişecek: <b>${o.numara.length}</b> · rapor formatına yükseltilecek (boş dağıtım listesi vb.): <b>${o.rapor.length}</b></p>
      <div style="max-height:52vh; overflow:auto;">${tablo || '<p>Tüm numaralar zaten yeni düzende.</p>'}</div>
      <div class="modal-eylemler">
        <button type="button" class="ikincil" id="okNoIptal">Kapat</button>
        ${bosMu ? '' : '<button type="button" class="birincil" id="okNoUygula">Uygula</button>'}
      </div>
    </div>`;
  katman.classList.add('acik');
  document.getElementById('okNoIptal').onclick = () => katman.classList.remove('acik');
  const uygula = document.getElementById('okNoUygula');
  if (uygula) uygula.onclick = async () => {
    uygula.disabled = true; uygula.textContent = 'Uygulanıyor…';
    const s = await olayYenidenNumaralandirVeYukselt();
    katman.classList.remove('acik');
    if (!s.basarili) { alert(s.hata); return; }
    alert(`${s.numaraSayisi} kaydın numarası yenilendi, ${s.raporSayisi} kayıt yeni rapor formatına yükseltildi.` +
      (s.uygunsuzlukSayisi || s.riskSayisi ? `\nBağlı kayıtlar güncellendi: ${s.uygunsuzlukSayisi} uygunsuzluk, ${s.riskSayisi} risk.` : ''));
    if (typeof kayitlariCiz === 'function') kayitlariCiz(document.getElementById('aramaKutusu').value);
  };
}