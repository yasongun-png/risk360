// Olay / Kaza Takibi veri modeli.
// Risk puanlama Fine-Kinney yöntemini kullanır (bkz. ../risk/model.js — aynı ölçek/eşikler
// tekrarlanmadan burada da kullanılır: OLASILIK_SECENEKLERI, FREKANS_SECENEKLERI,
// SIDDET_SECENEKLERI, riskPuaniHesapla, riskDuzeyiGetir).

const OLAY_TIPLERI = [
  'Ramak Kala', 'Tehlike Bildirimi', 'İlk Yardım', 'Tıbbi Tedavi', 'Kayıp Gün (LTI)', 'Kısıtlı İş / Transfer (DART)', 'Maddi Hasar', 'Çevresel Olay', 'Ölüm',
  // Acil durum türü olaylar — kullanıcı isteği: "yangın vb. acil durum
  // olaylarını da seçebileyim" (İşyerlerinde Acil Durumlar Hakkında Yönetmelik'te
  // sayılan tehlike kaynaklarına paralel).
  'Yangın', 'Patlama', 'Doğal Afet (Deprem/Sel/Fırtına)', 'Gaz Kaçağı/Sızıntısı', 'Kimyasal Sızıntı/Dökülme', 'Sabotaj/Güvenlik Olayı', 'Tahliye', 'Diğer Acil Durum'
];
// Kullanıcı isteği: "olay tiplerini yeniden düzenle" + "ilk yardım vb. yerine
// iş kazası diyelim, ilk yardım onun altında bir seçenek olur" — listeler
// gruplu gösterilir, yaralanmalı tipler "İş Kazası – …" etiketiyle. Kayıtlı
// değerler (OLAY_TIPLERI) DEĞİŞMEZ: kurul LTI/DART istatistikleri bunlara bakar.
const OLAY_TIPI_GRUPLARI = [
  { baslik: 'Bildirim', tipler: ['Ramak Kala', 'Tehlike Bildirimi'] },
  // Kullanıcı isteği: "iş kazasından DART'ı çıkart" — yeni kayıtta seçilemez;
  // DART'lı eski kayıt düzenlenirken kendi değeri korunur (bkz. aşağıdaki
  // olayTipiSecenekleriHtml), istatistikler değişmez.
  { baslik: 'İş Kazası', tipler: ['İlk Yardım', 'Tıbbi Tedavi', 'Kayıp Gün (LTI)', 'Ölüm'] },
  { baslik: 'Hasar / Çevre', tipler: ['Maddi Hasar', 'Çevresel Olay'] },
  { baslik: 'Acil Durum', tipler: ['Yangın', 'Patlama', 'Gaz Kaçağı/Sızıntısı', 'Kimyasal Sızıntı/Dökülme', 'Doğal Afet (Deprem/Sel/Fırtına)', 'Sabotaj/Güvenlik Olayı', 'Tahliye', 'Diğer Acil Durum'] }
];

function olayTipiEtiketi(tip) {
  if (!tip) return '';
  return OLAY_KISI_ZORUNLU_TIPLERI.includes(tip) ? `İş Kazası – ${tip}` : tip;
}

// <optgroup>'lu seçenek HTML'i (form ve filtre ortak).
function olayTipiSecenekleriHtml(seciliDeger) {
  const kac = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const opt = t => `<option value="${kac(t)}" ${seciliDeger === t ? 'selected' : ''}>${kac(olayTipiEtiketi(t))}</option>`;
  const gruplu = new Set(OLAY_TIPI_GRUPLARI.flatMap(g => g.tipler));
  const LISTEDEN_KALDIRILAN = ['Kısıtlı İş / Transfer (DART)'];
  const digerleri = OLAY_TIPLERI.filter(t => !gruplu.has(t) && (!LISTEDEN_KALDIRILAN.includes(t) || seciliDeger === t));
  return OLAY_TIPI_GRUPLARI.map(g => `<optgroup label="${kac(g.baslik)}">${g.tipler.map(opt).join('')}</optgroup>`).join('')
    + (digerleri.length ? `<optgroup label="Diğer">${digerleri.map(opt).join('')}</optgroup>` : '');
}

