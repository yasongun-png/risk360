// Risk Değerlendirmesi ekranının DOM işlemleri.

let _duzenlenenRiskId = null;
// Saha Dijital Haritası'ndan "Nokta Ekle → Risk" ile buraya yönlendirildiğinde
// (bkz. modules/harita/ui.js) taşınan konum — form kaydedilirken yeni kayda
// eklenir. Düzenlemede kullanılmaz (mevcut konum zaten korunur).
let _bekleyenHaritaKonum = null;
let _riskGorunum = 'kayitlar';
let _riskFotoOncesi = '';
let _riskFotoSonrasi = '';
// Taşı / Kopyala penceresi açıldığında işleme girecek risk id'leri.
let _riskTasinacakIdler = [];

// Sıra ve eşanlamlar, eski isg platformunun Risk Defteri modülüyle
// (modules/risk_registry/model.js -> EXPORT_COLUMNS) aynı — o uygulamadan
// alınan bir Excel dosyası hiç değiştirilmeden buraya içe aktarılabilir.
// RP1/Düzey/RP2/Düzey2/Azalma hesaplanan alanlardır, içe aktarılmaz (fazladan
// bir sütun olarak gelse bile sessizce yok sayılır).
// İçe aktarımda tüm satırlar açık (seçili) konuya yazılır; dosyadaki konu
// sütunu yok sayılır, Bölüm sütunu satırın bölümü olarak kalır.
const RISK_IMPORT_KOLONLARI = [
  { anahtar: 'bolum', baslik: 'Tesis/Konu', esanlamlar: ['Risk Değerlendirme Konusu', 'Tesis', 'Konu', 'Risk Değerlendirme Konusu Adı'] },
  { anahtar: 'altBolum', baslik: 'Lokasyon', esanlamlar: ['Bölüm'] },
  { anahtar: 'yer', baslik: 'Yer / Ekipman', esanlamlar: ['Ekipman'] },
  { anahtar: 'faaliyet', baslik: 'Faaliyet' },
  { anahtar: 'tehlike', baslik: 'Tehlike' },
  { anahtar: 'risk', baslik: 'Risk' },
  { anahtar: 'onlem', baslik: 'Mevcut Önlemler' },
  { anahtar: 'yasalSartlar', baslik: 'İlgili Yasal Şartlar', esanlamlar: ['Yasal Şartlar', 'Mevzuat'] },
  { anahtar: 'yasalSart', baslik: 'Yasal Şart Açıklama / Madde', esanlamlar: ['Yasal Şart', 'Yasal Dayanak', 'Yasal Şart / Mevzuat', 'Madde'] },
  { anahtar: 'O', baslik: 'Olasılık (O)', esanlamlar: ['O'] },
  { anahtar: 'F', baslik: 'Frekans (F)', esanlamlar: ['F'] },
  { anahtar: 'S', baslik: 'Şiddet (Ş)', esanlamlar: ['Ş', 'S'] },
  { anahtar: 'fotoOncesi', baslik: 'Öncesi Fotoğrafı', esanlamlar: ['Foto Önce', 'Önce', 'Öncesi'] },
  { anahtar: 'planlanan', baslik: 'Planlanan / Yapılan Faaliyet' },
  { anahtar: 'On', baslik: 'Olasılık (O₂)', esanlamlar: ['O(2)', 'O2'] },
  { anahtar: 'Fn', baslik: 'Frekans (F₂)', esanlamlar: ['F(2)', 'F2'] },
  { anahtar: 'Sn', baslik: 'Şiddet (Ş₂)', esanlamlar: ['Ş(2)', 'S(2)', 'Ş2', 'S2'] },
  { anahtar: 'fotoSonrasi', baslik: 'Sonrası Fotoğrafı', esanlamlar: ['Foto Sonra', 'Sonra', 'Sonrası'] },
  { anahtar: 'sorumlu', baslik: 'Sorumlu' },
  { anahtar: 'termin', baslik: 'Termin' },
  { anahtar: 'durum', baslik: 'Durum' },
  { anahtar: 'tespit', baslik: 'Tespit Eden' },
  { anahtar: 'gerceklesmeTarihi', baslik: 'Gerçekleştirilme Tarihi', esanlamlar: ['Gerçekleşme Tarihi', 'Uygulama Tarihi'] }
];

// Kullanıcı isteği (2026-12-02): "dışa aktar düzgün değil, puanlar falan yok" —
// dışa aktarım içe aktarımdaki tüm alanları (Faaliyet, Risk, Mevcut Önlemler,
// O/F/Ş, Planlanan, O₂/F₂/Ş₂, Tespit Eden) aynı başlıklarla içerir; dosya
// düzenlenip doğrudan geri içe aktarılabilir. RP/Düzey/Azalma bilgi amaçlıdır,
// içe aktarımda yok sayılır. Durum kayıttaki durumdur ("Gecikmiş" termin
// geçince ekranda otomatik gösterilir, dosyaya yazılıp kalıcılaşmasın).
const RISK_EXPORT_KOLONLARI = [
  { anahtar: 'riskNo', baslik: 'Risk No' },
  { anahtar: 'bolum', baslik: 'Tesis/Konu' },
  { anahtar: 'mudurlukGoruntu', baslik: 'Bölüm (Müdürlük)' },
  { anahtar: 'altBolum', baslik: 'Lokasyon' },
  { anahtar: 'yer', baslik: 'Yer / Ekipman' },
  { anahtar: 'faaliyet', baslik: 'Faaliyet' },
  { anahtar: 'tehlike', baslik: 'Tehlike' },
  { anahtar: 'risk', baslik: 'Risk' },
  { anahtar: 'onlem', baslik: 'Mevcut Önlemler' },
  { anahtar: 'yasalSartlarMetin', baslik: 'İlgili Yasal Şartlar' },
  { anahtar: 'yasalSart', baslik: 'Yasal Şart Açıklama / Madde' },
  { anahtar: 'O', baslik: 'Olasılık (O)' },
  { anahtar: 'F', baslik: 'Frekans (F)' },
  { anahtar: 'S', baslik: 'Şiddet (Ş)' },
  { anahtar: 'RP1', baslik: 'RP1' },
  { anahtar: 'duzey1', baslik: 'Düzey' },
  { anahtar: 'planlanan', baslik: 'Planlanan / Yapılan Faaliyet' },
  { anahtar: 'On', baslik: 'Olasılık (O₂)' },
  { anahtar: 'Fn', baslik: 'Frekans (F₂)' },
  { anahtar: 'Sn', baslik: 'Şiddet (Ş₂)' },
  { anahtar: 'RP2', baslik: 'RP2' },
  { anahtar: 'azalma', baslik: 'Azalma' },
  { anahtar: 'sorumlu', baslik: 'Sorumlu' },
  { anahtar: 'termin', baslik: 'Termin' },
  { anahtar: 'durum', baslik: 'Durum' },
  { anahtar: 'tespit', baslik: 'Tespit Eden' },
  { anahtar: 'gerceklesmeTarihi', baslik: 'Gerçekleştirilme Tarihi' }
];

function _riskFotoOnizlemeCiz(kutuId, url, temizleFn) {
  const kutu = document.getElementById(kutuId);
  kutu.innerHTML = url
    ? `<div style="display:flex; align-items:center; gap:10px;">
         <img data-foto-ref="${url}" style="width:72px; height:72px; object-fit:cover; border-radius:8px; border:1px solid var(--kenarlik);">
         <div>
           <div style="font-size:12px; color:#16a34a; font-weight:600;">✓ Fotoğraf eklendi</div>
           <button type="button" class="tablo-buton sil" style="margin-top:4px;">Fotoğrafı Kaldır</button>
         </div>
       </div>`
    : '<div style="font-size:12px; color:var(--metin-soluk);">Henüz fotoğraf eklenmedi.</div>';
  if (url) {
    kutu.querySelector('button').addEventListener('click', temizleFn);
    fotoReferanslariCoz(kutu);
  }
}

function _riskFotoAlaniniHazirla(inputId, onizlemeKutuId, mevcutDegerGetir, mevcutDegerAta) {
  document.getElementById(inputId).addEventListener('change', async e => {
    const dosya = e.target.files[0];
    e.target.value = '';
    if (!dosya) return;
    try {
      const sonuc = await fotoYukle(dosya, 'risk/' + (_duzenlenenRiskId || 'gecici'));
      mevcutDegerAta(sonuc.url);
      _riskFotoOnizlemeCiz(onizlemeKutuId, mevcutDegerGetir(), () => { mevcutDegerAta(''); _riskFotoOnizlemeCiz(onizlemeKutuId, '', null); });
    } catch (hata) {
      alert(hata.message || 'Fotoğraf yüklenemedi.');
    }
  });
}

// Uygunsuzluk modülündeki "İlgili Yasal Şartlar" çoklu seçimi ile aynı.
// Listede olmayan eski bir değer seçiliyse kaybolmasın diye başa eklenir.
// Bölüm önerileri seçili Tesis/Konu'ya göre (bkz. service.js riskBolumOnerileri).
// Formdaki Tesis/Konu listesi seçili Bölüm'e (müdürlük) göre; seçili tesis her zaman kalır.
function _riskFormKonulariDoldur(secili) {
  const mud = document.getElementById('formMudurluk').value;
  const konular = bolumleriGetir('devam').filter(b => !mud || (b.mudurluk || '').trim() === mud || !(b.mudurluk || '').trim()).map(b => b.ad);
  if (secili && !konular.includes(secili)) konular.push(secili);
  const sec = document.getElementById('bolum');
  sec.innerHTML = '<option value="">— Tesis/Konu seçiniz —</option>' + konular.map(k => `<option value="${_rkKacir(k)}">${_rkKacir(k)}${!(riskKonuMudurlugu(k)) && mud ? ' (bölümü yok)' : ''}</option>`).join('');
  sec.value = secili || '';
}

function _riskAltBolumListesiDoldur(yil) {
  const konu = document.getElementById('bolum').value;
  document.getElementById('altBolumListesi').innerHTML = riskBolumOnerileri(konu, yil).map(b => `<option value="${_rkKacir(b)}">`).join('');
}

function _riskYasalSartlariDoldur(secili) {
  const liste = Array.isArray(secili) ? secili : [];
  const tum = liste.filter(s => !RISK_YASAL_SART_LISTESI.includes(s)).concat(RISK_YASAL_SART_LISTESI);
  document.getElementById('yasalSartlar').innerHTML = tum.map(m => `<option value="${_rkKacir(m)}" ${liste.includes(m) ? 'selected' : ''}>${_rkKacir(m)}</option>`).join('');
}

