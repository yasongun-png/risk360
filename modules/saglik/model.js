// Sağlık Birimi (Revir) veri modeli — kullanıcı isteği (2026-12-10): "revir
// işyeri sağlık birimi için periyodik muayeneleri kaydedebileceğimiz, sağlık
// takibi yapacağımız, grip aşısı takibi yapacağımız bir modül".
//
// Üç kayıt türü:
//   - Muayene  (işe giriş / periyodik / işe dönüş ... ; sonraki muayene tarihi)
//   - Revir başvurusu (poliklinik: şikayet, yapılan işlem, sonuç)
//   - Aşı (grip ve diğer aşılar; sezon bazlı kapsama)
//
// Sağlık verisi KVKK'da özel nitelikli kişisel veridir: modül İK ve Bakım
// rollerine kapalıdır (bkz. index.html açılış betiği, dashboard.html).

const SG_MUAYENE_TURLERI = ['İşe Giriş', 'Periyodik', 'İşe Dönüş', 'Görev Değişikliği', 'Gece Çalışması', 'Özel Durum (Gebelik vb.)', 'İşten Ayrılış', 'Diğer'];
const SG_MUAYENE_SONUCLARI = ['Çalışmaya Elverişli', 'Kısıtlı Elverişli', 'Elverişsiz', 'Ek Tetkik Bekleniyor'];
const SG_TETKIKLER = ['Akciğer Grafisi', 'Solunum Fonksiyon Testi (SFT)', 'Odyometri', 'Hemogram', 'Biyokimya', 'Tam İdrar', 'EKG', 'Göz Muayenesi', 'Kan Kurşun Düzeyi', 'Diğer'];

// İşyeri Hekimi ve Diğer Sağlık Personelinin Görev, Yetki, Sorumluluk ve
// Eğitimleri Hakkında Yönetmelik: periyodik muayene çok tehlikeli sınıfta
// yılda bir, tehlikeli sınıfta 3 yılda bir, az tehlikeli sınıfta 5 yılda bir.
// İşyeri hekimi daha kısa aralık belirleyebilir (formda tarih elle değişir).
const SG_PERIYOT_YIL = { 'Çok Tehlikeli': 1, 'Tehlikeli': 3, 'Az Tehlikeli': 5 };
const SG_YAKLASIYOR_GUN = 30;

const SG_REVIR_SONUCLARI = ['İşe Döndü', 'İstirahat Verildi', 'Hastaneye Sevk', 'Evine Gönderildi', 'Gözlem'];
const SG_SIKAYET_GRUPLARI = ['Baş Ağrısı', 'Üst Solunum Yolu / Grip', 'Mide-Bağırsak', 'Kas-İskelet / Bel-Boyun', 'Yaralanma / Kesik', 'Göz', 'Cilt', 'Tansiyon', 'Diş', 'Pansuman', 'Enjeksiyon / Tedavi', 'Diğer'];

const SG_ASI_TURLERI = ['Grip (İnfluenza)', 'Tetanoz-Difteri (Td)', 'Hepatit B', 'Hepatit A', 'COVID-19', 'Pnömokok', 'Kızamık-Kızamıkçık-Kabakulak', 'Diğer'];
const SG_ASI_DURUMLARI = ['Yapıldı', 'Reddetti', 'Tıbbi Engel'];

function _sgBugun() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function _sgTarihEkle(iso, yil, gun) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return '';
  const [y, a, g] = iso.split('-').map(Number);
  const d = new Date(y + (yil || 0), a - 1, g + (gun || 0));
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function sgPeriyotYili(tehlikeSinifi) {
  return SG_PERIYOT_YIL[tehlikeSinifi] || 3;
}

// Grip aşısı sezonu Eylül–Ağustos: 2026-10-05 → "2026-2027".
function sgAsiSezonu(iso) {
  if (!/^\d{4}-\d{2}/.test(iso || '')) return '';
  const y = Number(iso.slice(0, 4)), a = Number(iso.slice(5, 7));
  return a >= 9 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}

function sgMuayeneOlustur(v) {
  return {
    id: v.id || rastgeleId(),
    personelId: v.personelId || '',
    adSoyad: (v.adSoyad || '').trim(),
    sicilNo: (v.sicilNo || '').trim(),
    bolum: (v.bolum || '').trim(),
    tarih: v.tarih || '',
    tur: v.tur || 'Periyodik',
    sonuc: v.sonuc || 'Çalışmaya Elverişli',
    kisitlama: (v.kisitlama || '').trim(),
    tetkikler: Array.isArray(v.tetkikler) ? v.tetkikler.filter(t => SG_TETKIKLER.includes(t)) : [],
    tetkikNotu: (v.tetkikNotu || '').trim(),
    hekim: (v.hekim || '').trim(),
    sonrakiTarih: v.sonrakiTarih || '',
    notlar: (v.notlar || '').trim(),
    belge: v.belge || '',
    olusturmaTarihi: v.olusturmaTarihi || new Date().toISOString()
  };
}

function sgRevirOlustur(v) {
  return {
    id: v.id || rastgeleId(),
    personelId: v.personelId || '',
    adSoyad: (v.adSoyad || '').trim(),
    bolum: (v.bolum || '').trim(),
    tarih: v.tarih || '',
    saat: (v.saat || '').trim(),
    sikayetGrubu: v.sikayetGrubu || '',
    sikayet: (v.sikayet || '').trim(),
    bulgu: (v.bulgu || '').trim(),
    islem: (v.islem || '').trim(),
    ilac: (v.ilac || '').trim(),
    sonuc: v.sonuc || 'İşe Döndü',
    istirahatGun: v.istirahatGun === '' || v.istirahatGun == null ? null : Number(v.istirahatGun),
    isKazasiMi: !!v.isKazasiMi,
    uygulayan: (v.uygulayan || '').trim(),
    olusturmaTarihi: v.olusturmaTarihi || new Date().toISOString()
  };
}

function sgAsiOlustur(v) {
  return {
    id: v.id || rastgeleId(),
    personelId: v.personelId || '',
    adSoyad: (v.adSoyad || '').trim(),
    bolum: (v.bolum || '').trim(),
    asiTuru: v.asiTuru || 'Grip (İnfluenza)',
    durum: v.durum || 'Yapıldı',
    tarih: v.tarih || '',
    doz: (v.doz || '').toString().trim(),
    lotNo: (v.lotNo || '').trim(),
    uygulayan: (v.uygulayan || '').trim(),
    sonrakiDozTarihi: v.sonrakiDozTarihi || '',
    notlar: (v.notlar || '').trim(),
    olusturmaTarihi: v.olusturmaTarihi || new Date().toISOString()
  };
}