const YARALANMA_TURLERI = ['Kesik/Sıyrık', 'Delinme/Batma', 'Ezilme', 'Burkulma', 'Çıkık', 'Kırık', 'Kas Zorlanması', 'Düşme', 'Kayma/Takılma', 'Çarpma/Vurma', 'Sıkışma', 'Amputasyon', 'Elektrik Çarpması', 'Patlama Basıncı', 'Yanık (Termal)', 'Yanık (Kimyasal)', 'Yanık (Elektrik)', 'Kimyasal Temas', 'Göz Teması', 'Solunum Maruziyeti', 'Gaz Maruziyeti', 'Toz Maruziyeti', 'Zehirlenme', 'Boğulma', 'İşitme Hasarı', 'Titreşim Kaynaklı Yaralanma', 'Kas-İskelet Sistemi Yaralanması', 'Bel İncinmesi', 'Boyun İncinmesi', 'Omuz Yaralanması', 'Diz Yaralanması', 'Alerjik Reaksiyon', 'Enfeksiyon/Biyolojik Maruziyet', 'Bayılma', 'Isı Stresi', 'Soğuk Maruziyeti', 'Psikolojik Travma', 'Ölümcül Yaralanma', 'Diğer'];
const OLAY_DURUMLARI = ['Açık', 'Kapalı'];

// Bu tiplerde bir yaralı/mağdur olması doğası gereği beklenir, bu yüzden
// "İlgili Personel" (Kişi Bilgileri) alanı zorunlu tutulur — diğer tiplerde
// (Ramak Kala, Maddi Hasar, Çevresel Olay ve tüm acil durum türleri: Yangın,
// Patlama, Doğal Afet, vb.) yaralanma olmayabilir, kullanıcı isteği gereği
// kişi girişi zorunlu değildir (bkz. validation.js olayKaydiDogrula).
const OLAY_KISI_ZORUNLU_TIPLERI = ['İlk Yardım', 'Tıbbi Tedavi', 'Kayıp Gün (LTI)', 'Kısıtlı İş / Transfer (DART)', 'Ölüm'];

// İş kazası/olay soruşturma raporlarında sık referans edilen İSG mevzuatı —
// kullanıcı isteği: serbest metin yerine listeden seçilsin (bkz. index.html
// "İlgili Mevzuat" bölümü + ui.js _mevzuatKutulariCiz). Kayıt hâlâ
// ilgiliMevzuat alanında satır satır (newline-join) string olarak tutulur
// (cikti.js/service.js zaten bu biçimi bekliyor) — liste dışı özel bir madde
// için formda ayrıca "Diğer" serbest metin kutusu bırakıldı.
const MEVZUAT_LISTESI = [
  '6331 Sayılı İş Sağlığı ve Güvenliği Kanunu',
  '4857 Sayılı İş Kanunu',
  '5510 Sayılı Sosyal Sigortalar ve Genel Sağlık Sigortası Kanunu (Md. 13-14, İş Kazası Bildirimi)',
  'İş Sağlığı ve Güvenliği Risk Değerlendirmesi Yönetmeliği',
  'İş Sağlığı ve Güvenliği Kurulları Hakkında Yönetmelik',
  'İş Güvenliği Uzmanlarının Görev, Yetki, Sorumluluk ve Eğitimleri Hakkında Yönetmelik',
  'İşyeri Hekimi ve Diğer Sağlık Personelinin Görev, Yetki, Sorumluluk ve Eğitimleri Hakkında Yönetmelik',
  'İş Sağlığı ve Güvenliği Hizmetleri Yönetmeliği',
  'Çalışanların İş Sağlığı ve Güvenliği Eğitimlerinin Usul ve Esasları Hakkında Yönetmelik',
  'İşyeri Bina ve Eklentilerinde Alınacak Sağlık ve Güvenlik Önlemlerine İlişkin Yönetmelik',
  'Kişisel Koruyucu Donanımların İşyerlerinde Kullanılması Hakkında Yönetmelik',
  'İş Ekipmanlarının Kullanımında Sağlık ve Güvenlik Şartlarına Dair Yönetmelik',
  'İş Sağlığı ve Güvenliğine İlişkin İşyeri Tehlike Sınıfları Tebliği',
  'İşyerlerinde Acil Durumlar Hakkında Yönetmelik',
  'Binaların Yangından Korunması Hakkında Yönetmelik',
  'Elle Taşıma İşleri Yönetmeliği',
  'Ekranlı Araçlarla Çalışmalarda Sağlık ve Güvenlik Önlemleri Hakkında Yönetmelik',
  'Çalışanların Gürültü ile İlgili Risklerden Korunmalarına Dair Yönetmelik',
  'Çalışanların Titreşimle İlgili Risklerden Korunmalarına Dair Yönetmelik',
  'Kimyasal Maddelerle Çalışmalarda Sağlık ve Güvenlik Önlemleri Hakkında Yönetmelik',
  'Kanserojen veya Mutajen Maddelerle Çalışmalarda Sağlık ve Güvenlik Önlemleri Hakkında Yönetmelik',
  'Tozla Mücadele Yönetmeliği',
  'Biyolojik Etkenlere Maruziyet Risklerinin Önlenmesi Hakkında Yönetmelik',
  'Patlayıcı Ortamların Tehlikelerinden Çalışanların Korunması Hakkında Yönetmelik',
  'Asbestle Çalışmalarda Sağlık ve Güvenlik Önlemleri Hakkında Yönetmelik',
  'Yapı İşlerinde İş Sağlığı ve Güvenliği Yönetmeliği',
  'Maden İşyerlerinde İş Sağlığı ve Güvenliği Yönetmeliği',
  'Geçici veya Belirli Süreli İşlerde İş Sağlığı ve Güvenliği Hakkında Yönetmelik',
  'Gebe veya Emziren Kadınların Çalıştırılma Şartlarıyla Emzirme Odaları ve Çocuk Bakım Yurtlarına Dair Yönetmelik',
  'Çocuk ve Genç İşçilerin Çalıştırılma Usul ve Esasları Hakkında Yönetmelik',
  'Sağlık Kuralları Bakımından Günde Ancak Yedi Buçuk Saat veya Daha Az Çalışılması Gereken İşler Hakkında Yönetmelik',
  'İşyeri Sağlık ve Güvenlik Birimleri ile Ortak Sağlık ve Güvenlik Birimleri Hakkında Yönetmelik'
];
const AKSIYON_DURUMLARI = ['Açık', 'Devam', 'Tamamlandı', 'İptal'];

