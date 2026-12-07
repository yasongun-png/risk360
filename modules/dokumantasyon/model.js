// Dokümantasyon modülü — İSG doküman yönetim sistemi.
// Kullanıcı isteği (2026-12-07): "İSG_İSG masaüstündeki bu klasörü kullanarak
// dokümantasyon modülü hazırla" / "bu modülle form, talimat, prosedür gibi
// dokümanları, acil durum planını hazırlayabileyim" / "logo vb. doküman
// numaralandırma sistemleri olsun" / "onay sistemi olsun".
// Klasör düzeni (02_Yönetmelik ... 10_Şema, 20_Acil Durum Planı) doküman
// türlerine, dosya adlarındaki "P001 İSG / T001 İSG / F001 İSG" kodlaması da
// numaralandırma kuralına birebir taşındı.

// sira: klasör numarası (Doküman Ana Listesi bu sırayla gruplanır).
// onek: doküman numarası ön eki (Ayarlar'dan değiştirilebilir).
// form: true ise bölümler kutulu form düzeninde basılır, başlıklar numarasız.
const DKM_TURLERI = [
  { anahtar: 'yonetmelik', ad: 'Yönetmelik', sira: '02', onek: 'Y', form: false },
  { anahtar: 'surec', ad: 'Süreç', sira: '03', onek: 'S', form: false },
  { anahtar: 'prosedur', ad: 'Prosedür', sira: '04', onek: 'P', form: false },
  { anahtar: 'talimat', ad: 'Talimat', sira: '05', onek: 'T', form: false },
  { anahtar: 'form', ad: 'Form', sira: '06', onek: 'F', form: true },
  { anahtar: 'liste', ad: 'Liste', sira: '07', onek: 'L', form: true },
  { anahtar: 'plan', ad: 'Plan', sira: '08', onek: 'PL', form: false },
  { anahtar: 'defter', ad: 'Değer Kayıt Defteri', sira: '09', onek: 'D', form: true },
  { anahtar: 'sema', ad: 'Şema', sira: '10', onek: 'Ş', form: false },
  { anahtar: 'acil-durum-plani', ad: 'Acil Durum Planı', sira: '20', onek: 'ADP', form: false }
];

function dkmTurBilgisi(anahtar) {
  return DKM_TURLERI.find(t => t.anahtar === anahtar) || DKM_TURLERI[2];
}

// Onay akışı: Taslak -> Kontrolde -> Onay Bekliyor -> Yürürlükte.
// Kontrol eden veya onaylayan "iade" ederse doküman notla birlikte Taslak'a
// döner (İade Edildi). Yürürlükteki doküman düzenlenmez; "Yeni Revizyon" ile
// sürüm numarası artırılmış bir taslak açılır, o onaylandığında eski sürüm
// "Arşiv (Eski Sürüm)" olur.
const DKM_DURUMLARI = ['Taslak', 'İade Edildi', 'Kontrolde', 'Onay Bekliyor', 'Yürürlükte', 'Yürürlükten Kaldırıldı', 'Arşiv (Eski Sürüm)'];
const DKM_DUZENLENEBILIR_DURUMLAR = ['Taslak', 'İade Edildi'];

const DKM_ONAY_ROLLERI = [
  { anahtar: 'hazirlayan', varsayilanEtiket: 'Hazırlayan' },
  { anahtar: 'kontrolEden', varsayilanEtiket: 'Kontrol Eden' },
  { anahtar: 'onaylayan', varsayilanEtiket: 'Onaylayan' }
];

// Bölüm tipleri. metin: paragraf ("- " ile başlayan satır madde işareti,
// "4.1. Başlık" biçimindeki kısa satır alt başlık olur). kutu: formdaki
// başlıklı boş yazı alanı. alanlar: "Etiket:" satırları (aynı satırda iki
// alan için "|" ile ayrılır). secenek: ☐ işaret kutuları. tablo: ilk satır
// "|" ile ayrılmış sütun başlıkları, altına boş satır. imza: imza sütunları.
// gorsel: şema/kroki/logo gibi görsel.
const DKM_BOLUM_TIPLERI = [
  { anahtar: 'metin', ad: 'Metin (paragraf / madde)' },
  { anahtar: 'kutu', ad: 'Boş yazı alanı (form)' },
  { anahtar: 'alanlar', ad: 'Doldurulacak alanlar (Etiket: ____)' },
  { anahtar: 'secenek', ad: 'İşaret kutuları (☐)' },
  { anahtar: 'tablo', ad: 'Tablo (başlık | başlık)' },
  { anahtar: 'imza', ad: 'İmza sütunları' },
  { anahtar: 'gorsel', ad: 'Görsel (şema, kroki)' }
];

