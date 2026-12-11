// Uygunsuzluk / DÖF ekranının DOM işlemleri.

let _usGorunum = 'kayitlar';
let _duzenlenenKayitId = null;
// Saha Dijital Haritası'ndan "Nokta Ekle → Uygunsuzluk" ile buraya
// yönlendirildiğinde (bkz. modules/harita/ui.js) taşınan konum — form
// kaydedilirken yeni kayda eklenir. Düzenlemede kullanılmaz.
let _bekleyenHaritaKonum = null;
let _usFotoOncesi = '';
let _usFotoSonrasi = '';
// Ek 3 öncesi/sonrası çifti (kullanıcı isteği) — { oncesi2, sonrasi2, oncesi3, sonrasi3, oncesi4, sonrasi4 }.
let _usEkFoto = { oncesi2: '', sonrasi2: '', oncesi3: '', sonrasi3: '', oncesi4: '', sonrasi4: '' };
const _US_EK_FOTO_SIRA = [2, 3, 4];
let _secilenKonuId = '';

// Konu/Defter dropdown'ını doldurur; seçim hâlâ mevcutsa korunur.
function _konuSecimDoldur() {
  const secim = document.getElementById('konuSecim');
  const oncekiSecim = secim.value || _secilenKonuId;
  const konular = uygunsuzlukKonulariniGetir();

  secim.innerHTML = '<option value="">Tüm Konular</option>' +
    konular.map(k => `<option value="${k.id}">${_usKacir(k.ad)} (${k.kayitSayisi})</option>`).join('');

  const gecerliMi = konular.some(k => k.id === oncekiSecim);
  secim.value = gecerliMi ? oncekiSecim : '';
  _secilenKonuId = secim.value;
}

// Bölüm filtresi dropdown'ını, SEÇİLİ KONU kapsamındaki kayıtlarda geçen
// bölüm adlarıyla doldurur (kullanıcı isteği: "uygunsuzlukları bölüm
// bazında da filtreleyebilmek istiyorum ama konuların kendi içinde
// filtrelediğim şekilde" — yani bölüm filtresi, konu seçimini EZMEZ,
// onun İÇİNDE çalışır). Seçim hâlâ geçerliyse korunur.
function _usBolumFiltreDoldur() {
  const secim = document.getElementById('bolumFiltre');
  const oncekiSecim = secim.value;
  const bolumler = Array.from(new Set(
    uygunsuzluklariGetir('', { konuId: _secilenKonuId }).map(k => (k.bolum || '').trim()).filter(Boolean)
  )).sort((a, b) => a.localeCompare(b, 'tr'));

  secim.innerHTML = '<option value="">Tüm Bölümler</option>' +
    bolumler.map(b => `<option value="${_usKacir(b)}">${_usKacir(b)}</option>`).join('');

  secim.value = bolumler.includes(oncekiSecim) ? oncekiSecim : '';
}

// Tüm filtreleri (arama kutusu hariç) tek yerden okur — dışa aktarım, PDF,
// yazdırma ve tablo çizimi hep aynı filtre setini kullanır.
function _usAktifFiltreleriGetir() {
  return {
    durum: document.getElementById('durumFiltre').value,
    riskSeviyesi: document.getElementById('riskFiltre').value,
    bolum: document.getElementById('bolumFiltre').value,
    konuId: _secilenKonuId
  };
}