function bugunIso() {
  return new Date().toISOString().slice(0, 10);
}

function sonrakiNoUret(onEk, mevcutListe, alanAdi) {
  let maks = 0;
  mevcutListe.forEach(item => {
    const m = String(item[alanAdi] || '').match(/(\d+)$/);
    if (m) maks = Math.max(maks, parseInt(m[1], 10));
  });
  return onEk + String(maks + 1).padStart(4, '0');
}

// Kayıt numarası formatı: "KZ01/2026" — sıra numarası + yıl. Yıl değiştiğinde
// (bkz. aşağıda olay türüne göre ön ek)
// sıra otomatik olarak 1'den başlar (sadece o yıla ait "/YYYY" son ekiyle
// biten mevcut kayıtlar sayılır) — kullanıcı isteği: "kaza numaralansın
// KZ01/2026 yani yıl ve kaçıncı kaza olduğunu da gösterelim".
//
// 2026-12-10 kullanıcı isteği: liste İş Kazası / Ramak Kala / Tehlike
// Bildirimi / Diğer sekmelerine ayrıldığı için her tür KENDİ sırasıyla
// numaralanır: KZ01/2026 (iş kazası), RK01/2026 (ramak kala), TB01/2026
// (tehlike bildirimi), OL01/2026 (maddi hasar, çevre, acil durum). Yıl, olayın
// tarihinden (kazaTarihi) alınır; tarih yoksa içinde bulunulan yıl.
function olayNoOnEki(olayTipi) {
  if (OLAY_KISI_ZORUNLU_TIPLERI.includes(olayTipi)) return 'KZ';
  if (olayTipi === 'Ramak Kala') return 'RK';
  if (olayTipi === 'Tehlike Bildirimi') return 'TB';
  return 'OL';
}

function _olayNoYili(tarih) {
  const m = /^(\d{4})-/.exec(String(tarih || ''));
  return m ? m[1] : String(new Date().getFullYear());
}