function _rkKacir(v) {
  return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function _riskFotoHucresiUret(url, etiket) {
  return url
    ? `<img data-foto-ref="${url}" title="${etiket}" style="width:32px; height:32px; object-fit:cover; border-radius:6px;">`
    : '-';
}

function riskSayfasiniBaslat() {
  document.getElementById('yeniRiskBtn').addEventListener('click', () => modalAc());
  document.getElementById('modalKapatBtn').addEventListener('click', modalKapat);
  document.getElementById('modalIptalBtn').addEventListener('click', modalKapat);
  document.getElementById('riskForm').addEventListener('submit', formGonderildi);
  // Yazarken her harfte değil, yazma durunca (250 ms) aranır.
  let _riskAramaZamanlayici = null;
  document.getElementById('aramaKutusu').addEventListener('input', e => {
    clearTimeout(_riskAramaZamanlayici);
    _riskAramaZamanlayici = setTimeout(() => kayitlariCiz(e.target.value), 250);
  });
  document.getElementById('bolumFiltre').addEventListener('change', () => { _riskAltBolumFiltre = ''; _riskKonuMudurlukSecCiz(); kayitlariCiz(document.getElementById('aramaKutusu').value); });
  document.getElementById('mudurlukOtomatikBtn').addEventListener('click', async () => {
    const yil = riskAktifYil();
    if (!riskMudurlukleri(yil).length) { alert('Firma Yönetimi\'nde bölüm (müdürlük) tanımlı değil. Önce oradan müdürlükleri ekleyin.'); return; }
    const oneriler = riskMudurlukOnerileri(yil);
    if (!oneriler.length) { alert(yil + ' yılında bölüme bağlanmamış tesis/konu yok.'); return; }
    const bulunan = oneriler.filter(o => o.oneri);
    const bulunamayan = oneriler.filter(o => !o.oneri);
    if (!bulunan.length) { alert(yil + ' yılında ' + oneriler.length + ' tesis/konu bölüme bağlı değil ama hiçbiri için otomatik eşleşme bulunamadı. Tesisi seçip yanındaki "Bağlı bölüm" listesinden elle bağlayın.'); return; }
    const ozet = bulunan.map(o => '• ' + o.ad + ' → ' + o.oneri + ' (' + o.neden + ')').join('\n');
    const kalan = bulunamayan.length ? '\n\nEşleşme bulunamayan ' + bulunamayan.length + ' tesis/konu elle bağlanmalı: ' + bulunamayan.map(o => o.ad).join(', ') : '';
    if (!(await onayModali(yil + ' yılı için ' + bulunan.length + ' tesis/konu bölüme bağlanacak:\n' + ozet + kalan, 'Bağla'))) return;
    const n = riskMudurlukOnerileriniUygula(yil, bulunan);
    _bolumFiltreDoldur();
    kayitlariCiz(document.getElementById('aramaKutusu').value);
    alert(n + ' tesis/konu bölüme bağlandı.' + (bulunamayan.length ? ' ' + bulunamayan.length + ' tanesi için eşleşme bulunamadı; bunları tesisi seçip "Bağlı bölüm" listesinden bağlayın.' : ''));
  });
  document.getElementById('mudurlukFiltre').addEventListener('change', () => {
    document.getElementById('bolumFiltre').value = ''; _riskAltBolumFiltre = '';
    _bolumFiltreDoldur(); kayitlariCiz(document.getElementById('aramaKutusu').value);
  });
  document.getElementById('konuMudurlukSec').addEventListener('change', e => {
    const konu = document.getElementById('bolumFiltre').value;
    const s = bolumMudurlukAyarla(konu, e.target.value);
    if (!s.basarili) { alert(s.hata); return; }
    const mf = document.getElementById('mudurlukFiltre');
    if (mf.value) mf.value = e.target.value || '__bos__';
    _bolumFiltreDoldur();
    document.getElementById('bolumFiltre').value = konu;
    _riskKonuMudurlukSecCiz();
    kayitlariCiz(document.getElementById('aramaKutusu').value);
  });
  document.getElementById('altBolumKlasorleri').addEventListener('click', e => {
    const b = e.target.closest('[data-alt-bolum]');
    if (!b) return;
    _riskAltBolumFiltre = b.getAttribute('data-alt-bolum');
    document.getElementById('tumunuSecCheckbox').checked = false;
    kayitlariCiz(document.getElementById('aramaKutusu').value);
  });
  document.getElementById('bolumYeniBtn').addEventListener('click', async () => {
    const ad = await metinIstemModali('Yeni tesis/konu adı:', '', '');
    if (ad === null) return;
    const mf = document.getElementById('mudurlukFiltre').value;
    const sonuc = bolumEkle(ad, mf && mf !== '__bos__' ? mf : '');
    if (!sonuc.basarili) { alert(sonuc.hata); return; }
    _bolumFiltreDoldur();
    document.getElementById('bolumFiltre').value = sonuc.bolum.ad;
    _riskKonuMudurlukSecCiz();
    kayitlariCiz(document.getElementById('aramaKutusu').value);
  });
  document.getElementById('bolumAdlandirBtn').addEventListener('click', async () => {
    const secim = document.getElementById('bolumFiltre');
    const eskiAd = secim.value;
    if (!eskiAd) { alert('Önce adını değiştireceğiniz konuyu seçin.'); return; }
    const yeniAd = await metinIstemModali(`"${eskiAd}" konusunun yeni adı:`, eskiAd, '');
    if (yeniAd === null) return;
    const dugme = document.getElementById('bolumAdlandirBtn');
    dugme.disabled = true;
    try {
      let sonuc = await bolumYenidenAdlandir(eskiAd, yeniAd, false);
      if (sonuc.cakisma) {
        if (!(await onayModali(`"${sonuc.cakisma}" adında bir konu zaten var. "${eskiAd}" konusundaki riskler o konuyla birleştirilsin mi?`, 'Birleştir'))) return;
        sonuc = await bolumYenidenAdlandir(eskiAd, yeniAd, true);
      }
      if (!sonuc.basarili) { alert(sonuc.hata); return; }
      _bolumFiltreDoldur();
      if (sonuc.hedefAd) secim.value = sonuc.hedefAd;
      kayitlariCiz(document.getElementById('aramaKutusu').value);
      if (sonuc.guncellenen) alert(`Konu adı değiştirildi; ${sonuc.guncellenen} risk kaydı yeni konu adını aldı.`);
    } finally {
      dugme.disabled = false;
    }
  });
  document.getElementById('bolumSilBtn').addEventListener('click', () => {
    const secim = document.getElementById('bolumFiltre');
    if (!secim.value) { alert('Önce silinecek konuyu seçin.'); return; }
    if (riskleriGetir('', { bolum: secim.value }).length) {
      alert('Bu konuda risk kaydı var. Ancak hiç risk kaydı olmayan konular silinebilir; riskleri başka konuya taşıyın veya silin.');
      return;
    }
    const sonuc = bolumSil(secim.value);
    if (!sonuc.basarili) { alert(sonuc.hata); return; }
    _bolumFiltreDoldur();
    kayitlariCiz(document.getElementById('aramaKutusu').value);
  });
  document.getElementById('konuGrubuDevamBtn').addEventListener('click', () => _riskKonuGrubuDegistir('devam'));
  document.getElementById('konuGrubuTamamBtn').addEventListener('click', () => _riskKonuGrubuDegistir('tamamlanan'));
  document.getElementById('bolumTamamlaBtn').addEventListener('click', async () => {
    const ad = document.getElementById('bolumFiltre').value;
    if (!ad) { alert('Önce bir tesis/konu seçin.'); return; }
    const tamamla = _riskKonuGrubu === 'devam';
    const soru = tamamla
      ? `"${ad}" risk değerlendirmesi tamamlandı olarak işaretlensin mi? Konu "Tamamlanan Değerlendirmeler" altına taşınır; kayıtları ve raporları orada açılmaya devam eder.`
      : `"${ad}" risk değerlendirmesi yeniden "Devam Eden Değerlendirmeler" altına alınsın mı?`;
    if (!(await onayModali(soru, tamamla ? 'Tamamlandı' : 'Geri Al'))) return;
    const sonuc = bolumTamamlandiAyarla(ad, tamamla);
    if (!sonuc.basarili) { alert(sonuc.hata); return; }
    document.getElementById('bolumFiltre').value = '';
    _bolumFiltreDoldur();
    kayitlariCiz(document.getElementById('aramaKutusu').value);
  });
  // Kullanıcı isteği: "bölümler arasında risk taşınabilsin" -- listede
  // seçilen risk(ler)i tek seferde başka bir bölüme taşır.
  document.getElementById('tumunuSecCheckbox').addEventListener('change', e => {
    document.querySelectorAll('#tabloGovde [data-sec]').forEach(cb => { cb.checked = e.target.checked; });
  });
  // Kullanıcı isteği: "risk analizlerini birbirine taşıyabileyim, konunun
  // içindeki maddeleri diğer konuya dahil etme, veya kopyalama" -- işaretli
  // satır yoksa açık konunun TÜM maddeleri işleme girer.
  document.getElementById('topluTasiBtn').addEventListener('click', () => {
    const acikKonu = document.getElementById('bolumFiltre').value;
    let secililer = Array.from(document.querySelectorAll('#tabloGovde [data-sec]:checked')).map(cb => cb.getAttribute('data-id'));
    let aciklama = `İşaretli ${secililer.length} risk kaydı.`;
    if (!secililer.length) {
      if (!acikKonu) { alert('Taşımak/kopyalamak için riskleri işaretleyin ya da tüm maddelerini aktaracağınız konuyu açın.'); return; }
      secililer = riskleriGetir('', { bolum: acikKonu }).map(r => r.id);
      if (!secililer.length) { alert(`"${acikKonu}" konusunda risk kaydı yok.`); return; }
      aciklama = `"${acikKonu}" konusundaki tüm maddeler (${secililer.length} risk kaydı).`;
    }
    riskTasiPenceresiniAc(secililer, aciklama, riskAktifYil(), acikKonu);
  });
  document.getElementById('topluTasiYil').addEventListener('change', _riskTasiKonulariDoldur);
  // Kullanıcı isteği (2026-11-20): işaretli (yoksa listede görünen tüm)
  // risklerin Bölüm alanını tek seferde değiştir.
  document.getElementById('topluBolumBtn').addEventListener('click', async () => {
    let idler = Array.from(document.querySelectorAll('#tabloGovde [data-sec]:checked')).map(cb => cb.getAttribute('data-id'));
    let kapsam = 'İşaretli ' + idler.length + ' riskin';
    if (!idler.length) {
      idler = riskleriGetir(document.getElementById('aramaKutusu').value, riskListeFiltreleri()).map(r => r.id);
      kapsam = 'Listede görünen ' + idler.length + ' riskin (' + riskAktifYil() + ')';
    }
    if (!idler.length) { alert('Listede risk yok.'); return; }
    const ad = await metinIstemModali(kapsam + ' Lokasyon alanına yazılacak ad:', 'Ör. 20000 tonluk amonyak tankı', '');
    if (ad === null || !String(ad).trim()) return;
    if (!(await onayModali(kapsam + ' lokasyonu "' + String(ad).trim() + '" olarak değiştirilsin mi?', 'Değiştir'))) return;
    const sonuc = await riskAltBolumTopluGuncelle(idler, ad);
    if (!sonuc.basarili) { alert(sonuc.hata); return; }
    document.getElementById('tumunuSecCheckbox').checked = false;
    kayitlariCiz(document.getElementById('aramaKutusu').value, true);
    alert(sonuc.sayac + ' riskin lokasyonu "' + String(ad).trim() + '" olarak değiştirildi.');
  });
  // Kullanıcı isteği: "konu içinde seçtikleri silme de ekleyelim".
  document.getElementById('topluSilBtn').addEventListener('click', async () => {
    const secililer = Array.from(document.querySelectorAll('#tabloGovde [data-sec]:checked')).map(cb => cb.getAttribute('data-id'));
    if (!secililer.length) { alert('Silmek için listeden riskleri işaretleyin.'); return; }
    if (!(await onayModali(`İşaretli ${secililer.length} risk kaydı silinsin mi? Aynı yıldaki risk numaraları boşluk kalmayacak şekilde yeniden sıralanır.`, 'Sil'))) return;
    const sonuc = riskTopluSil(secililer);
    if (!sonuc.basarili) { alert(sonuc.hata); return; }
    alert(`${sonuc.silinen} risk kaydı silindi.${sonuc.degisen ? ' ' + sonuc.degisen + ' riskin numarası boşluk kalmasın diye yeniden sıralandı.' : ''}`);
    _bolumFiltreDoldur();
    kayitlariCiz(document.getElementById('aramaKutusu').value, true);
  });
  document.getElementById('topluTasiKapatBtn').addEventListener('click', () => {
    document.getElementById('topluTasiKatman').classList.remove('acik');
  });
  document.getElementById('topluTasiOnaylaBtn').addEventListener('click', async () => {
    const yeniBolum = document.getElementById('topluTasiBolum').value;
    const kopyala = document.getElementById('topluTasiIslem').value === 'kopyala';
    const dugme = document.getElementById('topluTasiOnaylaBtn');
    dugme.disabled = true;
    const hedefYil = Number(document.getElementById('topluTasiYil').value);
    const yilMetni = hedefYil !== _riskTasiKaynak.yil ? ` (${hedefYil} değerlendirmesi)` : '';
    let sonuc;
    try {
      sonuc = kopyala ? await riskTopluKopyala(_riskTasinacakIdler, yeniBolum, hedefYil) : await riskTopluTasi(_riskTasinacakIdler, yeniBolum, hedefYil);
    } finally {
      dugme.disabled = false;
    }
    if (!sonuc.basarili) { alert(sonuc.hata); return; }
    document.getElementById('topluTasiKatman').classList.remove('acik');
    document.getElementById('tumunuSecCheckbox').checked = false;
    alert(kopyala
      ? `${sonuc.kopyalanan} risk kaydı "${yeniBolum}"${yilMetni} konusuna kopyalandı (asılları yerinde duruyor).`
      : `${sonuc.tasinan} risk kaydı "${yeniBolum}"${yilMetni} konusuna taşındı.`);
    if (typeof _riskYilCubuguCiz === 'function') _riskYilCubuguCiz();
    _bolumFiltreDoldur();
    kayitlariCiz(document.getElementById('aramaKutusu').value);
    // Günlük İnceleme kartından açıldıysa günlük liste de güncellensin (bkz. inceleme.js).
    if (_riskGorunum === 'inceleme' && typeof riskIncelemeCiz === 'function') riskIncelemeCiz();
  });
  // Kullanıcı isteği: aynı Excel birkaç kez içe aktarılınca oluşan
  // tekrar eden kayıtları temizlemek.
  document.getElementById('mukerrerTemizleBtn').addEventListener('click', async () => {
    if (!kullaniciSilebilirMi(oturumdakiKullanici())) { alert('Kayıt silme yetkiniz yok.'); return; }
    const { silinecekler, bolumBazinda, kalacakSayisi } = riskMukerrerleriBul();
    if (!silinecekler.length) { alert('Tekrar eden risk kaydı bulunamadı.'); return; }
    const ozet = Object.entries(bolumBazinda).sort((a, b) => b[1] - a[1]).slice(0, 12)
      .map(([bolum, adet]) => `• ${bolum}: ${adet}`).join('\n');
    const dahaFazla = Object.keys(bolumBazinda).length > 12 ? `\n• ... ve ${Object.keys(bolumBazinda).length - 12} konu daha` : '';
    // confirm(): bölüm listesi satır satır okunabilsin diye (onayModali satır sonlarını göstermiyor).
    const onay = confirm(
      `İçeriği birebir aynı olan ${silinecekler.length} tekrar eden risk kaydı bulundu. Her birinin ilk kaydı kalacak, kopyaları silinecek (silinenler Çöp Kutusu'na gider).\n\n${ozet}${dahaFazla}\n\nSonuçta ${kalacakSayisi} risk kaydı kalacak. Devam edilsin mi?`
    );
    if (!onay) return;
    const dugme = document.getElementById('mukerrerTemizleBtn');
    dugme.disabled = true;
    try {
      const sonuc = await riskMukerrerleriTemizle();
      alert(sonuc.basarili ? `${sonuc.silinen} tekrar eden kayıt silindi.` : sonuc.hata);
    } finally {
      dugme.disabled = false;
    }
    _bolumFiltreDoldur();
    kayitlariCiz(document.getElementById('aramaKutusu').value);
  });
  document.getElementById('sekmeKayitlar').addEventListener('click', () => gorunumDegistir('kayitlar'));
  document.getElementById('sekmeOzet').addEventListener('click', () => gorunumDegistir('ozet'));
  document.getElementById('sekmeEkipler').addEventListener('click', () => gorunumDegistir('ekipler'));
  riskEkipleriSekmesiniBaslat();

  document.getElementById('yontem').addEventListener('change', yontemAlanlariniGuncelle);
  ['O', 'F', 'S'].forEach(id => document.getElementById(id).addEventListener('change', oncekiHesabiCiz));
  ['On', 'Fn', 'Sn'].forEach(id => document.getElementById(id).addEventListener('change', sonrakiHesabiCiz));
  _riskFotoAlaniniHazirla('fotoOncesiDosya', 'fotoOncesiOnizleme', () => _riskFotoOncesi, v => { _riskFotoOncesi = v; });
  _riskFotoAlaniniHazirla('fotoSonrasiDosya', 'fotoSonrasiOnizleme', () => _riskFotoSonrasi, v => { _riskFotoSonrasi = v; });

  document.getElementById('sablonIndirBtn').addEventListener('click', () => {
    excelSablonIndir(RISK_IMPORT_KOLONLARI, 'risk_sablonu.xlsx');
  });
  document.getElementById('disaAktarBtn').addEventListener('click', () => {
    const bolum = document.getElementById('bolumFiltre').value;
    const dosyaAdi = bolum ? `risk_kayitlari_${bolum}.xlsx` : 'risk_kayitlari.xlsx';
    const liste = riskleriGetir(document.getElementById('aramaKutusu').value, riskListeFiltreleri())
      .map(r => Object.assign({}, r, { mudurlukGoruntu: riskKonuMudurlugu(r.bolum, riskYili(r)), bolumGoruntu: riskBolumGoruntu(r), yasalSartlarMetin: (r.yasalSartlar || []).join(' | ') }));
    excelDisaAktar(liste, RISK_EXPORT_KOLONLARI, dosyaAdi);
  });
  document.getElementById('iceAktarBtn').addEventListener('click', () => {
    document.getElementById('iceAktarDosya').click();
  });
  document.getElementById('iceAktarDosya').addEventListener('change', e => {
    const dosya = e.target.files[0];
    // Kullanıcı isteği: "eski uygulamadaki risklerin hepsini bıraya da
    // aktarmak istiyorum" -- büyük toplu içe aktarımlarda satır satır
    // yazım yerine TEK bir toplu (ve doğrulanan) yazım kullanılır, bkz.
    // riskExcelTopluEkle.
    excelIceAktar(dosya, RISK_IMPORT_KOLONLARI, async (satirlar, hataMesaji) => {
      e.target.value = '';
      if (hataMesaji) { alert(hataMesaji); return; }
      // Kullanıcı isteği (2026-11-18): "risk değerlendirmesi konusunu tablodan
      // almalı içe aktarırken" -- satırdaki "Tesis/Konu" sütunu
      // doluysa konu odur; boşsa açık (seçili) konuya yazılır. Önceki isteğe
      // uygun olarak "Bölüm" sütunu konu yapılmaz, yalnız satırın bölümüdür.
      const seciliKonu = document.getElementById('bolumFiltre').value;
      const konusuzSatir = satirlar.filter(s => !String(s.bolum || '').trim()).length;
      if (konusuzSatir && !seciliKonu) {
        alert(`${konusuzSatir} satırda "Tesis/Konu" boş. Bu satırların ekleneceği konuyu yukarıdan seçin (yoksa "+ Yeni Tesis/Konu" ile oluşturun) ya da tabloda konu sütununu doldurun.`);
        return;
      }
      satirlar.forEach(satir => {
        satir.bolum = String(satir.bolum || '').trim() || seciliKonu;
        // İlgili Yasal Şartlar: ' | ', ';' ya da satır sonu ile ayrılmış liste.
        satir.yasalSartlar = String(satir.yasalSartlar || '').split(/\s*[|;\n]\s*/).map(s => s.trim()).filter(Boolean);
        // Termin tarih ya da "Sürekli", "Her defasında" gibi metin olabilir
        // (kullanıcı isteği 2026-11-18) — metin olduğu gibi Termin'de kalır.
        satir.termin = String(excelTarihiNormallestir(satir.termin) || '').trim();
        satir.gerceklesmeTarihi = String(excelTarihiNormallestir(satir.gerceklesmeTarihi) || '').trim();
        const hazir = RISK_TERMIN_IFADELERI.find(i => i.toLocaleLowerCase('tr-TR') === satir.termin.toLocaleLowerCase('tr-TR'));
        if (hazir) satir.termin = hazir;
      });
      const konuSayilari = {};
      satirlar.forEach(s => { konuSayilari[s.bolum] = (konuSayilari[s.bolum] || 0) + 1; });
      const sonuc = await riskExcelTopluEkle(satirlar);
      let mesaj = excelIceAktarOzetMesaji(sonuc);
      if (sonuc.basarili) mesaj += `\n${riskAktifYil()} yılı konuları: ` + Object.entries(konuSayilari).map(([k, n]) => `"${k}" (${n} satır)`).join(', ');
      if (sonuc.atlanan) mesaj += `\n${sonuc.atlanan} satır zaten kayıtlı olduğu için tekrar eklenmedi.`;
      alert(mesaj);
      _bolumFiltreDoldur();
      kayitlariCiz(document.getElementById('aramaKutusu').value);
    });
  });

  document.getElementById('jsonDisaAktarBtn').addEventListener('click', async () => {
    const dugme = document.getElementById('jsonDisaAktarBtn');
    const eskiMetin = dugme.textContent;
    dugme.disabled = true;
    dugme.textContent = 'Hazırlanıyor...';
    try {
      const bolum = document.getElementById('bolumFiltre').value;
      const veri = await riskKayitlariniJsonaAktar(document.getElementById('aramaKutusu').value, riskListeFiltreleri());
      const dosyaAdi = bolum ? `risk_kayitlari_${bolum}.json` : 'risk_kayitlari.json';
      _jsonDosyaOlarakIndir(veri, dosyaAdi);
    } catch (hata) {
      console.error(hata);
      alert('JSON dışa aktarılamadı: ' + (hata.message || hata));
    } finally {
      dugme.disabled = false;
      dugme.textContent = eskiMetin;
    }
  });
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
    const kayitlar = Array.isArray(veri) ? veri : veri.kayitlar;
    if (!Array.isArray(kayitlar)) {
      alert('Tanınmayan dosya biçimi: "kayitlar" listesi bulunamadı.');
      return;
    }
    if (!(await onayModali(`${kayitlar.length} risk kaydı içe aktarılacak. Devam edilsin mi?`, 'İçe Aktar'))) return;

    const dugme = document.getElementById('jsonIceAktarBtn');
    const eskiMetin = dugme.textContent;
    dugme.disabled = true;
    dugme.textContent = 'İçe aktarılıyor...';
    try {
      const sonuc = await riskKayitlariniJsondanIceAktar(kayitlar);
      let mesaj = `${sonuc.basarili} risk kaydı içe aktarıldı.`;
      if (sonuc.yinelenenSayisi > 0) mesaj += `\n${sonuc.yinelenenSayisi} kayıt zaten mevcut olduğu için atlandı.`;
      if (sonuc.basarisizSayisi > 0) mesaj += `\n${sonuc.basarisizSayisi} kayıt eklenemedi:\n` + sonuc.hatalar.slice(0, 10).join('\n');
      if (!sonuc.bulutBasarili) mesaj += '\nUYARI: Buluta yazılamadı.';
      alert(mesaj);
      _bolumFiltreDoldur();
      kayitlariCiz(document.getElementById('aramaKutusu').value);
    } catch (hata) {
      console.error(hata);
      alert('İçe aktarım sırasında beklenmeyen bir hata oluştu: ' + (hata.message || hata));
    } finally {
      dugme.disabled = false;
      dugme.textContent = eskiMetin;
    }
  });

  document.getElementById('wordRaporBtn').addEventListener('click', () => hazirlayanModalAc('word'));
  document.getElementById('excelRaporBtn').addEventListener('click', () => hazirlayanModalAc('excel'));
  // Kullanıcı isteği (2026-11-21): normal Excel aynen kalsın, fotoğraflısı ayrı düğme.
  document.getElementById('excelFotoRaporBtn').addEventListener('click', () => hazirlayanModalAc('excelFoto'));
  document.getElementById('hazirlayanModalKapatBtn').addEventListener('click', hazirlayanModalKapat);
  document.getElementById('riskEkibiUyeEkleBtn').addEventListener('click', () => {
    document.getElementById('riskEkibiGovde').insertAdjacentHTML('beforeend', _riskEkibiSatiriHtml({}));
    const yeni = document.querySelector('#riskEkibiGovde tr:last-child [data-ekip-sil]');
    yeni.addEventListener('click', () => yeni.closest('tr').remove());
  });
  document.getElementById('hazirlayanOnaylaBtn').addEventListener('click', async () => {
    // hazirlayanAdi artık ekip listesidir (dizi): [{ gorev, adSoyad, belgeNo }].
    // Penceredeki değişiklikler yalnızca bu rapor içindir; ekipler sekmede kalıcı düzenlenir.
    const hazirlayanAdi = _riskEkibiFormdanOku();
    _riskRaporKunyesi = _riskKunyeFormdanOku();
    const dugme = document.getElementById('hazirlayanOnaylaBtn');
    const eskiMetin = dugme.textContent;
    dugme.disabled = true;
    dugme.textContent = 'Hazırlanıyor...';
    try {
      if (_hazirlayanFormat === 'word') await riskRaporuWordOlustur(hazirlayanAdi);
      else if (_hazirlayanFormat === 'excel') await riskRaporuExcelOlustur(hazirlayanAdi);
      else if (_hazirlayanFormat === 'excelFoto') await riskRaporuExcelOlustur(hazirlayanAdi, true);
      else await riskRaporuPdfOlustur(hazirlayanAdi);
      hazirlayanModalKapat();
    } catch (hata) {
      console.error(hata);
      alert(({ word: 'Word', excel: 'Excel', excelFoto: 'Fotoğraflı Excel' }[_hazirlayanFormat] || 'PDF') + ' üretilemedi: ' + (hata.message || hata));
    } finally {
      dugme.disabled = false;
      dugme.textContent = eskiMetin;
    }
  });
  document.getElementById('pptxBtn').addEventListener('click', async () => {
    try { await riskPptxOlustur(); } catch (hata) { console.error(hata); alert('PPTX üretilemedi: ' + (hata.message || hata)); }
  });
  document.getElementById('checklistExcelBtn').addEventListener('click', () => {
    try { riskChecklistExcelOlustur(); } catch (hata) { console.error(hata); alert('Checklist üretilemedi: ' + (hata.message || hata)); }
  });
  document.getElementById('checklistPdfBtn').addEventListener('click', async () => {
    try { await riskChecklistPdfOlustur(); } catch (hata) { console.error(hata); alert('Checklist üretilemedi: ' + (hata.message || hata)); }
  });
  document.getElementById('formAyarlariBtn').addEventListener('click', () => formAyarlariModalAc('risk', 'Risk Değerlendirmesi'));

  document.getElementById('hazirSablonlarBtn').addEventListener('click', sablonModalAc);
  document.getElementById('sablonModalKapatBtn').addEventListener('click', sablonModalKapat);
  document.getElementById('sablonSektorFiltre').addEventListener('change', sablonlariCiz);
  document.getElementById('sablonKonuFiltre').addEventListener('change', sablonlariCiz);
  document.getElementById('sablonYonetmelikFiltre').addEventListener('change', sablonlariCiz);
  document.getElementById('sablonBolumYeniBtn').addEventListener('click', async () => {
    const ad = await metinIstemModali('Yeni tesis/konu adı:', '', '');
    if (ad === null) return;
    const sonuc = bolumEkle(ad);
    if (!sonuc.basarili) { alert(sonuc.hata); return; }
    _sablonBolumSecDoldur();
    document.getElementById('sablonBolumSec').value = sonuc.bolum.ad;
  });
  document.getElementById('sablonlariEkleBtn').addEventListener('click', () => {
    const secilenIdler = Array.from(document.querySelectorAll('#sablonListesi input[type=checkbox][data-sablon-id]:checked'))
      .map(el => el.getAttribute('data-sablon-id'));
    if (!secilenIdler.length) { alert('En az bir şablon seçiniz.'); return; }
    const sonuc = riskSablonlardanEkle(secilenIdler, document.getElementById('sablonBolumSec').value, document.getElementById('sablonYerSec').value);
    if (!sonuc.basarili) { alert(sonuc.hata); return; }
    let mesaj = `${sonuc.eklenen} risk kaydı eklendi.`;
    if (sonuc.basarisiz) mesaj += `\n${sonuc.basarisiz} kayıt eklenemedi.`;
    alert(mesaj);
    sablonModalKapat();
    _bolumFiltreDoldur();
    kayitlariCiz(document.getElementById('aramaKutusu').value);
  });

  document.getElementById('riskYilCubugu').addEventListener('click', e => {
    const b = e.target.closest('[data-risk-yil]');
    if (b) _riskYilSec(Number(b.getAttribute('data-risk-yil')));
  });
  document.getElementById('riskNoSiralaBtn').addEventListener('click', async () => {
    const yil = riskAktifYil();
    const degisim = riskYilNumaralariOnizle(yil);
    if (!degisim.length) { alert(`${yil} yılının numaraları zaten 1'den sıralı.`); return; }
    const ornek = degisim.slice(0, 6).map(d => d.eski + ' → ' + d.yeni).join(', ');
    if (!(await onayModali(yil + ' yılındaki ' + degisim.length + ' riskin numarası değişecek (her konu öneki 0001\'den başlar, mevcut sıra korunur). Örnek: ' + ornek + (degisim.length > 6 ? ' …' : '') + '. Diğer yıllar etkilenmez. Devam edilsin mi?', 'Sırala'))) return;
    const s = await riskYilNumaralariniSirala(yil);
    if (!s.basarili) { alert(s.hata); return; }
    kayitlariCiz(document.getElementById('aramaKutusu').value, true);
    if (typeof riskIncelemeCiz === 'function' && _riskGorunum === 'inceleme') riskIncelemeCiz();
    alert(s.degisen + ' risk yeniden numaralandırıldı.');
  });
  document.getElementById('riskYeniYilBtn').addEventListener('click', async () => {
    const yillar = riskYillariListesi();
    const oneri = String(Math.max(Math.floor(yillar[yillar.length - 1]) + 1, new Date().getFullYear()));
    const girilen = await metinIstemModali('Açılacak değerlendirme yılı (aynı yıl içinde yeni dönem için ör. 2027.1, 2027.2):', 'ör. 2027 ya da 2027.1', oneri);
    if (girilen === null) return;
    const sonuc = riskYilEkle(girilen);
    if (!sonuc.basarili) { alert(sonuc.hata); return; }
    _riskYilSec(sonuc.yil);
  });

  _riskSiralamaHazirla();
  _riskYilCubuguCiz();
  _bolumFiltreDoldur();
  if (typeof riskIncelemeBaslat === 'function') riskIncelemeBaslat();
  if (typeof riskTerminleriBaslat === 'function') riskTerminleriBaslat();
  gorunumDegistir('kayitlar');
}