function _usKacir(v) {
  return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

// "İlgili Yasal Şartlar" çoklu seçim kutusunu YASAL_SART_LISTESI ile bir kez
// doldurur (bkz. model.js) — eski platformdaki select#yasalSartlar ile aynı.
function _yasalSartlariDoldur() {
  const secim = document.getElementById('yasalSartlar');
  secim.innerHTML = YASAL_SART_LISTESI.map(metin => `<option value="${_usKacir(metin)}">${_usKacir(metin)}</option>`).join('');
}

function _seciliYasalSartlariGetir() {
  return Array.from(document.getElementById('yasalSartlar').selectedOptions).map(o => o.value);
}

function _yasalSartlariSec(secili) {
  const liste = Array.isArray(secili) ? secili : [];
  Array.from(document.getElementById('yasalSartlar').options).forEach(opt => {
    opt.selected = liste.includes(opt.value);
  });
}

// deger, doğrudan gösterilebilir bir url OLABİLİR ya da "fotoref:<id>" gibi
// ayrı bir Firestore belgesine işaret eden bir referans olabilir — img'e
// data-foto-ref olarak yazılır, fotoReferanslariCoz() ikisini de doğru çözer.
function _usFotoOnizlemeCiz(kutuId, deger, temizleFn) {
  const kutu = document.getElementById(kutuId);
  kutu.innerHTML = deger
    ? `<div style="display:flex; align-items:center; gap:10px;">
         <img data-foto-ref="${deger}" style="width:72px; height:72px; object-fit:cover; border-radius:8px; border:1px solid var(--kenarlik);">
         <div>
           <div style="font-size:12px; color:#16a34a; font-weight:600;">✓ Fotoğraf eklendi</div>
           <button type="button" class="tablo-buton sil" style="margin-top:4px;">Fotoğrafı Kaldır</button>
         </div>
       </div>`
    : '<div style="font-size:12px; color:var(--metin-soluk);">Henüz fotoğraf eklenmedi.</div>';
  if (deger) {
    kutu.querySelector('button').addEventListener('click', temizleFn);
    fotoReferanslariCoz(kutu);
  }
}

function _usFotoAlaniniHazirla(inputId, onizlemeKutuId, mevcutDegerGetir, mevcutDegerAta) {
  document.getElementById(inputId).addEventListener('change', async e => {
    const dosya = e.target.files[0];
    e.target.value = '';
    if (!dosya) return;
    try {
      const sonuc = await fotoYukle(dosya, 'uygunsuzluk/' + (_duzenlenenKayitId || 'gecici'));
      mevcutDegerAta(sonuc.url);
      _usFotoOnizlemeCiz(onizlemeKutuId, mevcutDegerGetir(), () => { mevcutDegerAta(''); _usFotoOnizlemeCiz(onizlemeKutuId, '', null); });
    } catch (hata) {
      alert(hata.message || 'Fotoğraf yüklenemedi.');
    }
  });
}

function usRozetSinifAdi(durum) {
  return slugOlustur(durum || '');
}

// Fine-Kinney düzeyleri risk modülündeki renklerle (style.css .duzey-rozet),
// eski 4'lü ölçek eski rozetle gösterilir.
function _usRiskRozeti(seviye) {
  return RISK_SEVIYELERI.includes(seviye)
    ? `<span class="duzey-rozet duzey-${slugOlustur(seviye)}">${_usKacir(seviye)}</span>`
    : `<span class="genel-rozet rozet-${usRozetSinifAdi(seviye)}">${_usKacir(seviye)}</span>`;
}

// Daha önce Excel'den içe aktarılmış ve tarihi "Thu Jul 03 2025 23:59:04 GMT+0300 (...)" gibi bozuk metin olarak
// kaydedilmiş kayıtları 'YYYY-MM-DD'ye çevirir (bir kerelik onarım; değişiklik yoksa yazma yapılmaz).
function _usTarihleriOnar() {
  if (typeof tarihiIsoyaCevir !== 'function') return;
  const kayitlar = uygunsuzlukTumunuGetir();
  let degisti = 0;
  kayitlar.forEach(k => {
    Object.keys(k).forEach(alan => {
      if (typeof k[alan] !== 'string') return;
      const iso = tarihiIsoyaCevir(k[alan]);
      if (iso) { k[alan] = iso; degisti++; }
    });
  });
  if (degisti) _uygunsuzlukKaydet(kayitlar);
}

function uygunsuzlukSayfasiniBaslat() {
  _usTarihleriOnar();
  document.getElementById('sekmeKayitlar').addEventListener('click', () => gorunumDegistir('kayitlar'));
  document.getElementById('sekmeOzet').addEventListener('click', () => gorunumDegistir('ozet'));

  document.getElementById('yeniKayitBtn').addEventListener('click', () => kayitModalAc());
  document.getElementById('modalKapatBtn').addEventListener('click', kayitModalKapat);
  document.getElementById('modalIptalBtn').addEventListener('click', kayitModalKapat);
  document.getElementById('kayitForm').addEventListener('submit', formGonderildi);
  ['fkO', 'fkF', 'fkS'].forEach(id => document.getElementById(id).addEventListener('change', _usFkHesabiCiz));
  document.getElementById('aramaKutusu').addEventListener('input', e => kayitlariCiz(e.target.value));
  document.getElementById('durumFiltre').addEventListener('change', () => kayitlariCiz(document.getElementById('aramaKutusu').value));
  document.getElementById('riskFiltre').addEventListener('change', () => kayitlariCiz(document.getElementById('aramaKutusu').value));
  document.getElementById('bolumFiltre').addEventListener('change', () => kayitlariCiz(document.getElementById('aramaKutusu').value));

  document.getElementById('konuSecim').addEventListener('change', e => {
    _secilenKonuId = e.target.value;
    _usBolumFiltreDoldur();
    if (_usGorunum === 'kayitlar') kayitlariCiz(document.getElementById('aramaKutusu').value);
    else ozetiCiz();
  });
  document.getElementById('konuYeniBtn').addEventListener('click', async () => {
    const ad = await metinIstemModali('Yeni konu/defter adı:', '', '');
    if (ad === null) return;
    const sonuc = uygunsuzlukKonuEkle(ad);
    if (!sonuc.basarili) { alert(sonuc.hata); return; }
    _konuSecimDoldur();
    _usBolumFiltreDoldur();
    document.getElementById('konuSecim').value = sonuc.konu.id;
    _secilenKonuId = sonuc.konu.id;
    kayitlariCiz(document.getElementById('aramaKutusu').value);
  });
  document.getElementById('konuYenidenAdlandirBtn').addEventListener('click', async () => {
    if (!_secilenKonuId) { alert('Önce yeniden adlandırılacak konuyu seçin.'); return; }
    const mevcut = uygunsuzlukKonulariniGetir().find(k => k.id === _secilenKonuId);
    const yeniAd = await metinIstemModali('Yeni konu adı:', '', mevcut ? mevcut.ad : '');
    if (yeniAd === null) return;
    const sonuc = uygunsuzlukKonuYenidenAdlandir(_secilenKonuId, yeniAd);
    if (!sonuc.basarili) { alert(sonuc.hata); return; }
    _konuSecimDoldur();
    _usBolumFiltreDoldur();
    document.getElementById('konuSecim').value = _secilenKonuId;
    kayitlariCiz(document.getElementById('aramaKutusu').value);
  });

  // Kullanıcı isteği: konuyu komple silebilme — "emin misin, dikkat" uyarısı ve konu adını yazarak son onay.
  document.getElementById('konuSilBtn').addEventListener('click', async () => {
    if (!_secilenKonuId) { alert('Önce silinecek konuyu seçin ("Tüm Konular" silinemez).'); return; }
    const konu = uygunsuzlukKonulariniGetir().find(k => k.id === _secilenKonuId);
    if (!konu) return;
    const uyari = `DİKKAT! "${konu.ad}" konusu ve içindeki ${konu.kayitSayisi} uygunsuzluk kaydı (fotoğraflar ve kapanış bilgileri dahil) KALICI olarak silinecek. Bu işlem GERİ ALINAMAZ. Emin misiniz?`;
    if (!(await onayModali(uyari, 'Evet, Sil'))) return;
    const yazilan = await metinIstemModali(`Son onay: silmek için konunun adını aynen yazın — ${konu.ad}`, '', '');
    if (yazilan === null) return;
    if (yazilan.trim() !== konu.ad.trim()) { alert('Yazdığınız ad eşleşmedi, silme işlemi iptal edildi.'); return; }
    const sonuc = uygunsuzlukKonuSil(konu.id);
    if (!sonuc.basarili) { alert(sonuc.hata); return; }
    _secilenKonuId = '';
    _konuSecimDoldur();
    _usBolumFiltreDoldur();
    kayitlariCiz(document.getElementById('aramaKutusu').value);
    alert(`"${konu.ad}" konusu ve ${sonuc.silinenKayitSayisi} uygunsuzluk kaydı silindi.`);
  });

  document.getElementById('sablonIndirBtn').addEventListener('click', () => {
    excelSablonIndir(UYGUNSUZLUK_IMPORT_KOLONLARI, 'uygunsuzluk_sablonu.xlsx');
  });
  document.getElementById('disaAktarBtn').addEventListener('click', () => {
    const filtreler = _usAktifFiltreleriGetir();
    excelDisaAktar(_uygunsuzlukExcelSatirlariniHazirla(uygunsuzluklariGetir(document.getElementById('aramaKutusu').value, filtreler)), UYGUNSUZLUK_EXPORT_KOLONLARI, 'uygunsuzluk_kayitlari.xlsx');
  });
  document.getElementById('listeYazdirBtn').addEventListener('click', () => {
    const filtreler = _usAktifFiltreleriGetir();
    const kayitlar = uygunsuzluklariGetir(document.getElementById('aramaKutusu').value, filtreler);
    raporListesiYazdir('Uygunsuzluk Listesi', '', UYGUNSUZLUK_EXPORT_KOLONLARI, _uygunsuzlukExcelSatirlariniHazirla(kayitlar));
  });
  // Kullanıcı isteği: "uygunsuzluk word çok güzel pdf raporunu kaldır" —
  // ekrandaki "PDF Raporu" düğmesi kaldırıldı, yerini bu Word raporu aldı
  // (bkz. cikti.js uygunsuzlukRaporuWordOlustur); Mail Gönder'in
  // "Uygunsuzluk Listesi" linki de aynı Word dosyasını kullanır.
  document.getElementById('wordRaporBtn').addEventListener('click', async () => {
    const btn = document.getElementById('wordRaporBtn');
    btn.disabled = true;
    btn.textContent = 'Word hazırlanıyor...';
    try { await uygunsuzlukRaporuWordOlustur(); } catch (hata) { console.error(hata); alert('Word raporu üretilemedi: ' + (hata.message || hata)); }
    finally { btn.disabled = false; btn.textContent = 'Uygunsuzluklar Listesi (Word)'; }
  });
  _sorumluEsBagla();
  document.getElementById('ozetExcelBtn').addEventListener('click', () => {
    try { uygunsuzlukOzetExcelOlustur(); } catch (hata) { console.error(hata); alert('Excel üretilemedi: ' + (hata.message || hata)); }
  });
  // Kullanıcı isteği: seçilen uygunsuzlukları İSG Kurulu PPTX'iyle uyumlu sunuma çevir.
  // Kutucuk işaretlenmemişse o an listelenen (arama/filtre uygulanmış) kayıtlar kullanılır.
  document.getElementById('kurulPptxBtn').addEventListener('click', async () => {
    const btn = document.getElementById('kurulPptxBtn');
    const listelenen = uygunsuzluklariGetir(document.getElementById('aramaKutusu').value, _usAktifFiltreleriGetir());
    const secilenler = _usSecilenIdler.size ? listelenen.filter(k => _usSecilenIdler.has(k.id)) : listelenen;
    if (!secilenler.length) { alert('Sunuma eklenecek uygunsuzluk yok.'); return; }
    if (!_usSecilenIdler.size && !(await onayModali('Kutucukla seçim yapmadınız; listelenen ' + secilenler.length + ' uygunsuzluğun tamamı sunuma eklensin mi?', 'Oluştur'))) return;
    const eski = btn.textContent;
    btn.disabled = true; btn.textContent = 'Sunum hazırlanıyor...';
    try { await uygunsuzlukKurulPptxOlustur(secilenler); } catch (hata) { console.error(hata); alert('Sunum üretilemedi: ' + (hata.message || hata)); }
    finally { btn.disabled = false; btn.textContent = eski; }
  });
  document.getElementById('raporMetniBtn').addEventListener('click', raporMetniModalAc);
  document.getElementById('raporMetniKapatBtn').addEventListener('click', raporMetniModalKapat);
  document.getElementById('raporMetniIptalBtn').addEventListener('click', raporMetniModalKapat);
  document.getElementById('raporMetniKaydetBtn').addEventListener('click', raporMetniKaydet);
  document.getElementById('mailMetniBtn').addEventListener('click', mailMetniModalAc);
  document.getElementById('listeMailBtn').addEventListener('click', listeMailModalAc);
  document.getElementById('listeMailIptalBtn').addEventListener('click', listeMailModalKapat);
  document.getElementById('listeMailKapatBtn').addEventListener('click', listeMailModalKapat);
  document.getElementById('listeMailGonderBtn').addEventListener('click', listeMailGonder);
  document.getElementById('mailMetniKapatBtn').addEventListener('click', mailMetniModalKapat);
  document.getElementById('mailMetniIptalBtn').addEventListener('click', mailMetniModalKapat);
  document.getElementById('mailMetniKaydetBtn').addEventListener('click', mailMetniKaydet);
  document.getElementById('ilgiliEpostaListesiAcBtn').addEventListener('click', ilgiliEpostaListesiModalAc);
  document.getElementById('ilgiliEpostaListesiKapatBtn').addEventListener('click', ilgiliEpostaListesiModalKapat);
  document.getElementById('ilgiliEpostaListesiIptalBtn').addEventListener('click', ilgiliEpostaListesiModalKapat);
  document.getElementById('ilgiliEpostaListesiKaydetBtn').addEventListener('click', ilgiliEpostaListesiKaydet);
  document.getElementById('sorumlu').addEventListener('input', _ucKimeAlaniniSorumludanDoldur);
  document.getElementById('formAyarlariBtn').addEventListener('click', () => formAyarlariModalAc('uygunsuzluk', 'Uygunsuzluk'));
  document.getElementById('imzaKatmaniKapatBtn').addEventListener('click', imzaModalKapat);
  document.getElementById('imzaKatmaniIptalBtn').addEventListener('click', imzaModalKapat);
  document.getElementById('imzaVazgecBtn').addEventListener('click', () => imzaModalAc(_imzaKayitId));
  document.getElementById('imzaTemizleBtn').addEventListener('click', () => { if (_imzaPad) _imzaPad.temizle(); });
  document.getElementById('imzaKaydetBtn').addEventListener('click', _imzaKaydet);
  document.getElementById('konuTasiKapatBtn').addEventListener('click', konuTasiModalKapat);
  document.getElementById('konuTasiIptalBtn').addEventListener('click', konuTasiModalKapat);
  document.getElementById('konuTasiKaydetBtn').addEventListener('click', () => {
    if (!_konuTasiKayitId) return;
    const hedefKonuId = document.getElementById('konuTasiSecim').value;
    const sonuc = uygunsuzlukKonuTasi(_konuTasiKayitId, hedefKonuId);
    if (!sonuc.basarili) { alert(sonuc.hata); return; }
    konuTasiModalKapat();
    kayitlariCiz(document.getElementById('aramaKutusu').value);
  });
  _usFotoAlaniniHazirla('fotoOncesiDosya', 'fotoOncesiOnizleme', () => _usFotoOncesi, v => { _usFotoOncesi = v; });
  _usFotoAlaniniHazirla('fotoSonrasiDosya', 'fotoSonrasiOnizleme', () => _usFotoSonrasi, v => { _usFotoSonrasi = v; });
  _US_EK_FOTO_SIRA.forEach(n => {
    _usFotoAlaniniHazirla(`fotoOncesi${n}Dosya`, `fotoOncesi${n}Onizleme`, () => _usEkFoto['oncesi' + n], v => { _usEkFoto['oncesi' + n] = v; });
    _usFotoAlaniniHazirla(`fotoSonrasi${n}Dosya`, `fotoSonrasi${n}Onizleme`, () => _usEkFoto['sonrasi' + n], v => { _usEkFoto['sonrasi' + n] = v; });
  });

  document.getElementById('iceAktarBtn').addEventListener('click', () => document.getElementById('iceAktarDosya').click());
  document.getElementById('iceAktarDosya').addEventListener('change', e => {
    const dosya = e.target.files[0];
    excelIceAktar(dosya, UYGUNSUZLUK_IMPORT_KOLONLARI, async (satirlar, hataMesaji) => {
      e.target.value = '';
      if (hataMesaji) { alert(hataMesaji); return; }
      const konuSecili = uygunsuzlukKonulariniGetir().find(k => k.id === _secilenKonuId);
      satirlar.forEach(satir => {
        satir.termin = excelTarihiNormallestir(satir.termin);
        satir.bildirimTarihi = excelTarihiNormallestir(satir.bildirimTarihi);
        satir.kapanisTarihi = excelTarihiNormallestir(satir.kapanisTarihi);
        if (konuSecili) { satir.konuId = konuSecili.id; satir.konuAdi = konuSecili.ad; }
      });
      // Satır satır uygunsuzlukEkle yerine TEK bir bulut yazımı (uygunsuzlukTopluEkle): kayıtlar buluta gerçekten
      // yazılana kadar beklenir ve sonuç (başarılı/başarısız) kullanıcıya bildirilir.
      const iceAktarBtn = document.getElementById('iceAktarBtn');
      const eskiMetin = iceAktarBtn.textContent;
      iceAktarBtn.disabled = true; iceAktarBtn.textContent = 'Kaydediliyor...';
      let sonuc;
      try { sonuc = await uygunsuzlukTopluEkle(satirlar); }
      finally { iceAktarBtn.disabled = false; iceAktarBtn.textContent = eskiMetin; }
      let mesaj = excelIceAktarOzetMesaji(sonuc);
      if (sonuc.bulutBasarili === false) mesaj += '\n\nUYARI: Kayıtlar buluta YAZILAMADI (belge boyutu sınırı aşılmış olabilir). Sayfayı yenilerseniz kaybolurlar; Excel dosyasını daha az satırla bölerek aktarın.';
      alert(mesaj);
      _konuSecimDoldur();
      _usBolumFiltreDoldur();
      kayitlariCiz(document.getElementById('aramaKutusu').value);
    });
  });

  _konuSecimDoldur();
  // Kullanıcı isteği: "uygunsuzlukta da saha kontrolü uygunsuzlukları seçili
  // gelsin ilk açtığımda" -- sayfa ilk açıldığında (henüz hiçbir konu
  // seçilmemişken) "Saha Kontrolü Uygunsuzlukları" adlı konu varsa
  // varsayılan olarak o seçili gelir; yoksa eskisi gibi "Tüm Konular" kalır.
  if (!_secilenKonuId) {
    const varsayilanKonu = uygunsuzlukKonulariniGetir().find(k => (k.ad || '').trim().toLocaleUpperCase('tr') === 'SAHA KONTROLÜ UYGUNSUZLUKLARI');
    if (varsayilanKonu) {
      document.getElementById('konuSecim').value = varsayilanKonu.id;
      _secilenKonuId = varsayilanKonu.id;
    }
  }
  _usBolumFiltreDoldur();
  _yasalSartlariDoldur();
  gorunumDegistir('kayitlar');
}

// esanlamlar, eski isg platformundaki Uygunsuzluk Takip Sistemi'nin ("Excel'e
// Aktar" -> uygunsuzluk-platform-standalone.html) başlıklarını da kapsar:
// Konu, No, Tesis / Birim, Bildirim Tarihi, Uygunsuzluk Tanımı, Risk Seviyesi,
// Termin, Sorumlu, Durum, Kapanış Açıklaması. "Konu" (defter/başlık grubu)
// risk360'ta karşılığı olmadığı için sessizce yok sayılır (fotoğraflar bu
// Excel çıktısına dahil değildir).
const UYGUNSUZLUK_IMPORT_KOLONLARI = [
  { anahtar: 'baslik', baslik: 'Uygunsuzluk Tanımı', esanlamlar: ['Başlık'] },
  { anahtar: 'aciklama', baslik: 'Ek Açıklama' },
  { anahtar: 'bolum', baslik: 'Bölüm', esanlamlar: ['Tesis / Birim'] },
  { anahtar: 'lokasyon', baslik: 'Lokasyon / Ekipman' },
  { anahtar: 'kaynakTuru', baslik: 'Kaynak' },
  { anahtar: 'riskSeviyesi', baslik: 'Risk Seviyesi' },
  { anahtar: 'sorumlu', baslik: 'Sorumlu' },
  { anahtar: 'termin', baslik: 'Termin' },
  { anahtar: 'bildirimTarihi', baslik: 'Bildirim Tarihi' },
  { anahtar: 'durum', baslik: 'Durum' },
  { anahtar: 'kapanisTarihi', baslik: 'Kapanış Tarihi' },
  { anahtar: 'kanitAciklamasi', baslik: 'Kapanış Açıklaması' }
];

// Ekrandaki Kayıtlar tablosuyla aynı sütun sırası (bkz. index.html thead);
// Öncesi/Sonrası fotoğrafları ve İşlemler düğmeleri Excel'e taşınmaz.
const UYGUNSUZLUK_EXPORT_KOLONLARI = [
  { anahtar: 'aksiyonNo', baslik: 'No' },
  { anahtar: 'bolum', baslik: 'Tesis / Birim' },
  { anahtar: 'bildirimTarihiGoruntu', baslik: 'Bildirim Tarihi' },
  { anahtar: 'uygunsuzlukTanimi', baslik: 'Uygunsuzluk Tanımı' },
  { anahtar: 'riskSeviyesi', baslik: 'Risk Seviyesi' },
  { anahtar: 'terminGoruntu', baslik: 'Termin' },
  { anahtar: 'sorumlu', baslik: 'Sorumlu' },
  { anahtar: 'durumGoruntu', baslik: 'Durum' },
  { anahtar: 'kapanisTarihiGoruntu', baslik: 'Kapanış Tarihi' },
  { anahtar: 'kanitAciklamasi', baslik: 'Kapanış Açıklaması' }
];

// excelDisaAktar satırları doğrudan kayıt nesnesinden okuduğu için, ekran
// biçimiyle (GG.AA.YYYY, birleşik tanım metni) uyumlu sanal alanlar üretir.
function _uygunsuzlukExcelSatirlariniHazirla(kayitlar) {
  return kayitlar.map(k => ({
    ...k,
    bildirimTarihiGoruntu: gunAyYil(k.bildirimTarihi),
    terminGoruntu: gunAyYil(k.termin),
    kapanisTarihiGoruntu: gunAyYil(k.kapanisTarihi),
    uygunsuzlukTanimi: k.baslik + (k.aciklama ? ' — ' + k.aciklama : '')
  }));
}

async function uygunsuzlukFormunuYazdir(id) {
  const k = uygunsuzlukIdIleGetirRepo(id);
  if (!k) return;
  const [fotoOncesi, fotoSonrasi] = await Promise.all([fotoBuyukCoz(k.fotoOncesi), fotoBuyukCoz(k.fotoSonrasi)]);
  raporKartiYazdir('UYGUNSUZLUK FORMU — ' + k.aksiyonNo, '', [
    { etiket: 'Başlık', deger: k.baslik },
    { etiket: 'Açıklama (Tespit)', deger: k.aciklama },
    { etiket: 'Bölüm', deger: k.bolum },
    { etiket: 'Lokasyon / Ekipman', deger: k.lokasyon },
    { etiket: 'Kaynak', deger: k.kaynakTuru },
    { etiket: 'Risk Seviyesi', deger: k.riskSeviyesi },
    { etiket: 'Kök Neden', deger: k.kokNeden },
    { etiket: 'Faaliyet Önerisi', deger: k.duzelticiFaaliyet },
    { etiket: 'Sorumlu / Atayan', deger: [k.sorumlu, k.atayan].filter(Boolean).join(' / ') },
    { etiket: 'Bildirim Tarihi / Termin', deger: [k.bildirimTarihi, k.termin].filter(Boolean).join(' / ') },
    { etiket: 'Maliyet / Satın Alma', deger: [k.maliyet, k.satinAlmaDurumu].filter(Boolean).join(' / ') },
    { etiket: 'İlgili Yasal Şartlar', deger: (k.yasalSartlar && k.yasalSartlar.length) ? k.yasalSartlar.join(', ') : '-' },
    { etiket: 'Yasal Dayanak / Not', deger: k.yasalDayanak },
    { etiket: 'Durum / Onay', deger: [k.durum, k.onayDurumu].filter(Boolean).join(' / ') },
    { etiket: 'Kapanış Tarihi / Kanıt', deger: [k.kapanisTarihi, k.kanitAciklamasi].filter(Boolean).join(' / ') }
  ], [
    { etiket: 'Öncesi', url: fotoOncesi },
    { etiket: 'Sonrası', url: fotoSonrasi }
  ]);
}

// Toplu Word raporunun kapak sayfasındaki serbest Konu/metin — modül içinde
// (formAyarlariGetir'den ayrı) tenant-scoped bir ayar olarak saklanır.
function _raporMetniAnahtari() { return uygunsuzlukAnahtari('uygunsuzluk_rapor_metni'); }

function raporMetniGetir() {
  // Kullanıcı isteği (2026-11-21): rapor adı "Uygunsuzluklar Listesi" olsun. Eski varsayılan
  // başlıkla kaydedilmiş kapak metni de yeni ada çevrilir (elle yazılmış başlıklar korunur).
  const varsayilan = UYG_CEVRE_MODU ? 'Çevre Uygunsuzlukları Listesi' : 'Uygunsuzluklar Listesi';
  const kayit = Object.assign({ konu: varsayilan, girisMetni: '' }, oku(_raporMetniAnahtari(), {}) || {});
  if (!kayit.konu || ['Uygunsuzluk Raporu', 'Çevre Uygunsuzluk Raporu'].includes(String(kayit.konu).trim())) kayit.konu = varsayilan;
  return kayit;
}

function raporMetniModalAc() {
  const mevcut = raporMetniGetir();
  document.getElementById('raporKonuGirdi').value = mevcut.konu;
  document.getElementById('raporGirisMetniGirdi').value = mevcut.girisMetni;
  document.getElementById('raporMetniKatmani').classList.add('acik');
}

function raporMetniModalKapat() {
  document.getElementById('raporMetniKatmani').classList.remove('acik');
}

function raporMetniKaydet() {
  yaz(_raporMetniAnahtari(), {
    konu: document.getElementById('raporKonuGirdi').value.trim() || (UYG_CEVRE_MODU ? 'Çevre Uygunsuzlukları Listesi' : 'Uygunsuzluklar Listesi'),
    girisMetni: document.getElementById('raporGirisMetniGirdi').value.trim()
  });
  raporMetniModalKapat();
}

// "Mail Gönder" ile atılan tüm e-postaların gövde metni — raporMetniGetir
// ile aynı desen (tenant-scoped, bir kez girilir, siz değiştirene kadar
// aynen kullanılır). {aksiyonNo}/{baslik}/{bolum}/{riskSeviyesi}/{termin}/
// {durum}/{aciklama} yer tutucuları _uygunsuzlukMailMetniDoldur ile kayıt
// bilgileriyle değiştirilir.
const MAIL_METNI_VARSAYILANI = [
  'Sayın İlgili,',
  '',
  '{baslik} konulu uygunsuzluk kaydı bilgilerinize sunulmuştur.',
  '',
  'Aksiyon No: {aksiyonNo}',
  'Bölüm: {bolum}',
  'Risk Seviyesi: {riskSeviyesi}',
  'Durum: {durum}',
  '',
  'Açıklama:',
  '{aciklama}'
].join('\n');

function _mailMetniAnahtari() { return uygunsuzlukAnahtari('uygunsuzluk_mail_metni'); }

function mailMetniGetir() {
  return oku(_mailMetniAnahtari(), MAIL_METNI_VARSAYILANI);
}

function mailMetniModalAc() {
  document.getElementById('mailMetniGirdi').value = mailMetniGetir();
  document.getElementById('mailMetniKatmani').classList.add('acik');
}

function mailMetniModalKapat() {
  document.getElementById('mailMetniKatmani').classList.remove('acik');
}

function mailMetniKaydet() {
  yaz(_mailMetniAnahtari(), document.getElementById('mailMetniGirdi').value.trim() || MAIL_METNI_VARSAYILANI);
  mailMetniModalKapat();
}

function _uygunsuzlukMailMetniDoldur(k) {
  const yerTutucular = {
    aksiyonNo: k.aksiyonNo || '',
    baslik: k.baslik || '',
    bolum: k.bolum || '-',
    riskSeviyesi: k.riskSeviyesi || '',
    termin: gunAyYil(k.termin) || '-',
    durum: k.durum || '',
    aciklama: k.aciklama || ''
  };
  return mailMetniGetir().replace(/\{(\w+)\}/g, (tam, ad) => Object.prototype.hasOwnProperty.call(yerTutucular, ad) ? yerTutucular[ad] : tam);
}

// ---- İlgili E-posta Listesi (Sorumlu/pozisyon adı -> e-posta) ----
// Bölüm butonlarından (ya da elle) Sorumlu'ya girilen adla eşleşirse Kime
// kutusu otomatik doldurulur; Bilgi kutusunda bu listeden çoklu seçim
// yapılır. Sadece bu iki alan için kullanılır, başka hiçbir yerde
// gösterilmez -- firma.bolumler'den (core/tenant.js) BAĞIMSIZ, kullanıcı
// istediği pozisyon/kişi adını kendi ekler.

function _ilgiliEpostaListesiAnahtari() { return tenantAnahtar('uygunsuzluk_ilgili_epostalari'); }

function ilgiliEpostaListesiGetir() {
  return oku(_ilgiliEpostaListesiAnahtari(), []);
}

function _ilgiliEpostaListesiniMetneCevir(liste) {
  return liste.map(x => `${x.ad}; ${x.eposta}`).join('\n');
}

function _ilgiliEpostaMetniniListeyeCevir(metin) {
  return metin.split('\n').map(satir => {
    const parcalar = satir.split(';');
    const ad = (parcalar[0] || '').trim();
    const eposta = (parcalar[1] || '').trim();
    return ad && eposta ? { ad, eposta } : null;
  }).filter(Boolean);
}

function ilgiliEpostaListesiModalAc() {
  document.getElementById('ilgiliEpostaListesiGirdi').value = _ilgiliEpostaListesiniMetneCevir(ilgiliEpostaListesiGetir());
  document.getElementById('ilgiliEpostaListesiKatmani').classList.add('acik');
}

function ilgiliEpostaListesiModalKapat() {
  document.getElementById('ilgiliEpostaListesiKatmani').classList.remove('acik');
}

function ilgiliEpostaListesiKaydet() {
  const liste = _ilgiliEpostaMetniniListeyeCevir(document.getElementById('ilgiliEpostaListesiGirdi').value);
  yaz(_ilgiliEpostaListesiAnahtari(), liste);
  ilgiliEpostaListesiModalKapat();
  // Kayıt formu açıksa Bilgi seçim kutusu güncel listeyi göstersin.
  if (document.getElementById('modalKatman').classList.contains('acik')) {
    _ucBilgiSecimCiz(_ucBilgiDegeriniTopla());
  }
}

// Sorumlu alanı değiştiğinde (elle yazılınca ya da bölüm butonuna
// tıklanınca -- ikisi de 'input' event'i tetikler) Kime kutusunu listeden
// otomatik doldurur. Kullanıcı Kime'ye zaten elle bir şey yazmışsa
// EZİLMEZ (silip tekrar bir bölüme tıklayınca yeniden doldurulabilir).
function _ucKimeAlaniniSorumludanDoldur() {
  const kimeEl = document.getElementById('ilgiliKime');
  if (kimeEl.value.trim()) return;
  const harita = ilgiliEpostaListesiGetir();
  if (!harita.length) return;
  const adlar = (document.getElementById('sorumlu').value || '').split(',').map(a => a.trim()).filter(Boolean);
  const epostalar = [];
  adlar.forEach(ad => {
    const eslesme = harita.find(h => h.ad.toLocaleLowerCase('tr-TR') === ad.toLocaleLowerCase('tr-TR'));
    if (eslesme && !epostalar.includes(eslesme.eposta)) epostalar.push(eslesme.eposta);
  });
  if (epostalar.length) kimeEl.value = epostalar.join(', ');
}

// Bilgi kutusunu listeden gelen onay kutularıyla çizer; kayıtta zaten var
// olan ama listede bulunmayan adresler "Ek adres(ler)" kutusuna düşer
// (veri kaybolmasın diye).
function _ucBilgiSecimCiz(mevcutBilgiStr) {
  const kutu = document.getElementById('ilgiliBilgiSecim');
  const harita = ilgiliEpostaListesiGetir();
  const secili = new Set((mevcutBilgiStr || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean));

  if (!harita.length) {
    kutu.innerHTML = '<div style="font-size:12px; color:var(--metin-soluk);">Önce yukarıdaki "📇 E-posta Listesini Yönet" ile pozisyon/e-posta ekleyin.</div>';
    document.getElementById('ilgiliBilgiEk').value = mevcutBilgiStr || '';
    return;
  }

  // Bir pozisyonun birden fazla e-postası olabilir (satırda virgülle ayrılmış
  // -- bkz. ilgiliEpostaListesiGirdi). Onay kutusu "işaretli" sayılması ve
  // "ek adres" olarak ayrı gösterilmemesi için TÜM adresler tek tek
  // karşılaştırılır, tüm satır tek bir metin olarak değil.
  const haritaAdresleri = new Set();
  harita.forEach(h => h.eposta.split(',').map(e => e.trim().toLowerCase()).filter(Boolean).forEach(e => haritaAdresleri.add(e)));

  kutu.innerHTML = harita.map(h => {
    const buAdresler = h.eposta.split(',').map(e => e.trim().toLowerCase()).filter(Boolean);
    const isaretli = buAdresler.some(e => secili.has(e));
    return `
    <label style="display:flex; align-items:center; gap:6px; font-weight:400; font-size:12px; padding:2px 0;">
      <input type="checkbox" data-bilgi-secim value="${_usKacir(h.eposta)}" ${isaretli ? 'checked' : ''} style="width:auto; margin:0;">
      ${_usKacir(h.ad)} <span style="color:var(--metin-soluk);">(${_usKacir(h.eposta)})</span>
    </label>`;
  }).join('');

  const ekAdresler = [...secili].filter(e => !haritaAdresleri.has(e));
  document.getElementById('ilgiliBilgiEk').value = ekAdresler.join(', ');
}

function _ucBilgiDegeriniTopla() {
  const secilenler = Array.from(document.querySelectorAll('#ilgiliBilgiSecim [data-bilgi-secim]:checked')).map(cb => cb.value);
  const ek = (document.getElementById('ilgiliBilgiEk').value || '').split(',').map(s => s.trim()).filter(Boolean);
  return [...new Set([...secilenler, ...ek])].join(', ');
}

function gorunumDegistir(gorunum) {
  _usGorunum = gorunum;
  document.getElementById('sekmeKayitlar').classList.toggle('sekme-seciliDegil', gorunum !== 'kayitlar');
  document.getElementById('sekmeOzet').classList.toggle('sekme-seciliDegil', gorunum !== 'ozet');
  document.getElementById('bolum-kayitlar').style.display = gorunum === 'kayitlar' ? '' : 'none';
  document.getElementById('bolum-ozet').style.display = gorunum === 'ozet' ? '' : 'none';

  if (gorunum === 'kayitlar') kayitlariCiz(document.getElementById('aramaKutusu').value);
  else ozetiCiz();
}

// Saha Dijital Haritası köprüsü — _konumAlaniCiz'daki linklerle aynı URL
// mantığı, ama tablo satırından tek tıkla, modalı açmadan gidilebilsin diye.
function _islemHaritaUrlUret(k) {
  return k.haritaTesisId
    ? `../harita/index.html?odaklanKaynak=uygunsuzluk&odaklanId=${k.id}`
    : `../harita/index.html?konumKaynak=uygunsuzluk&konumId=${k.id}&donus=${encodeURIComponent(location.pathname + '?ac=' + k.id)}`;
}

// Kullanıcı isteği: "kaşe imza yapıldıysa farklı bir renk olsun kaşe imza
// yazısı" -- Bildiren/Sorumlu rollerinden en az biri imzalanmışsa düğme
// metni yeşile döner (diğer "tamamlandı" göstergeleriyle aynı renk).
function _ucImzaliMi(k) {
  const imzalar = k.imzalar || {};
  return !!((imzalar.bildiren && imzalar.bildiren.imzaUrl) || (imzalar.sorumlu && imzalar.sorumlu.imzaUrl));
}

function _islemButonlariUret(k) {
  const imzaStili = _ucImzaliMi(k) ? ' style="color:#16a34a; font-weight:700; border-color:#86efac;"' : '';
  const butonlar = [
    `<button class="tablo-buton" data-duzenle="${k.id}">Düzenle</button>`,
    `<button class="tablo-buton" data-word="${k.id}">Word</button>`,
    `<button class="tablo-buton" data-imza="${k.id}"${imzaStili}>✍️ Kaşe/İmza</button>`,
    // Çevre sekmesinde harita ve Risk'e aktarım yok (o modüller İSG kayıtlarını okur).
    UYG_CEVRE_MODU ? '' : `<a class="tablo-buton${k.haritaTesisId ? ' sil' : ''}" href="${_islemHaritaUrlUret(k)}" style="text-decoration:none;" title="${k.haritaTesisId ? 'Haritada Gör' : 'Haritada Konum Ekle'}">🗺️ Harita</a>`,
    // Konusu olmayan ("Tüm Konular" seçiliyken oluşturulmuş, sahipsiz)
    // kayıtları fark etmek kolay olsun diye turuncu renkte gösterilir.
    `<button class="tablo-buton" data-konu-tasi="${k.id}" style="${k.konuId ? '' : 'color:#d97706; font-weight:700;'}" title="${k.konuId ? 'Başka konuya taşı' : 'Bu kayıt hiçbir konuya atanmamış — taşımak için tıklayın'}">📁 Konu Taşı</button>`
  ];

  if (k.ilgiliKime) {
    butonlar.push(`<button class="tablo-buton" data-mail="${k.id}" title="İlgililere (${_usKacir(k.ilgiliKime)}) bu kaydı e-posta ile gönder">✉️ Mail Gönder</button>`);
  }

  if (k.durum === 'Onay Bekliyor') {
    butonlar.push(`<button class="tablo-buton" data-onayla="${k.id}">Onayla</button>`);
    butonlar.push(`<button class="tablo-buton sil" data-reddet="${k.id}">Reddet</button>`);
  }

  // Kullanıcı isteği (2026-12-10): uygunsuzluğu seçilen kurul toplantısına gündem maddesi / karar olarak ekle.
  if (!UYG_CEVRE_MODU) butonlar.push(`<button class="tablo-buton" data-kurula-ekle="${k.id}" title="Bu uygunsuzluğu bir İSG kurul toplantısına konu / karar olarak ekle">🏛️ Kurula Ekle</button>`);

  // Risk Değerlendirmesi'ne aktarma (core/risk-aktar.js).
  if (!UYG_CEVRE_MODU) butonlar.push(riskeAktarButonHtml('uygunsuzluk', k.id));
  // İş Planım'a hatırlatma (core/plana-ekle.js).
  if (typeof planaEkleButonHtml === 'function') butonlar.push(planaEkleButonHtml({
    anahtar: 'uygunsuzluk:' + k.id,
    baslik: [k.aksiyonNo, k.baslik].filter(Boolean).join(' — '),
    aciklama: [k.bolum ? 'Bölüm: ' + k.bolum : '', k.duzelticiFaaliyet ? 'Düzeltici faaliyet: ' + k.duzelticiFaaliyet : '', k.sorumlu ? 'Sorumlu: ' + k.sorumlu : ''].filter(Boolean).join('\n'),
    bitis: k.termin,
    kaynak: (UYG_CEVRE_MODU ? 'Çevre Uygunsuzluğu' : 'Uygunsuzluk') + (k.aksiyonNo ? ' · ' + k.aksiyonNo : '')
  }));
  butonlar.push(`<button class="tablo-buton sil" data-sil="${k.id}">Sil</button>`);
  return `<div style="display:flex; flex-wrap:wrap; gap:2px;">${butonlar.join('')}</div>`;
}

// Sorumluya kayıt hakkında bildirim maili atar. E-posta gönderimi
// yapılandırılmamışsa (bkz. Ayarlar) kullanıcı uyarılır, işlem sessizce
// atlanmaz -- yoksa "tıkladım ama bir şey olmadı" karışıklığı yaratır.
async function _uygunsuzlukMailGonderTiklandi(btn) {
  const k = uygunsuzlukIdIleGetirRepo(btn.getAttribute('data-mail'));
  if (!k || !k.ilgiliKime) return;

  if (!epostaAktifMi()) {
    alert('E-posta bildirimleri henüz yapılandırılmamış. Ayarlar sayfasından EmailJS bilgilerini girip etkinleştirin.');
    return;
  }

  // Kullanıcı isteği: "uygunsuzluk mail atma bana önce emin misin diye
  // sormalı" -- yanlışlıkla tıklanan bir maili geri almanın yolu yok,
  // bu yüzden gönderimden önce onay istenir.
  const onayMesaji = `${k.ilgiliKime} adresine${k.ilgiliBilgi ? ' (bilgi: ' + k.ilgiliBilgi + ')' : ''} "${k.aksiyonNo}" için bildirim maili göndermek istediğinize emin misiniz?`;
  if (!(await onayModali(onayMesaji, 'Gönder'))) return;

  const eskiMetin = btn.textContent;
  btn.disabled = true;
  try {
    btn.textContent = 'Form hazırlanıyor...';
    // Bu kayıtların formu (fotoğraflı olduğunda) genelde birkaç MB --
    // EmailJS'in ek olarak kabul ettiği boyutun (ücretsiz planda ~50KB)
    // çok üzerinde; doğrudan ek olarak göndermek EmailJS'in eki sessizce
    // düşürüp maili eksiz göndermesine yol açıyordu (kullanıcı bildirdi).
    // Bunun yerine Word formu, fotoğraf yüklemede zaten kullanılan Firebase
    // Storage'a yüklenir ve mail gövdesine bir indirme linki eklenir --
    // boyut sınırı yok. Storage yapılandırılmamışsa/başarısız olursa link
    // olmadan devam edilir (mail yine de gider, kullanıcı bilgilendirilir).
    let formUrl = '';
    try {
      formUrl = await uygunsuzlukKayitWordUrlOlustur(k.id) || '';
    } catch (formHata) {
      console.error('Form linki oluşturulamadı:', formHata);
    }
    if (!formUrl && !confirm('Form linki oluşturulamadı (Storage yapılandırılmamış olabilir). Mail form linki olmadan gönderilsin mi?')) {
      btn.disabled = false;
      btn.textContent = eskiMetin;
      return;
    }

    // Kullanıcı isteği: "altında bir de pdf raporunu ekleyelim, uygunsuzluk
    // listesi indir olarak görünsün" -- tablodaki O ANKİ arama/filtreyle
    // üretilen liste raporu, ikinci bir Storage linki olarak ayrı bir
    // değişkende (liste_pdf_url) gönderilir. Kullanıcı isteği: "maili word
    // yapalım" — artık "Word Raporu" düğmesiyle aynı .docx dosyası; EmailJS
    // şablonu bozulmasın diye değişken adı liste_pdf_url olarak kaldı.
    // Bu link olmadan da mail gönderilebilir (opsiyonel, sessizce atlanır).
    btn.textContent = 'Liste raporu hazırlanıyor...';
    let listePdfUrl = '';
    try {
      listePdfUrl = await uygunsuzlukListesiWordUrlOlustur() || '';
    } catch (listeHata) {
      console.error('Liste Word linki oluşturulamadı:', listeHata);
    }

    btn.textContent = 'Gönderiliyor...';
    // Kullanıcı isteği: "linkin kendisi görünmesin, PDF'in üzerine
    // tıklandığında form açılsın, 'Uygunsuzluk Formu İndir' yazsın" -- ham
    // URL'ler artık mesaj metnine eklenmiyor; pdf_url ve liste_pdf_url
    // SADECE ayrı değişkenler olarak gönderiliyor, EmailJS şablonunda
    // gerçek birer link/buton olarak (Edit Content > köprü ekle >
    // href={{pdf_url}} / {{liste_pdf_url}}, metin: "Uygunsuzluk Formu
    // İndir" / "Uygunsuzluk Listesi İndir") kullanılması gerekiyor -- bkz.
    // Ayarlar sayfasındaki not.
    await epostaGonder({
      to_email: k.ilgiliKime,
      bilgi_email: k.ilgiliBilgi || '',
      konu: `Uygunsuzluk Bildirimi — ${k.aksiyonNo}`,
      mesaj: _uygunsuzlukMailMetniDoldur(k),
      pdf_url: formUrl,
      liste_pdf_url: listePdfUrl
    });
    alert(`Mail gönderildi${formUrl ? ' (form linki eklendi)' : ' (form linksiz)'}${listePdfUrl ? ' (liste linki eklendi)' : ''}: ${k.ilgiliKime}${k.ilgiliBilgi ? ' (bilgi: ' + k.ilgiliBilgi + ')' : ''}`);
  } catch (hata) {
    console.error(hata);
    alert('Mail gönderilemedi: ' + (hata.message || hata.text || hata));
  } finally {
    btn.disabled = false;
    btn.textContent = eskiMetin;
  }
}

// ---- Yalnız listeyi (Word) mail gönder ----
// Kullanıcı isteği: "sadece uygunsuzluk listesini word olarak mail
// gönderebileyim, bunun mail yazısı da ayrı olacak" — satırdaki tek kayıt
// mailinden (_uygunsuzlukMailGonderTiklandi) bağımsız: alıcılar pencerede
// seçilir, metin/alıcılar ayrı bir anahtarda hatırlanır. Aynı EmailJS
// şablonu kullanılır; form linki (pdf_url) boş, liste linki liste_pdf_url.
const LISTE_MAIL_METNI_VARSAYILANI = [
  'Sayın İlgili,',
  '',
  '{tarih} tarihli uygunsuzluk listesi bilgilerinize sunulmuştur.',
  '',
  'Toplam: {toplam}   Açık: {acik}   Kapalı: {kapali}',
  '',
  'Listeyi aşağıdaki bağlantıdan indirebilirsiniz.'
].join('\n');

function _listeMailAnahtari() { return uygunsuzlukAnahtari('uygunsuzluk_liste_mail'); }

function _listeMailAyarGetir() {
  return Object.assign({ metin: LISTE_MAIL_METNI_VARSAYILANI, kime: '', bilgi: '' }, oku(_listeMailAnahtari(), {}));
}

function _listeMailKayitlari() {
  return uygunsuzluklariGetir(document.getElementById('aramaKutusu').value, _usAktifFiltreleriGetir());
}

// _ucBilgiSecimCiz ile aynı mantık (E-posta Listesi'nden onay kutuları +
// listede olmayan adresler "ek" kutusuna), iki ayrı kutu için genel sürüm.
function _listeMailSecimCiz(kutuId, ekId, mevcutStr) {
  const kutu = document.getElementById(kutuId);
  const harita = ilgiliEpostaListesiGetir();
  const secili = new Set((mevcutStr || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean));
  const haritaAdresleri = new Set();
  harita.forEach(h => h.eposta.split(',').map(e => e.trim().toLowerCase()).filter(Boolean).forEach(e => haritaAdresleri.add(e)));
  kutu.innerHTML = harita.length
    ? harita.map(h => {
        const isaretli = h.eposta.split(',').map(e => e.trim().toLowerCase()).some(e => secili.has(e));
        return `<label style="display:flex; align-items:center; gap:6px; font-weight:400; font-size:12px; padding:2px 0;">
          <input type="checkbox" data-liste-mail-secim value="${_usKacir(h.eposta)}" ${isaretli ? 'checked' : ''} style="width:auto; margin:0;">
          ${_usKacir(h.ad)} <span style="color:var(--metin-soluk);">(${_usKacir(h.eposta)})</span>
        </label>`;
      }).join('')
    : '<div style="font-size:12px; color:var(--metin-soluk);">E-posta Listesi boş — adresleri aşağıya elle yazabilirsiniz.</div>';
  document.getElementById(ekId).value = [...secili].filter(e => !haritaAdresleri.has(e)).join(', ');
}

function _listeMailDegerTopla(kutuId, ekId) {
  const secilenler = Array.from(document.querySelectorAll(`#${kutuId} [data-liste-mail-secim]:checked`)).map(cb => cb.value);
  const ek = (document.getElementById(ekId).value || '').split(',').map(s => s.trim()).filter(Boolean);
  return [...new Set([...secilenler, ...ek])].join(', ');
}

function listeMailModalAc() {
  if (!epostaAktifMi()) {
    alert('E-posta bildirimleri henüz yapılandırılmamış. Ayarlar sayfasından EmailJS bilgilerini girip etkinleştirin.');
    return;
  }
  const kayitlar = _listeMailKayitlari();
  if (!kayitlar.length) { alert('Seçili konu/filtre için gönderilecek kayıt yok.'); return; }
  const kapali = kayitlar.filter(k => k.durum === 'Kapalı').length;
  const ayar = _listeMailAyarGetir();
  _listeMailSecimCiz('listeMailKimeSecim', 'listeMailKimeEk', ayar.kime);
  _listeMailSecimCiz('listeMailBilgiSecim', 'listeMailBilgiEk', ayar.bilgi);
  document.getElementById('listeMailKonu').value = `Uygunsuzluk Listesi — ${gunAyYil(bugunIso())}`;
  document.getElementById('listeMailMetni').value = ayar.metin;
  document.getElementById('listeMailKayitSayisi').textContent = `Şu an listede ${kayitlar.length} kayıt var (${kayitlar.length - kapali} açık, ${kapali} kapalı).`;
  const hata = document.getElementById('listeMailHata');
  hata.textContent = '';
  hata.classList.remove('gorunur');
  document.getElementById('listeMailKatmani').classList.add('acik');
}

function listeMailModalKapat() {
  document.getElementById('listeMailKatmani').classList.remove('acik');
}

async function listeMailGonder() {
  const hata = document.getElementById('listeMailHata');
  const hataGoster = m => { hata.textContent = m; hata.classList.add('gorunur'); };
  const kime = _listeMailDegerTopla('listeMailKimeSecim', 'listeMailKimeEk');
  const bilgi = _listeMailDegerTopla('listeMailBilgiSecim', 'listeMailBilgiEk');
  const konu = document.getElementById('listeMailKonu').value.trim() || `Uygunsuzluk Listesi — ${gunAyYil(bugunIso())}`;
  const metin = document.getElementById('listeMailMetni').value.trim() || LISTE_MAIL_METNI_VARSAYILANI;
  if (!kime) { hataGoster('En az bir alıcı seçin veya yazın (Kime).'); return; }

  // Kullanıcı isteği (tek kayıt maili için): "mail atma bana önce emin
  // misin diye sormalı" — gönderilen mail geri alınamaz.
  if (!(await onayModali(`Uygunsuzluk listesi ${kime} adresine${bilgi ? ' (bilgi: ' + bilgi + ')' : ''} gönderilsin mi?`, 'Gönder'))) return;

  // Metin ve alıcılar bir sonraki gönderim için hatırlanır (ayrı anahtar —
  // tek kayıt mail metnini etkilemez).
  yaz(_listeMailAnahtari(), { metin, kime, bilgi });

  const kayitlar = _listeMailKayitlari();
  const kapali = kayitlar.filter(k => k.durum === 'Kapalı').length;
  const yerTutucular = {
    tarih: gunAyYil(bugunIso()),
    konu: raporMetniGetir().konu || '',
    toplam: String(kayitlar.length),
    acik: String(kayitlar.length - kapali),
    kapali: String(kapali)
  };
  const mesaj = metin.replace(/\{(\w+)\}/g, (tam, ad) => Object.prototype.hasOwnProperty.call(yerTutucular, ad) ? yerTutucular[ad] : tam);

  const btn = document.getElementById('listeMailGonderBtn');
  btn.disabled = true;
  try {
    btn.textContent = 'Word hazırlanıyor...';
    let listeUrl = '';
    try {
      listeUrl = await uygunsuzlukListesiWordUrlOlustur() || '';
    } catch (e) {
      console.error('Liste Word linki oluşturulamadı:', e);
    }
    // Bu mailin tek amacı liste dosyası — link oluşmadıysa göndermek anlamsız.
    if (!listeUrl) { hataGoster('Word raporu buluta yüklenemedi (Storage yapılandırılmamış veya bağlantı sorunu). Mail gönderilmedi.'); return; }
    btn.textContent = 'Gönderiliyor...';
    await epostaGonder({ to_email: kime, bilgi_email: bilgi, konu, mesaj, pdf_url: '', liste_pdf_url: listeUrl });
    listeMailModalKapat();
    alert(`Uygunsuzluk listesi gönderildi: ${kime}${bilgi ? ' (bilgi: ' + bilgi + ')' : ''}`);
  } catch (e) {
    console.error(e);
    hataGoster('Mail gönderilemedi: ' + (e.message || e.text || e));
  } finally {
    btn.disabled = false;
    btn.textContent = 'Gönder';
  }
}

function _usFotoHucresiUret(deger, etiket) {
  return deger
    ? `<a data-foto-ref-href="${deger}" target="_blank" rel="noopener" title="${etiket} — büyütmek için tıklayın"><img data-foto-ref="${deger}" style="width:56px; height:56px; object-fit:cover; border-radius:6px; border:1px solid var(--kenarlik);"></a>`
    : '-';
}

// Uzun metinleri satırda 4 satırla sınırlar (kartlar dev boy uzamasın diye);
// tam metin title (tooltip) olarak ve Düzenle formunda görülebilir.
function _usTanimHucresiUret(k) {
  const tamMetin = k.baslik + (k.aciklama ? ' — ' + k.aciklama : '');
  return `<div class="us-tanim-hucre" title="${_usKacir(tamMetin)}">${_usKacir(tamMetin)}</div>`;
}

// Kurul sunumu (PPTX) için tabloda işaretlenen kayıtlar — yeniden çizimlerde korunur.
const _usSecilenIdler = new Set();

function kayitlariCiz(aramaMetni) {
  const govde = document.getElementById('tabloGovde');
  const bosDurum = document.getElementById('bosDurum');
  const filtreler = _usAktifFiltreleriGetir();
  const kayitlar = uygunsuzluklariGetir(aramaMetni, filtreler);

  govde.innerHTML = '';
  if (kayitlar.length === 0) {
    bosDurum.classList.add('gorunur');
    bosDurum.textContent = 'Eşleşen kayıt bulunamadı.';
    return;
  }
  bosDurum.classList.remove('gorunur');

  kayitlar.forEach(k => {
    const satir = document.createElement('tr');
    satir.innerHTML = `
      <td style="text-align:center;"><input type="checkbox" data-us-sec="${_usKacir(k.id)}" ${_usSecilenIdler.has(k.id) ? 'checked' : ''} style="width:auto; margin:0;"></td>
      <td>${_islemButonlariUret(k)}</td>
      <td>${_usKacir(k.aksiyonNo)}</td>
      <td>${_usKacir(k.bolum)}</td>
      <td>${gunAyYil(k.bildirimTarihi) || '-'}</td>
      <td>${_usTanimHucresiUret(k)}</td>
      <td>${_usRiskRozeti(k.riskSeviyesi)}${(fk => fk ? `<div style="font-size:11px; color:var(--metin-soluk); margin-top:2px;" title="Fine-Kinney: O ${k.fkO} × F ${k.fkF} × Ş ${k.fkS} — ${fk.duzey}">FK ${fk.puan.toLocaleString('tr-TR')}</div>` : '')(uygunsuzlukFineKinney(k))}</td>
      <td>${gunAyYil(k.termin) || '-'}</td>
      <td>${_usKacir(k.sorumlu)}</td>
      <td>${_usFotoHucresiUret(k.fotoOncesi, 'Öncesi')}</td>
      <td>${_usFotoHucresiUret(k.fotoSonrasi, 'Sonrası')}</td>
      <td><span class="genel-rozet rozet-${usRozetSinifAdi(k.durumGoruntu)}">${_usKacir(k.durumGoruntu)}</span></td>
      <td>${gunAyYil(k.kapanisTarihi) || '-'}</td>
      <td><div class="us-kapanis-hucre" title="${_usKacir(k.kanitAciklamasi || '')}">${_usKacir(k.kanitAciklamasi) || '-'}</div></td>
    `;
    govde.appendChild(satir);
  });

  fotoReferanslariCoz(govde);

  const tumunuSec = document.getElementById('usTumunuSec');
  const secimDurumunuGuncelle = () => {
    const kutular = govde.querySelectorAll('[data-us-sec]');
    const secili = Array.from(kutular).filter(cb => cb.checked).length;
    tumunuSec.checked = kutular.length > 0 && secili === kutular.length;
    tumunuSec.indeterminate = secili > 0 && secili < kutular.length;
    const btn = document.getElementById('kurulPptxBtn');
    const ad = UYG_CEVRE_MODU ? '📊 Sunum (PPTX)' : '📊 Kurul Sunumu (PPTX)';
    if (btn) btn.textContent = _usSecilenIdler.size ? `${ad} — ${_usSecilenIdler.size} seçili` : ad;
  };
  govde.querySelectorAll('[data-us-sec]').forEach(cb => cb.addEventListener('change', () => {
    const id = cb.getAttribute('data-us-sec');
    if (cb.checked) _usSecilenIdler.add(id); else _usSecilenIdler.delete(id);
    secimDurumunuGuncelle();
  }));
  tumunuSec.onchange = () => {
    govde.querySelectorAll('[data-us-sec]').forEach(cb => {
      cb.checked = tumunuSec.checked;
      const id = cb.getAttribute('data-us-sec');
      if (cb.checked) _usSecilenIdler.add(id); else _usSecilenIdler.delete(id);
    });
    secimDurumunuGuncelle();
  };
  secimDurumunuGuncelle();

  govde.querySelectorAll('[data-duzenle]').forEach(btn => btn.addEventListener('click', () => kayitModalAc(uygunsuzlukIdIleGetirRepo(btn.getAttribute('data-duzenle')))));
  govde.querySelectorAll('[data-form]').forEach(btn => btn.addEventListener('click', () => uygunsuzlukFormunuYazdir(btn.getAttribute('data-form'))));
  govde.querySelectorAll('[data-imza]').forEach(btn => btn.addEventListener('click', () => imzaModalAc(btn.getAttribute('data-imza'))));
  govde.querySelectorAll('[data-word]').forEach(btn => btn.addEventListener('click', async () => {
    try { await uygunsuzlukKayitWordOlustur(btn.getAttribute('data-word')); } catch (hata) { console.error(hata); alert('Word üretilemedi: ' + (hata.message || hata)); }
  }));
  govde.querySelectorAll('[data-mail]').forEach(btn => btn.addEventListener('click', () => _uygunsuzlukMailGonderTiklandi(btn)));
  govde.querySelectorAll('[data-sil]').forEach(btn => btn.addEventListener('click', async () => {
    if (await onayModali('Bu kaydı silmek istediğinize emin misiniz?', 'Sil')) { uygunsuzlukSil(btn.getAttribute('data-sil')); kayitlariCiz(document.getElementById('aramaKutusu').value); }
  }));
  govde.querySelectorAll('[data-kapat]').forEach(btn => btn.addEventListener('click', async () => {
    const kanit = await metinIstemModali('Kapanış için kanıt / açıklama girin (opsiyonel):', '', '');
    if (kanit !== null) { uygunsuzlukKapat(btn.getAttribute('data-kapat'), kanit); kayitlariCiz(document.getElementById('aramaKutusu').value); }
  }));
  govde.querySelectorAll('[data-onayla]').forEach(btn => btn.addEventListener('click', async () => {
    const onaylayan = await metinIstemModali('Onaylayan adı:', '', '');
    if (onaylayan !== null) { uygunsuzlukOnayla(btn.getAttribute('data-onayla'), onaylayan); kayitlariCiz(document.getElementById('aramaKutusu').value); }
  }));
  govde.querySelectorAll('[data-reddet]').forEach(btn => btn.addEventListener('click', async () => {
    const sebep = await metinIstemModali('Red sebebi:', '', '');
    if (sebep !== null) { uygunsuzlukReddet(btn.getAttribute('data-reddet'), '', sebep); kayitlariCiz(document.getElementById('aramaKutusu').value); }
  }));
  govde.querySelectorAll('[data-kurula-ekle]').forEach(btn => btn.addEventListener('click', () => uygKurulaEkleAc(btn.getAttribute('data-kurula-ekle'))));
  govde.querySelectorAll('[data-konu-tasi]').forEach(btn => btn.addEventListener('click', () => {
    konuTasiModalAc(uygunsuzlukIdIleGetirRepo(btn.getAttribute('data-konu-tasi')));
  }));
  govde.querySelectorAll('[data-riske-aktar]').forEach(btn => btn.addEventListener('click', () => {
    const k = uygunsuzlukIdIleGetirRepo(btn.getAttribute('data-riske-aktar'));
    if (!k) return;
    riskeAktarModaliAc({
      modul: 'uygunsuzluk', modulAdi: 'Uygunsuzluk', id: k.id, etiket: k.aksiyonNo,
      alanlar: {
        yer: k.lokasyon || k.bolum, faaliyet: k.konuAdi || k.bolum,
        tehlike: [k.baslik, k.aciklama].filter(Boolean).join(' - '),
        risk: k.kokNeden ? 'Kök neden: ' + k.kokNeden : '',
        // Uygunsuzlukta puanlanmışsa O/F/Ş forma hazır gelir.
        O: k.fkO, F: k.fkF, S: k.fkS,
        planlanan: k.duzelticiFaaliyet, sorumlu: k.sorumlu, termin: k.termin, fotoOncesi: k.fotoOncesi
      },
      sonra: () => kayitlariCiz(document.getElementById('aramaKutusu').value)
    });
  }));
}

let _konuTasiKayitId = null;

function konuTasiModalAc(kayit) {
  if (!kayit) return;
  _konuTasiKayitId = kayit.id;
  document.getElementById('konuTasiKayitEtiketi').textContent = `${kayit.aksiyonNo} — ${kayit.baslik}` + (kayit.konuAdi ? ` (şu an: ${kayit.konuAdi})` : ' (şu an: konusu yok)');
  const konular = uygunsuzlukKonulariniGetir();
  document.getElementById('konuTasiSecim').innerHTML =
    '<option value="">— Konu Yok (sahipsiz) —</option>' +
    konular.map(k => `<option value="${k.id}" ${k.id === kayit.konuId ? 'selected' : ''}>${_usKacir(k.ad)}</option>`).join('');
  document.getElementById('konuTasiKatmani').classList.add('acik');
}

function konuTasiModalKapat() {
  document.getElementById('konuTasiKatmani').classList.remove('acik');
  _konuTasiKayitId = null;
}

// ==================== KAŞE / DİJİTAL İMZA ====================
// modules/is-izni/ui.js _izImzaPaduBagla ile birebir aynı canvas imza pad'i
// -- bu modül diğer modüllerin ui.js'ini yüklemediğinden kendi önekiyle
// (_uc) tekrarlanır (bkz. cikti.js dosya başı açıklaması, aynı ilke).
function _ucImzaPaduBagla(canvasId) {
  const canvas = document.getElementById(canvasId);
  const ctx = canvas.getContext('2d');
  let dolu = false, ciziliyor = false, sonX = 0, sonY = 0;

  function boyutlandir() {
    const oran = window.devicePixelRatio || 1;
    const genislik = canvas.clientWidth || 300, yukseklik = canvas.clientHeight || 120;
    canvas.width = genislik * oran;
    canvas.height = yukseklik * oran;
    ctx.scale(oran, oran);
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1e3a8a';
  }
  boyutlandir();

  function konum(e) {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0].clientX);
    const y = e.clientY !== undefined ? e.clientY : (e.touches && e.touches[0].clientY);
    return { x: x - r.left, y: y - r.top };
  }
  function basla(e) { ciziliyor = true; dolu = true; const p = konum(e); sonX = p.x; sonY = p.y; }
  function ciz(e) {
    if (!ciziliyor) return;
    e.preventDefault();
    const p = konum(e);
    ctx.beginPath(); ctx.moveTo(sonX, sonY); ctx.lineTo(p.x, p.y); ctx.stroke();
    sonX = p.x; sonY = p.y;
  }
  function bitir() { ciziliyor = false; }

  canvas.addEventListener('pointerdown', basla);
  canvas.addEventListener('pointermove', ciz);
  window.addEventListener('pointerup', bitir);

  return {
    temizle() { ctx.clearRect(0, 0, canvas.width, canvas.height); dolu = false; },
    doluMu: () => dolu,
    canvasElemani: canvas
  };
}