// Otomatik biçimdeki numarayı çözer: { onEk, sira, yil } ya da null (elle
// yazılmış serbest numara).
function olayNoCoz(kayitNo) {
  const m = /^([A-Z]{2})(\d+)\/(\d{4})$/.exec(String(kayitNo || '').trim());
  return m ? { onEk: m[1], sira: parseInt(m[2], 10), yil: m[3] } : null;
}

function olayNoBicimle(onEk, sira, yil) {
  return onEk + String(sira).padStart(2, '0') + '/' + yil;
}

function sonrakiKayitNoUret(mevcutListe, olayTipi, tarih) {
  const onEk = olayNoOnEki(olayTipi || 'İlk Yardım');
  const yil = _olayNoYili(tarih);
  let maks = 0;
  (mevcutListe || []).forEach(item => {
    const c = olayNoCoz(item && item.kayitNo);
    if (c && c.onEk === onEk && c.yil === yil && c.sira > maks) maks = c.sira;
  });
  return olayNoBicimle(onEk, maks + 1, yil);
}

// Bir kaydın numarası, türü/tarihi değiştiğinde hâlâ uyuyor mu? Elle yazılmış
// (otomatik biçimde olmayan) numaralar her zaman "uyuyor" sayılır.
function olayNoTuruneUyuyorMu(kayitNo, olayTipi, tarih) {
  const c = olayNoCoz(kayitNo);
  if (!c) return true;
  return c.onEk === olayNoOnEki(olayTipi) && c.yil === _olayNoYili(tarih);
}

// Geriye dönük yeniden numaralandırma planı: her tür ve yıl için olay
// tarihine (sonra saatine, sonra oluşturulma zamanına) göre 1'den başlayarak.
// Elle yazılmış serbest numaralar da (ör. eski "KZ-2026-001") bu düzene alınır.
// Döner: [{ id, eski, yeni }] — yalnızca değişecek olanlar.
function olayNumaralandirmaPlani(liste) {
  const gruplar = {};
  (liste || []).forEach(k => {
    if (!k || !k.id) return;
    const anahtar = olayNoOnEki(k.olayTipi) + '|' + _olayNoYili(k.kazaTarihi);
    (gruplar[anahtar] = gruplar[anahtar] || []).push(k);
  });
  const sirala = k => [String(k.kazaTarihi || '9999-99-99'), String(k.kazaSaati || '99:99'), String(k.olusturmaTarihi || '')].join('|');
  const plan = [];
  Object.keys(gruplar).forEach(anahtar => {
    const [onEk, yil] = anahtar.split('|');
    gruplar[anahtar]
      .slice()
      .sort((a, b) => sirala(a).localeCompare(sirala(b)))
      .forEach((k, i) => {
        const yeni = olayNoBicimle(onEk, i + 1, yil);
        if ((k.kayitNo || '') !== yeni) plan.push({ id: k.id, eski: k.kayitNo || '', yeni, olayTipi: k.olayTipi, tarih: k.kazaTarihi || '' });
      });
  });
  return plan;
}

// Uygunsuzluk (Düzeltici/Önleyici Faaliyet) satırı — alan adları gerçek
// Uygunsuzluk modülüyle (modules/uygunsuzluk/model.js) bilerek aynı tutuldu
// (baslik/duzelticiFaaliyet) ki her satır otomatik aktarılırken (bkz.
// service.js -> _aksiyonlariUygunsuzluguYaz) hem kavramsal hem isim olarak
// gerçek bir uygunsuzluk kaydıyla birebir örtüşsün.
function aksiyonOlustur(veriler) {
  return {
    id: veriler.id || rastgeleId(),
    // veriler.bulgu / veriler.faaliyet: bu alanlar "baslik"/"duzelticiFaaliyet"
    // olarak yeniden adlandırılmadan ÖNCE (bu oturumda) kaydedilmiş gerçek
    // kayıtlarda hâlâ eski adlarla duruyor — geriye dönük uyumluluk için
    // düşülür, yoksa o kayıtlar açılırken "Cannot read properties of
    // undefined (reading 'replace')" hatasıyla Düzenle'nin çökmesine sebep olur.
    baslik: (veriler.baslik || veriler.bulgu || '').trim(),
    duzelticiFaaliyet: (veriler.duzelticiFaaliyet || veriler.faaliyet || '').trim(),
    sorumlu: (veriler.sorumlu || '').trim(),
    termin: veriler.termin || '',
    durum: veriler.durum || 'Açık',
    kanit: (veriler.kanit || '').trim(),
    // Kullanıcı isteği: kanıt yanına fotoğraf — satırın kanıt/kapanış fotoğrafı (tek fotoğraf).
    kanitFoto: veriler.kanitFoto || '',
    // Rapor iyileştirmesi (2026-12-09): önlemin kontrol hiyerarşisindeki yeri
    // ve önlemin işe yarayıp yaramadığının kontrol edildiği tarih.
    onlemTuru: (veriler.onlemTuru || '').trim(),
    etkinlikKontrolTarihi: veriler.etkinlikKontrolTarihi || ''
  };
}