// ---- Termin: tarih ya da ifade (bkz. model.js RISK_TERMIN_IFADELERI) ----
function _riskTerminGorunumGuncelle() {
  const sec = document.getElementById('terminTur');
  // "1 ay sonra" vb. seçilince tarih hesaplanır ve tür "Tarih"e döner.
  if (sec.value.charAt(0) === '+') { document.getElementById('terminTarih').value = riskTerminSuredenTarih(sec.value); sec.value = 'tarih'; }
  const tur = sec.value;
  document.getElementById('terminTarih').style.display = tur === 'tarih' ? '' : 'none';
  document.getElementById('terminMetin').style.display = tur === 'diger' ? '' : 'none';
}

function _riskTerminAyarla(deger) {
  const tur = document.getElementById('terminTur');
  if (!tur.dataset.kuruldu) {
    tur.dataset.kuruldu = '1';
    tur.addEventListener('change', _riskTerminGorunumGuncelle);
  }
  tur.innerHTML = riskTerminSecenekleriHtml(deger);
  document.getElementById('terminTarih').value = riskTerminTarihMi(deger) ? deger : '';
  document.getElementById('terminMetin').value = riskTerminTuru(deger) === 'diger' ? String(deger || '') : '';
  document.getElementById('termin').value = deger || '';
  _riskTerminGorunumGuncelle();
}

