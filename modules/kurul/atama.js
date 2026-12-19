// İSG Kurulu üye atamaları — veri, yönetmelik karşılıkları, görev tanımları ve
// toplantı imza listesine aktarım. Kullanıcı isteği (2026-12-19): "isg kurul üye
// atamaları için bir sistem kur", "görev ve sorumluluklar mutlaka belirt".
// Dayanak: İş Sağlığı ve Güvenliği Kurulları Hakkında Yönetmelik (RG 18.01.2013/28532),
// metin mevzuat.gov.tr'den okunarak kısaltıldı. Üyenin rolü tek alandadır:
// kuruldakiGorev (imza listesindekiyle aynı metin); bent/yedeklik ondan türetilir.

const KURUL_UYE_KATEGORILERI = [
  {
    kod: 'baskan', esles: /^Kurul Başkanı/, ad: 'Kurul Başkanı (işveren / işveren vekili)', bent: 'Madde 6/1-a ve 6/2', yontem: '',
    gorevler: [
      'Kurul toplantılarına başkanlık etmek, gündemin sırayla görüşülmesini ve karara bağlanmasını sağlamak (Md. 9/1-d).',
      'Oyların eşitliği halinde oyuyla kararı belirlemek (Md. 9/1-d).',
      'Kurul üyelerinden gelen olağanüstü toplantı tekliflerini değerlendirmek ve toplantı zamanını konunun ivediliğine göre belirlemek (Md. 9/1-c).',
      'Önceki toplantının kararları ve bunlarla ilgili uygulamalar hakkında kurula bilgi verilmesini sağlamak (Md. 9/1-g).',
      'Kurul için gerekli toplantı yeri, araç ve gereçleri sağlamak (Md. 10/1).',
      'Toplantı tutanaklarının, kaza inceleme raporlarının ve kurul denetim raporlarının işyerinde bulundurulmasını sağlamak (Md. 10/2).',
      'Mevzuata uygun kurul kararlarının uygulanmasını sağlamak (Md. 4/4).'
    ]
  },
  {
    kod: 'sekreter', esles: /^Kurul Sekreteri/, ad: 'Kurul Sekreteri (iş güvenliği uzmanı)', bent: 'Madde 6/1-b ve 6/2', yontem: 'Atama',
    gorevler: [
      'Toplantının gündemini, yerini, gününü ve saatini toplantıdan en az 48 saat önce kurul üyelerine bildirmek (Md. 9/1-b).',
      'Gündemi sorunların ve İSG projelerinin önem sırasına göre hazırlamak, üyelerin değişiklik isteklerini kurula sunmak (Md. 9/1-b).',
      'Her toplantıda alınan kararları içeren tutanağı düzenlemek, başkan ve üyelere imzalatmak, özel dosyasında sırasıyla saklamak (Md. 9/1-e).',
      'Kararları gereği yapılmak üzere ilgililere duyurmak, çalışanlara duyurulması gereken konuların ilanını sağlamak (Md. 9/1-f).',
      'Önceki toplantının kararları ve uygulamaları hakkında kurula bilgi vermek (Md. 9/1-g).',
      'Çoğunluğun sağlanamadığı veya toplantının yapılamadığı hallerde durumu belirten tutanağı düzenlemek (Md. 9/1-d).',
      'İş güvenliği uzmanı olarak risk değerlendirmesi, kaza ve ramak kala incelemeleri ile saha tespitleri konusunda kurula teknik görüş sunmak.'
    ]
  },
  {
    kod: 'isverenVekili', esles: /^İşveren Vekili/, ad: 'İşveren Vekili', bent: 'Madde 6/1-a', yontem: '',
    gorevler: [
      'Kurulda temsil ettiği işvereni temsil etmek ve kararların bu işveren yönünden uygulanmasını sağlamak (Md. 4/4).',
      'Kurulun önerdiği tedbirler için gerekli kaynak, personel ve zamanın planlanmasını sağlamak.',
      'Kendi sorumluluk alanındaki tehlike, kaza ve ramak kala olaylarını kurula taşımak.',
      'Kararların uygulanma durumu hakkında kurula bilgi vermek.'
    ]
  },
  {
    kod: 'uzman', esles: /^İş Güvenliği Uzmanı/, ad: 'İş Güvenliği Uzmanı', bent: 'Madde 6/1-b', yontem: 'Atama',
    gorevler: [
      'İşyerindeki tehlikeler, risk değerlendirmesi sonuçları ve alınması gereken tedbirler hakkında kurula teknik görüş sunmak.',
      'İş kazası, ramak kala ve tehlikeli durum incelemelerine katılmak, sonuçlarını kurula aktarmak.',
      'İç yönerge taslağı, eğitim programı ve yıllık rapor çalışmalarına katkı vermek.',
      'Saha denetimlerinde belirlenen uygunsuzlukları ve takip durumlarını kurula sunmak.',
      'Bakım ve onarım işlerinde gerekli güvenlik tedbirlerinin planlanmasına katılmak.'
    ]
  },
  {
    kod: 'hekim', esles: /^İşyeri Hekimi/, ad: 'İşyeri Hekimi', bent: 'Madde 6/1-c', yontem: 'Atama',
    gorevler: [
      'İş hijyeni, meslek hastalıkları ve sağlık gözetimi konularında kurula görüş sunmak.',
      'Sağlık gözetiminden çıkan genel sonuçları, kişisel sağlık verilerini açıklamadan kurula aktarmak.',
      'İş kazası ve meslek hastalığı incelemelerine sağlık yönünden katılmak.',
      'İlk yardım, acil müdahale ve sağlık eğitimlerinin planlanmasına katkı vermek.',
      'Çalışma ortamı koşullarının sağlığa etkilerine ilişkin önleyici tedbir önermek.'
    ]
  },
  {
    kod: 'ik', esles: /^İnsan Kaynakları/, ad: 'İnsan kaynakları, personel, sosyal işler veya idari ve mali işler görevlisi', bent: 'Madde 6/1-ç', yontem: 'Atama',
    gorevler: [
      'Personel, sosyal işler ve idari konularda kurula bilgi vermek, kararların bu alanlardaki uygulamasını yürütmek.',
      'İşe giriş, görev değişikliği ve eğitim kayıtlarının İSG gereklilikleriyle uyumunu izlemek.',
      'Planlanan İSG eğitimlerine çalışanların katılımının sağlanmasına destek olmak.',
      'Sosyal tesis, servis, yemekhane ve benzeri alanlardaki İSG konularını kurula taşımak.',
      'Kurul kararlarının ve duyuruların çalışanlara ulaştırılmasına destek olmak.'
    ]
  },
  {
    kod: 'sivilSavunma', esles: /^Sivil Savunma Uzmanı/, ad: 'Sivil Savunma Uzmanı', bent: 'Madde 6/1-d', yontem: 'Atama',
    gorevler: [
      'Yangın, doğal afet, sabotaj ve benzeri tehlikelere karşı alınan tedbirler hakkında kurula bilgi vermek.',
      'Acil durum ekiplerinin çalışmalarını, eğitim ve tatbikatlarını izleyerek sonuçlarını kurula sunmak.',
      'Acil durum ekipmanlarının yeterliliği konusunda öneride bulunmak.'
    ]
  },
  {
    kod: 'formen', esles: /^Formen \/ Ustabaşı/, ad: 'Formen, ustabaşı veya usta', bent: 'Madde 6/1-e', yontem: '', yedekli: true,
    gorevler: [
      'Formen, ustabaşı ve ustaları kurulda temsil etmek, onların İSG konusundaki tespit ve önerilerini kurula taşımak.',
      'Sahada karşılaşılan tehlikeleri, ramak kala olaylarını ve uygunsuzlukları kurula bildirmek.',
      'Kurul kararlarının sahada uygulanmasını izlemek, karşılaşılan güçlükleri kurula aktarmak.',
      'Bakım ve onarım çalışmalarında gerekli güvenlik tedbirlerinin planlanmasına saha bilgisiyle katkı vermek.',
      'Ekibindeki çalışanlara İSG kuralları, iş izni, enerji kesme ve kilitleme ile KKD kullanımı konularında yol göstermek.',
      'Kaza ve ramak kala incelemelerinde işin yapılışına ilişkin bilgi vermek.'
    ]
  },
  {
    kod: 'calisanTemsilcisi', esles: /^Çalışan Temsilcisi/, ad: 'Çalışan temsilcisi (birden çoksa baş temsilci)', bent: 'Madde 6/1-f', yontem: 'Seçim', yedekli: true,
    gorevler: [
      'Çalışanları kurulda temsil etmek, görüş, öneri ve şikâyetlerini kurula iletmek.',
      'Kurul kararları ve uygulamada karşılaşılan güçlükler hakkında çalışanlardan gelen bilgileri kurula aktarmak (Md. 12/3).',
      'Tehlikelerin giderilmesi ve risklerin azaltılması için öneride bulunmak.',
      'Çalışmaktan kaçınma hakkı talepleriyle ilgili toplantılara katılmak, alınan kararın çalışana iletilmesini izlemek (Md. 9/3).',
      'Alınan karar ve tedbirlerin çalışanlara duyurulmasına destek olmak.'
    ]
  },
  {
    kod: 'uye', esles: /./, ad: 'İşverence kurula dahil edilen diğer üye', bent: '', yontem: 'Atama',
    gorevler: [
      'Kendi bölümündeki tehlike, ramak kala ve uygunsuzlukları kurula taşımak.',
      'Bölümünü ilgilendiren kararların uygulanmasını sağlamak ve sonucunu kurula bildirmek.',
      'Uzmanlık alanına giren konularda kurula teknik bilgi ve görüş sunmak.',
      'Kurulun saha denetimi ve inceleme çalışmalarına katılmak.'
    ]
  }
];