// Kontrol hiyerarşisi (en etkiliden en aza) — raporda önlem türü sütunu.
const ONLEM_TURLERI = ['Ortadan Kaldırma', 'İkame', 'Mühendislik Önlemi', 'İdari Önlem', 'KKD'];

// Olayın risk değerlendirmesiyle ilişkisi (raporda "Risk Değerlendirmesiyle İlişki").
const RISK_ILISKI_SECENEKLERI = [
  'Risk değerlendirmesinde tanımlı, önlemler yeterli',
  'Risk değerlendirmesinde tanımlı, önlemler yetersiz — revizyon gerekli',
  'Risk değerlendirmesinde tanımlı değil — eklendi',
  'Risk değerlendirmesinde tanımlı değil — eklenmesi gerekli'
];

// Raporun dağıtılacağı yerler için varsayılan öneri.
const OLAY_VARSAYILAN_DAGITIM = 'İşveren / İşveren Vekili\nİSG Kurulu\nİlgili Bölüm Yöneticisi\nÇalışan Temsilcisi';

// Olay Kronolojisi satırı (saat + gelişme) — kaza anına kadarki ve sonraki
// dakika dakika gelişmeleri tutar.
function kronolojiSatiriOlustur(veriler) {
  return {
    id: veriler.id || rastgeleId(),
    saat: (veriler.saat || '').trim(),
    gelisme: (veriler.gelisme || '').trim()
  };
}

// Tanık ifadesi satırı.
function tanikOlustur(veriler) {
  return {
    id: veriler.id || rastgeleId(),
    adSoyad: (veriler.adSoyad || '').trim(),
    unvan: (veriler.unvan || '').trim(),
    ifade: (veriler.ifade || '').trim()
  };
}

// Kullanıcı isteği: "iş kazaları için birden fazla ekip üyesi ekleyebilmeliyim".
function olayEkipUyesiOlustur(veriler) {
  return {
    id: veriler.id || rastgeleId(),
    adSoyad: (veriler.adSoyad || '').trim(),
    unvan: (veriler.unvan || '').trim()
  };
}

// Eski kayıtlarda tek üye ekipUyesiAdi/ekipUyesiUnvan alanlarında duruyor.
function olayEkipUyeleriniGetir(k) {
  if (Array.isArray(k.ekipUyeleri)) return k.ekipUyeleri.map(u => olayEkipUyesiOlustur(u));
  return k.ekipUyesiAdi || k.ekipUyesiUnvan ? [olayEkipUyesiOlustur({ adSoyad: k.ekipUyesiAdi, unvan: k.ekipUyesiUnvan })] : [];
}