const DKM_VARSAYILAN_AYARLAR = {
  sonek: 'İSG',
  haneSayisi: 3,
  onekler: {},
  gozdenGecirmeAy: 12,
  altBilgi: 'Çevre sorumluluğunuzu düşünerek lütfen gerekmedikçe çıktı almayınız.',
  rolEtiketleri: { hazirlayan: 'Hazırlayan', kontrolEden: 'Kontrol Eden', onaylayan: 'Onaylayan' },
  varsayilanKisiler: { hazirlayan: { ad: '', unvan: '' }, kontrolEden: { ad: '', unvan: '' }, onaylayan: { ad: '', unvan: '' } }
};

function dkmAyarlariNormallestir(a) {
  a = a || {};
  const v = DKM_VARSAYILAN_AYARLAR;
  const kisiler = {};
  DKM_ONAY_ROLLERI.forEach(r => {
    const k = (a.varsayilanKisiler || {})[r.anahtar] || {};
    kisiler[r.anahtar] = { ad: String(k.ad || '').trim(), unvan: String(k.unvan || '').trim() };
  });
  const etiketler = {};
  DKM_ONAY_ROLLERI.forEach(r => {
    etiketler[r.anahtar] = String(((a.rolEtiketleri || {})[r.anahtar]) || v.rolEtiketleri[r.anahtar]).trim() || r.varsayilanEtiket;
  });
  const onekler = {};
  DKM_TURLERI.forEach(t => {
    const o = String(((a.onekler || {})[t.anahtar]) || '').trim();
    onekler[t.anahtar] = o || t.onek;
  });
  const hane = Number(a.haneSayisi);
  return {
    sonek: a.sonek === undefined ? v.sonek : String(a.sonek || '').trim(),
    haneSayisi: hane >= 1 && hane <= 6 ? Math.round(hane) : v.haneSayisi,
    onekler,
    gozdenGecirmeAy: Number(a.gozdenGecirmeAy) > 0 ? Math.round(Number(a.gozdenGecirmeAy)) : v.gozdenGecirmeAy,
    altBilgi: a.altBilgi === undefined ? v.altBilgi : String(a.altBilgi || ''),
    rolEtiketleri: etiketler,
    varsayilanKisiler: kisiler
  };
}

function dkmBolumOlustur(v) {
  v = v || {};
  const tip = DKM_BOLUM_TIPLERI.some(t => t.anahtar === v.tip) ? v.tip : 'metin';
  return {
    id: v.id || rastgeleId(),
    baslik: String(v.baslik || '').trim(),
    tip,
    metin: String(v.metin || ''),
    satir: Math.max(1, Math.min(40, Number(v.satir) || (tip === 'kutu' ? 5 : tip === 'tablo' ? 6 : 1))),
    gorselUrl: v.gorselUrl || ''
  };
}

function dkmOnayKisisiOlustur(k) {
  k = k || {};
  return {
    ad: String(k.ad || '').trim(),
    unvan: String(k.unvan || '').trim(),
    tarih: k.tarih || '',
    imzaUrl: k.imzaUrl || ''
  };
}

function dkmSurumNoArtir(surumNo) {
  const n = parseInt(String(surumNo || '0').replace(/\D/g, ''), 10);
  return String((isNaN(n) ? 0 : n) + 1).padStart(2, '0');
}