// Kurulun görev ve yetkileri (Md. 8/1 a-h) — üye bunlara kurul çalışması içinde katılır.
const KURUL_ORTAK_GOREVLER = [
  'İSG iç yönerge taslağını hazırlamak, işverenin onayına sunmak ve uygulanmasını izlemek (a).',
  'İSG konularında çalışanlara yol göstermek (b).',
  'İSG tehlikelerini ve önlemlerini değerlendirmek, tedbirleri belirlemek ve işverene bildirmek (c).',
  'İş kazası, zarar potansiyeli olan olay, meslek hastalığı ve tehlike hallerinde araştırma ve inceleme yapmak, tedbirleri raporla işverene vermek (ç).',
  'İSG eğitimlerini planlamak, programları onaya sunmak, uygulanmasını izlemek (d).',
  'Bakım ve onarım çalışmalarında güvenlik tedbirlerini planlamak ve uygulamaları kontrol etmek (e).',
  'Yangın, doğal afet, sabotaj ve benzeri tehlikelere karşı tedbirlerin yeterliliğini ve ekiplerin çalışmalarını izlemek (f).',
  'İşyerinin İSG durumu hakkında yıllık rapor hazırlamak, ertesi yılın çalışma programı için öneride bulunmak (g).',
  'Çalışmaktan kaçınma hakkı talepleri için acilen toplanarak karar vermek (ğ).',
  'Tutarlı ve genel bir önleme politikası geliştirmeye yönelik çalışmalar yapmak (h).'
];