function olayKaydiOlustur(veriler) {
  return {
    id: veriler.id || rastgeleId(),
    kayitNo: veriler.kayitNo || '',

    olayTipi: veriler.olayTipi || 'Ramak Kala',
    kazaTarihi: veriler.kazaTarihi || '',
    kazaSaati: veriler.kazaSaati || '',
    bolum: (veriler.bolum || '').trim(),
    // Kullanıcı isteği: "bir de kazanın olduğu bölüm olsun, seçmeli yine" —
    // çalışanın bölümünden ayrı; ikisi de standart bölüm listesinden seçilir,
    // Olay Yeri (kazaYeri) ayrıntılı serbest metin olarak kalır.
    kazaBolumu: (veriler.kazaBolumu || '').trim(),
    kazaYeri: (veriler.kazaYeri || '').trim(),
    // Olay yeri fotoğrafları — en fazla 3 (bkz. kurul modülündeki kararFotoEk
    // ile aynı desen); kurul toplantısına "iş kazası" olarak çekilen olaylarda
    // bu fotoğraflar toplantı raporunda da gösterilir (bkz. kurul/service.js
    // toplantiOlaylariniGetir + kurul/cikti.js).
    olayYeriFotograflari: Array.isArray(veriler.olayYeriFotograflari) ? veriler.olayYeriFotograflari.slice(0, 3) : [],

    personelId: veriler.personelId || '',
    // Personel başka bir firmadan (aynı kullanıcının yönettiği) seçildiyse o
    // firmanın id'sini tutar; kendi firmasından seçildiyse boştur. Personel
    // kayıtları firma-bağımsız DEĞİLDİR (tenantAnahtar ile izole) — bu alan
    // olmadan hangi firmanın personel listesinde arama yapılacağı bilinemez.
    personelFirmaId: (veriler.personelFirmaId || '').trim(),
    adSoyad: (veriler.adSoyad || '').trim(),
    sicilNo: (veriler.sicilNo || '').trim(),
    gorev: (veriler.gorev || '').trim(),
    iseGirisTarihi: veriler.iseGirisTarihi || '',
    magdurYasi: veriler.magdurYasi === '' || veriler.magdurYasi == null ? null : Number(veriler.magdurYasi),

    yaralanmaTuru: veriler.yaralanmaTuru || '',
    yaralananUzuv: (veriler.yaralananUzuv || '').trim(),
    kayipGun: veriler.kayipGun === '' || veriler.kayipGun == null ? null : Number(veriler.kayipGun),
    dartGun: veriler.dartGun === '' || veriler.dartGun == null ? null : Number(veriler.dartGun),

    tehlikeliMadde: (veriler.tehlikeliMadde || '').trim(),
    tanikSayisi: veriler.tanikSayisi === '' || veriler.tanikSayisi == null ? null : Number(veriler.tanikSayisi),

    isTanimi: (veriler.isTanimi || '').trim(),
    aciklama: (veriler.aciklama || '').trim(),
    potansiyelSonuc: (veriler.potansiyelSonuc || '').trim(),

    kronoloji: Array.isArray(veriler.kronoloji) ? veriler.kronoloji.map(kronolojiSatiriOlustur) : [],
    tanikIfadeleri: Array.isArray(veriler.tanikIfadeleri) ? veriler.tanikIfadeleri.map(tanikOlustur) : [],

    fkO: veriler.fkO || '',
    fkF: veriler.fkF || '',
    fkS: veriler.fkS || '',

    // 5N1K (Ne/Nerede/Ne Zaman/Kim/Nasıl/Neden) — gerçek kaza araştırma
    // raporlarında standart kök neden tekniği; eski ayrı "5 Neden" + serbest
    // doğrudan/temel neden alanlarının yerini alır.
    analizNe: (veriler.analizNe || '').trim(),
    analizNerede: (veriler.analizNerede || '').trim(),
    analizNeZaman: (veriler.analizNeZaman || '').trim(),
    analizKim: (veriler.analizKim || '').trim(),
    analizNasil: (veriler.analizNasil || '').trim(),
    analizNeden: (veriler.analizNeden || '').trim(),

    // Satır satır (her satır bir mevzuat/madde) serbest metin — sabit bir
    // listeye zorlamak yerine soruşturmacının ilgili gördüğü maddeleri
    // yazmasına izin verir.
    ilgiliMevzuat: (veriler.ilgiliMevzuat || '').trim(),

    // .map(aksiyonOlustur) İLE — ham diziyi olduğu gibi geçirmek DEĞİL: her
    // satır kendi normalize/varsayılan-doldurma mantığından (ve yukarıdaki
    // eski alan adı uyumluluğundan) geçmeli, yoksa eski satırlarda ".baslik"
    // gibi alanlar undefined kalıp arayüzde çökmeye yol açar.
    aksiyonlar: Array.isArray(veriler.aksiyonlar) ? veriler.aksiyonlar.map(aksiyonOlustur) : [],

    // Rapor iyileştirmesi (2026-12-09) — neden analizinin ayrıştırılması:
    // doğrudan nedenler (güvensiz davranış / güvensiz durum) ve kök neden
    // (yönetim sistemindeki eksiklik). 5N1K alanları olduğu gibi kalır.
    guvensizDavranis: (veriler.guvensizDavranis || '').trim(),
    guvensizDurum: (veriler.guvensizDurum || '').trim(),
    kokNeden: (veriler.kokNeden || '').trim(),

    // Yasal bildirim ve sağlık süreci (iş kazası tiplerinde formda görünür).
    sgkBildirimTarihi: veriler.sgkBildirimTarihi || '',
    saglikKurulusu: (veriler.saglikKurulusu || '').trim(),
    iseDonusTarihi: veriler.iseDonusTarihi || '',

    // Risk değerlendirmesiyle ilişki.
    riskIliskisi: (veriler.riskIliskisi || '').trim(),
    riskNoBaglanti: (veriler.riskNoBaglanti || '').trim(),

    // Ramak kala / tehlike bildiriminde bildiren kişiye dönüş.
    geriBildirimTarihi: veriler.geriBildirimTarihi || '',
    geriBildirimNotu: (veriler.geriBildirimNotu || '').trim(),

    sonucDegerlendirme: (veriler.sonucDegerlendirme || '').trim(),

    // Raporun dağıtımı (satır satır) ve ek listesi (satır satır).
    dagitim: (veriler.dagitim || '').trim(),
    ekler: (veriler.ekler || '').trim(),

    // Rapor üst bilgisi / imza alanları (Hazırlayan, Soruşturma Ekibi Üyesi,
    // Onaylayan) — gerçek rapor örneğindeki 3 imzalı kapanış formatı.
    hazirlayanAdi: (veriler.hazirlayanAdi || '').trim(),
    hazirlayanUnvan: (veriler.hazirlayanUnvan || '').trim(),
    ekipUyeleri: olayEkipUyeleriniGetir(veriler),
    onaylayanAdi: (veriler.onaylayanAdi || '').trim(),
    onaylayanUnvan: (veriler.onaylayanUnvan || '').trim(),
    kazaSinifi: (veriler.kazaSinifi || '').trim(),
    sorusturmaBaslangic: veriler.sorusturmaBaslangic || '',
    sorusturmaBitis: veriler.sorusturmaBitis || '',

    kapanisTarihi: veriler.kapanisTarihi || '',
    durum: veriler.durum || 'Açık',

    // Kullanıcı isteği: "üretilen ör. olay araştırma raporu imzalı pdf
    // halini yükleyebileyim" — ıslak imzalı/taranmış rapor (bkz.
    // core/belge-yukle.js).
    imzaliBelgeUrl: veriler.imzaliBelgeUrl || '',

    olusturmaTarihi: veriler.olusturmaTarihi || new Date().toISOString()
  };
}