function _riskTerminOku() {
  const deger = riskTerminBirlestir(document.getElementById('terminTur').value, document.getElementById('terminTarih').value, document.getElementById('terminMetin').value);
  document.getElementById('termin').value = deger;
  return deger;
}

// ---- Taşı / Kopyala penceresi (liste ve Günlük İnceleme kartı ortak) ----
// Kullanıcı isteği (2026-12-09): "burada başka bir yıla da taşıma olsun".
// Hedef yıl seçilir; konu listesi o yılın konularıdır. Başka yıl seçilince
// kaynak konu da listede kalır (o yılda yoksa aynı adla açılır).
let _riskTasiKaynak = { yil: null, konu: '' };

function riskTasiPenceresiniAc(idler, aciklama, kaynakYil, kaynakKonu) {
  _riskTasinacakIdler = idler;
  _riskTasiKaynak = { yil: kaynakYil, konu: kaynakKonu || '' };
  document.getElementById('topluTasiSayisi').textContent = aciklama;
  document.getElementById('topluTasiYil').innerHTML = riskYillariListesi().slice().reverse()
    .map(y => `<option value="${y}" ${y === kaynakYil ? 'selected' : ''}>${y}${y === kaynakYil ? ' (aynı yıl)' : ''}</option>`).join('');
  _riskTasiKonulariDoldur();
  document.getElementById('topluTasiIslem').value = 'tasi';
  document.getElementById('topluTasiKatman').classList.add('acik');
}

function _riskTasiKonulariDoldur() {
  const yil = Number(document.getElementById('topluTasiYil').value);
  const ayniYil = yil === _riskTasiKaynak.yil;
  const adlar = new Set(_yilBolumleri(yil).map(b => b.ad));
  _yilRiskleri(yil).forEach(r => { if (r.bolum) adlar.add(r.bolum); });
  let liste = Array.from(adlar).sort((a, b) => a.localeCompare(b, 'tr'));
  if (ayniYil) liste = liste.filter(ad => ad !== _riskTasiKaynak.konu);
  const k = _riskTasiKaynak.konu;
  const ekKaynak = !ayniYil && k && !adlar.has(k);
  document.getElementById('topluTasiBolum').innerHTML =
    (ekKaynak ? `<option value="${_riskKacir(k)}">${_riskKacir(k)} (bu yılda yeni açılır)</option>` : '') +
    liste.map(ad => `<option value="${_riskKacir(ad)}" ${!ayniYil && ad === k ? 'selected' : ''}>${_riskKacir(ad)}</option>`).join('');
  document.getElementById('topluTasiYilNot').style.display = ayniYil ? 'none' : '';
}

// ---- Değerlendirme yılı seçimi (bkz. service.js riskAktifYil) ----
function _riskYilCubuguCiz() {
  const aktif = riskAktifYil();
  const sayilar = {};
  riskTumunuGetir().forEach(r => { const y = riskYili(r); sayilar[y] = (sayilar[y] || 0) + 1; });
  document.getElementById('riskYilCubugu').innerHTML = riskYillariListesi().map(y =>
    `<button type="button" data-risk-yil="${y}" class="${y === aktif ? '' : 'sekme-seciliDegil'}" title="${y} yılı: ${sayilar[y] || 0} risk">${y} <span style="font-weight:400; opacity:.75;">(${sayilar[y] || 0})</span></button>`
  ).join('');
}

function _riskYilSec(yil) {
  riskAktifYilAyarla(yil);
  document.getElementById('bolumFiltre').value = '';
  _riskYilCubuguCiz();
  _bolumFiltreDoldur();
  gorunumDegistir(_riskGorunum || 'kayitlar');
}

// ---- PDF Raporu: hazırlayan seçimi ----

// Kullanıcı isteği: "PDF raporu var, bunu ayrıca Word olarak da istiyorum" —
// PDF Raporu ve Word Raporu butonları AYNI hazırlayan seçim modalını
// paylaşır; hangi formatın istendiği bu değişkende tutulur (bkz. onaylaBtn
// handler'ındaki dallanma).
let _hazirlayanFormat = 'pdf';

// Risk Değerlendirmesi Yönetmeliği md. 6'daki ekip bileşimi -- ekip hiç
// girilmemişse bu satırlarla başlar.
const RISK_EKIBI_GOREVLERI = [
  'İşveren / İşveren Vekili', 'İş Güvenliği Uzmanı', 'İşyeri Hekimi', 'Çalışan Temsilcisi',
  'Destek Elemanı', 'Bilgi Sahibi Çalışan'
];

function _riskEkibiSatiriHtml(uye) {
  return `<tr>
    <td><input type="text" data-ekip="gorev" list="riskEkibiGorevListesi" value="${_riskKacir(uye.gorev || '')}" style="margin:0;"></td>
    <td><input type="text" data-ekip="adSoyad" list="riskEkibiPersonelListesi" value="${_riskKacir(uye.adSoyad || '')}" placeholder="Ad Soyad" style="margin:0;"></td>
    <td><input type="text" data-ekip="unvan" value="${_riskKacir(uye.unvan || '')}" placeholder="ör. Kimya Müh." style="margin:0;"></td>
    <td><input type="text" data-ekip="belgeNo" value="${_riskKacir(uye.belgeNo || '')}" placeholder="İGU / hekim belge no" style="margin:0;"></td>
    <td><button type="button" class="tablo-buton sil" data-ekip-sil title="Satırı kaldır">✕</button></td>
  </tr>`;
}