const KURUL_UYE_SORUMLULUKLARI = [
  'Kurul toplantılarına katılmak; katılamayacaksa mazeretini önceden kurul sekreterine bildirmek.',
  'Kararlara oy kullanarak katılmak; çekimser oy kullanılamaz (Md. 9/1-d). Katıldığı toplantının tutanağını imzalamak (Md. 9/1-e).',
  'Ölümlü, uzuv kayıplı veya ağır iş kazası ile özel tedbir gerektiren önemli hallerde başkana veya sekretere olağanüstü toplantı teklif etmek (Md. 9/1-c).',
  'Görevi nedeniyle öğrendiği yapım ve üretim teknikleri, ticari sırlar ve ekonomik durum bilgilerini gizli tutmak (Md. 11/2).',
  'Teklif, tavsiye ve kararlarda işyerinin durumunu ve işverenin olanaklarını göz önünde bulundurmak (Md. 11/1).',
  'İş müfettişlerine teftiş ve incelemelerinde kolaylık sağlamak ve yardımcı olmak (Md. 11/3).',
  'Kurul üyeleri için verilen İSG eğitimine katılmak (Md. 7).'
];

const KURUL_YEDEK_SORUMLULUGU = 'Asıl üyenin toplantıya katılamadığı veya görevinden ayrıldığı hallerde onun yerine kurulda görev yapmak; kurul kararlarını ve gündemini takip ederek göreve hazır bulunmak.';
const KURUL_UYE_GUVENCESI = 'Kurul üyelerinin hakları, yönetmelikle verilen görevleri yapmaları nedeniyle kısıtlanamaz; üyeler kötü davranış ve muameleye maruz kalamaz (Md. 8/2). Toplantılarda geçen süre günlük çalışma süresinden sayılır (Md. 9/1-ç).';