// Kayıt tipine göre Fine-Kinney puanı (fkRP) hesaplar; O/F/S boşsa null döner.
function fineKinneyPuaniHesapla(kayit) {
  if (!kayit.fkO || !kayit.fkF || !kayit.fkS) return null;
  return riskPuaniHesapla(kayit.fkO, kayit.fkF, kayit.fkS);
}

const CALISMA_SAATI_AY_ANAHTARLARI = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
const CALISMA_SAATI_AY_ADLARI = { '01': 'Ocak', '02': 'Şubat', '03': 'Mart', '04': 'Nisan', '05': 'Mayıs', '06': 'Haziran', '07': 'Temmuz', '08': 'Ağustos', '09': 'Eylül', '10': 'Ekim', '11': 'Kasım', '12': 'Aralık' };

// Kullanıcının paylaştığı gerçek 2025 (12 ay) ve 2026 (Ocak-Haziran gerçek,
// Temmuz-Aralık henüz gerçekleşmediği için tahmini) BAGFAŞ+SERVİS+TEKNİK
// toplam çalışma saatleri -- kaza sıklık/ağırlık oranı hesaplarında "toplam
// sayı" (departman ayrımı olmadan) dikkate alınır (kullanıcı isteği: "bagfaş,
// servis ve tekniğin toplamını dikkate al"). Tahmini aylar, gerçekleşen
// Ocak-Haziran 2026 toplamının aynı dönem 2025 toplamına oranı (~%6 artış)
// 2025'in Temmuz-Aralık aylarına uygulanarak hesaplandı (kullanıcı isteği:
// "olmayan aylar için bu doğrultuda hazırlık yap, tahmini bişeyler yaz").
// Ayarlar ekranında gerçek veri girildikçe üzerine yazılabilir.
const CALISMA_SAATI_VARSAYILAN = {
  '2025': {
    '01': { saat: 50632.5, tahmini: false }, '02': { saat: 50557.5, tahmini: false },
    '03': { saat: 48525.0, tahmini: false }, '04': { saat: 48247.5, tahmini: false },
    '05': { saat: 46410.0, tahmini: false }, '06': { saat: 45645.0, tahmini: false },
    '07': { saat: 48795.0, tahmini: false }, '08': { saat: 47310.0, tahmini: false },
    '09': { saat: 51525.0, tahmini: false }, '10': { saat: 54022.5, tahmini: false },
    '11': { saat: 51795.0, tahmini: false }, '12': { saat: 55327.5, tahmini: false }
  },
  '2026': {
    '01': { saat: 52500.0, tahmini: false }, '02': { saat: 51487.5, tahmini: false },
    '03': { saat: 52980.0, tahmini: false }, '04': { saat: 54960.0, tahmini: false },
    '05': { saat: 45555.0, tahmini: false }, '06': { saat: 49957.5, tahmini: false },
    '07': { saat: 51726.5, tahmini: true }, '08': { saat: 50152.0, tahmini: true },
    '09': { saat: 54620.5, tahmini: true }, '10': { saat: 57267.5, tahmini: true },
    '11': { saat: 54907.0, tahmini: true }, '12': { saat: 58651.5, tahmini: true }
  }
};