// Ham canvas geniş/boş bir tuval (pad'in tam boyutu) olduğundan, imza
// sadece sol tarafa küçük çizilmişse PDF'te "sola yaslanmış" görünüyordu
// (kullanıcı bildirdi) -- kaydetmeden önce gerçekte boyanmış (alpha>0)
// piksellerin sınırlayıcı kutusuna kırpılır ki görüntü kendi kutusunda
// ortalansın.
function _ucImzaKirp(canvas) {
  const ctx = canvas.getContext('2d');
  const genislik = canvas.width, yukseklik = canvas.height;
  const veri = ctx.getImageData(0, 0, genislik, yukseklik).data;
  let minX = genislik, minY = yukseklik, maxX = 0, maxY = 0, doluVarMi = false;
  for (let y = 0; y < yukseklik; y++) {
    for (let x = 0; x < genislik; x++) {
      if (veri[(y * genislik + x) * 4 + 3] > 10) {
        doluVarMi = true;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (!doluVarMi) return canvas;
  const bosluk = Math.round(genislik * 0.02);
  minX = Math.max(0, minX - bosluk);
  minY = Math.max(0, minY - bosluk);
  maxX = Math.min(genislik, maxX + bosluk);
  maxY = Math.min(yukseklik, maxY + bosluk);

  const kirpilmis = document.createElement('canvas');
  kirpilmis.width = maxX - minX;
  kirpilmis.height = maxY - minY;
  kirpilmis.getContext('2d').drawImage(canvas, minX, minY, kirpilmis.width, kirpilmis.height, 0, 0, kirpilmis.width, kirpilmis.height);
  return kirpilmis;
}

// Storage yerine fotoBuyukKaydet ile "fotoref:<id>" -- is-izni/ui.js
// _izImzaYukle ile aynı gerekçe: Storage'ın gerçek http(s) URL'i PDF
// üretiminde (html2canvas) CORS'a takılıp sessizce boş çıkabiliyordu.
async function _ucImzaYukle(canvas) {
  const firma = aktifFirmaGetir();
  const dataUrl = _ucImzaKirp(canvas).toDataURL('image/png');
  return fotoBuyukKaydet(dataUrl, firma ? firma.slug : '');
}

let _imzaKayitId = null;
let _imzaAktifRol = null;
let _imzaPad = null;

const _UC_IMZA_ROL_ETIKETLERI = { bildiren: 'Tespit Eden', sorumlu: 'Bölüm Sorumlusu' };

function _imzaDurumGosterimiCiz(kayit) {
  const kutu = document.getElementById('imzaDurumGosterimi');
  const imzalar = kayit.imzalar || {};
  kutu.innerHTML = ['bildiren', 'sorumlu'].map(rol => {
    const imza = imzalar[rol];
    const durum = imza && imza.imzaUrl
      ? `<span style="color:#15803d; font-weight:600;">✓ İmzalandı</span> — ${_usKacir(imza.ad)} (${gunAyYil((imza.tarih || '').slice(0, 10)) || '-'})`
      : '<span style="color:var(--metin-soluk);">Henüz imzalanmadı</span>';
    return `
      <div class="uc-imza-rol-satir">
        <div><b>${_UC_IMZA_ROL_ETIKETLERI[rol]}</b><br><span style="font-size:12px;">${durum}</span></div>
        <button type="button" class="tablo-buton" data-imza-rol="${rol}">${imza && imza.imzaUrl ? 'Yeniden İmzala' : 'İmza At'}</button>
      </div>
    `;
  }).join('');
  kutu.querySelectorAll('[data-imza-rol]').forEach(btn => btn.addEventListener('click', () => _imzaCizimBasla(btn.getAttribute('data-imza-rol'))));
}

function imzaModalAc(id) {
  const kayit = uygunsuzlukIdIleGetirRepo(id);
  if (!kayit) return;
  _imzaKayitId = id;
  _imzaAktifRol = null;
  document.getElementById('imzaKayitEtiketi').textContent = `${kayit.aksiyonNo} — ${kayit.baslik}`;
  document.getElementById('imzaCizimAlani').style.display = 'none';
  document.getElementById('imzaDurumGosterimi').style.display = '';
  document.getElementById('imzaKapatEylemi').style.display = '';
  _imzaDurumGosterimiCiz(kayit);
  document.getElementById('imzaKatmani').classList.add('acik');
}

function _imzaCizimBasla(rol) {
  _imzaAktifRol = rol;
  document.getElementById('imzaDurumGosterimi').style.display = 'none';
  document.getElementById('imzaKapatEylemi').style.display = 'none';
  document.getElementById('imzaCizimAlani').style.display = '';
  document.getElementById('imzaAdSoyad').value = (oturumdakiKullanici() || {}).adSoyad || '';
  document.getElementById('imzaHata').textContent = '';
  requestAnimationFrame(() => {
    if (!_imzaPad) _imzaPad = _ucImzaPaduBagla('imzaCanvas');
    if (_imzaPad) _imzaPad.temizle();
  });
}

async function _imzaKaydet() {
  const hataEl = document.getElementById('imzaHata');
  const ad = document.getElementById('imzaAdSoyad').value.trim();
  if (!ad) { hataEl.textContent = 'Lütfen ad soyad girin.'; return; }
  if (!_imzaPad || !_imzaPad.doluMu()) { hataEl.textContent = 'Lütfen imza alanına imzanızı atın.'; return; }

  const btn = document.getElementById('imzaKaydetBtn');
  btn.disabled = true;
  btn.textContent = 'Kaydediliyor…';
  try {
    const imzaUrl = await _ucImzaYukle(_imzaPad.canvasElemani);
    const sonuc = uygunsuzlukImzaVer(_imzaKayitId, _imzaAktifRol, ad, imzaUrl);
    if (!sonuc.basarili) { hataEl.textContent = sonuc.hata; return; }
    imzaModalAc(_imzaKayitId);
  } catch (hata) {
    console.error('İmza yüklenemedi:', hata);
    hataEl.textContent = 'İmza kaydedilemedi: ' + (hata.message || hata);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Kaydet';
  }
}

function imzaModalKapat() {
  document.getElementById('imzaKatmani').classList.remove('acik');
  _imzaKayitId = null;
  _imzaAktifRol = null;
}

function ozetiCiz() {
  const ozet = uygunsuzlukOzetiHesapla({ konuId: _secilenKonuId });
  const kutu = document.getElementById('ozetKutusu');
  const kart = (etiket, deger) => `<div class="istatistik-kutu"><span>${etiket}</span><b>${deger}</b></div>`;
  const dagilimHtml = (baslik, satirlar) => `
    <div class="kart" style="margin-bottom:14px;">
      <div class="card-title" style="margin-bottom:8px;"><h3 style="margin:0; font-size:14px;">${baslik}</h3></div>
      ${satirlar.length
        ? satirlar.map(([k, v]) => `<div style="display:flex; justify-content:space-between; font-size:13px; padding:6px 0; border-bottom:1px solid var(--kenarlik);"><span>${k}</span><strong>${v}</strong></div>`).join('')
        : '<div class="bos-durum gorunur">Veri yok.</div>'}
    </div>
  `;

  kutu.innerHTML = `
    <div class="istatistik-grid">
      ${kart('Toplam Kayıt', ozet.toplam)}
      ${kart('Açık', ozet.acik)}
      ${kart('Kapalı', ozet.kapali)}
      ${kart('Gecikmiş', ozet.gecikmis)}
      ${kart('Onay Bekleyen', ozet.onayBekleyen)}
      ${kart('Esaslı Risk ve Üstü', ozet.yuksekVeUstuRisk)}
    </div>

    <div class="modul-grid" style="grid-template-columns: repeat(auto-fill, minmax(260px,1fr));">
      <div>${dagilimHtml('Bölüme Göre', ozet.bolumeGore)}</div>
      <div>${dagilimHtml('Duruma Göre', ozet.durumaGore)}</div>
      <div>${dagilimHtml('Risk Seviyesine Göre', ozet.riskSeviyesineGore)}</div>
      <div>${dagilimHtml('Sorumluya Göre', ozet.sorumluyaGore)}</div>
    </div>

    <div class="card-title" style="margin:20px 0 8px;"><h3 style="margin:0; font-size:14px;">Önümüzdeki 7 Gün İçinde Termini Dolacaklar</h3></div>
    <div class="tablo-scroll">
      <table class="veri-tablosu">
        <thead><tr><th>Aksiyon No</th><th>Başlık</th><th>Sorumlu</th><th>Termin</th></tr></thead>
        <tbody>
          ${ozet.yakindaTerminDolacaklar.map(k => `<tr><td>${k.aksiyonNo}</td><td>${k.baslik}</td><td>${k.sorumlu}</td><td>${k.termin}</td></tr>`).join('') || '<tr><td colspan="4">Yaklaşan termin yok.</td></tr>'}
        </tbody>
      </table>
    </div>

    <div class="card-title" style="margin:20px 0 8px;"><h3 style="margin:0; font-size:14px;">En Öncelikli Açık Kayıtlar</h3></div>
    <div class="tablo-scroll">
      <table class="veri-tablosu">
        <thead><tr><th>Aksiyon No</th><th>Başlık</th><th>Risk Seviyesi</th><th>Termin</th><th>Durum</th></tr></thead>
        <tbody>
          ${ozet.enOncelikliAcikKayitlar.map(k => `<tr><td>${k.aksiyonNo}</td><td>${k.baslik}</td><td>${k.riskSeviyesi}</td><td>${k.termin || '-'}</td><td>${k.durumGoruntu}</td></tr>`).join('') || '<tr><td colspan="5">Açık kayıt yok.</td></tr>'}
        </tbody>
      </table>
    </div>
    ${_uygYillikKapanisHtml()}
  `;
}

// Kullanıcı isteği (2026-12-11): konu konu ve sorumlu bölüme göre kapatılan /
// açık, yıl yıl. Hesap core/uygunsuzluk-istatistik.js (Word raporu ve kurul
// PPTX'i de aynısını kullanır).
function _uygAcikKapaliTablosu(t, grupBaslik) {
  if (!t || !t.satirlar.length) return '<div class="bos-durum gorunur">Kayıt yok.</div>';
  const yillar = t.yillar;
  const cizgi = 'border-left:2px solid var(--kenarlik, #cbd5e1);';
  const sayi = (v, renk, sol) => `<td style="text-align:center;${sol ? cizgi : ''}${v ? `color:${renk}; font-weight:700;` : 'color:#94a3b8;'}">${v || 0}</td>`;
  const satir = (g, kalin) => `<tr${kalin ? ' style="background:#f1f5f9; font-weight:700;"' : ''}><td>${_usKacir(g.ad)}</td>${yillar.map(y => { const h = g.yil[y] || {}; return sayi(h.kapali, '#15803d', true) + sayi(h.acik, '#b91c1c'); }).join('')}${t.toplamSutunu ? sayi(g.kapali, '#15803d', true) + sayi(g.acik, '#b91c1c') : ''}<td style="text-align:center;">${g.oran == null ? '-' : g.oran + '%'}</td></tr>`;
  return `<div class="tablo-scroll"><table class="veri-tablosu">
    <thead>
      <tr><th rowspan="2">${grupBaslik}</th>${yillar.map(y => `<th colspan="2" style="text-align:center;${cizgi}">${y}</th>`).join('')}${t.toplamSutunu ? `<th colspan="2" style="text-align:center;${cizgi}">Toplam</th>` : ''}<th rowspan="2" style="text-align:center;">Kapanma Oranı</th></tr>
      <tr>${yillar.concat(t.toplamSutunu ? ['T'] : []).map(() => `<th style="text-align:center;${cizgi}">Kapatılan</th><th style="text-align:center;">Açık</th>`).join('')}</tr>
    </thead>
    <tbody>${t.satirlar.map(g => satir(g)).join('')}${satir(t.toplam, true)}</tbody>
  </table></div>`;
}

function _uygYillikKapanisHtml() {
  const konular = typeof uygunsuzlukKonulariniGetir === 'function' ? uygunsuzlukKonulariniGetir() : [];
  const hepsi = uygunsuzluklariGetir('', {});
  const seciliKonu = _secilenKonuId ? uygunsuzluklariGetir('', { konuId: _secilenKonuId }) : hepsi;
  const sorumluT = uygunsuzlukAcikKapaliIstatistigi(seciliKonu, konular).sorumlu;
  const konuT = uygunsuzlukAcikKapaliIstatistigi(hepsi, konular).konu;
  const konuEtiketi = _secilenKonuId ? (konular.find(x => x.id === _secilenKonuId) || {}).ad : '';
  return `
    <div class="card-title" style="margin:20px 0 4px; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;"><h3 style="margin:0; font-size:14px;">Sorumlu Bölüme Göre Kapatılan / Açık — Yıl Yıl${konuEtiketi ? ` (${_usKacir(konuEtiketi)})` : ''}</h3><button type="button" class="ikincil" onclick="sorumluEslesmeAc()" title="Farklı yazılmış sorumlu adlarını tek bölüme toplar">🏷️ Sorumluları Standartlaştır</button></div>
    <p style="font-size:12px; color:var(--metin-soluk); margin:0 0 8px;">Yıl = bildirim tarihi. İptal edilenler sayılmaz. Birden fazla sorumlu yazılmışsa kayıt her birine sayılır (Toplam satırı kayıt sayısıdır).${_secilenKonuId ? ' Yalnız seçili konudaki kayıtlar.' : ''}</p>
    ${_uygAcikKapaliTablosu(sorumluT, 'Sorumlu Bölüm')}
    <div class="card-title" style="margin:20px 0 8px;"><h3 style="margin:0; font-size:14px;">Konuya Göre Kapatılan / Açık — Yıl Yıl</h3></div>
    ${_uygAcikKapaliTablosu(konuT, 'Konu')}`;
}

// ---- Sorumluları Standartlaştır penceresi (eşleme: core/uygunsuzluk-istatistik.js)
function _sorumluEsAnahtari() { return uygunsuzlukAnahtari('uygunsuzluk_sorumlu_eslesmeleri'); }
let _sorumluEsSatirlari = [];

function sorumluEslesmeAc() {
  const kayitli = oku(_sorumluEsAnahtari(), {}) || {};
  const firma = aktifFirmaGetir();
  const bolumler = (firma && firma.bolumler) || [];
  // Ham adlar (virgülle ayrılmış her parça) ve kayıt sayıları.
  const sayac = new Map();
  uygunsuzluklariGetir('', {}).filter(k => k.durum !== 'İptal').forEach(k => {
    String(k.sorumlu || '').split(/[,;\n]+/).map(x => x.trim()).filter(Boolean).forEach(ham => {
      const a = uygunsuzlukSorumluAnahtari(ham);
      const s = sayac.get(a) || { ham, sayi: 0 };
      s.sayi++;
      sayac.set(a, s);
    });
  });
  _sorumluEsSatirlari = Array.from(sayac.entries()).map(([a, s]) => ({
    anahtar: a, ham: s.ham, sayi: s.sayi,
    hedef: kayitli[a] || '',
    oneri: bolumler.some(b => uygunsuzlukSorumluAnahtari(b) === a) ? '' : uygunsuzlukSorumluOnerisi(s.ham, bolumler)
  })).sort((x, y) => y.sayi - x.sayi || x.ham.localeCompare(y.ham, 'tr'));
  // Hedef önerileri: firma bölümleri + daha önce kullanılan hedefler.
  const hedefler = Array.from(new Set(bolumler.concat(Object.values(kayitli).filter(v => v && v !== UYG_SORUMLU_YOKSAY))));
  document.getElementById('sorumluEsListe').innerHTML = hedefler.map(h => `<option value="${_usKacir(h)}">`).join('');
  _sorumluEsCiz();
  const oneriSay = _sorumluEsSatirlari.filter(s => !s.hedef && s.oneri).length;
  document.getElementById('sorumluEsDurum').textContent = `${_sorumluEsSatirlari.length} farklı yazım, ${Object.keys(kayitli).length} eşleme kayıtlı` + (oneriSay ? `, ${oneriSay} öneri var.` : '.');
  document.getElementById('sorumluEsKatmani').classList.add('acik');
}

function _sorumluEsCiz() {
  document.getElementById('sorumluEsGovde').innerHTML = _sorumluEsSatirlari.map((s, i) => {
    const yoksay = s.hedef === UYG_SORUMLU_YOKSAY;
    const deger = yoksay ? '' : s.hedef;
    const oneriVar = !s.hedef && s.oneri;
    return `<tr style="${oneriVar ? 'background:#fefce8;' : ''}">
      <td>${_usKacir(s.ham)}${oneriVar ? `<div style="font-size:11px; color:#a16207;">Öneri: ${_usKacir(s.oneri)}</div>` : ''}</td>
      <td style="text-align:center;">${s.sayi}</td>
      <td><div style="display:flex; gap:6px; align-items:center;">
        <input type="text" list="sorumluEsListe" data-sorumlu-es="${i}" value="${_usKacir(deger)}" placeholder="${yoksay ? 'Sorumlu belirtilmemiş sayılır' : '(olduğu gibi say)'}" style="margin:0; flex:1;"${yoksay ? ' disabled' : ''}>
        <label style="font-size:11px; white-space:nowrap; margin:0;" title="Test/hatalı giriş: sorumlu belirtilmemiş say"><input type="checkbox" data-sorumlu-yoksay="${i}"${yoksay ? ' checked' : ''} style="width:auto; margin:0 3px 0 0;">Geçersiz</label>
      </div></td>
    </tr>`;
  }).join('') || '<tr><td colspan="3">Sorumlu yazılmış kayıt yok.</td></tr>';
}

function _sorumluEsFormdan() {
  document.querySelectorAll('#sorumluEsGovde [data-sorumlu-es]').forEach(g => { const s = _sorumluEsSatirlari[Number(g.getAttribute('data-sorumlu-es'))]; if (s && s.hedef !== UYG_SORUMLU_YOKSAY) s.hedef = g.value.trim(); });
}

function _sorumluEsBagla() {
  const katman = document.getElementById('sorumluEsKatmani');
  if (!katman) return;
  const kapat = () => katman.classList.remove('acik');
  document.getElementById('sorumluEsKapatBtn').addEventListener('click', kapat);
  document.getElementById('sorumluEsXBtn').addEventListener('click', kapat);
  document.getElementById('sorumluEsGovde').addEventListener('change', e => {
    const cb = e.target.closest('[data-sorumlu-yoksay]');
    if (!cb) return;
    _sorumluEsFormdan();
    const s = _sorumluEsSatirlari[Number(cb.getAttribute('data-sorumlu-yoksay'))];
    s.hedef = cb.checked ? UYG_SORUMLU_YOKSAY : '';
    _sorumluEsCiz();
  });
  document.getElementById('sorumluEsOneriBtn').addEventListener('click', () => {
    _sorumluEsFormdan();
    let n = 0;
    _sorumluEsSatirlari.forEach(s => { if (!s.hedef && s.oneri) { s.hedef = s.oneri; n++; } });
    _sorumluEsCiz();
    document.getElementById('sorumluEsDurum').textContent = `${n} öneri uygulandı. Kontrol edip "Kaydet"e basın.`;
  });
  document.getElementById('sorumluEsKaydetBtn').addEventListener('click', () => {
    if (typeof kullaniciEklemeYapabilirMi === 'function' && typeof oturumdakiKullanici === 'function' && !kullaniciEklemeYapabilirMi(oturumdakiKullanici(), 'uygunsuzluk')) {
      alert('Bu işlem için yetkiniz yok.'); return;
    }
    _sorumluEsFormdan();
    const yeni = Object.assign({}, oku(_sorumluEsAnahtari(), {}) || {});
    _sorumluEsSatirlari.forEach(s => {
      if (s.hedef && uygunsuzlukSorumluAnahtari(s.hedef) !== s.anahtar) yeni[s.anahtar] = s.hedef;
      else delete yeni[s.anahtar];
    });
    yaz(_sorumluEsAnahtari(), yeni);
    kapat();
    if (document.getElementById('bolum-ozet').style.display !== 'none') ozetiCiz();
    alert(`Kaydedildi: ${Object.keys(yeni).length} eşleme. İstatistik tabloları, Word raporu, Özet Excel ve kurul sunumu bu eşlemeyle sayar.`);
  });
}

let _modalKonuId = '';
let _modalKonuAdi = '';

function kayitModalAc(kayit) {
  _duzenlenenKayitId = kayit ? kayit.id : null;
  document.getElementById('modalBaslik').textContent = kayit ? (kayit.aksiyonNo + ' Kaydını Düzenle') : 'Yeni Uygunsuzluk Kaydı';

  // Düzenlemede kaydın kendi konusu korunur; yeni kayıtta o an seçili konuya atanır.
  if (kayit) {
    _modalKonuId = kayit.konuId || '';
    _modalKonuAdi = kayit.konuAdi || '';
  } else {
    const secili = uygunsuzlukKonulariniGetir().find(k => k.id === _secilenKonuId);
    _modalKonuId = secili ? secili.id : '';
    _modalKonuAdi = secili ? secili.ad : '';
  }

  document.getElementById('baslik').value = kayit ? kayit.baslik : '';
  document.getElementById('aciklama').value = kayit ? kayit.aciklama : '';
  document.getElementById('bolum').value = kayit ? kayit.bolum : '';
  document.getElementById('lokasyon').value = kayit ? kayit.lokasyon : '';
  document.getElementById('kaynakTuru').innerHTML = KAYNAK_TURLERI.map(t => `<option ${kayit && kayit.kaynakTuru === t ? 'selected' : ''}>${t}</option>`).join('');
  // Eski ölçekteki (Düşük/Orta/...) kayıt düzenlenirken kendi değeri listede kalır.
  const seciliRisk = kayit ? kayit.riskSeviyesi : UYG_VARSAYILAN_RISK;
  const riskSecenekleri = RISK_SEVIYELERI.includes(seciliRisk) || !seciliRisk ? RISK_SEVIYELERI : [seciliRisk].concat(RISK_SEVIYELERI);
  document.getElementById('riskSeviyesi').innerHTML = riskSecenekleri.map(r => `<option value="${_usKacir(r)}" ${seciliRisk === r ? 'selected' : ''}>${_usKacir(r)}${RISK_SEVIYELERI.includes(r) ? '' : ' (eski ölçek)'}</option>`).join('');
  _usFkSecimDoldur('fkO', _RA_OLASILIK, kayit && kayit.fkO);
  _usFkSecimDoldur('fkF', _RA_FREKANS, kayit && kayit.fkF);
  _usFkSecimDoldur('fkS', _RA_SIDDET, kayit && kayit.fkS);
  _usFkHesabiCiz();

  document.getElementById('kokNeden').value = kayit ? kayit.kokNeden : '';
  document.getElementById('duzelticiFaaliyet').value = kayit ? kayit.duzelticiFaaliyet : '';

  document.getElementById('sorumlu').value = kayit ? kayit.sorumlu : '';
  bolumButonlariCiz('sorumluBolumButonlari', 'sorumlu', 'tekli');
  document.getElementById('ilgiliKime').value = kayit ? (kayit.ilgiliKime || '') : '';
  _ucBilgiSecimCiz(kayit ? (kayit.ilgiliBilgi || '') : '');
  document.getElementById('atayan').value = kayit ? kayit.atayan : '';
  document.getElementById('bildirimTarihi').value = kayit ? kayit.bildirimTarihi : bugunIso();
  document.getElementById('termin').value = kayit ? kayit.termin : '';
  document.getElementById('onayGerekliMi').checked = kayit ? kayit.onayGerekliMi !== false : true;

  document.getElementById('maliyet').value = kayit ? kayit.maliyet : '';
  document.getElementById('satinAlmaDurumu').value = kayit ? kayit.satinAlmaDurumu : '';
  _yasalSartlariSec(kayit ? kayit.yasalSartlar : []);
  document.getElementById('yasalDayanak').value = kayit ? kayit.yasalDayanak : '';

  document.getElementById('durum').innerHTML = UYGUNSUZLUK_DURUMLARI.map(d => `<option ${kayit && kayit.durum === d ? 'selected' : ''}>${d}</option>`).join('');
  document.getElementById('kapanisTarihi').value = kayit ? (kayit.kapanisTarihi || '') : '';
  document.getElementById('kanitAciklamasi').value = kayit ? (kayit.kanitAciklamasi || '') : '';

  _usFotoOncesi = kayit ? (kayit.fotoOncesi || '') : '';
  _usFotoSonrasi = kayit ? (kayit.fotoSonrasi || '') : '';
  _usFotoOnizlemeCiz('fotoOncesiOnizleme', _usFotoOncesi, () => { _usFotoOncesi = ''; _usFotoOnizlemeCiz('fotoOncesiOnizleme', '', null); });
  _usFotoOnizlemeCiz('fotoSonrasiOnizleme', _usFotoSonrasi, () => { _usFotoSonrasi = ''; _usFotoOnizlemeCiz('fotoSonrasiOnizleme', '', null); });

  _US_EK_FOTO_SIRA.forEach(n => {
    _usEkFoto['oncesi' + n] = kayit ? (kayit['fotoOncesi' + n] || '') : '';
    _usEkFoto['sonrasi' + n] = kayit ? (kayit['fotoSonrasi' + n] || '') : '';
    _usFotoOnizlemeCiz(`fotoOncesi${n}Onizleme`, _usEkFoto['oncesi' + n], () => { _usEkFoto['oncesi' + n] = ''; _usFotoOnizlemeCiz(`fotoOncesi${n}Onizleme`, '', null); });
    _usFotoOnizlemeCiz(`fotoSonrasi${n}Onizleme`, _usEkFoto['sonrasi' + n], () => { _usEkFoto['sonrasi' + n] = ''; _usFotoOnizlemeCiz(`fotoSonrasi${n}Onizleme`, '', null); });
  });

  _konumAlaniCiz(kayit);

  temizleFormHatalari();
  document.getElementById('modalKatman').classList.add('acik');
}

// Saha Dijital Haritası köprüsü — bkz. modules/harita/ui.js'teki
// "konumKaynak" karşılığı. Kayıt henüz kaydedilmemişse (id yok) konum
// atanamaz, önce "Kaydet" ile gerçek bir kayıt oluşturulmalı.
function _konumAlaniCiz(kayit) {
  const kutu = document.getElementById('konumAlani');
  if (UYG_CEVRE_MODU) { kutu.innerHTML = '<div style="font-size:12px; color:var(--metin-soluk);">Saha Haritası şimdilik yalnızca İSG uygunsuzluklarında kullanılabilir.</div>'; return; }
  if (_bekleyenHaritaKonum && !kayit) {
    kutu.innerHTML = '<div style="font-size:12px; color:var(--metin-soluk);">📍 Haritadan seçilen konum bu kayda kaydedilince eklenecek.</div>';
    return;
  }
  if (!kayit) {
    kutu.innerHTML = '<div style="font-size:12px; color:var(--metin-soluk);">Konum eklemek için önce kaydı oluşturup tekrar açın.</div>';
    return;
  }
  const donusUrl = encodeURIComponent(location.pathname + '?ac=' + kayit.id);
  if (kayit.haritaTesisId) {
    kutu.innerHTML = `
      <div style="display:flex; align-items:center; gap:10px; font-size:13px;">
        <span>📍 Haritada işaretli</span>
        <button type="button" class="tablo-buton" id="konumGorBtn">Haritada Gör</button>
      </div>`;
    document.getElementById('konumGorBtn').addEventListener('click', () => {
      window.location.href = `../harita/index.html?odaklanKaynak=uygunsuzluk&odaklanId=${kayit.id}`;
    });
  } else {
    kutu.innerHTML = `<button type="button" class="tablo-buton" id="konumEkleBtn">📍 Haritada Konum Ekle</button>`;
    document.getElementById('konumEkleBtn').addEventListener('click', () => {
      window.location.href = `../harita/index.html?konumKaynak=uygunsuzluk&konumId=${kayit.id}&donus=${donusUrl}`;
    });
  }
}

// Fine-Kinney (bkz. model.js uygunsuzlukFineKinney). Ölçek listeleri core/risk-aktar.js'ten.
function _usFkSecimDoldur(id, liste, secili) {
  document.getElementById(id).innerHTML = '<option value="">— Seçiniz —</option>'
    + liste.map(([d, e]) => `<option value="${d}" ${String(secili) === String(d) ? 'selected' : ''}>${d} - ${_usKacir(e)}</option>`).join('');
}

// Kullanıcı isteği: "önceden kalan risk seviyesi de bu hesaplamadan alsın" —
// O/F/Ş seçiliyse Risk Seviyesi puandan gelir ve elle değiştirilemez; puanlama
// yapılmamış kayıtta (eski kayıtlar) Risk Seviyesi yine elle seçilir.
function _usFkHesabiCiz() {
  const fk = uygunsuzlukFineKinney({ fkO: document.getElementById('fkO').value, fkF: document.getElementById('fkF').value, fkS: document.getElementById('fkS').value });
  const kutu = document.getElementById('fkHesapKutusu');
  const seviye = document.getElementById('riskSeviyesi');
  seviye.disabled = !!fk;
  // Eski ölçekteki bir değer listedeyse puan girilince yeni düzey seçilebilsin.
  if (fk && ![...seviye.options].some(o => o.value === fk.seviye)) seviye.insertAdjacentHTML('beforeend', `<option value="${fk.seviye}">${fk.seviye}</option>`);
  seviye.title = fk ? 'Fine-Kinney puanından hesaplanır. Elle seçmek için O/F/Ş seçimlerini boşaltın.' : '';
  if (!fk) { kutu.innerHTML = 'Risk puanını görmek için Olasılık, Frekans ve Şiddet seçiniz. Seçilince Risk Seviyesi bu puandan alınır.'; return; }
  seviye.value = fk.seviye;
  kutu.innerHTML = `Fine-Kinney Risk Puanı: <strong>${fk.puan.toLocaleString('tr-TR')}</strong> &nbsp; <span class="duzey-rozet duzey-${slugOlustur(fk.duzey)}">${fk.duzey}</span>
    <span style="font-size:12px; color:var(--metin-soluk);">→ Risk Seviyesi'ne yazıldı</span>`;
}

function kayitModalKapat() {
  document.getElementById('modalKatman').classList.remove('acik');
  _duzenlenenKayitId = null;
}

function temizleFormHatalari() {
  document.querySelectorAll('#kayitForm .alan-hatasi').forEach(el => el.textContent = '');
}

function formGonderildi(e) {
  e.preventDefault();
  temizleFormHatalari();

  const veriler = {
    konuId: _modalKonuId,
    konuAdi: _modalKonuAdi,
    baslik: document.getElementById('baslik').value,
    aciklama: document.getElementById('aciklama').value,
    bolum: document.getElementById('bolum').value,
    lokasyon: document.getElementById('lokasyon').value,
    kaynakTuru: document.getElementById('kaynakTuru').value,
    // Fine-Kinney puanlanmışsa seviye puandan (bkz. _usFkHesabiCiz).
    riskSeviyesi: (uygunsuzlukFineKinney({ fkO: document.getElementById('fkO').value, fkF: document.getElementById('fkF').value, fkS: document.getElementById('fkS').value }) || {}).seviye
      || document.getElementById('riskSeviyesi').value,
    fkO: document.getElementById('fkO').value,
    fkF: document.getElementById('fkF').value,
    fkS: document.getElementById('fkS').value,
    kokNeden: document.getElementById('kokNeden').value,
    duzelticiFaaliyet: document.getElementById('duzelticiFaaliyet').value,
    sorumlu: document.getElementById('sorumlu').value,
    atayan: document.getElementById('atayan').value,
    ilgiliKime: document.getElementById('ilgiliKime').value,
    ilgiliBilgi: _ucBilgiDegeriniTopla(),
    bildirimTarihi: document.getElementById('bildirimTarihi').value,
    termin: document.getElementById('termin').value,
    onayGerekliMi: document.getElementById('onayGerekliMi').checked,
    maliyet: document.getElementById('maliyet').value,
    satinAlmaDurumu: document.getElementById('satinAlmaDurumu').value,
    yasalSartlar: _seciliYasalSartlariGetir(),
    yasalDayanak: document.getElementById('yasalDayanak').value,
    fotoOncesi: _usFotoOncesi,
    fotoSonrasi: _usFotoSonrasi,
    fotoOncesi2: _usEkFoto.oncesi2,
    fotoSonrasi2: _usEkFoto.sonrasi2,
    fotoOncesi3: _usEkFoto.oncesi3,
    fotoSonrasi3: _usEkFoto.sonrasi3,
    fotoOncesi4: _usEkFoto.oncesi4,
    fotoSonrasi4: _usEkFoto.sonrasi4,
    durum: document.getElementById('durum').value,
    kapanisTarihi: document.getElementById('kapanisTarihi').value,
    kanitAciklamasi: document.getElementById('kanitAciklamasi').value
  };

  // Kullanıcı isteği (2026-12-08): "Kapanış için yönetici onayı gereksin"
  // işaretliyken formda "Kapalı" seçilirse kayıt doğrudan kapanmaz, önce
  // "Onay Bekliyor"a geçer; satırdaki Onayla ile kapanır. Zaten kapalı
  // (onaylanmış) bir kayıt düzenlenirken kapalı kalır.
  const mevcutKayit = _duzenlenenKayitId ? uygunsuzlukIdIleGetirRepo(_duzenlenenKayitId) : null;
  let onayaGonderildi = false;
  if (veriler.durum === 'Kapalı') {
    if (veriler.onayGerekliMi && !(mevcutKayit && mevcutKayit.durum === 'Kapalı')) {
      veriler.durum = 'Onay Bekliyor';
      veriler.onayDurumu = 'Onay Bekliyor';
      onayaGonderildi = true;
    } else if (!veriler.onayGerekliMi) {
      veriler.onayDurumu = 'Onay Gerekmiyor';
    }
  }

  if (!_duzenlenenKayitId && _bekleyenHaritaKonum) {
    veriler.haritaTesisId = _bekleyenHaritaKonum.tesisId;
    veriler.haritaX = _bekleyenHaritaKonum.x;
    veriler.haritaY = _bekleyenHaritaKonum.y;
  }

  const sonuc = _duzenlenenKayitId ? uygunsuzlukGuncelle(_duzenlenenKayitId, veriler) : uygunsuzlukEkle(veriler);
  if (!sonuc.basarili) {
    Object.keys(sonuc.hatalar).forEach(alan => {
      const hataEl = document.getElementById(alan + 'Hata');
      if (hataEl) hataEl.textContent = sonuc.hatalar[alan];
    });
    return;
  }

  _bekleyenHaritaKonum = null;
  kayitModalKapat();
  kayitlariCiz(document.getElementById('aramaKutusu').value);
  if (onayaGonderildi) alert('Kapanış için yönetici onayı gerektiğinden kayıt "Onay Bekliyor" durumuna alındı. Satırdaki "Onayla" ile kapatılır, "Reddet" ile "Devam Ediyor"a döner.');
}

// Uygunsuzluğu bir kurul toplantısına ekleme: toplantı seçilir, kurul toplantı
// sayfası ?uyg=<id> ile açılır ve orada bilgileri dolu karar penceresi gelir
// (bkz. modules/kurul/toplanti-ui.js uygunsuzluguKararaAktar). Kayıt orada
// "Kaydet" ile yapılır; bu sayfa hiçbir şey yazmaz.
function uygKurulaEkleAc(uygId) {
  const toplantilar = oku(tenantAnahtar('kurul_toplantilari'), []).slice()
    .sort((a, b) => String(b.tarih || '').localeCompare(String(a.tarih || '')));
  if (!toplantilar.length) { alert('Henüz kurul toplantısı yok. Önce Toplantı Yönetimi modülünde toplantı oluşturun.'); return; }
  const kararlar = oku(tenantAnahtar('kurul_kararlari'), []);
  let katman = document.getElementById('uygKurulKatman');
  if (katman) katman.remove();
  katman = document.createElement('div');
  katman.className = 'modal-katman acik';
  katman.id = 'uygKurulKatman';
  const satirlar = toplantilar.slice(0, 40).map(t => {
    const ekli = kararlar.find(k => k.toplantiId === t.id && k.kaynakOlayId === 'uyg-' + uygId);
    return `<tr>
      <td>${_usKacir(t.toplantiNo || '-')}</td>
      <td style="white-space:nowrap;">${gunAyYil(t.tarih) || '-'}</td>
      <td>${_usKacir(t.durum || '')}</td>
      <td>${ekli ? `<span style="font-size:11px; color:#15803d; font-weight:600;">✓ Eklendi (${_usKacir(ekli.kararNo)})</span>` : `<button type="button" class="tablo-buton" data-toplanti-sec="${_usKacir(t.id)}">Seç</button>`}</td>
    </tr>`;
  }).join('');
  katman.innerHTML = `
    <div class="modal-kutu" style="max-width:560px;">
      <h3>Kurul Toplantısına Ekle</h3>
      <p style="font-size:13px; color:var(--metin-soluk); margin-top:-6px;">Toplantıyı seçin; toplantı sayfasında bu uygunsuzluğun bilgileriyle dolu karar penceresi açılır, metni düzenleyip kaydedersiniz.</p>
      <div class="tablo-scroll" style="max-height:50vh; overflow:auto;">
        <table class="veri-tablosu"><thead><tr><th>Toplantı</th><th>Tarih</th><th>Durum</th><th></th></tr></thead><tbody>${satirlar}</tbody></table>
      </div>
      <div class="modal-eylemler"><button type="button" class="ikincil" id="uygKurulKapat">Vazgeç</button></div>
    </div>`;
  document.body.appendChild(katman);
  document.getElementById('uygKurulKapat').addEventListener('click', () => katman.remove());
  katman.querySelectorAll('[data-toplanti-sec]').forEach(b => b.addEventListener('click', () => {
    location.href = '../kurul/toplanti.html?id=' + encodeURIComponent(b.dataset.toplantiSec) + '&uyg=' + encodeURIComponent(uygId);
  }));
}