function kurulUyeKategorisi(kuruldakiGorev) {
  const metin = String(kuruldakiGorev || '').trim() || 'Üye';
  return KURUL_UYE_KATEGORILERI.find(k => k.esles.test(metin));
}

function kurulUyeYedekMi(kuruldakiGorev) { return /\(Yedek\)|^Yedek Üye/.test(String(kuruldakiGorev || '')); }

// "İşveren Vekili" rolü, aynı sahada birden fazla sicil/tüzel işveren
// olabileceğinden (bkz. core/tenant.js firma.isverenler) her işveren için AYRI
// seçenektir (kullanıcı isteği). Firma hiç işveren tanımlamadıysa genel
// "İşveren Vekili" kalır. Kurul Başkanı aynı zamanda ilgili işverenin vekili
// olabildiğinden birleşik seçenekler de sunulur (bkz. toplantiBaskanSekreterGetir).
function _kuruldakiGorevSecenekleriUret() {
  const firma = typeof aktifFirmaGetir === 'function' ? aktifFirmaGetir() : null;
  const isverenler = firma && Array.isArray(firma.isverenler) ? firma.isverenler : [];
  return KURUL_GOREVLERI.flatMap(g => {
    if (g === 'İşveren Vekili' && isverenler.length) return isverenler.map(i => `İşveren Vekili — ${i}`);
    if (g === 'Kurul Başkanı') {
      return [g].concat(isverenler.length
        ? isverenler.map(i => `Kurul Başkanı / İşveren Vekili — ${i}`)
        : ['Kurul Başkanı / İşveren Vekili']);
    }
    return [g];
  });
}

// Listede olmayan eski bir değer düzenlemede kaybolmasın diye seçeneklere eklenir.
function kuruldakiGorevOptionlari(secili, kacir) {
  const liste = _kuruldakiGorevSecenekleriUret();
  if (secili && !liste.includes(secili)) liste.push(secili);
  return '<option value="">— Seçiniz —</option>' +
    liste.map(g => `<option ${secili === g ? 'selected' : ''}>${kacir(g)}</option>`).join('');
}

// ---- Kayıtlar ----

function _atamaAnahtari() { return tenantAnahtar('kurul_uye_atamalari'); }
function kurulAtamaTumunuGetir() { return oku(_atamaAnahtari(), []); }
function _atamaAdNormal(ad) { return String(ad || '').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim(); }