function _riskEkibiCiz(uyeler) {
  const govde = document.getElementById('riskEkibiGovde');
  govde.innerHTML = uyeler.map(_riskEkibiSatiriHtml).join('');
  govde.querySelectorAll('[data-ekip-sil]').forEach(b => b.addEventListener('click', () => b.closest('tr').remove()));
}

function _riskEkibiFormdanOku() {
  return Array.from(document.querySelectorAll('#riskEkibiGovde tr')).map(tr => ({
    gorev: tr.querySelector('[data-ekip="gorev"]').value.trim(),
    adSoyad: tr.querySelector('[data-ekip="adSoyad"]').value.trim(),
    unvan: tr.querySelector('[data-ekip="unvan"]').value.trim(),
    belgeNo: tr.querySelector('[data-ekip="belgeNo"]').value.trim()
  })).filter(u => u.gorev || u.adSoyad);
}

function hazirlayanModalAc(format) {
  _hazirlayanFormat = format || 'pdf';
  document.getElementById('hazirlayanBaslik').textContent = `${{ word: 'Word', excel: 'Excel', excelFoto: 'Excel (Fotoğraflı)' }[_hazirlayanFormat] || 'PDF'} Raporu — Risk Değerlendirme Ekibi`;
  document.getElementById('hazirlayanOnaylaBtn').textContent = `${{ word: 'Word', excel: 'Excel', excelFoto: 'Fotoğraflı Excel' }[_hazirlayanFormat] || 'PDF'} Oluştur`;
  const personeller = personelleriGetir('', false);
  document.getElementById('riskEkibiPersonelListesi').innerHTML = personeller.map(p => `<option value="${_riskKacir(p.adSoyad)}">`).join('');
  let dl = document.getElementById('riskEkibiGorevListesi');
  if (!dl) {
    dl = document.createElement('datalist');
    dl.id = 'riskEkibiGorevListesi';
    document.body.appendChild(dl);
  }
  dl.innerHTML = riskTumEkipGorevleri().map(g => `<option value="${_riskKacir(g)}">`).join('');

  // Ekip seçimi: seçili bölüme atanmış ekip öne çıkar (bkz. riskRaporIcinEkipIndex).
  const ekipler = riskEkipleriGetir();
  const secim = document.getElementById('raporEkipSec');
  secim.innerHTML = ekipler.map((e, i) => `<option value="${i}">${_riskKacir(e.ad || 'Adsız ekip')}${(e.bolumler || []).length ? ' — ' + _riskKacir(e.bolumler.join(', ')) : ''}</option>`).join('') +
    '<option value="-1">Boş imza tablosu (standart görevler)</option>';
  const varsayilan = riskRaporIcinEkipIndex(document.getElementById('bolumFiltre').value);
  secim.value = String(varsayilan);
  const ekibiDoldur = () => {
    const ekip = ekipler[Number(secim.value)];
    _riskEkibiCiz(ekip && ekip.uyeler && ekip.uyeler.length ? ekip.uyeler : RISK_EKIBI_GOREVLERI.map(gorev => ({ gorev })));
  };
  secim.onchange = ekibiDoldur;
  ekibiDoldur();
  _riskKunyeFormunuDoldur();
  document.getElementById('hazirlayanModalKatman').classList.add('acik');
}

// ---- Rapor künyesi (Risk Değerlendirmesi Yönetmeliği md. 11(1)(a)(c), md. 12) ----
// Unvan/adres/işveren firma bazında saklanır; tarih ve geçerlilik her raporda
// yeniden önerilir (konu tamamlandıysa tamamlanma tarihi, değilse bugün).
let _riskRaporKunyesi = null;
const _RISK_GECERLILIK_YILI = { 'Çok Tehlikeli': 2, 'Tehlikeli': 4, 'Az Tehlikeli': 6 };

function _riskKunyeAnahtari() { return tenantAnahtar('risk_rapor_kunye'); }

function _riskGecerlilikHesapla(tarih, sinif) {
  const yil = _RISK_GECERLILIK_YILI[sinif];
  if (!yil || !/^\d{4}-\d{2}-\d{2}$/.test(tarih || '')) return '';
  return `${Number(tarih.slice(0, 4)) + yil}${tarih.slice(4)}`;
}

function _riskKunyeFormunuDoldur() {
  const firma = (typeof aktifFirmaGetir === 'function' ? aktifFirmaGetir() : null) || {};
  const kayitli = oku(_riskKunyeAnahtari(), {}) || {};
  document.getElementById('raporKunyeUnvan').value = kayitli.unvan || firma.ad || '';
  document.getElementById('raporKunyeAdres').value = kayitli.adres || '';
  document.getElementById('raporKunyeIsveren').value = kayitli.isveren || '';
  const konu = document.getElementById('bolumFiltre').value;
  const konuKaydi = konu ? bolumleriGetir().find(b => b.ad === konu) : null;
  const tarih = (konuKaydi && konuKaydi.tamamlandi && konuKaydi.tamamlanmaTarihi) || _bugun();
  const sinif = firma.tehlikeSinifi || '';
  const tarihKutusu = document.getElementById('raporKunyeTarih');
  const gecerlilikKutusu = document.getElementById('raporKunyeGecerlilik');
  tarihKutusu.value = tarih;
  gecerlilikKutusu.value = _riskGecerlilikHesapla(tarih, sinif);
  document.getElementById('raporKunyeSinif').textContent = sinif ? `(${sinif}: ${_RISK_GECERLILIK_YILI[sinif]} yıl)` : '(firma tehlike sınıfı girilmemiş)';
  tarihKutusu.onchange = () => { gecerlilikKutusu.value = _riskGecerlilikHesapla(tarihKutusu.value, sinif) || gecerlilikKutusu.value; };
}

function _riskKunyeFormdanOku() {
  const k = {
    unvan: document.getElementById('raporKunyeUnvan').value.trim(),
    adres: document.getElementById('raporKunyeAdres').value.trim(),
    isveren: document.getElementById('raporKunyeIsveren').value.trim(),
    tarih: document.getElementById('raporKunyeTarih').value,
    gecerlilik: document.getElementById('raporKunyeGecerlilik').value
  };
  const eski = oku(_riskKunyeAnahtari(), {}) || {};
  if (eski.unvan !== k.unvan || eski.adres !== k.adres || eski.isveren !== k.isveren) {
    yaz(_riskKunyeAnahtari(), { unvan: k.unvan, adres: k.adres, isveren: k.isveren });
  }
  return k;
}

function hazirlayanModalKapat() {
  document.getElementById('hazirlayanModalKatman').classList.remove('acik');
}

// ---- Hazır şablonlar modalı ----

function _sablonBolumSecDoldur() {
  const secim = document.getElementById('sablonBolumSec');
  const seciliDeger = secim.value;
  const bolumler = bolumleriGetir('devam');
  const filtreKonusu = document.getElementById('bolumFiltre').value;
  if (filtreKonusu && !bolumler.some(b => b.ad === filtreKonusu)) bolumler.push({ ad: filtreKonusu });
  secim.innerHTML = bolumler.map(b => `<option value="${b.ad}" ${b.ad === seciliDeger ? 'selected' : ''}>${b.ad}</option>`).join('');
  if (!secim.value && bolumler.length) secim.value = bolumler[0].ad;
}

function sablonModalAc() {
  const aktifFirma = aktifFirmaGetir();

  _sablonBolumSecDoldur();
  const bolumFiltreDegeri = document.getElementById('bolumFiltre').value;
  if (bolumFiltreDegeri) document.getElementById('sablonBolumSec').value = bolumFiltreDegeri;
  document.getElementById('sablonYerSec').value = 'Genel';

  document.getElementById('sablonSektorFiltre').innerHTML = '<option value="">Tüm Sektörler</option>' +
    SEKTORLER.map(s => `<option value="${s}">${s}</option>`).join('');
  document.getElementById('sablonSektorFiltre').value = aktifFirma ? aktifFirma.sektor : '';

  document.getElementById('sablonKonuFiltre').innerHTML = '<option value="">Tüm Konular</option>' +
    RISK_SABLON_KONULARI.map(k => `<option value="${k}">${k}</option>`).join('');

  document.getElementById('sablonYonetmelikFiltre').innerHTML = '<option value="">Tüm Yönetmelikler</option>' +
    RISK_SABLON_YONETMELIKLERI.map(y => `<option value="${y}">${y}</option>`).join('');

  sablonlariCiz();
  document.getElementById('sablonModalKatman').classList.add('acik');
}

function sablonModalKapat() {
  document.getElementById('sablonModalKatman').classList.remove('acik');
}

function sablonlariCiz() {
  const kutu = document.getElementById('sablonListesi');
  const sektor = document.getElementById('sablonSektorFiltre').value;
  const konu = document.getElementById('sablonKonuFiltre').value;
  const yonetmelik = document.getElementById('sablonYonetmelikFiltre').value;
  const sablonlar = riskSablonlariGetir(sektor, konu, yonetmelik);

  if (!sablonlar.length) {
    kutu.innerHTML = '<div class="bos-durum gorunur" style="padding:16px;">Seçilen filtrelere uygun şablon bulunamadı. Sektör/Konu/Yönetmelik filtrelerini "Tümü" yaparak deneyin.</div>';
    return;
  }

  kutu.innerHTML = sablonlar.map(s => `
    <label style="display:flex; align-items:flex-start; gap:10px; padding:10px 12px; border-bottom:1px solid var(--kenarlik); font-weight:400; cursor:pointer;">
      <input type="checkbox" data-sablon-id="${s.id}" style="width:auto; margin-top:3px;">
      <span style="flex:1;">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:2px;">
          <strong style="font-size:13px;">${s.tehlike}</strong>
          ${s.konu ? `<span style="font-size:11px; color:#7c3aed; background:#ede9fe; border-radius:6px; padding:1px 6px;">${s.konu}</span>` : ''}
          <span style="font-size:11px; color:var(--metin-soluk); background:var(--kenarlik); border-radius:6px; padding:1px 6px;">${s.sektor}</span>
          ${s.kaynak === 'kullanici' ? '<span style="font-size:11px; color:#2563eb; background:#dbeafe; border-radius:6px; padding:1px 6px;">Kendi Şablonum</span>' : ''}
        </div>
        <div style="font-size:12px; color:var(--metin-soluk);">${s.risk}</div>
        <div style="font-size:12px; color:var(--metin-soluk);"><em>Önlem önerisi:</em> ${s.onlem}</div>
        ${s.yonetmelik ? `<div style="font-size:11px; color:var(--metin-soluk); margin-top:2px;"><em>Dayanak:</em> ${s.yonetmelik}</div>` : ''}
      </span>
      ${s.kaynak === 'kullanici' ? `<button type="button" class="tablo-buton sil" data-sablon-sil="${s.id}" title="Şablonu sil">Sil</button>` : ''}
    </label>
  `).join('');

  kutu.querySelectorAll('[data-sablon-sil]').forEach(btn => {
    btn.addEventListener('click', async e => {
      e.preventDefault();
      const id = btn.getAttribute('data-sablon-sil');
      if (!(await onayModali('Bu şablonu silmek istediğinize emin misiniz?', 'Sil'))) return;
      const sonuc = riskSablonSil(id);
      if (!sonuc.basarili) { alert(sonuc.hata); return; }
      sablonlariCiz();
    });
  });
}

