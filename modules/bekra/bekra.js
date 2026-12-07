// SEVESO / BEKRA modülü — veri, eşik değerleri, toplama kuralı ve denetim listesi.
// Büyük Endüstriyel Kazaların Önlenmesi ve Etkilerinin Azaltılması Hakkında
// Yönetmelik (RG 02.03.2019/30702) Ek-1 eşik miktarları (ton).
// Firma bazlı izole anahtarlar: bekra_ayar (nesne), bekra_dokumanlar,
// bekra_maddeler, bekra_denetim (diziler).

function bugunIso() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// Ek-1 Bölüm 1 (tehlike kategorileri) ve Bölüm 2 (adlandırılmış maddeler).
// grup: toplama kuralında hangi toplama(lar)a girer — H: sağlık, P: fiziksel, E: çevre.
const BEKRA_KATALOG = [
  { kod: 'H1', ad: 'H1 – Akut toksik Kategori 1 (tüm maruziyet yolları)', alt: 5, ust: 20, grup: 'H' },
  { kod: 'H2', ad: 'H2 – Akut toksik Kat.2 (tüm yollar) / Kat.3 (soluma)', alt: 50, ust: 200, grup: 'H' },
  { kod: 'H3', ad: 'H3 – BHOT tek maruziyet Kategori 1', alt: 50, ust: 200, grup: 'H' },
  { kod: 'P1a', ad: 'P1a – Patlayıcılar', alt: 10, ust: 50, grup: 'P' },
  { kod: 'P1b', ad: 'P1b – Patlayıcılar (Bölme 1.4)', alt: 50, ust: 200, grup: 'P' },
  { kod: 'P2', ad: 'P2 – Alevlenir gazlar Kat.1 veya 2', alt: 10, ust: 50, grup: 'P' },
  { kod: 'P3a', ad: 'P3a – Alevlenir aerosoller (alevlenir gaz/sıvı içeren, net)', alt: 150, ust: 500, grup: 'P' },
  { kod: 'P3b', ad: 'P3b – Alevlenir aerosoller (diğer, net)', alt: 5000, ust: 50000, grup: 'P' },
  { kod: 'P4', ad: 'P4 – Oksitleyici gazlar Kat.1', alt: 50, ust: 200, grup: 'P' },
  { kod: 'P5a', ad: 'P5a – Alevlenir sıvılar (Kat.1; kaynama noktası üstünde tutulan Kat.2-3)', alt: 10, ust: 50, grup: 'P' },
  { kod: 'P5b', ad: 'P5b – Alevlenir sıvılar (özel koşullarda Kat.2-3)', alt: 50, ust: 200, grup: 'P' },
  { kod: 'P5c', ad: 'P5c – Alevlenir sıvılar Kat.2 veya 3', alt: 5000, ust: 50000, grup: 'P' },
  { kod: 'P6a', ad: 'P6a – Kendiliğinden tepkimeye girenler / organik peroksitler Tip A-B', alt: 10, ust: 50, grup: 'P' },
  { kod: 'P6b', ad: 'P6b – Kendiliğinden tepkimeye girenler / organik peroksitler Tip C-F', alt: 50, ust: 200, grup: 'P' },
  { kod: 'P7', ad: 'P7 – Piroforik sıvılar ve katılar Kat.1', alt: 50, ust: 200, grup: 'P' },
  { kod: 'P8', ad: 'P8 – Oksitleyici sıvılar ve katılar Kat.1-3', alt: 50, ust: 200, grup: 'P' },
  { kod: 'E1', ad: 'E1 – Sucul ortam için tehlikeli akut 1 / kronik 1', alt: 100, ust: 200, grup: 'E' },
  { kod: 'E2', ad: 'E2 – Sucul ortam için tehlikeli kronik 2', alt: 200, ust: 500, grup: 'E' },
  { kod: 'O1', ad: 'O1 – EUH014 (su ile şiddetli tepkime)', alt: 100, ust: 500, grup: '' },
  { kod: 'O2', ad: 'O2 – Su ile temasında alevlenir gaz çıkaran Kat.1', alt: 100, ust: 500, grup: 'P' },
  { kod: 'O3', ad: 'O3 – EUH029 (su ile temasta toksik gaz)', alt: 50, ust: 200, grup: 'H' },
  { kod: 'N-AMONYAK', ad: 'Amonyak, susuz', alt: 50, ust: 200, grup: 'HPE', cas: '7664-41-7' },
  { kod: 'N-AN1', ad: 'Amonyum nitrat (kendiliğinden ısınarak bozunabilen gübre)', alt: 5000, ust: 10000, grup: 'P' },
  { kod: 'N-AN2', ad: 'Amonyum nitrat (gübre sınıfı, yüksek azotlu)', alt: 1250, ust: 5000, grup: 'P' },
  { kod: 'N-AN3', ad: 'Amonyum nitrat (teknik sınıf)', alt: 350, ust: 2500, grup: 'P' },
  { kod: 'N-AN4', ad: 'Amonyum nitrat (spesifikasyon dışı / iade malzeme)', alt: 10, ust: 50, grup: 'P' },
  { kod: 'N-H2', ad: 'Hidrojen', alt: 5, ust: 50, grup: 'P', cas: '1333-74-0' },
  { kod: 'N-LPG', ad: 'Sıvılaştırılmış alevlenir gazlar Kat.1-2 (LPG dahil) ve doğal gaz', alt: 50, ust: 200, grup: 'P' },
  { kod: 'N-PETROL', ad: 'Petrol ürünleri ve alternatif yakıtlar (benzin, motorin, fuel oil vb.)', alt: 2500, ust: 25000, grup: 'PE' },
  { kod: 'N-KLOR', ad: 'Klor', alt: 10, ust: 25, grup: 'HE', cas: '7782-50-5' },
  { kod: 'N-OKSIJEN', ad: 'Oksijen', alt: 200, ust: 2000, grup: 'P', cas: '7782-44-7' },
  { kod: 'N-METANOL', ad: 'Metanol', alt: 500, ust: 5000, grup: 'HP', cas: '67-56-1' },
  { kod: 'N-SO3', ad: 'Kükürt trioksit', alt: 15, ust: 75, grup: 'H', cas: '7446-11-9' },
  { kod: 'N-H2S', ad: 'Hidrojen sülfür', alt: 5, ust: 20, grup: 'HPE', cas: '7783-06-4' },
  { kod: 'N-HCL', ad: 'Hidrojen klorür (sıvılaştırılmış gaz)', alt: 25, ust: 250, grup: 'H', cas: '7647-01-0' },
  { kod: 'N-ASETILEN', ad: 'Asetilen', alt: 5, ust: 50, grup: 'P', cas: '74-86-2' },
  { kod: 'DIGER', ad: 'Diğer (eşikleri elle girin)', alt: '', ust: '', grup: '' }
];
function bekraKatalogBul(kod) { return BEKRA_KATALOG.find(k => k.kod === kod) || null; }