function kurulAtamaOlustur(v) {
  const m = a => String(v[a] || '').trim();
  return {
    id: v.id || rastgeleId(),
    atamaNo: m('atamaNo'),
    siraNo: Number(v.siraNo) || 0,
    adSoyad: m('adSoyad'), unvan: m('unvan'), birim: m('birim'), eposta: m('eposta'),
    kuruldakiGorev: m('kuruldakiGorev'),
    belirlemeYontemi: m('belirlemeYontemi'), // '', 'Atama' veya 'Seçim'
    secimTarihi: m('secimTarihi'),
    atamaTarihi: m('atamaTarihi'),
    atayan: m('atayan'),
    tebligTarihi: m('tebligTarihi'),
    egitimTarihi: m('egitimTarihi'),
    // Boşsa kategorinin standart görevleri kullanılır (satır satır).
    ozelGorevler: m('ozelGorevler'),
    imzaliBelgeUrl: v.imzaliBelgeUrl || '',
    bitisTarihi: m('bitisTarihi'),
    bitisNedeni: m('bitisNedeni'),
    notlar: m('notlar'),
    olusturmaTarihi: v.olusturmaTarihi || new Date().toISOString()
  };
}

// KUR01, KUR02… (Acil Durum ekiplerindeki ACE01 düzeni).
function _atamaSonNo(liste) { return liste.reduce((m, a) => Math.max(m, Number(String(a.atamaNo || '').replace(/\D/g, '')) || 0), 0); }
function _atamaNoMetni(n) { return 'KUR' + String(n).padStart(2, '0'); }

function kurulAtamaAktifMi(a) { return !a.bitisTarihi || a.bitisTarihi > _bugun(); }

function kurulAtamalariGetir(sadeceAktif) {
  return kurulAtamaTumunuGetir()
    .filter(a => !sadeceAktif || kurulAtamaAktifMi(a))
    .sort((a, b) => (a.siraNo || 0) - (b.siraNo || 0));
}

function kurulAtamaGorevleri(a) {
  const ozel = String(a.ozelGorevler || '').split('\n').map(s => s.trim()).filter(Boolean);
  return ozel.length ? ozel : kurulUyeKategorisi(a.kuruldakiGorev).gorevler;
}

function kurulAtamaEksikleri(a) {
  const e = [];
  if (!a.atamaTarihi) e.push('Atama tarihi');
  if (!a.tebligTarihi) e.push('Tebliğ');
  if (!a.egitimTarihi) e.push('Kurul eğitimi');
  if (!a.imzaliBelgeUrl) e.push('İmzalı yazı');
  return e;
}

function kurulAtamaDogrula(v) {
  const hatalar = {};
  if (!String(v.adSoyad || '').trim()) hatalar.atmAdSoyad = 'Ad soyad zorunludur.';
  if (!String(v.kuruldakiGorev || '').trim()) hatalar.atmGorev = 'Kuruldaki görevi seçin.';
  if (v.bitisTarihi && v.atamaTarihi && v.bitisTarihi < v.atamaTarihi) hatalar.atmBitis = 'Bitiş tarihi atama tarihinden önce olamaz.';
  if (!hatalar.atmAdSoyad && kurulAtamaTumunuGetir().some(a => a.id !== v.id && kurulAtamaAktifMi(a) && _atamaAdNormal(a.adSoyad) === _atamaAdNormal(v.adSoyad)) && !v.bitisTarihi) {
    hatalar.atmAdSoyad = 'Bu kişinin devam eden bir kurul ataması var.';
  }
  return hatalar;
}

function kurulAtamaKaydet(veriler) {
  const hatalar = kurulAtamaDogrula(veriler);
  if (Object.keys(hatalar).length) return { basarili: false, hatalar };
  const liste = kurulAtamaTumunuGetir().slice();
  const index = veriler.id ? liste.findIndex(a => a.id === veriler.id) : -1;
  const once = index === -1 ? null : liste[index];
  const enBuyuk = liste.reduce((m, a) => Math.max(m, a.siraNo || 0), 0);
  const kayit = kurulAtamaOlustur(Object.assign({ siraNo: enBuyuk + 1, atamaNo: _atamaNoMetni(_atamaSonNo(liste) + 1) }, once || {}, veriler));
  if (index === -1) liste.push(kayit); else liste[index] = kayit;
  yaz(_atamaAnahtari(), liste);
  _denetimEkle('atama', kayit.id, once ? 'guncelle' : 'ekle', once, kayit);
  return { basarili: true, atama: kayit };
}

function kurulAtamaSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false };
  const liste = kurulAtamaTumunuGetir();
  const once = liste.find(a => a.id === id) || null;
  yaz(_atamaAnahtari(), liste.filter(a => a.id !== id));
  _denetimEkle('atama', id, 'sil', once, null);
  return { basarili: true };
}

function kurulAtamaTasi(id, yon) {
  const idler = kurulAtamalariGetir(true).map(a => a.id);
  const i = idler.indexOf(id), h = i + yon;
  if (i === -1 || h < 0 || h >= idler.length) return;
  [idler[i], idler[h]] = [idler[h], idler[i]];
  yaz(_atamaAnahtari(), kurulAtamaTumunuGetir().map(a => {
    const s = idler.indexOf(a.id);
    return s === -1 ? a : Object.assign({}, a, { siraNo: s + 1 });
  }));
}

// ---- Toplantı imza listesiyle bağ ----

function _kurulSonListeliToplanti() {
  return toplantiTumunuGetir().slice()
    .sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''))
    .find(t => toplantiImzalariniGetir(t.id).length) || null;
}

// En son toplantının listesinde olup atama kaydı olmayanlar.
function kurulAtamasizUyeler() {
  const t = _kurulSonListeliToplanti();
  if (!t) return { toplanti: null, uyeler: [] };
  const adlar = new Set(kurulAtamaTumunuGetir().map(a => _atamaAdNormal(a.adSoyad)));
  return { toplanti: t, uyeler: toplantiImzalariniGetir(t.id).filter(i => i.adSoyad && !adlar.has(_atamaAdNormal(i.adSoyad))) };
}

// Atama/tebliğ tarihi bilinmediğinden boş bırakılır, "eksik" olarak görünür.
async function kurulAtamalariListedenAl() {
  const { uyeler } = kurulAtamasizUyeler();
  if (!uyeler.length) return { basarili: true, sayi: 0 };
  const liste = kurulAtamaTumunuGetir().slice();
  const enBuyuk = liste.reduce((m, a) => Math.max(m, a.siraNo || 0), 0);
  const sonNo = _atamaSonNo(liste);
  uyeler.forEach((i, n) => liste.push(kurulAtamaOlustur({
    atamaNo: _atamaNoMetni(sonNo + n + 1), siraNo: enBuyuk + n + 1, adSoyad: i.adSoyad, unvan: i.unvan, birim: i.birim, eposta: i.eposta,
    kuruldakiGorev: i.kuruldakiGorev || 'Üye', belirlemeYontemi: kurulUyeKategorisi(i.kuruldakiGorev).yontem
  })));
  const s = await yazVeSonucuGetir(_atamaAnahtari(), liste);
  return { basarili: !!(s && s.basarili), sayi: uyeler.length };
}

// Yeni toplantının katılımcı listesi: devam eden atamalar + önceki listede olup
// hiç atama kaydı olmayanlar (elle eklenmişler kaybolmasın). Görevi sona erenler gelmez.
// Atama kaydı yoksa null döner, eski davranış (önceki listeyi kopyala) sürer.
function kurulAtamaliKatilimcilar(oncekiListe) {
  const tumu = kurulAtamaTumunuGetir();
  if (!tumu.length) return null;
  const adlar = new Set(tumu.map(a => _atamaAdNormal(a.adSoyad)));
  return kurulAtamalariGetir(true).concat((oncekiListe || []).filter(i => !adlar.has(_atamaAdNormal(i.adSoyad))));
}