function gorunumDegistir(gorunum) {
  _riskGorunum = gorunum;
  document.getElementById('sekmeKayitlar').classList.toggle('sekme-seciliDegil', gorunum !== 'kayitlar');
  document.getElementById('sekmeOzet').classList.toggle('sekme-seciliDegil', gorunum !== 'ozet');
  document.getElementById('sekmeEkipler').classList.toggle('sekme-seciliDegil', gorunum !== 'ekipler');
  const incSekme = document.getElementById('sekmeInceleme');
  if (incSekme) incSekme.classList.toggle('sekme-seciliDegil', gorunum !== 'inceleme');
  document.getElementById('kayitlarBolumu').style.display = gorunum === 'kayitlar' ? '' : 'none';
  document.getElementById('ozetBolumu').style.display = gorunum === 'ozet' ? '' : 'none';
  document.getElementById('ekiplerBolumu').style.display = gorunum === 'ekipler' ? '' : 'none';
  const incBolum = document.getElementById('incelemeBolumu');
  if (incBolum) incBolum.style.display = gorunum === 'inceleme' ? '' : 'none';
  const trmSekme = document.getElementById('sekmeTerminler');
  if (trmSekme) trmSekme.classList.toggle('sekme-seciliDegil', gorunum !== 'terminler');
  const trmBolum = document.getElementById('terminlerBolumu');
  if (trmBolum) trmBolum.style.display = gorunum === 'terminler' ? '' : 'none';

  if (gorunum === 'kayitlar') kayitlariCiz(document.getElementById('aramaKutusu').value);
  else if (gorunum === 'ekipler') ekipleriCiz();
  else if (gorunum === 'inceleme') { if (typeof riskIncelemeCiz === 'function') riskIncelemeCiz(); }
  else if (gorunum === 'terminler') { if (typeof riskTerminleriCiz === 'function') riskTerminleriCiz(); }
  else ozetiCiz();
  if (typeof _riskIncelemeSekmeEtiketi === 'function') _riskIncelemeSekmeEtiketi();
  if (typeof riskTerminSekmeEtiketi === 'function') riskTerminSekmeEtiketi();
}