// İşyerlerinden istenen belgeler — ÇSGB BEKRA denetimi 2025 listesi.
const BEKRA_DENETIM_2025 = [
  'Güvenlik Raporu veya Büyük Kaza Önleme Politika Belgesi ve tüm ekleri',
  'Büyük Kaza Senaryo Dokümanı ve tüm ekleri',
  'Son BEKRA bildirimi',
  'İşyerinde proses güvenliğini sağlamak amacıyla alınan önlemlere yönelik özet bilgi',
  'Büyük endüstriyel kazaların önlenmesine yönelik çalışanlara verilen eğitim belgeleri',
  'Çalışan sayısı (erkek, kadın, genç, çırak, stajyer, yabancı)',
  'Güncel çalışan listesi (ad-soyad / TC Kimlik No / görevi / çalıştığı bölüm)',
  'İmza sirküleri / vekaletname (1 adet fotokopi)',
  'İş akış şeması (1 adet fotokopi)',
  'Kapasite raporu (1 adet fotokopi)',
  'Genel risk değerlendirmesi',
  'Çalışan temsilcisi seçim / atama evrakları',
  'En son İSG kurulu toplantı tutanağı (50 ve üzeri çalışanı olan işyerleri)',
  'İSG uzmanı, işyeri hekimi ve DSP sözleşme detay raporu (İSG-KATİP çıktısı)',
  'Onaylı defter',
  'Son iki yılda meydana gelen iş kazası sayısı ve kayıp iş günü sayısı',
  'Kimya işyerlerinde kimyasal risk değerlendirmesi – depolama matrisi',
  'Kullanılan ve üretilen kimyasallara ait Türkçe Güvenlik Bilgi Formları',
  'Tehlikeli kimyasallarla çalışmalara ilişkin çalışan ve temsilcilerine verilen eğitim kayıtları',
  'Tehlikeli kimyasallara ilişkin bilgiler ile acil durum müdahale ve tahliye prosedürleri',
  'Acil durum planı',
  'Tahliye planı / kroki (acil durum ekipmanları, ilkyardım malzemeleri, kaçış yolları, toplanma yerleri, uyarı sistemleri; görevliler ve iletişim bilgileri; acil durum irtibat numaraları; özel riskli bölümler; elektrik ve gaz kesme noktaları, vanalar)',
  'En son yapılan acil durum tatbikatının raporu',
  'Destek elemanı görevlendirmeleri ve eğitimleri',
  'İş izinleri (kapalı alan, ateşli çalışma vb. örnek izinler) ve iş izin prosedürü / talimatları',
  'Riskli operasyonlar için güvenli çalışma prosedürleri / talimatları (SOP-SSOW)',
  'Çalışanların kişisel maruziyet ölçümlerine ilişkin kayıtlar (VOC, ağır metal, toz vb.)',
  'KKD Yönetmeliğine göre kişisel koruyucu donanım risk değerlendirmesi',
  'Çalışanlara verilen KKD zimmet formları (örnekleme)',
  'Patlamadan korunma dokümanı',
  'Patlamadan korunma konusunda çalışanlara verilen İSG eğitimi kayıtları',
  'Exproof ekipman listesi',
  'Exproof ekipmanların muayene uygunluk belgeleri (TS EN 60079)',
  'Exproof ekipman kontrolünü yapan yetkilinin yetkinlik belgesi (60079 serisi)',
  'Tesisat projeleri (yangın mekanik, yangın algılama-uyarı, havalandırma, elektrik iç tesisat, topraklama, yıldırımdan korunma)',
  'Elektrik iç tesisatı periyodik kontrol raporu',
  'Topraklama tesisatı periyodik kontrol raporu (makine-ekipman ve patlayıcı ortamlarda metal yüzey, kapı, raf gövde topraklamaları dahil)',
  'Kaçak akım rölesi açma testi kontrol raporu',
  'Yıldırımdan korunma tesisatı periyodik kontrol raporları',
  'Yıldırımdan korunma tesisatı etki alanı projesi (tüm tesisi kapsayan)',
  'Transformatör periyodik kontrol raporları',
  'Katodik koruma ölçüm raporu',
  'Jeneratör periyodik kontrol raporları',
  'Akümülatör / UPS periyodik kontrol raporu',
  'Havalandırma sistemlerinin periyodik kontrol raporu',
  'Yangın algılama ve uyarı sistemleri kontrol raporları (duman, alev, ısı dedektörü vb.)',
  'Yangın söndürme sistemleri periyodik kontrol raporları (yangın suyu deposu, pompa performans testleri, sabit boru tesisatı, sprinkler, yangın dolapları, hidrant vb.)',
  'Portatif yangın söndürücü periyodik kontrol raporları',
  'Basınçlı hava ve gaz tankları periyodik kontrol raporları',
  'Kapalı genleşme tankları periyodik kontrol raporları',
  'Boyler ve akümülasyon tankları periyodik kontrol raporları',
  'Boyama makinaları (kazanları) periyodik kontrol raporları',
  'Buharlı pişirme kazanları periyodik kontrol raporları',
  'Otoklav periyodik kontrol raporları',
  'Kriyojenik tankların periyodik kontrol raporları',
  'Atmosferik (bombeli yatay/dikey silindirik, prizmatik, çelik veya termoplastik) tehlikeli sıvı depolama tankı periyodik kontrol raporları',
  'Atmosferik, dik, silindirik, yer üstü, kaynaklı çelik tehlikeli sıvı depolama tankları periyodik kontrol raporları',
  'Buhar ve kızgın su kazanları, ısıtma kazanları, kızgın yağ kazanları periyodik kontrol raporları',
  'Emniyet valfi testi gereken ekipmanlar (LPG tankı, buhar/kızgın su kazanı, kriyojenik tank vb.) için emniyet valfi kontrol raporları',
  'Sabit gaz algılama cihazlarının yer ve sayılarını gösteren belgeler',
  'Seyyar ve sabit gaz algılama cihazlarının kalibrasyon belgeleri',
  'Seviye, sıcaklık, basınç ölçüm cihazlarının sayı ve yerlerini gösteren belgeler',
  'Seviye, sıcaklık, basınç ölçüm cihazlarının kalibrasyon / doğrulama belgeleri',
  'Makine ve boru hatlarındaki ESD sistemleri, aktüatörlü vana, emniyet ventili vb. kritik ekipman kontrol belgeleri',
  'Sıvı oksijen, argon, azot depolama tanklarının güvenlik mesafelerini gösteren yerleşim planı (varsa)',
  'Kazancı belgesi (kazan varsa)',
  'Ateşleyici belgeleri (patlatma yapılan işyerlerinde)'
];