// "Planlandı" durumundaki en yakın toplantının listesini atamalarla eşitler:
// eksik üyeyi ekler, unvan/birim/görevi günceller. Kimseyi silmez; görevi sona
// erip listede kalanları bildirir.
async function kurulAtamalariToplantiyaAktar(deneme) {
  const toplanti = toplantiTumunuGetir().filter(t => t.durum === 'Planlandı')
    .sort((a, b) => (a.tarih || '').localeCompare(b.tarih || ''))[0];
  if (!toplanti) return { toplanti: null };
  const aktif = kurulAtamalariGetir(true);
  const aktifAdlar = new Set(aktif.map(a => _atamaAdNormal(a.adSoyad)));
  const biten = new Set(kurulAtamaTumunuGetir().map(a => _atamaAdNormal(a.adSoyad)).filter(ad => !aktifAdlar.has(ad)));
  const mevcut = toplantiImzalariniGetir(toplanti.id);
  const liste = imzaTumunuGetir().slice();
  let eklenen = 0, guncellenen = 0;
  aktif.forEach(a => {
    const satir = mevcut.find(i => _atamaAdNormal(i.adSoyad) === _atamaAdNormal(a.adSoyad));
    if (!satir) {
      liste.push(imzaSatiriOlustur({ toplantiId: toplanti.id, siraNo: String(mevcut.length + (++eklenen)), adSoyad: a.adSoyad, unvan: a.unvan, birim: a.birim, kuruldakiGorev: a.kuruldakiGorev, eposta: a.eposta }));
      return;
    }
    const yeni = {};
    ['unvan', 'birim', 'kuruldakiGorev', 'eposta'].forEach(k => { if (a[k] && a[k] !== satir[k]) yeni[k] = a[k]; });
    if (Object.keys(yeni).length) {
      const idx = liste.findIndex(i => i.id === satir.id);
      liste[idx] = Object.assign({}, liste[idx], yeni);
      guncellenen++;
    }
  });
  const sonuc = { toplanti, eklenen, guncellenen, kalanlar: mevcut.filter(i => biten.has(_atamaAdNormal(i.adSoyad))).map(i => i.adSoyad) };
  if (!deneme && (eklenen || guncellenen)) {
    const s = await yazVeSonucuGetir(_imzaAnahtari(), liste);
    sonuc.hata = !(s && s.basarili);
    if (!sonuc.hata) _denetimEkle('imza', toplanti.id, 'guncelle', null, { atamalardanAktarim: `${eklenen} eklendi, ${guncellenen} güncellendi` });
  }
  return sonuc;
}

// Yönetmelik Madde 6/1 bentlerine göre kurulun oluşumu.
function kurulOlusumDurumu() {
  const aktif = kurulAtamalariGetir(true);
  const bul = kodlar => aktif.filter(a => kodlar.includes(kurulUyeKategorisi(a.kuruldakiGorev).kod));
  return [
    { bent: 'a', ad: 'İşveren veya işveren vekili (kurul başkanı)', kodlar: ['baskan', 'isverenVekili'], zorunlu: true },
    { bent: 'b', ad: 'İş güvenliği uzmanı (kurul sekreteri)', kodlar: ['sekreter', 'uzman'], zorunlu: true },
    { bent: 'c', ad: 'İşyeri hekimi', kodlar: ['hekim'], zorunlu: true },
    { bent: 'ç', ad: 'İK, personel, sosyal, idari veya mali işler görevlisi', kodlar: ['ik'], zorunlu: true },
    { bent: 'd', ad: 'Sivil savunma uzmanı (bulunması halinde)', kodlar: ['sivilSavunma'] },
    { bent: 'e', ad: 'Formen, ustabaşı veya usta (bulunması halinde)', kodlar: ['formen'], yedekli: true },
    { bent: 'f', ad: 'Çalışan temsilcisi', kodlar: ['calisanTemsilcisi'], zorunlu: true, yedekli: true }
  ].map(b => {
    const uyeler = bul(b.kodlar);
    const asil = uyeler.filter(u => !kurulUyeYedekMi(u.kuruldakiGorev)), yedek = uyeler.filter(u => kurulUyeYedekMi(u.kuruldakiGorev));
    let durum = 'tamam', mesaj = 'Tamam';
    if (!asil.length) { durum = b.zorunlu ? 'eksik' : 'bilgi'; mesaj = b.zorunlu ? 'Üye yok' : 'Varsa eklenmeli'; }
    else if (b.yedekli && !yedek.length) { durum = 'uyari'; mesaj = 'Yedek üye yok (Md. 6/6)'; }
    return Object.assign({}, b, { asil, yedek, durum, mesaj });
  });
}