function duzeySinifAdi(etiket) {
  return slugOlustur(etiket || '');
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

// Kalıcı bölüm listesiyle risk kayıtlarında geçen bölüm adlarını birleştirip
// filtre seçeneklerini günceller; o an seçili bölüm hâlâ mevcutsa seçimi korur.
// Yalnızca açık gruptaki (devam eden / tamamlanan) konular listelenir.
// Bölüm (müdürlük) seçimi: Firma Yönetimi'ndeki müdürlükler + tesis sayıları.
function _riskMudurlukFiltreDoldur(konular) {
  const sec = document.getElementById('mudurlukFiltre');
  if (!sec) return;
  const secili = sec.value;
  const say = m => konular.filter(b => m === '__bos__' ? !(b.mudurluk || '').trim() : (b.mudurluk || '').trim() === m).length;
  const adlar = riskMudurlukleri();
  const bos = say('__bos__');
  sec.innerHTML = '<option value="">Tüm Bölümler</option>'
    + adlar.map(m => `<option value="${_riskKacir(m)}">${_riskKacir(m)} (${say(m)})</option>`).join('')
    + (bos ? `<option value="__bos__">Bölüme bağlanmamış tesisler (${bos})</option>` : '');
  sec.value = Array.from(sec.options).some(o => o.value === secili) ? secili : '';
}

// Seçili Tesis/Konu'nun bağlı olduğu bölüm (müdürlük) — değiştirilebilir.
function _riskKonuMudurlukSecCiz() {
  const kutu = document.getElementById('konuMudurlukKutu');
  if (!kutu) return;
  const konu = document.getElementById('bolumFiltre').value;
  if (!konu) { kutu.style.display = 'none'; return; }
  const mevcut = riskKonuMudurlugu(konu);
  const adlar = riskMudurlukleri();
  document.getElementById('konuMudurlukSec').innerHTML = '<option value="">— Bölüm seçin —</option>'
    + adlar.map(m => `<option value="${_riskKacir(m)}" ${m === mevcut ? 'selected' : ''}>${_riskKacir(m)}</option>`).join('');
  kutu.style.display = 'inline-flex';
}

function _bolumFiltreDoldur() {
  const secim = document.getElementById('bolumFiltre');
  const seciliDeger = secim.value;
  const mud = document.getElementById('mudurlukFiltre') ? document.getElementById('mudurlukFiltre').value : '';
  const tumKonular = bolumleriGetir(_riskKonuGrubu);
  _riskMudurlukFiltreDoldur(tumKonular);
  const bolumler = mud ? tumKonular.filter(b => mud === '__bos__' ? !(b.mudurluk || '').trim() : (b.mudurluk || '').trim() === mud) : tumKonular;
  const tamam = _riskKonuGrubu === 'tamamlanan';

  secim.innerHTML = '<option value="">Tüm Tesisler/Konular</option>' +
    bolumler.map(b => `<option value="${_riskKacir(b.ad)}" ${b.ad === seciliDeger ? 'selected' : ''}>${_riskKacir(b.ad)}${tamam && b.tamamlanmaTarihi ? ' (✓ ' + gunAyYil(b.tamamlanmaTarihi) + ')' : ''}</option>`).join('');

  _riskKonuMudurlukSecCiz();
  document.getElementById('konuGrubuDevamSayi').textContent = `(${bolumleriGetir('devam').length})`;
  document.getElementById('konuGrubuTamamSayi').textContent = `(${bolumleriGetir('tamamlanan').length})`;
  // Risk eklenip silindikçe yıl sekmelerindeki sayılar da güncellensin.
  if (document.getElementById('riskYilCubugu')) _riskYilCubuguCiz();
}

// Kullanıcı isteği (2026-10-23): analizi bitmiş konular "Tamamlanan
// Değerlendirmeler", süren konular "Devam Eden Değerlendirmeler" altında.
let _riskKonuGrubu = 'devam';

function _riskKonuGrubuDegistir(grup) {
  _riskKonuGrubu = grup;
  const tamam = grup === 'tamamlanan';
  document.getElementById('konuGrubuDevamBtn').classList.toggle('sekme-seciliDegil', tamam);
  document.getElementById('konuGrubuTamamBtn').classList.toggle('sekme-seciliDegil', !tamam);
  document.getElementById('bolumYeniBtn').style.display = tamam ? 'none' : '';
  document.getElementById('bolumTamamlaBtn').textContent = tamam ? '↩ Devam Edenlere Geri Al' : '✓ Tamamlandı Olarak İşaretle';
  document.getElementById('konuGrubuAciklama').textContent = tamam
    ? 'Risk analizi tamamlanmış konular. Kayıtlar ve raporlar burada da açılabilir; konuyu yeniden çalışmaya açmak için "Devam Edenlere Geri Al" kullanın.'
    : 'Risk analizi süren konular. Analizi biten konuyu seçip "Tamamlandı Olarak İşaretle" ile Tamamlanan Değerlendirmeler\'e taşıyın. Riskin yeri, kayıt formundaki "Lokasyon" alanına yazılır.';
  document.getElementById('bolumFiltre').value = '';
  _bolumFiltreDoldur();
  kayitlariCiz(document.getElementById('aramaKutusu').value);
}

// Liste, dışa aktarım ve raporlar için ortak filtre: seçili konu ya da
// (Tüm Konular'da) açık gruptaki tüm konular. Konusu boş eski kayıtlar
// devam edenlerde görünür.
let _riskAltBolumFiltre = '';

// Seçili Tesis/Konu'nun bölümleri klasör düğmeleri olarak (sayılarıyla).
function _riskAltBolumKlasorleriCiz(konu) {
  const kutu = document.getElementById('altBolumKlasorleri');
  if (!kutu) return;
  if (!konu) { _riskAltBolumFiltre = ''; kutu.style.display = 'none'; kutu.innerHTML = ''; return; }
  const sayilar = new Map();
  let bos = 0;
  riskleriGetir('', { bolum: konu }).forEach(r => {
    const b = String(r.altBolum || '').trim();
    if (b) sayilar.set(b, (sayilar.get(b) || 0) + 1); else bos++;
  });
  const adlar = Array.from(sayilar.keys()).sort((a, b) => a.localeCompare(b, 'tr'));
  if (_riskAltBolumFiltre && _riskAltBolumFiltre !== '__bos__' && !sayilar.has(_riskAltBolumFiltre)) _riskAltBolumFiltre = '';
  if (_riskAltBolumFiltre === '__bos__' && !bos) _riskAltBolumFiltre = '';
  const toplam = adlar.reduce((t, a) => t + sayilar.get(a), 0) + bos;
  const dugme = (deger, etiket, sayi, ikon) => `<button type="button" class="${_riskAltBolumFiltre === deger ? 'birincil' : 'ikincil'}" data-alt-bolum="${_riskKacir(deger)}" style="width:auto; padding:6px 12px; font-size:12.5px;">${ikon} ${_riskKacir(etiket)} <span style="opacity:.75;">(${sayi})</span></button>`;
  kutu.innerHTML = `<div style="font-size:12px; font-weight:600; color:var(--metin-soluk); margin-bottom:6px;">📂 ${_riskKacir(konu)} → Lokasyonlar</div>`
    + `<div style="display:flex; gap:6px; flex-wrap:wrap;">`
    + dugme('', 'Tümü', toplam, '🗂')
    + adlar.map(a => dugme(a, a, sayilar.get(a), '📁')).join('')
    + (bos ? dugme('__bos__', 'Lokasyonu belirtilmemiş', bos, '📄') : '')
    + '</div>';
  kutu.style.display = '';
}

function riskListeFiltreleri() {
  const bolum = document.getElementById('bolumFiltre').value;
  if (bolum) return _riskAltBolumFiltre ? { bolum, altBolum: _riskAltBolumFiltre } : { bolum };
  const mud = document.getElementById('mudurlukFiltre') ? document.getElementById('mudurlukFiltre').value : '';
  const bolumler = bolumleriGetir(_riskKonuGrubu)
    .filter(b => !mud || (mud === '__bos__' ? !(b.mudurluk || '').trim() : (b.mudurluk || '').trim() === mud)).map(b => b.ad);
  if (_riskKonuGrubu === 'devam' && (!mud || mud === '__bos__')) bolumler.push('');
  return { bolumler };
}

function _riskKacir(v) {
  return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

// Seçili sıralama bu tarayıcıda hatırlanır (kişisel kolaylık; erişilemezse varsayılan).
const _RISK_SIRALAMA_YEREL = 'isg_risk_siralama';

function riskSiralamaDegeri() {
  const secim = document.getElementById('riskSiralama');
  return (secim && secim.value) || 'yeni';
}

function _riskSiralamaHazirla() {
  const secim = document.getElementById('riskSiralama');
  secim.innerHTML = RISK_SIRALAMALARI.map(s => `<option value="${s.deger}">${s.etiket}</option>`).join('');
  let kayitli = null;
  try { kayitli = localStorage.getItem(_RISK_SIRALAMA_YEREL); } catch (e) { /* yok sayılır */ }
  if (RISK_SIRALAMALARI.some(s => s.deger === kayitli)) secim.value = kayitli;
  const uygula = () => {
    try { localStorage.setItem(_RISK_SIRALAMA_YEREL, secim.value); } catch (e) { /* yok sayılır */ }
    kayitlariCiz(document.getElementById('aramaKutusu').value);
  };
  secim.addEventListener('change', uygula);
  document.getElementById('riskNoBaslik').addEventListener('click', () => {
    secim.value = secim.value === 'noArtan' ? 'noAzalan' : 'noArtan';
    uygula();
  });
}

// Kullanıcı raporu (2026-10-22): "Sayfa Yanıt Vermiyor" -- Tüm Bölümler'de
// 2600 uzun metinli risk tek seferde çizilince sayfa ~7 sn donuyordu (ve
// aramada her harfte tekrarlıyordu). Liste artık 100'er satır gösterilir
// ("Daha fazla göster"), HTML tek seferde basılır, butonlar tek bir dinleyiciyle
// (olay delegasyonu) yakalanır, arama yazarken kısa bir bekleme vardır.
const _RISK_SAYFA_BOYUTU = 100;
let _riskGosterilenSayi = _RISK_SAYFA_BOYUTU;
let _riskTabloDinleyiciKuruldu = false;

function _riskSatirHtml(r) {
  return `<tr>
      <td><input type="checkbox" data-sec data-id="${r.id}"></td>
      <td>${_riskKacir(r.riskNo)}${(typeof riskOnayliMi === 'function' ? riskOnayliMi(r) : (r.inceleme && r.inceleme.onayli)) ? `<div style="font-size:10.5px; color:#15803d; font-weight:600; margin-top:2px;" title="Günlük incelemede ${_riskKacir(gunAyYil(r.inceleme.tarih))} tarihinde${r.inceleme.kullanici ? ' ' + _riskKacir(r.inceleme.kullanici) + ' tarafından' : ''} onaylandı">✓ Onaylı</div>` : ''}${r.kaynak ? `<div style="font-size:10.5px; color:var(--metin-soluk); margin-top:2px;" title="Bu risk ${_riskKacir(r.kaynak.modulAdi)} modülünden aktarıldı">↩ ${_riskKacir(r.kaynak.modulAdi)}${r.kaynak.etiket ? ' ' + _riskKacir(r.kaynak.etiket) : ''}</div>` : ''}</td>
      <td>${_riskKacir(r.yontem)}</td>
      <td>${_riskKacir(riskBolumGoruntu(r))}</td>
      <td>${_riskKacir(r.yer)}</td>
      <td>${_riskKacir(r.faaliyet) || '-'}</td>
      <td>${_riskKacir(r.tehlike)}</td>
      <td>${_riskKacir(r.risk)}</td>
      <td>${_riskKacir(r.onlem) || '-'}</td>
      <td>${r.RP1}</td>
      <td><span class="duzey-rozet duzey-${duzeySinifAdi(r.duzey1)}">${_riskKacir(r.duzey1)}</span></td>
      <td>${_riskFotoHucresiUret(r.fotoOncesi, 'Öncesi')}</td>
      <td>${_riskKacir(r.planlanan) || '-'}</td>
      <td>${r.RP2 !== null ? r.RP2 : '-'}</td>
      <td>${_riskKacir(r.azalma) || '-'}</td>
      <td>${_riskFotoHucresiUret(r.fotoSonrasi, 'Sonrası')}</td>
      <td>${_riskKacir(r.sorumlu) || '-'}</td>
      <td>${_riskKacir(gunAyYil(r.termin)) || '-'}</td>
      <td>${_riskKacir(r.durumGoruntu)}</td>
      <td>
        <button class="tablo-buton" data-duzenle="${r.id}">Düzenle</button>
        <button class="tablo-buton" data-sablon-yap="${r.id}" title="Bu kaydı hazır şablon olarak kaydet">⭐ Şablon Yap</button>
        ${typeof planaEkleButonHtml === 'function' ? planaEkleButonHtml({
          anahtar: 'risk:' + r.id,
          baslik: [r.riskNo, r.planlanan || r.tehlike].filter(Boolean).join(' — '),
          aciklama: [r.yer ? 'Yer: ' + r.yer : '', r.tehlike ? 'Tehlike: ' + r.tehlike : '', r.risk ? 'Risk: ' + r.risk : '', r.sorumlu ? 'Sorumlu: ' + r.sorumlu : ''].filter(Boolean).join('\n'),
          bitis: riskTerminTarihMi(r.termin) ? r.termin : '',
          kaynak: 'Risk Değerlendirmesi' + (r.riskNo ? ' · ' + r.riskNo : '')
        }) : ''}
        <button class="tablo-buton sil" data-sil="${r.id}">Sil</button>
      </td>
    </tr>`;
}

function _riskTabloDinleyicisiniKur() {
  if (_riskTabloDinleyiciKuruldu) return;
  _riskTabloDinleyiciKuruldu = true;
  document.getElementById('tabloGovde').addEventListener('click', async e => {
    const duzenle = e.target.closest('[data-duzenle]');
    if (duzenle) {
      const r = riskIdIleGetirRepo(duzenle.getAttribute('data-duzenle'));
      if (r) modalAc(r);
      return;
    }
    const sablon = e.target.closest('[data-sablon-yap]');
    if (sablon) {
      if (!(await onayModali('Bu risk kaydı (tehlike/risk/önlem metinleri) hazır şablon olarak kaydedilsin mi? Bu şablonu daha sonra bu veya başka bir firmada yeniden kullanabilirsiniz.', 'Kaydet'))) return;
      const sonuc = riskSablonKaydetKayittan(sablon.getAttribute('data-sablon-yap'));
      if (!sonuc.basarili) { alert(sonuc.hata); return; }
      alert('Şablon kaydedildi. "Hazır Şablonlar" listesinde "Kendi Şablonum" olarak görünecek.');
      return;
    }
    const sil = e.target.closest('[data-sil]');
    if (sil) {
      if (await onayModali('Bu risk kaydını silmek istediğinize emin misiniz? Aynı yıldaki risk numaraları boşluk kalmayacak şekilde yeniden sıralanır.', 'Sil')) {
        riskSil(sil.getAttribute('data-sil'));
        _bolumFiltreDoldur();
        kayitlariCiz(document.getElementById('aramaKutusu').value, true);
      }
    }
  });
}

// devamMi=true: aynı filtrede kalınıyor (ör. silme, "daha fazla göster");
// gösterilen satır sayısı korunur. Aksi halde ilk 100 satıra döner.
function kayitlariCiz(aramaMetni, devamMi) {
  _riskTabloDinleyicisiniKur();
  if (!devamMi) _riskGosterilenSayi = _RISK_SAYFA_BOYUTU;
  const govde = document.getElementById('tabloGovde');
  const bosDurum = document.getElementById('bosDurum');
  const dahaFazla = document.getElementById('riskDahaFazla');
  const bolum = document.getElementById('bolumFiltre').value;
  _riskAltBolumKlasorleriCiz(bolum);
  const siralama = riskSiralamaDegeri();
  const riskler = riskSiralamaUygula(riskleriGetir(aramaMetni, riskListeFiltreleri()), siralama);
  document.getElementById('riskNoOk').textContent = siralama === 'noArtan' ? '▲' : (siralama === 'noAzalan' ? '▼' : '');
  document.getElementById('tumunuSecCheckbox').checked = false;

  if (riskler.length === 0) {
    govde.innerHTML = '';
    dahaFazla.style.display = 'none';
    bosDurum.classList.add('gorunur');
    bosDurum.textContent = aramaMetni || bolum
      ? 'Filtrenizle eşleşen risk kaydı bulunamadı.'
      : _riskKonuGrubu === 'tamamlanan'
        ? 'Henüz tamamlanan risk değerlendirmesi yok. Devam eden bir konuyu seçip "Tamamlandı Olarak İşaretle" ile buraya taşıyabilirsiniz.'
        : 'Henüz risk kaydı eklenmedi. "+ Yeni Risk" ile başlayın.';
    return;
  }
  bosDurum.classList.remove('gorunur');

  const gosterilecek = riskler.slice(0, _riskGosterilenSayi);
  govde.innerHTML = gosterilecek.map(_riskSatirHtml).join('');
  fotoReferanslariCoz(govde);

  const kalan = riskler.length - gosterilecek.length;
  dahaFazla.style.display = '';
  dahaFazla.innerHTML = `<span>${riskler.length} riskten ${gosterilecek.length} tanesi gösteriliyor.</span>` +
    (kalan > 0 ? ` <button type="button" class="ikincil" data-daha style="width:auto;">+${Math.min(_RISK_SAYFA_BOYUTU, kalan)} daha göster</button>
       <button type="button" class="ikincil" data-tumu style="width:auto;" title="Çok sayıda risk varsa sayfa birkaç saniye yavaşlayabilir">Tümünü göster (${riskler.length})</button>` : '');
  const daha = dahaFazla.querySelector('[data-daha]');
  if (daha) daha.onclick = () => { _riskGosterilenSayi += _RISK_SAYFA_BOYUTU; kayitlariCiz(document.getElementById('aramaKutusu').value, true); };
  const tumu = dahaFazla.querySelector('[data-tumu]');
  if (tumu) tumu.onclick = () => { _riskGosterilenSayi = Infinity; kayitlariCiz(document.getElementById('aramaKutusu').value, true); };
}

function ozetiCiz() {
  const ozet = riskOzetiHesapla();
  const kutu = document.getElementById('ozetKutusu');

  const kartHtml = (etiket, deger) => `<div class="istatistik-kutu"><span>${etiket}</span><b>${deger}</b></div>`;
  const dagilimHtml = (baslik, obje) => `
    <div class="kart" style="margin-bottom:14px;">
      <div class="card-title" style="margin-bottom:8px;"><h3 style="margin:0; font-size:14px;">${baslik}</h3></div>
      ${Object.entries(obje).length
        ? Object.entries(obje).map(([k, v]) => `
            <div style="display:flex; justify-content:space-between; font-size:13px; padding:6px 0; border-bottom:1px solid var(--kenarlik);">
              <span>${k}</span><strong>${v}</strong>
            </div>
          `).join('')
        : '<div class="bos-durum gorunur">Veri yok.</div>'
      }
    </div>
  `;

  kutu.innerHTML = `
    <div class="ozet-grid">
      ${kartHtml('Toplam Risk', ozet.toplam)}
      ${kartHtml('Açık', ozet.acik)}
      ${kartHtml('Operasyonel', ozet.operasyonel)}
      ${kartHtml('Kapalı', ozet.kapali)}
      ${kartHtml('Gecikmiş', ozet.gecikmis)}
      ${kartHtml('Önemli / Yüksek ve Üzeri', ozet.onemliVeUstu)}
      ${kartHtml('Tolerans Gösterilemez / Kritik', ozet.toleransGosterilemez)}
    </div>

    <div class="modul-grid" style="grid-template-columns: repeat(auto-fill, minmax(260px,1fr));">
      <div>${dagilimHtml('Tesis/Konuya Göre', ozet.bolumeGore)}</div>
      <div>${dagilimHtml('Risk Düzeyine Göre', ozet.duzeyeGore)}</div>
      <div>${dagilimHtml('Sorumluya Göre', ozet.sorumluyaGore)}</div>
    </div>

    <div class="card-title" style="margin:20px 0 8px;"><h3 style="margin:0; font-size:14px;">En Yüksek 10 Risk</h3></div>
    <div class="tablo-scroll">
      <table class="veri-tablosu">
        <thead><tr><th>Risk No</th><th>Yöntem</th><th>Lokasyon</th><th>Tehlike</th><th>Risk</th><th>RP1</th><th>Düzey</th></tr></thead>
        <tbody>
          ${ozet.enYuksekRiskler.map(r => `
            <tr>
              <td>${r.riskNo}</td><td>${r.yontem}</td><td>${_riskKacir(riskBolumGoruntu(r))}</td><td>${r.tehlike}</td><td>${r.risk}</td>
              <td>${r.RP1}</td><td><span class="duzey-rozet duzey-${duzeySinifAdi(r.duzey1)}">${r.duzey1}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function _secimDoldur(elId, secenekler) {
  const el = document.getElementById(elId);
  const mevcutDeger = el.value;
  el.innerHTML = '<option value="">— Seçiniz —</option>' + secenekler.map(s => `<option value="${s.deger}">${s.etiket}</option>`).join('');
  if (secenekler.some(s => String(s.deger) === mevcutDeger)) el.value = mevcutDeger;
}

function _aktifYontem() {
  return document.getElementById('yontem').value === '5x5' ? '5x5' : 'Fine-Kinney';
}

// Yöntem (Fine-Kinney/5x5 Matris) değiştiğinde O/F/Ş seçeneklerini o yöntemin
// ölçeğiyle yeniden doldurur; 5x5 Matris'te frekans boyutu olmadığından F/Fn
// alanları tamamen gizlenir.
function yontemAlanlariniGuncelle() {
  const hira = _aktifYontem() === '5x5';
  _secimDoldur('O', hira ? MATRIS_OLASILIK_SECENEKLERI : OLASILIK_SECENEKLERI);
  _secimDoldur('S', hira ? MATRIS_SIDDET_SECENEKLERI : SIDDET_SECENEKLERI);
  _secimDoldur('On', hira ? MATRIS_OLASILIK_SECENEKLERI : OLASILIK_SECENEKLERI);
  _secimDoldur('Sn', hira ? MATRIS_SIDDET_SECENEKLERI : SIDDET_SECENEKLERI);
  if (!hira) { _secimDoldur('F', FREKANS_SECENEKLERI); _secimDoldur('Fn', FREKANS_SECENEKLERI); }
  document.getElementById('fAlaniKutusu').style.display = hira ? 'none' : '';
  document.getElementById('fnAlaniKutusu').style.display = hira ? 'none' : '';
  oncekiHesabiCiz();
  sonrakiHesabiCiz();
}

function oncekiHesabiCiz() {
  const yontem = _aktifYontem();
  const hira = yontem === '5x5';
  const o = document.getElementById('O').value;
  const f = hira ? '1' : document.getElementById('F').value;
  const s = document.getElementById('S').value;
  const kutu = document.getElementById('oncekiHesapKutusu');

  if (!o || !s || (!hira && !f)) { kutu.innerHTML = hira ? 'Risk puanını görmek için Olasılık ve Şiddet seçiniz.' : 'Risk puanını görmek için Olasılık, Frekans ve Şiddet seçiniz.'; return; }

  const puan = riskPuaniHesapla(o, f, s, yontem);
  const duzey = riskDuzeyiGetir(puan, yontem);
  kutu.innerHTML = `Risk Puanı (RP1): <strong>${puan}</strong> &nbsp; <span class="duzey-rozet duzey-${duzeySinifAdi(duzey.etiket)}">${duzey.etiket}</span> &nbsp; <span style="color:var(--metin-soluk);">${duzey.aksiyon}</span>`;
}

function sonrakiHesabiCiz() {
  const yontem = _aktifYontem();
  const hira = yontem === '5x5';
  const o = document.getElementById('On').value;
  const f = hira ? '1' : document.getElementById('Fn').value;
  const s = document.getElementById('Sn').value;
  const kutu = document.getElementById('sonrakiHesapKutusu');

  if (!o || !s || (!hira && !f)) { kutu.innerHTML = hira ? 'Önlem sonrası puanı görmek için Olasılık(2) ve Şiddet(2) seçiniz.' : 'Önlem sonrası puanı görmek için Olasılık, Frekans ve Şiddet(2) seçiniz.'; return; }

  const oncekiF = hira ? '1' : document.getElementById('F').value;
  const rp1 = riskPuaniHesapla(document.getElementById('O').value, oncekiF, document.getElementById('S').value, yontem);
  const puan = riskPuaniHesapla(o, f, s, yontem);
  const duzey = riskDuzeyiGetir(puan, yontem);
  const azalma = rp1 ? azalmaYuzdesiHesapla(rp1, puan) : '';
  kutu.innerHTML = `Risk Puanı (RP2): <strong>${puan}</strong> &nbsp; <span class="duzey-rozet duzey-${duzeySinifAdi(duzey.etiket)}">${duzey.etiket}</span> ${azalma ? '&nbsp; Azalma: <strong>' + azalma + '</strong>' : ''}`;
}

function modalAc(risk) {
  _duzenlenenRiskId = risk ? risk.id : null;
  document.getElementById('modalBaslik').textContent = risk ? 'Risk Kaydını Düzenle' : 'Yeni Risk Kaydı';

  document.getElementById('yontem').innerHTML = RISK_YONTEMLERI.map(y => `<option ${risk && risk.yontem === y ? 'selected' : ''}>${y}</option>`).join('');
  if (!risk) document.getElementById('yontem').value = 'Fine-Kinney';
  yontemAlanlariniGuncelle();
  document.getElementById('durum').innerHTML = RISK_DURUMLARI.map(d => `<option ${risk && risk.durum === d ? 'selected' : ''}>${d}</option>`).join('');

  // Konu seçimi kalıcı konu listesinden; yeni kayıtta üstte seçili konu gelir.
  const konuSecim = document.getElementById('bolum');
  const konu = risk ? risk.bolum : document.getElementById('bolumFiltre').value;
  // Bölüm (müdürlük): tesisin bağlı olduğu, yoksa listede seçili olan.
  const mudSecim = document.getElementById('formMudurluk');
  const mf = document.getElementById('mudurlukFiltre').value;
  const mudVarsayilan = (konu && riskKonuMudurlugu(konu)) || (mf && mf !== '__bos__' ? mf : '');
  mudSecim.innerHTML = '<option value="">— Tüm bölümler —</option>' + riskMudurlukleri().map(m => `<option value="${_riskKacir(m)}">${_riskKacir(m)}</option>`).join('');
  mudSecim.value = mudVarsayilan;
  _riskFormKonulariDoldur(konu);
  mudSecim.onchange = () => { _riskFormKonulariDoldur(konuSecim.value); _riskAltBolumListesiDoldur(risk ? riskYili(risk) : null); };
  document.getElementById('altBolum').value = risk ? (risk.altBolum || '') : (_riskAltBolumFiltre && _riskAltBolumFiltre !== '__bos__' ? _riskAltBolumFiltre : '');
  _riskAltBolumListesiDoldur(risk ? riskYili(risk) : null);
  konuSecim.onchange = () => {
    const m = riskKonuMudurlugu(konuSecim.value);
    if (m) { mudSecim.value = m; _riskFormKonulariDoldur(konuSecim.value); }
    _riskAltBolumListesiDoldur(risk ? riskYili(risk) : null);
  };
  document.getElementById('yer').value = risk ? risk.yer : '';
  document.getElementById('faaliyet').value = risk ? risk.faaliyet : '';
  document.getElementById('tehlike').value = risk ? risk.tehlike : '';
  document.getElementById('risk').value = risk ? risk.risk : '';
  document.getElementById('onlem').value = risk ? risk.onlem : '';
  document.getElementById('yasalSart').value = risk ? (risk.yasalSart || '') : '';
  _riskYasalSartlariDoldur(risk ? risk.yasalSartlar : []);
  document.getElementById('O').value = risk ? risk.O : '';
  document.getElementById('F').value = risk ? risk.F : '';
  document.getElementById('S').value = risk ? risk.S : '';

  _riskFotoOncesi = risk ? (risk.fotoOncesi || '') : '';
  _riskFotoOnizlemeCiz('fotoOncesiOnizleme', _riskFotoOncesi, () => { _riskFotoOncesi = ''; _riskFotoOnizlemeCiz('fotoOncesiOnizleme', '', null); });

  document.getElementById('planlanan').value = risk ? risk.planlanan : '';
  document.getElementById('On').value = risk ? risk.On : '';
  document.getElementById('Fn').value = risk ? risk.Fn : '';
  document.getElementById('Sn').value = risk ? risk.Sn : '';

  _riskFotoSonrasi = risk ? (risk.fotoSonrasi || '') : '';
  _riskFotoOnizlemeCiz('fotoSonrasiOnizleme', _riskFotoSonrasi, () => { _riskFotoSonrasi = ''; _riskFotoOnizlemeCiz('fotoSonrasiOnizleme', '', null); });

  document.getElementById('sorumlu').value = risk ? risk.sorumlu : '';
  // Kullanıcı isteği: sorumlu Uygunsuzluk'taki gibi bölüm butonlarından seçilebilsin.
  if (typeof bolumButonlariCiz === 'function') bolumButonlariCiz('sorumluBolumButonlari', 'sorumlu', 'tekli');
  _riskTerminAyarla(risk ? risk.termin : '');
  document.getElementById('tespit').value = (risk && risk.tespit) || '';
  document.getElementById('gerceklesmeTarihi').value = (risk && risk.gerceklesmeTarihi) || '';
  if (!risk) document.getElementById('durum').value = 'Açık';

  oncekiHesabiCiz();
  sonrakiHesabiCiz();
  _riskKonumAlaniCiz(risk);
  temizleFormHatalari();
  document.getElementById('modalKatman').classList.add('acik');
}

// Saha Dijital Haritası köprüsü — bkz. modules/uygunsuzluk/ui.js'teki
// _konumAlaniCiz ile aynı desen.
function _riskKonumAlaniCiz(risk) {
  const kutu = document.getElementById('konumAlani');
  if (!kutu) return;
  if (_bekleyenHaritaKonum && !risk) {
    kutu.innerHTML = '<div style="font-size:12px; color:var(--metin-soluk);">📍 Haritadan seçilen konum bu kayda kaydedilince eklenecek.</div>';
    return;
  }
  if (!risk) {
    kutu.innerHTML = '<div style="font-size:12px; color:var(--metin-soluk);">Konum eklemek için önce kaydı oluşturup tekrar açın.</div>';
    return;
  }
  const donusUrl = encodeURIComponent(location.pathname + '?ac=' + risk.id);
  if (risk.haritaTesisId) {
    kutu.innerHTML = `
      <div style="display:flex; align-items:center; gap:10px; font-size:13px;">
        <span>📍 Haritada işaretli</span>
        <button type="button" class="tablo-buton" id="konumGorBtn">Haritada Gör</button>
      </div>`;
    document.getElementById('konumGorBtn').addEventListener('click', () => {
      window.location.href = `../harita/index.html?odaklanKaynak=risk&odaklanId=${risk.id}`;
    });
  } else {
    kutu.innerHTML = `<button type="button" class="tablo-buton" id="konumEkleBtn">📍 Haritada Konum Ekle</button>`;
    document.getElementById('konumEkleBtn').addEventListener('click', () => {
      window.location.href = `../harita/index.html?konumKaynak=risk&konumId=${risk.id}&donus=${donusUrl}`;
    });
  }
}

function modalKapat() {
  document.getElementById('modalKatman').classList.remove('acik');
  _duzenlenenRiskId = null;
}

function temizleFormHatalari() {
  document.querySelectorAll('#riskForm .alan-hatasi').forEach(el => el.textContent = '');
}

function formGonderildi(e) {
  e.preventDefault();
  temizleFormHatalari();

  const veriler = {
    yontem: document.getElementById('yontem').value,
    bolum: document.getElementById('bolum').value,
    altBolum: document.getElementById('altBolum').value,
    yer: document.getElementById('yer').value,
    faaliyet: document.getElementById('faaliyet').value,
    tehlike: document.getElementById('tehlike').value,
    risk: document.getElementById('risk').value,
    onlem: document.getElementById('onlem').value,
    yasalSart: document.getElementById('yasalSart').value,
    yasalSartlar: Array.from(document.getElementById('yasalSartlar').selectedOptions).map(o => o.value),
    O: document.getElementById('O').value,
    F: document.getElementById('F').value,
    S: document.getElementById('S').value,
    fotoOncesi: _riskFotoOncesi,
    planlanan: document.getElementById('planlanan').value,
    On: document.getElementById('On').value,
    Fn: document.getElementById('Fn').value,
    Sn: document.getElementById('Sn').value,
    fotoSonrasi: _riskFotoSonrasi,
    sorumlu: document.getElementById('sorumlu').value,
    termin: _riskTerminOku(),
    durum: document.getElementById('durum').value,
    tespit: document.getElementById('tespit').value,
    gerceklesmeTarihi: document.getElementById('gerceklesmeTarihi').value
  };

  if (!_duzenlenenRiskId && _bekleyenHaritaKonum) {
    veriler.haritaTesisId = _bekleyenHaritaKonum.tesisId;
    veriler.haritaX = _bekleyenHaritaKonum.x;
    veriler.haritaY = _bekleyenHaritaKonum.y;
  }

  const sonuc = _duzenlenenRiskId
    ? riskGuncelle(_duzenlenenRiskId, veriler)
    : riskEkle(veriler);
  // Tesisin henüz bölümü yoksa formda seçilen bölüme (müdürlük) bağlanır.
  const formMud = document.getElementById('formMudurluk').value;
  if (sonuc.basarili && formMud && veriler.bolum && !riskKonuMudurlugu(veriler.bolum)) bolumMudurlukAyarla(veriler.bolum, formMud);

  if (!sonuc.basarili) {
    Object.keys(sonuc.hatalar).forEach(alan => {
      const hataEl = document.getElementById(alan + 'Hata');
      if (hataEl) hataEl.textContent = sonuc.hatalar[alan];
    });
    return;
  }

  _bekleyenHaritaKonum = null;
  modalKapat();
  _bolumFiltreDoldur();
  // Günlük İnceleme'den "Tam formda aç" ile düzenlendiyse kartlar güncellensin.
  // Termin değişmiş olabilir: İş Planım hatırlatmaları güncellensin (core/plana-ekle.js).
  if (typeof riskTerminleriniPlanaEsitle === 'function') riskTerminleriniPlanaEsitle();
  if (_riskGorunum === 'inceleme' && typeof riskIncelemeCiz === 'function') { riskIncelemeCiz(); return; }
  if (_riskGorunum === 'terminler' && typeof riskTerminleriCiz === 'function') { riskTerminleriCiz(); return; }
  // Düzenleme sonrası liste aynı yerde kalsın (gösterilen satır sayısı korunur).
  kayitlariCiz(document.getElementById('aramaKutusu').value, true);
}