// Aylık çalışma saati tablosundan (bkz. CALISMA_SAATI_VARSAYILAN ile aynı
// şekil, ayarlarda saklanan gerçek değer), istenirse belirli bir aya kadar
// (YTD) olmak üzere toplamı hesaplar.
function calismaSaatiYilToplamiHesapla(ayVerileri, sonAyDahil) {
  if (!ayVerileri) return 0;
  return Object.keys(ayVerileri)
    .filter(ay => !sonAyDahil || ay <= sonAyDahil)
    .reduce((t, ay) => t + (Number((ayVerileri[ay] && ayVerileri[ay].saat) || 0)), 0);
}

// OSHA benzeri standart iş güvenliği oranları (yıllık çalışılan saate göre).
// TRIR: Toplam Kayıt Edilebilir Olay Oranı, LTIFR: Kayıp Günlü Olay Sıklık Oranı,
// Şiddet Oranı: kayıp gün / çalışılan saat, DART Oranı: LTI+DART / çalışılan saat.
function guvenlikOranlariniHesapla(kayitlar, yillikCalismaSaati) {
  const saat = Number(yillikCalismaSaati || 0);
  const sayac = (tip) => kayitlar.filter(k => k.olayTipi === tip).length;

  // Kayıp günü > 0 olan DART / Tıbbi Tedavi kazaları da kayıp günlü (LTI) sayılır
  // (bkz. core/kaza-istatistik.js kazaKayipGunluMu); toplam kaza sayısı değişmez.
  const gunlu = k => Number(k.kayipGun) > 0;
  const lti = kayitlar.filter(k => k.olayTipi === 'Kayıp Gün (LTI)' || (['Kısıtlı İş / Transfer (DART)', 'Tıbbi Tedavi'].includes(k.olayTipi) && gunlu(k))).length;
  const dart = kayitlar.filter(k => k.olayTipi === 'Kısıtlı İş / Transfer (DART)' && !gunlu(k)).length;
  const tibbi = kayitlar.filter(k => k.olayTipi === 'Tıbbi Tedavi' && !gunlu(k)).length;
  const olum = sayac('Ölüm');
  const ilkYardim = sayac('İlk Yardım');
  const ramakKala = sayac('Ramak Kala');
  const kayitEdilebilir = lti + dart + tibbi + olum;
  const toplamKayipGun = kayitlar.reduce((t, k) => t + (k.kayipGun || 0), 0);

  return {
    lti, dart, tibbi, olum, ilkYardim, ramakKala,
    kayitEdilebilir,
    toplamKayipGun,
    TRIR: saat ? (kayitEdilebilir * 200000) / saat : 0,
    LTIFR: saat ? (lti * 1000000) / saat : 0,
    siddetOrani: saat ? (toplamKayipGun * 1000000) / saat : 0,
    DARTOrani: saat ? ((lti + dart) * 200000) / saat : 0
  };
}