// Denetim maddesi no → uygulamadaki ilgili modül (kanıtın nerede tutulduğunu gösterir).
const BEKRA_MODUL_BAGLARI = {
  5: 'egitim', 7: 'personel', 11: 'risk', 13: 'kurul', 14: 'hizmet-sozlesmesi', 15: 'tespit-oneri', 16: 'olay-kaza',
  17: 'kimyasal', 18: 'kimyasal', 19: 'egitim', 20: 'kimyasal', 21: 'acil-durum', 22: 'acil-durum', 23: 'acil-durum',
  24: 'acil-durum', 25: 'is-izni', 26: 'dokumantasyon', 27: 'periyodik-kontrol', 28: 'kkd', 29: 'kkd', 30: 'pkd', 31: 'egitim',
  36: 'periyodik-kontrol', 37: 'periyodik-kontrol', 38: 'periyodik-kontrol', 39: 'periyodik-kontrol', 41: 'periyodik-kontrol',
  42: 'periyodik-kontrol', 43: 'periyodik-kontrol', 44: 'periyodik-kontrol', 45: 'periyodik-kontrol', 46: 'periyodik-kontrol',
  47: 'periyodik-kontrol', 48: 'periyodik-kontrol', 49: 'periyodik-kontrol', 50: 'periyodik-kontrol', 51: 'periyodik-kontrol',
  52: 'periyodik-kontrol', 53: 'periyodik-kontrol', 54: 'periyodik-kontrol', 55: 'periyodik-kontrol', 56: 'periyodik-kontrol',
  57: 'periyodik-kontrol', 58: 'periyodik-kontrol', 59: 'periyodik-kontrol'
};
const BEKRA_MODUL_ADLARI = {
  'egitim': 'Eğitim', 'personel': 'Personel', 'risk': 'Risk Değerlendirmesi', 'kurul': 'Toplantı Yönetimi', 'hizmet-sozlesmesi': 'Hizmet Sözleşmeleri',
  'tespit-oneri': 'Tespit ve Öneri', 'olay-kaza': 'Olay / Kaza', 'kimyasal': 'Kimyasal', 'acil-durum': 'Acil Durum', 'is-izni': 'İş İzinleri',
  'dokumantasyon': 'Dokümantasyon', 'periyodik-kontrol': 'Periyodik Kontrol', 'kkd': 'KKD Takibi', 'pkd': 'PKD'
};