function dkmAyEkle(isoTarih, ay) {
  if (!/^\d{4}-\d{2}-\d{2}/.test(String(isoTarih || ''))) return '';
  const [y, m, g] = isoTarih.slice(0, 10).split('-').map(Number);
  const t = new Date(y, m - 1 + Number(ay || 0), g);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

function dkmBugun() {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

function dkmDokumanOlustur(v) {
  v = v || {};
  const tur = dkmTurBilgisi(v.tur);
  const onay = v.onay || {};
  return {
    id: v.id || rastgeleId(),
    dokumanNo: String(v.dokumanNo || '').trim(),
    tur: tur.anahtar,
    ad: String(v.ad || '').trim(),
    surumNo: String(v.surumNo || '00').trim() || '00',
    surumTarihi: v.surumTarihi || '',
    durum: DKM_DURUMLARI.includes(v.durum) ? v.durum : 'Taslak',
    sorumluBirim: String(v.sorumluBirim || '').trim(),
    ilgiliMevzuat: String(v.ilgiliMevzuat || '').trim(),
    gozdenGecirmeTarihi: v.gozdenGecirmeTarihi || '',
    numaraliBasliklar: v.numaraliBasliklar === undefined ? !tur.form : !!v.numaraliBasliklar,
    onayTablosuBas: v.onayTablosuBas === undefined ? !tur.form : !!v.onayTablosuBas,
    bolumler: Array.isArray(v.bolumler) ? v.bolumler.map(dkmBolumOlustur) : [],
    onay: {
      hazirlayan: dkmOnayKisisiOlustur(onay.hazirlayan),
      kontrolEden: dkmOnayKisisiOlustur(onay.kontrolEden),
      onaylayan: dkmOnayKisisiOlustur(onay.onaylayan)
    },
    onayGecmisi: Array.isArray(v.onayGecmisi) ? v.onayGecmisi : [],
    revizyonlar: Array.isArray(v.revizyonlar) ? v.revizyonlar.map(r => ({ surumNo: String(r.surumNo || ''), tarih: r.tarih || '', aciklama: String(r.aciklama || '') })) : [],
    revizyonNotu: String(v.revizyonNotu || ''),
    ekDosya: v.ekDosya && v.ekDosya.url ? { ad: v.ekDosya.ad || '', url: v.ekDosya.url, yol: v.ekDosya.yol || '', boyut: v.ekDosya.boyut || 0 } : null,
    oncekiSurumId: v.oncekiSurumId || '',
    sonrakiSurumId: v.sonrakiSurumId || '',
    olusturan: v.olusturan || '',
    olusturmaTarihi: v.olusturmaTarihi || new Date().toISOString(),
    guncellemeTarihi: v.guncellemeTarihi || new Date().toISOString()
  };
}

// Uygulamanın kendi ürettiği formlar (Form Ayarları'nda numarası tutulan).
// Doküman Ana Listesi'nde "Uygulama Formları" olarak gösterilir; numaraları
// buradan da düzenlenebilir (bkz. core/form-ayarlari.js).
const DKM_UYGULAMA_FORMLARI = [
  { modul: 'uygunsuzluk', ad: 'Uygunsuzluk / DÖF Formu', baglanti: '../uygunsuzluk/index.html' },
  { modul: 'olay-kaza', ad: 'İş Kazası / Olay Raporu', baglanti: '../olay-kaza/index.html' },
  { modul: 'is-izni', ad: 'İş İzni Formları', baglanti: '../is-izni/index.html' },
  { modul: 'kurul', ad: 'Toplantı Tutanağı / Kurul Raporu', baglanti: '../kurul/index.html' },
  { modul: 'tespit-oneri', ad: 'Tespit ve Öneri Formu', baglanti: '../tespit-oneri/index.html' },
  { modul: 'kkd', ad: 'KKD Numune Değerlendirme Formu', baglanti: '../kkd/index.html' },
  { modul: 'egitim', ad: 'Eğitim Katılım Formu (İmza Listesi)', baglanti: '../personel/index.html' },
  { modul: 'jsa', ad: 'İş Güvenliği Analizi (JSA) Formu', baglanti: '../jsa/index.html' },
  { modul: 'risk', ad: 'Risk Değerlendirmesi Raporu', baglanti: '../risk/index.html' },
  { modul: 'periyodik-kontrol', ad: 'Periyodik Kontrol Formu', baglanti: '../periyodik-kontrol/index.html' },
  { modul: 'kimyasal', ad: 'Kimyasal Envanter Formu', baglanti: '../kimyasal/index.html' }
];