const BEKRA_DENETIM_DURUMLARI = ['Bekliyor', 'Hazır', 'Güncelleme Gerekli', 'Eksik', 'Uygulanamaz'];
const BEKRA_DOKUMAN_TURLERI = ['Güvenlik Raporu', 'Büyük Kaza Önleme Politika Belgesi', 'Büyük Kaza Senaryo Dokümanı', 'BEKRA Bildirimi',
  'Kantitatif Risk Değerlendirmesi', 'Dahili Acil Durum Planı', 'Harici Acil Durum Planı Bilgileri', 'Yerleşim / Vaziyet Planı', 'Güvenlik Raporu Eki', 'Diğer'];

// ---------- depolama ----------
function _bekraK(a) { return tenantAnahtar('bekra_' + a); }
function bekraAyarGetir() { return Object.assign({ seviye: '', bildirimTarihi: '', bekraVersiyonu: '', sonrakiBildirim: '', tesisler: '', iletisim: '', notlar: '', denetimBaslik: 'BEKRA Denetim Listesi 2025' }, oku(_bekraK('ayar'), {}) || {}); }
function bekraAyarKaydet(v) { yaz(_bekraK('ayar'), Object.assign(bekraAyarGetir(), v)); }
function bekraListeGetir(ad) { return oku(_bekraK(ad), []) || []; }
function bekraListeKaydet(ad, liste) { yaz(_bekraK(ad), liste); }
function bekraSatirKaydet(ad, satir) {
  const liste = bekraListeGetir(ad);
  if (satir.id) {
    const i = liste.findIndex(x => x.id === satir.id);
    if (i > -1) liste[i] = Object.assign({}, liste[i], satir); else liste.push(satir);
  } else liste.push(Object.assign({ id: rastgeleId(), olusturmaTarihi: new Date().toISOString() }, satir));
  bekraListeKaydet(ad, liste);
}
function bekraSatirSil(ad, id) { bekraListeKaydet(ad, bekraListeGetir(ad).filter(x => x.id !== id)); }

function bekraDenetimListesiOlustur() {
  return BEKRA_DENETIM_2025.map((b, i) => ({ id: rastgeleId(), no: String(i + 1), belge: b, durum: 'Bekliyor', sorumlu: '', termin: '', not: '', ekDosya: null }));
}

// ---------- toplama kuralı ----------
// "30.000" / "30000" / "4,5" / "0.5" biçimlerini sayıya çevirir.
function _bekraSayi(v) {
  let s = String(v ?? '').trim().replace(/\s/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}
function bekraSeviyeHesapla(maddeler) {
  const satirlar = maddeler.map(m => {
    const q = _bekraSayi(m.miktar), alt = _bekraSayi(m.altEsik), ust = _bekraSayi(m.ustEsik);
    return Object.assign({}, m, { q, oranAlt: alt ? q / alt : 0, oranUst: ust ? q / ust : 0 });
  });
  const toplam = { H: { alt: 0, ust: 0 }, P: { alt: 0, ust: 0 }, E: { alt: 0, ust: 0 } };
  satirlar.forEach(s => String(s.grup || '').split('').forEach(g => { if (toplam[g]) { toplam[g].alt += s.oranAlt; toplam[g].ust += s.oranUst; } }));
  const tekUst = satirlar.some(s => s.oranUst >= 1), tekAlt = satirlar.some(s => s.oranAlt >= 1);
  const topUst = Object.values(toplam).some(t => t.ust >= 1), topAlt = Object.values(toplam).some(t => t.alt >= 1);
  const seviye = (tekUst || topUst) ? 'Üst Seviye' : (tekAlt || topAlt) ? 'Alt Seviye' : 'Kapsam Dışı';
  return { satirlar, toplam, seviye };
}
