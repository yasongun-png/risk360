// Eğitim ekranının DOM işlemleri.

let _egitimGorunum = 'kayitlar';
let _aktifFirma = null;
let _duzenlenenKayitId = null;
let _seciliKayitIdleri = new Set();
let _sertifikaKayitId = null;
let _topluSeciliPersonelIdleri = new Set();
let _egtBelgeDosyasi = '';

function _egKacir(v) {
  return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function sertifikaAyarModalAc(id) {
  const kayit = egitimKaydiIdIleGetirRepo(id);
  if (!kayit || !_aktifFirma) return;
  _sertifikaKayitId = id;

  const personel = personelIdIleGetirRepo(kayit.personelId);
  const varsayilan = egitimTemelSertifikaVarsayilaniHesapla(kayit, _aktifFirma, personel);
  document.getElementById('sertTehlikeSinifi').innerHTML = TEHLIKE_SINIFLARI.map(t => `<option ${t === varsayilan.tehlikeSinifi ? 'selected' : ''}>${t}</option>`).join('');
  document.getElementById('sertEgitimTuru').value = varsayilan.ilkTekrar;
  _sertifikaSureOnizlemesiGuncelle();
  document.getElementById('sertifikaAyarModal').classList.add('acik');
}

function sertifikaAyarModalKapat() {
  document.getElementById('sertifikaAyarModal').classList.remove('acik');
  _sertifikaKayitId = null;
}

function _sertifikaSureOnizlemesiGuncelle() {
  const tehlike = document.getElementById('sertTehlikeSinifi').value;
  const tur = document.getElementById('sertEgitimTuru').value;
  const dakika = egitimTemelSertifikaSuresiHesapla(tehlike, tur);
  document.getElementById('sertSureKutusu').innerHTML = `Toplam Eğitim Süresi: <strong>${_egitimSaatMetni(dakika)}</strong> (${dakika} dk)`;
}

const DURUM_METIN = {
  gecerli: 'Geçerli',
  yaklasiyor: 'Yakında Bitecek',
  gecmis: 'Süresi Dolmuş',
  suresiz: 'Süresiz',
  kayit_yok: 'Kayıt Yok'
};

// Tek seferlik eğitimlerde (İşe Dönüş, İş Başı, Risk Ekip) geçerlilik kavramı
// yok — kullanıcı isteği: "işe dönüş eğitimlerinde geçerlilik olmamalı";
// durum "Süresiz" yerine "Verildi" yazılır.
function _egtDurumMetni(k) {
  const tur = typeof egitimTuruGetir === 'function' ? egitimTuruGetir(k.egitimTuruId) : null;
  if (k.durum === 'suresiz' && !k.suresizMi && tur && tur.hesaplama === 'tek') return 'Verildi';
  return DURUM_METIN[k.durum] || k.durum;
}

// Kullanıcı isteği: "elimdeki imza listesini (kağıt formu) toplu yüklemem
// için içe aktarma ver" -- kağıt formlarda sicil no genelde yazmaz, sadece
// Ad Soyad olur; bu yüzden Sicil No artık zorunlu değil, Ad Soyad da kabul
// edilir (bkz. _egitimIceAktarSatiriEkle eşleştirme sırası: önce Sicil No,
// yoksa Ad Soyad).
const EGITIM_IMPORT_KOLONLARI = [
  { anahtar: 'sicilNo', baslik: 'Sicil No (boşsa Ad Soyad ile eşleştirilir)' },
  { anahtar: 'adSoyad', baslik: 'Ad Soyad' },
  { anahtar: 'egitimTuru', baslik: 'Eğitim/Sertifika Türü (kataloğa yoksa otomatik özel tür olarak eklenir)' },
  { anahtar: 'tarih', baslik: 'Tarih' },
  { anahtar: 'tarih2', baslik: '2. Gün Tarihi (Temel İSG için)' },
  { anahtar: 'saat', baslik: 'Süre (Saat)' },
  { anahtar: 'aciklama', baslik: 'Açıklama / Belge Adı (MYK için)' },
  { anahtar: 'suresiz', baslik: 'Süresiz mi? (E/H)' }
];

const EGITIM_EXPORT_KOLONLARI = [
  { anahtar: 'personelAdi', baslik: 'Ad Soyad' },
  { anahtar: 'personelIsveren', baslik: 'İşyeri Sicili' },
  { anahtar: 'turAdi', baslik: 'Eğitim/Sertifika Türü' },
  { anahtar: 'tarih', baslik: 'Tarih' },
  { anahtar: 'saat', baslik: 'Süre (Saat)' },
  { anahtar: 'aciklama', baslik: 'Açıklama / Belge Adı' },
  { anahtar: 'bitisTarihi', baslik: 'Geçerlilik Bitiş' },
  { anahtar: 'durum', baslik: 'Durum' }
];

function _excelDegeriEvetMi(deger) {
  const k = _basligiNormallestir(String(deger || ''));
  return k === 'e' || k === 'evet' || k === '1' || k === 'true' || k === 'x';
}

function _egitimIceAktarSatiriEkle(satir) {
  const tumPersonel = personelleriGetir('', false);
  let personel = null;
  if ((satir.sicilNo || '').trim()) {
    personel = tumPersonel.find(p => p.sicilNo === satir.sicilNo);
    if (!personel) return { basarili: false, hatalar: { genel: `Sicil No "${satir.sicilNo}" ile eşleşen personel bulunamadı.` } };
  } else if ((satir.adSoyad || '').trim()) {
    const ad = _basligiNormallestir(satir.adSoyad);
    const eslesenler = tumPersonel.filter(p => _basligiNormallestir(p.adSoyad) === ad);
    if (eslesenler.length === 0) return { basarili: false, hatalar: { genel: `"${satir.adSoyad}" adıyla eşleşen personel bulunamadı.` } };
    if (eslesenler.length > 1) return { basarili: false, hatalar: { genel: `"${satir.adSoyad}" adında birden fazla personel var, Sicil No belirtin.` } };
    personel = eslesenler[0];
  } else {
    return { basarili: false, hatalar: { genel: 'Sicil No veya Ad Soyad belirtilmeli.' } };
  }

  let tur = egitimTurleriTumu().find(t => _basligiNormallestir(t.ad) === _basligiNormallestir(satir.egitimTuru));
  if (!tur) {
    // Kullanıcı isteği: "toolbox talk gibi kataloğa önceden eklenmemiş
    // eğitimler de toplu içe aktarılabilsin" -- kataloğa/özel türlere
    // uymayan bir isim geldiğinde eğitim türü listesinde tıkanmak yerine
    // firmaya otomatik özel eğitim türü olarak (1 yıl geçerlilik varsayımıyla,
    // "Eğitim Türlerini Yönet" ekranındaki varsayılanla aynı) eklenir.
    const sonuc = firmaOzelEgitimTuruEkle(_aktifFirma.id, satir.egitimTuru, 1);
    if (!sonuc.basarili) return { basarili: false, hatalar: { genel: `Eğitim türü "${satir.egitimTuru}" eklenemedi: ${sonuc.hata}` } };
    // sonuc.firma güncel ozelEgitimTurleri listesini içerir — _aktifFirma'nın
    // kendisi güncellenmezse bir sonraki satırda egitimTurleriniAyarla eski
    // (yeni türü İÇERMEYEN) listeyle çağrılıp bu türü siler.
    _aktifFirma = sonuc.firma;
    egitimTurleriniAyarla(_aktifFirma);
    tur = egitimTurleriTumu().find(t => t.id === sonuc.tur.id);
  }

  return egitimKaydiEkle({
    personelId: personel.id,
    egitimTuruId: tur.id,
    tarih: excelTarihiNormallestir(satir.tarih),
    tarih2: excelTarihiNormallestir(satir.tarih2),
    saat: satir.saat,
    aciklama: satir.aciklama || '',
    suresizMi: _excelDegeriEvetMi(satir.suresiz)
  });
}

// ==================== ESKİ SİSTEMDEN İÇE AKTARIM (EĞİTİM GEÇMİŞİ MATRİSİ) ====================
// Eski isg platformundaki "personel × eğitim türü" durum tablosu dışa
// aktarımıyla uyumlu: her satır bir personel (Sicil, Ad Soyad, İşbaşı Tarihi,
// İşten Çıkış Tarihi, Grup), ardından her eğitim türü için AYRI bir sütunda
// GÜNCEL BİTİŞ/DURUM tarihi (bunlar risk360'ta zaten canlı hesaplanıyor,
// olduğu gibi içe aktarılmaz). Gerçek kaynak veri ÜÇ ayrı sütunda:
// "Eğitim Geçmişi" (Tür Adı (GG.AA.YYYY) | ...), "MYK" (Belge Adı (GG.AA.YYYY) | ...,
// eski kayıtlarda tarih bazen parantez dışında/eksik olabiliyor) ve
// "İlkyardım" (tek bir GG.AA.YYYY tarihi ya da "Yok"). "Forklift"/"İş Mak."
// sütunları eski uygulamada yalnızca VAR/YOK olarak tutuluyor -- tarih hiç
// yok, bu yüzden risk360'ın tarih zorunlu belge kaydına aktarılamıyor, sadece
// sayılıp kullanıcıya bildiriliyor.
// "Grup" sütunu iki farklı anlama gelebilir: (a) BAĞFAŞ gibi TEK bir firmanın
// birden fazla sicili/işvereni (varsayılan davranış: hepsi aktif firmaya,
// Grup değeri personel.işveren alanına yazılır) ya da (b) OSGB'nin gerçekten
// FARKLI müşterileri (kullanıcı reddederse eski tek-grup-seçme akışına döner).

function _egitimGecmisiAyristir(metin) {
  const sonuc = [];
  const regex = /([^|]+?)\s*\((\d{2}\.\d{2}\.\d{4})\)/g;
  let e;
  while ((e = regex.exec(metin || '')) !== null) {
    sonuc.push({ ad: e[1].trim(), tarih: excelTarihiNormallestir(e[2].trim()) });
  }
  return sonuc;
}

// "MYK" sütunu Eğitim Geçmişi'nden daha düzensiz: tarih bazen "Ad (GG.AA.YYYY)"
// biçiminde parantez içinde, bazen parantez dışında bir tireyle ("Ad -GG.AA.YYYY ()"),
// bazen de hiç yok. Önce parantez içindeki tarihi dener, yoksa metnin herhangi
// bir yerindeki GG.AA.YYYY'yi arar; hiç tarih yoksa (gerçekten tarihsiz bir
// kayıt) atlanır ve sayılır.
function _mykGecmisiAyristir(metin) {
  const sonuc = [];
  let atlanan = 0;
  (metin || '').split('|').forEach(parca => {
    const p = parca.trim();
    if (!p) return;
    const parantezli = p.match(/^(.*?)\s*\((\d{2}\.\d{2}\.\d{4})\)\s*$/);
    let ad, tarihStr;
    if (parantezli) {
      ad = parantezli[1].trim();
      tarihStr = parantezli[2];
    } else {
      const tarihEslesme = p.match(/\d{2}\.\d{2}\.\d{4}/);
      if (!tarihEslesme) { atlanan++; return; }
      tarihStr = tarihEslesme[0];
      ad = p.replace(tarihStr, '').replace(/[()\-]/g, ' ').trim();
    }
    ad = ad.replace(/\(\s*\)/g, '').trim() || 'MYK';
    sonuc.push({ ad, tarih: excelTarihiNormallestir(tarihStr) });
  });
  return { kayitlar: sonuc, atlanan };
}

// XLSX'in ham sayfasını başlık satırına göre nesne dizisine çevirir (SheetJS
// sheet_to_json esasen aynı işi yapar; excelIceAktar'ın aksine burada
// modül kolonlarına eşlemeden, TÜM başlıkları olduğu gibi okumamız gerekiyor
// çünkü bu dosyanın gerçek verisi tek bir "Eğitim Geçmişi" sütununda).
function _eskiEgitimMatrisiSatirlariniOku(dosya, callback) {
  xlsxHazirOlduğunda(() => {
    const okuyucu = new FileReader();
    okuyucu.onload = ev => {
      try {
        const wb = XLSX.read(ev.target.result, { type: 'array' });
        const sayfa = wb.Sheets[wb.SheetNames[0]];
        const satirlar = XLSX.utils.sheet_to_json(sayfa, { defval: '' });
        callback(satirlar, null);
      } catch (err) {
        callback(null, 'Dosya okunamadı. Geçerli bir Excel (.xlsx) dosyası seçtiğinizden emin olun.');
      }
    };
    okuyucu.onerror = () => callback(null, 'Dosya okunamadı.');
    okuyucu.readAsArrayBuffer(dosya);
  });
}

async function _eskiEgitimMatrisiIceAktar(dosya) {
  _eskiEgitimMatrisiSatirlariniOku(dosya, async (satirlarHam, hataMesaji) => {
    if (hataMesaji) { alert(hataMesaji); return; }
    if (!satirlarHam.length) { alert('Dosyada okunacak satır bulunamadı.'); return; }

    const grupSutunu = Object.keys(satirlarHam[0]).find(k => _basligiNormallestir(k) === _basligiNormallestir('Grup'));
    const gecmisSutunu = Object.keys(satirlarHam[0]).find(k => _basligiNormallestir(k) === _basligiNormallestir('Eğitim Geçmişi'));
    const mykSutunu = Object.keys(satirlarHam[0]).find(k => _basligiNormallestir(k) === _basligiNormallestir('MYK'));
    const ilkYardimSutunu = Object.keys(satirlarHam[0]).find(k => _basligiNormallestir(k) === _basligiNormallestir('İlkyardım'));
    const forkliftSutunu = Object.keys(satirlarHam[0]).find(k => _basligiNormallestir(k) === _basligiNormallestir('Forklift'));
    const isMakSutunu = Object.keys(satirlarHam[0]).find(k => _basligiNormallestir(k) === _basligiNormallestir('İş Mak.'));
    if (!gecmisSutunu) { alert('Tanınmayan dosya biçimi: "Eğitim Geçmişi" sütunu bulunamadı.'); return; }

    const gruplar = grupSutunu ? Array.from(new Set(satirlarHam.map(s => String(s[grupSutunu] || '').trim()).filter(Boolean))) : [];

    // Birden fazla Grup varsa: varsayılan olarak HEPSİ aktif firmaya aktarılır
    // ve Grup değeri her personelin İşveren alanına yazılır (BAĞFAŞ'ın 3
    // sicili gibi -- bkz. dosya başındaki not). Kullanıcı bunun yerine eskisi
    // gibi TEK bir grubu (farklı bir OSGB müşterisi gibi) ayrı aktarmak
    // isterse reddedebilir.
    let seciliGrup = '';
    let isverenModu = false;
    let satirlar = satirlarHam;
    if (gruplar.length > 1) {
      isverenModu = await onayModali(
        `Dosyada ${gruplar.length} farklı "Grup" değeri var:\n${gruplar.join(', ')}\n\n` +
        `Bunlar aynı firmanın farklı işverenleri/sicilleri ise (ör. BAĞFAŞ'ın 3 sicili) "Tamam" deyin: ` +
        `TÜM satırlar aktif firma "${_aktifFirma ? _aktifFirma.ad : '?'}" içine aktarılır, Grup değeri her personelin İşyeri Sicili alanına yazılır.\n\n` +
        `Bunun yerine SADECE BİR grubu (farklı bir OSGB müşterisi gibi) aktarmak isterseniz "İptal" deyin.`,
        'Tamam'
      );
      if (!isverenModu) {
        const varsayilan = (_aktifFirma && gruplar.find(g => _basligiNormallestir(g) === _basligiNormallestir(_aktifFirma.ad))) || gruplar[0];
        const girdi = await metinIstemModali(
          `Aktarılacak grubun adını (aşağıdaki gibi) yazın:\n\n${gruplar.map((g, i) => `${i + 1}. ${g}`).join('\n')}`,
          '',
          varsayilan
        );
        if (girdi === null) return;
        seciliGrup = gruplar.find(g => _basligiNormallestir(g) === _basligiNormallestir(girdi.trim()));
        if (!seciliGrup) { alert('Bu isimde bir grup bulunamadı. İşlem iptal edildi.'); return; }
        satirlar = satirlarHam.filter(s => String(s[grupSutunu] || '').trim() === seciliGrup);
      }
    } else if (gruplar.length === 1) {
      seciliGrup = gruplar[0];
    }
    if (!satirlar.length) { alert('Seçili grup için satır bulunamadı.'); return; }

    const ozetBaslik = isverenModu ? `${gruplar.length} grup (İşyeri Sicili etiketi olarak)` : (seciliGrup || 'Tüm satırlar');
    if (!(await onayModali(`"${ozetBaslik}" için ${satirlar.length} personel satırı, aktif firma "${_aktifFirma ? _aktifFirma.ad : '?'}" içine aktarılacak. Devam edilsin mi?`, 'Devam Et'))) return;

    const dugme = document.getElementById('eskiMatrisIceAktarBtn');
    const eskiMetin = dugme.textContent;
    dugme.disabled = true;
    dugme.textContent = 'İçe aktarılıyor...';

    try {
      const sicilSutunu = Object.keys(satirlarHam[0]).find(k => _basligiNormallestir(k) === _basligiNormallestir('Sicil'));
      const adSutunu = Object.keys(satirlarHam[0]).find(k => _basligiNormallestir(k) === _basligiNormallestir('Ad Soyad'));
      const girisSutunu = Object.keys(satirlarHam[0]).find(k => _basligiNormallestir(k) === _basligiNormallestir('İşbaşı Tarihi'));
      const cikisSutunu = Object.keys(satirlarHam[0]).find(k => _basligiNormallestir(k) === _basligiNormallestir('İşten Çıkış Tarihi'));

      // ---- 1) Eksik personelleri tek seferde oluştur (Grup -> İşveren) ----
      const mevcutPersoneller = personelleriGetir('', false).concat(personelleriGetir('', true));
      const yeniPersonelVerileri = [];
      const yeniPersonelSicilleri = new Set();
      satirlar.forEach(satir => {
        const sicilNo = String(satir[sicilSutunu] || '').trim();
        if (!sicilNo || yeniPersonelSicilleri.has(sicilNo)) return;
        if (mevcutPersoneller.some(p => p.sicilNo === sicilNo)) return;
        yeniPersonelSicilleri.add(sicilNo);
        yeniPersonelVerileri.push({
          sicilNo,
          adSoyad: String(satir[adSutunu] || '').trim() || sicilNo,
          bolum: 'Belirtilmemiş',
          gorev: 'Belirtilmemiş',
          iseGirisTarihi: excelTarihiNormallestir(satir[girisSutunu]) || new Date().toISOString().slice(0, 10),
          istenCikisTarihi: excelTarihiNormallestir(satir[cikisSutunu]),
          isveren: grupSutunu ? String(satir[grupSutunu] || '').trim() : ''
        });
      });
      const personelSonuc = yeniPersonelVerileri.length
        ? await personelTopluEkle(yeniPersonelVerileri)
        : { basarili: 0, basarisizSayisi: 0, hatalar: [], bulutBasarili: true, kayitlar: [] };
      if (!personelSonuc.bulutBasarili) {
        alert('Personel kayıtları buluta yazılamadı, içe aktarım durduruldu:\n' + personelSonuc.hatalar.join('\n'));
        return;
      }

      // ---- 1b) Var olan ama İşveren alanı boş personeli, dosyadaki Grup
      // değeriyle güncelle (yeni oluşturulanlar zaten yukarıda alıyor).
      if (grupSutunu) {
        const guncellenenIdler = new Set();
        satirlar.forEach(satir => {
          const sicilNo = String(satir[sicilSutunu] || '').trim();
          if (!sicilNo) return;
          const mevcutP = mevcutPersoneller.find(p => p.sicilNo === sicilNo);
          const grupDegeri = String(satir[grupSutunu] || '').trim();
          if (mevcutP && !mevcutP.isveren && grupDegeri && !guncellenenIdler.has(mevcutP.id)) {
            guncellenenIdler.add(mevcutP.id);
            personelGuncelle(mevcutP.id, Object.assign({}, mevcutP, { isveren: grupDegeri }));
          }
        });
      }

      // ---- 2) Eğitim Geçmişi / MYK / İlkyardım'ı ayrıştırıp kayıt listesi oluştur ----
      // Eski sistemde "Eğitim Geçmişi" sütunu sadece kataloğa uyan eğitim/
      // sertifikaları değil, kişiye özel diploma benzeri kayıtları da AYNI
      // "Ad (Tarih)" biçiminde içerebiliyordu. Kataloğa (EGITIM_TURLERI) isim
      // olarak uymayan her girdi, adı "Açıklama" alanında saklanan bir MYK
      // Belgesi kaydı olarak içe aktarılır. Ayrıca eski uygulamada AYRI
      // tutulan "MYK" ve "İlkyardım" sütunları da burada aynı şekilde işlenir.
      const tumPersoneller = personelleriGetir('', false).concat(personelleriGetir('', true));
      let mykOlarakEklenenSayisi = 0;
      let mykAtlananSayisi = 0;
      let ilkYardimSayisi = 0;
      let forkliftVarAmaTarihsiz = 0;
      let isMakVarAmaTarihsiz = 0;
      const personelBulunamayan = [];
      const egitimVerileri = [];

      satirlar.forEach(satir => {
        const sicilNo = String(satir[sicilSutunu] || '').trim();
        if (!sicilNo) return;
        const personel = tumPersoneller.find(p => p.sicilNo === sicilNo);
        if (!personel) { personelBulunamayan.push(sicilNo); return; }

        const gecmis = _egitimGecmisiAyristir(satir[gecmisSutunu]);
        gecmis.forEach(g => {
          if (!g.tarih) return;
          const tur = egitimTurleriTumu().find(t => _basligiNormallestir(t.ad) === _basligiNormallestir(g.ad));
          if (tur) {
            egitimVerileri.push({
              personelId: personel.id,
              egitimTuruId: tur.id,
              tarih: g.tarih,
              // Eski sistemde 2 günlü eğitimler (Temel İSG) tek tarih olarak
              // tutuluyordu; ikinci gün bilinmediği için aynı tarih kullanılır.
              tarih2: tur.ikiGunluMu ? g.tarih : '',
              saat: ''
            });
          } else {
            mykOlarakEklenenSayisi++;
            egitimVerileri.push({
              personelId: personel.id,
              egitimTuruId: 'myk',
              tarih: g.tarih,
              tarih2: '',
              saat: '',
              aciklama: g.ad,
              // Bazı MYK belgeleri (ör. "...(Süresiz-03.04.2026)") süresizdir;
              // parantez içindeki tarih bu durumda bir bitiş değil, sadece
              // düzenlenme tarihidir -- belge adında "süresiz" geçiyorsa
              // bitiş tarihi hesaplamasına dahil edilmez.
              suresizMi: /süresiz/i.test(g.ad)
            });
          }
        });

        // "MYK" sütunu -- eski uygulamada Eğitim Geçmişi'nden AYRI tutulan
        // kişiye özel meslek belgeleri listesi (bkz. dosya başı notu).
        if (mykSutunu && satir[mykSutunu]) {
          const { kayitlar, atlanan } = _mykGecmisiAyristir(satir[mykSutunu]);
          mykAtlananSayisi += atlanan;
          kayitlar.forEach(g => {
            if (!g.tarih) { mykAtlananSayisi++; return; }
            mykOlarakEklenenSayisi++;
            egitimVerileri.push({
              personelId: personel.id,
              egitimTuruId: 'myk',
              tarih: g.tarih,
              tarih2: '',
              saat: '',
              aciklama: g.ad,
              suresizMi: /süresiz/i.test(g.ad)
            });
          });
        }

        // "İlkyardım" sütunu -- tek bir geçerlilik tarihi ya da "Yok".
        if (ilkYardimSutunu) {
          const deger = String(satir[ilkYardimSutunu] || '').trim();
          if (deger && _basligiNormallestir(deger) !== _basligiNormallestir('Yok')) {
            const tarih = excelTarihiNormallestir(deger);
            if (tarih) {
              ilkYardimSayisi++;
              egitimVerileri.push({
                personelId: personel.id,
                egitimTuruId: 'ilkyardim',
                tarih,
                tarih2: '',
                saat: ''
              });
            }
          }
        }

        // "Forklift"/"İş Mak." -- eski uygulamada tarihsiz VAR/YOK olarak
        // tutuluyor; risk360'ta bu belgeler için geçerlilik tarihi zorunlu
        // olduğundan otomatik aktarılamaz, sadece sayılıp bildirilir.
        if (forkliftSutunu && _basligiNormallestir(String(satir[forkliftSutunu] || '')) === _basligiNormallestir('VAR')) forkliftVarAmaTarihsiz++;
        if (isMakSutunu && _basligiNormallestir(String(satir[isMakSutunu] || '')) === _basligiNormallestir('VAR')) isMakVarAmaTarihsiz++;
      });

      const egitimSonuc = egitimVerileri.length
        ? await egitimKayitlariTopluEkle(egitimVerileri)
        : { basarili: 0, basarisizSayisi: 0, hatalar: [], yinelenenSayisi: 0, bulutBasarili: true };

      let mesaj = `${personelSonuc.basarili} yeni personel oluşturuldu (bölüm/görev bilgisi dosyada olmadığı için "Belirtilmemiş" ile eklendi, gerekirse düzenleyin).\n`;
      mesaj += `${egitimSonuc.basarili} eğitim/sertifika/MYK belgesi kaydı içe aktarıldı`;
      if (mykOlarakEklenenSayisi > 0) mesaj += ` (bunlardan ${mykOlarakEklenenSayisi} tanesi MYK Belgesi olarak, belge adı Açıklama alanına yazılarak eklendi)`;
      if (ilkYardimSayisi > 0) mesaj += `, ${ilkYardimSayisi} İlkyardım Sertifikası kaydı eklendi`;
      mesaj += '.';
      if (mykAtlananSayisi > 0) mesaj += `\n${mykAtlananSayisi} MYK kaydında tarih okunamadığı için atlandı, bunları elle girmeniz gerekir.`;
      if (forkliftVarAmaTarihsiz > 0) mesaj += `\n${forkliftVarAmaTarihsiz} kişide Forklift belgesi VAR yazıyor ama eski uygulamada tarih tutulmadığı için aktarılamadı, elle giriniz.`;
      if (isMakVarAmaTarihsiz > 0) mesaj += `\n${isMakVarAmaTarihsiz} kişide İş Makinesi belgesi VAR yazıyor ama eski uygulamada tarih tutulmadığı için aktarılamadı, elle giriniz.`;
      if (egitimSonuc.yinelenenSayisi > 0) mesaj += `\n${egitimSonuc.yinelenenSayisi} kayıt zaten mevcut olduğu için atlandı.`;
      if (personelBulunamayan.length) mesaj += `\n${personelBulunamayan.length} satırda personel oluşturulamadı, eğitim kayıtları atlandı.`;
      if (egitimSonuc.basarisizSayisi > 0) mesaj += `\n${egitimSonuc.basarisizSayisi} kayıt eklenemedi:\n` + egitimSonuc.hatalar.slice(0, 10).join('\n');
      if (!egitimSonuc.bulutBasarili) mesaj += '\nUYARI: Eğitim kayıtları buluta yazılamadı.';
      alert(mesaj);

      personelSecimleriniDoldur();
      kayitTablosunuCiz(document.getElementById('aramaKutusu').value);
    } catch (hata) {
      console.error(hata);
      alert('İçe aktarım sırasında beklenmeyen bir hata oluştu: ' + (hata.message || hata));
    } finally {
      dugme.disabled = false;
      dugme.textContent = eskiMetin;
    }
  });
}

// ==================== TOPLU EĞİTİM GİRİŞİ ====================
// Kullanıcı isteği: "bir eğitimi 10 kişi katılmış mesela hepsini birlikte
// seçip aynı tarih saat ile kayıt yapabilmeliyim" — tek bir tür/tarih/saat
// için birden fazla personeli tek seferde (tek bulut yazımıyla) kaydeder.

function topluTurAlanlariniGuncelle() {
  const tur = egitimTuruGetir(document.getElementById('topluTuruId').value);
  document.getElementById('topluTarihEtiket').textContent = tur && tur.hesaplama === 'dogrudan'
    ? 'Son Geçerlilik Tarihi'
    : (tur && tur.ikiGunluMu ? '1. Gün Tarihi' : 'Eğitim Tarihi');
  // Kullanıcı isteği: "eğitim türlerini yönette süre var, toplu girişte
  // tekrar sormasın, direkt eğitim türüne göre süreyi kendi yazsın" — alan
  // artık hiç gösterilmiyor, türün varsayılan süresi (Eğitim Türlerini
  // Yönet'te tanımlanır) sessizce kullanılıyor.
  document.getElementById('topluSaatSatiri').style.display = 'none';
  document.getElementById('topluSaat').value = tur ? (tur.varsayilanSaat || '') : '';
  document.getElementById('topluTarih2Satiri').style.display = tur && tur.ikiGunluMu ? '' : 'none';
  document.getElementById('topluAciklamaSatiri').style.display = tur && tur.belgeAdiVarMi ? '' : 'none';
}

// "kolay olmalı girişler" -- arama kutusuyla filtrelenen, tıklanabilir
// (sadece minik kutucuk değil) bir onay listesi; seçim modal kapanana kadar
// hafızada tutulur, arama filtresi değişse de kaybolmaz.
function _topluPersonelListesiCiz(aramaMetni) {
  const kutu = document.getElementById('topluPersonelListesi');
  const kucuk = (aramaMetni || '').trim().toLocaleLowerCase('tr-TR');
  const personeller = _personelSirali().filter(p =>
    !kucuk || p.adSoyad.toLocaleLowerCase('tr-TR').includes(kucuk) || p.sicilNo.toLowerCase().includes(kucuk)
  );

  if (!personeller.length) {
    kutu.innerHTML = '<div style="font-size:12px; color:var(--metin-soluk); padding:6px;">Eşleşen personel bulunamadı.</div>';
  } else {
    kutu.innerHTML = personeller.map(p => `
      <label style="display:flex; align-items:center; gap:8px; padding:4px 2px; cursor:pointer;">
        <input type="checkbox" data-toplu-personel="${p.id}" style="width:auto;" ${_topluSeciliPersonelIdleri.has(p.id) ? 'checked' : ''}>
        <span>${_egKacir(p.adSoyad)} (${_egKacir(p.sicilNo)})${p.isveren ? ' — ' + _egKacir(p.isveren) : ''}</span>
      </label>
    `).join('');
    kutu.querySelectorAll('[data-toplu-personel]').forEach(kutucuk => {
      kutucuk.addEventListener('change', () => {
        const id = kutucuk.getAttribute('data-toplu-personel');
        if (kutucuk.checked) _topluSeciliPersonelIdleri.add(id);
        else _topluSeciliPersonelIdleri.delete(id);
        _topluSeciliSayisiGuncelle(personeller);
      });
    });
  }
  _topluSeciliSayisiGuncelle(personeller);
}

function _topluSeciliSayisiGuncelle(gorunenler) {
  document.getElementById('topluSeciliSayisi').textContent = `${_topluSeciliPersonelIdleri.size} kişi seçildi`;
  const tumunuSec = document.getElementById('topluTumunuSecCheckbox');
  const gorunenSecili = gorunenler.length > 0 && gorunenler.every(p => _topluSeciliPersonelIdleri.has(p.id));
  tumunuSec.checked = gorunenSecili;
  tumunuSec.indeterminate = !gorunenSecili && gorunenler.some(p => _topluSeciliPersonelIdleri.has(p.id));
}

function topluModalAc() {
  _topluSeciliPersonelIdleri.clear();
  document.getElementById('topluForm').reset();
  document.getElementById('topluTuruId').innerHTML = egitimTurleriTumu().map(t => `<option value="${t.id}">${_egKacir(t.ad)}</option>`).join('');
  topluTurAlanlariniGuncelle();
  document.getElementById('topluPersonelArama').value = '';
  _topluPersonelListesiCiz('');
  document.getElementById('topluModal').classList.add('acik');
}

function topluModalKapat() {
  document.getElementById('topluModal').classList.remove('acik');
}

async function topluFormGonderildi(e) {
  e.preventDefault();
  const turuId = document.getElementById('topluTuruId').value;
  const tur = egitimTuruGetir(turuId);
  const tarih = document.getElementById('topluTarih').value;
  const tarih2 = document.getElementById('topluTarih2').value;
  const saat = document.getElementById('topluSaat').value;
  const aciklama = document.getElementById('topluAciklama').value;

  if (!tarih) { alert('Tarih zorunludur.'); return; }
  // Kullanıcı isteği: "ikinci gün zorunlu olmasın" — bkz. validation.js
  // egitimKaydiDogrula'daki aynı not; yalnızca GİRİLMİŞSE sıra kontrolü yapılır.
  if (tur && tur.ikiGunluMu && tarih2 && tarih2 < tarih) { alert('2. gün tarihi, 1. gün tarihinden önce olamaz.'); return; }
  if (!_topluSeciliPersonelIdleri.size) { alert('En az bir personel seçin.'); return; }

  const veriler = Array.from(_topluSeciliPersonelIdleri).map(personelId => ({
    personelId,
    egitimTuruId: turuId,
    tarih,
    tarih2: tur && tur.ikiGunluMu ? tarih2 : '',
    saat,
    aciklama,
    suresizMi: false
  }));

  const dugme = document.querySelector('#topluForm button[type="submit"]');
  dugme.disabled = true;
  try {
    const sonuc = await egitimKayitlariTopluEkle(veriler);
    let mesaj = `${sonuc.basarili} kayıt eklendi.`;
    if (sonuc.yinelenenSayisi > 0) mesaj += `\n${sonuc.yinelenenSayisi} kayıt zaten mevcut olduğu için atlandı.`;
    if (sonuc.basarisizSayisi > 0) mesaj += `\n${sonuc.basarisizSayisi} kayıt eklenemedi:\n` + sonuc.hatalar.slice(0, 10).join('\n');
    if (!sonuc.bulutBasarili) mesaj += '\nUYARI: Kayıtlar buluta yazılamadı.';
    alert(mesaj);
    topluModalKapat();
    kayitTablosunuCiz(document.getElementById('aramaKutusu').value);
    if (typeof window.iseDonusUyarisiniYenile === 'function') window.iseDonusUyarisiniYenile();
  } catch (hata) {
    console.error(hata);
    alert('Toplu kayıt sırasında beklenmeyen bir hata oluştu: ' + (hata.message || hata));
  } finally {
    dugme.disabled = false;
  }
}

// ==================== EĞİTİM TÜRLERİNİ YÖNET ====================
// Kullanıcı isteği: "yeni eğitim türü de ekleyebilmem lazım" — standart
// kataloğa (EGITIM_TURLERI) ek olarak firmaya özel tür tanımlar
// (firma.ozelEgitimTurleri, bkz. core/tenant.js).

function _ozelTurListesiCiz() {
  const kutu = document.getElementById('ozelTurListesi');
  const liste = _aktifFirma && Array.isArray(_aktifFirma.ozelEgitimTurleri) ? _aktifFirma.ozelEgitimTurleri : [];
  if (!liste.length) {
    kutu.innerHTML = '<div style="font-size:12px; color:var(--metin-soluk);">Henüz özel eğitim türü tanımlanmadı.</div>';
    return;
  }
  kutu.innerHTML = liste.map(t => `
    <div style="display:flex; justify-content:space-between; align-items:center; padding:5px 0; border-bottom:1px solid var(--kenarlik);">
      <span>${_egKacir(t.ad)} <span style="color:var(--metin-soluk); font-size:12px;">(${t.yil} yıl geçerli)</span></span>
      <button type="button" class="tablo-buton sil" data-ozel-tur-sil="${t.id}">Sil</button>
    </div>
  `).join('');
  kutu.querySelectorAll('[data-ozel-tur-sil]').forEach(btn => btn.addEventListener('click', async () => {
    if (!(await onayModali('Bu eğitim türünü listeden kaldırmak istediğinize emin misiniz? (Bu türle daha önce girilmiş kayıtlar etkilenmez.)', 'Kaldır'))) return;
    const sonuc = firmaOzelEgitimTuruSil(_aktifFirma.id, btn.getAttribute('data-ozel-tur-sil'));
    if (sonuc.basarili) {
      _aktifFirma = sonuc.firma;
      egitimTurleriniAyarla(_aktifFirma);
      _ozelTurListesiCiz();
      _turSureListesiCiz();
      turSecimleriniDoldur();
    }
  }));
}

// Kullanıcı isteği: "eğitim türlerini yönette süre var, toplu/tekli girişte
// tekrar sormasın" — her saatliMi=true türün (standart + özel) varsayılan
// süresi burada tanımlanır (firma.egitimTurSureleri, bkz. core/tenant.js
// firmaEgitimTurSuresiAyarla); değiştirildiği an kaydedilir.
function _turSureListesiCiz() {
  const kutu = document.getElementById('turSureListesi');
  const turler = egitimTurleriTumu().filter(t => t.saatliMi);
  if (!turler.length) {
    kutu.innerHTML = '<div style="font-size:12px; color:var(--metin-soluk);">Süreli eğitim türü yok.</div>';
    return;
  }
  kutu.innerHTML = turler.map(t => `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:5px 0; border-bottom:1px solid var(--kenarlik);">
      <span>${_egKacir(t.ad)}</span>
      <input type="number" min="0" step="0.5" data-tur-sure="${t.id}" value="${t.varsayilanSaat || ''}" placeholder="Saat" style="width:90px;">
    </div>
  `).join('');
  kutu.querySelectorAll('[data-tur-sure]').forEach(input => {
    input.addEventListener('change', () => {
      const sonuc = firmaEgitimTurSuresiAyarla(_aktifFirma.id, input.getAttribute('data-tur-sure'), input.value);
      if (sonuc.basarili) {
        _aktifFirma = sonuc.firma;
        egitimTurleriniAyarla(_aktifFirma);
        turSecimleriniDoldur();
      }
    });
  });
}

function turYonetModalAc() {
  _ozelTurListesiCiz();
  _turSureListesiCiz();
  document.getElementById('yeniTurAdi').value = '';
  document.getElementById('yeniTurYil').value = '1';
  document.getElementById('turYonetModal').classList.add('acik');
}

function turYonetModalKapat() {
  document.getElementById('turYonetModal').classList.remove('acik');
}

// Kullanıcı isteği: "eğitim modülünde de aynı şekilde sıralama ve filtreleme
// istiyorum" -- personel modülündeki desenin aynısı (bkz. modules/personel/ui.js
// _prsSiralamaAlani/_prsSutunSiraliListe): Eğitim Türü filtresi (turFiltre) ve
// tablo başlığına tıklayarak sıralama.
let _egtSiralamaAlani = null;
let _egtSiralamaYon = 'asc';

const EGT_SIRALANABILIR_ALANLAR = {
  personelAdi: { tip: 'metin' },
  personelIsveren: { tip: 'metin' },
  turAdi: { tip: 'metin' },
  tarih: { tip: 'metin' },
  bitisTarihi: { tip: 'metin' },
  durum: { tip: 'metin' }
};

function _egtTurFiltreDoldur() {
  const secim = document.getElementById('turFiltre');
  if (!secim) return;
  const mevcutDeger = secim.value;
  const turler = egitimTurleriTumu();
  secim.innerHTML = '<option value="">Tüm Eğitim Türleri</option>' + turler.map(t => `<option value="${t.id}">${_egKacir(t.ad)}</option>`).join('');
  if (turler.some(t => t.id === mevcutDeger)) secim.value = mevcutDeger;
}

function _egtSutunSiraliListe(liste) {
  const alan = _egtSiralamaAlani;
  const bilgi = EGT_SIRALANABILIR_ALANLAR[alan];
  if (!bilgi) return liste;
  const yon = _egtSiralamaYon === 'desc' ? -1 : 1;
  return liste.slice().sort((a, b) => {
    const av = String(a[alan] || '');
    const bv = String(b[alan] || '');
    // Boş değerler (ör. süresiz kayıtların bitiş tarihi) her iki yönde de en sona.
    if (!av && bv) return 1;
    if (av && !bv) return -1;
    return av.localeCompare(bv, 'tr') * yon;
  });
}

function _egtBaslikSiralamayiKur() {
  document.querySelectorAll('#tabloBasligi [data-sirala]').forEach(th => {
    th.style.cursor = 'pointer';
    th.addEventListener('click', () => {
      const alan = th.getAttribute('data-sirala');
      if (_egtSiralamaAlani === alan) {
        _egtSiralamaYon = _egtSiralamaYon === 'asc' ? 'desc' : 'asc';
      } else {
        _egtSiralamaAlani = alan;
        _egtSiralamaYon = 'asc';
      }
      kayitTablosunuCiz(document.getElementById('aramaKutusu').value);
    });
  });
}

function _egtBaslikOklariniGuncelle() {
  document.querySelectorAll('#tabloBasligi [data-sirala]').forEach(th => {
    const alan = th.getAttribute('data-sirala');
    const temizAd = th.textContent.replace(/ ▲| ▼| ⇅/g, '');
    th.title = 'Sıralamak için tıklayın';
    // Sıralanabilir başlıklar tıklanabilir olduğu belli olsun diye pasifken ⇅ gösterir.
    th.textContent = temizAd + (alan === _egtSiralamaAlani ? (_egtSiralamaYon === 'asc' ? ' ▲' : ' ▼') : ' ⇅');
  });
  const secim = document.getElementById('siralamaSecim');
  if (secim) {
    const deger = _egtSiralamaAlani ? `${_egtSiralamaAlani}|${_egtSiralamaYon}` : '';
    secim.value = Array.from(secim.options).some(o => o.value === deger) ? deger : '';
  }
}

function _egtSiralamaSecimiDegisti() {
  const [alan, yon] = document.getElementById('siralamaSecim').value.split('|');
  _egtSiralamaAlani = alan || null;
  _egtSiralamaYon = yon || 'asc';
  kayitTablosunuCiz(document.getElementById('aramaKutusu').value);
}

// bkz. modules/personel/ui.js _prsUstAltScrollKur/_prsUstAltScrollGenisligiGuncelle
function _egtUstAltScrollKur() {
  const ust = document.getElementById('tabloScrollUst');
  const alt = document.getElementById('tabloScrollAlt');
  if (!ust || !alt) return;
  let _senkronizeEdiliyor = false;
  ust.addEventListener('scroll', () => {
    if (_senkronizeEdiliyor) return;
    _senkronizeEdiliyor = true;
    alt.scrollLeft = ust.scrollLeft;
    _senkronizeEdiliyor = false;
  });
  alt.addEventListener('scroll', () => {
    if (_senkronizeEdiliyor) return;
    _senkronizeEdiliyor = true;
    ust.scrollLeft = alt.scrollLeft;
    _senkronizeEdiliyor = false;
  });
}

function _egtUstAltScrollGenisligiGuncelle() {
  const alt = document.getElementById('tabloScrollAlt');
  const icerik = document.getElementById('tabloScrollUstIcerik');
  if (!alt || !icerik) return;
  const tablo = alt.querySelector('table');
  icerik.style.width = (tablo ? tablo.scrollWidth : alt.scrollWidth) + 'px';
}

function egitimSayfasiniBaslat(firma) {
  _aktifFirma = firma;
  egitimTurleriniAyarla(_aktifFirma);
  _egtUstAltScrollKur();
  _egtBaslikSiralamayiKur();
  _egtTurFiltreDoldur();

  document.getElementById('yeniKayitBtn').addEventListener('click', () => modalAc());
  document.getElementById('modalKapatBtn').addEventListener('click', modalKapat);
  document.getElementById('modalIptalBtn').addEventListener('click', modalKapat);
  document.getElementById('egitimForm').addEventListener('submit', formGonderildi);
  document.getElementById('aramaKutusu').addEventListener('input', e => kayitTablosunuCiz(e.target.value));
  document.getElementById('turFiltre').addEventListener('change', () => kayitTablosunuCiz(document.getElementById('aramaKutusu').value));
  document.getElementById('egitimTuruId').addEventListener('change', turAlanlariniGuncelle);
  document.getElementById('suresizMi').addEventListener('change', turAlanlariniGuncelle);
  document.getElementById('belgePdfSecBtn').addEventListener('click', () => document.getElementById('belgePdfDosya').click());
  document.getElementById('belgeFotoCekBtn').addEventListener('click', () => document.getElementById('belgeFotoCekDosya').click());
  document.getElementById('belgeFotoSecBtn').addEventListener('click', () => document.getElementById('belgeFotoSecDosya').click());
  document.getElementById('belgePdfDosya').addEventListener('change', _egtBelgeDosyasiSecildi);
  document.getElementById('belgeFotoCekDosya').addEventListener('change', _egtBelgeDosyasiSecildi);
  document.getElementById('belgeFotoSecDosya').addEventListener('change', _egtBelgeDosyasiSecildi);
  document.getElementById('siralamaSecim').addEventListener('change', _egtSiralamaSecimiDegisti);
  document.getElementById('sekmeKayitlar').addEventListener('click', () => gorunumDegistir('kayitlar'));
  document.getElementById('sekmeDurum').addEventListener('click', () => gorunumDegistir('durum'));
  document.getElementById('sekmeTemelIsg').addEventListener('click', () => gorunumDegistir('temelIsg'));
  document.getElementById('sekmeMateryal').addEventListener('click', () => gorunumDegistir('materyal'));
  document.getElementById('temelIsgAramaKutusu').addEventListener('input', temelIsgTablosunuCiz);
  document.getElementById('temelIsgYilFiltre').addEventListener('change', temelIsgTablosunuCiz);
  document.getElementById('temelIsgBolumFiltre').addEventListener('change', temelIsgTablosunuCiz);
  ['temelIsgBaslangic', 'temelIsgBitis', 'temelIsgTurFiltre', 'temelIsgAldiFiltre'].forEach(id =>
    document.getElementById(id).addEventListener('change', temelIsgTablosunuCiz));
  document.getElementById('temelIsgEylulKasimBtn').addEventListener('click', () => {
    const yil = new Date().getFullYear();
    document.getElementById('temelIsgBaslangic').value = `${yil}-09-01`;
    document.getElementById('temelIsgBitis').value = `${yil}-11-30`;
    temelIsgTablosunuCiz();
  });
  document.getElementById('temelIsgDonemTemizleBtn').addEventListener('click', () => {
    ['temelIsgBaslangic', 'temelIsgBitis'].forEach(id => { document.getElementById(id).value = ''; });
    document.getElementById('temelIsgYilFiltre').value = '';
    temelIsgTablosunuCiz();
  });
  document.getElementById('temelIsgDisaAktarBtn').addEventListener('click', () => {
    excelDisaAktar(_temelIsgFiltrelenmisListe(), TEMEL_ISG_EXPORT_KOLONLARI, 'temel_isg_egitimleri.xlsx');
  });
  _temelIsgBaslikSiralamayiKur();
  materyalSayfasiniBaslat();
  // Kullanıcı isteği: "sınav oluşturucu modülünü de eğitimin içine koyalım"
  // — eskiden ayrı modules/sinav/ sayfasıydı (bkz. sinav.js/-ui.js dosya
  // başı notları).
  document.getElementById('sekmeSinav').addEventListener('click', () => gorunumDegistir('sinav'));
  sinavSayfasiniBaslat();

  document.getElementById('sertTehlikeSinifi').addEventListener('change', _sertifikaSureOnizlemesiGuncelle);
  document.getElementById('sertEgitimTuru').addEventListener('change', _sertifikaSureOnizlemesiGuncelle);
  document.getElementById('sertAyarIptalBtn').addEventListener('click', sertifikaAyarModalKapat);
  document.getElementById('sertAyarKapatBtn').addEventListener('click', sertifikaAyarModalKapat);
  const _sertifikaOlusturVeKapat = async (btn, format) => {
    const id = _sertifikaKayitId;
    if (!id) return;
    const secim = {
      tehlikeSinifi: document.getElementById('sertTehlikeSinifi').value,
      ilkTekrar: document.getElementById('sertEgitimTuru').value
    };
    btn.disabled = true;
    try {
      await egitimSertifikasiOlustur(id, secim, format);
      sertifikaAyarModalKapat();
    } catch (hata) {
      console.error(hata);
      alert('Sertifika oluşturulamadı: ' + (hata.message || hata));
    } finally {
      btn.disabled = false;
    }
  };
  // Kullanıcı isteği: "sertifika sadece word olsun pdf istemiyorum" — PDF
  // seçeneği kaldırıldı, sertifika artık her zaman Word olarak üretiliyor.
  document.getElementById('sertAyarWordBtn').addEventListener('click', e => _sertifikaOlusturVeKapat(e.target, 'word'));

  document.getElementById('tumunuSecCheckbox').addEventListener('change', e => {
    const gorunenler = egitimKayitlariniGetir(document.getElementById('aramaKutusu').value, _aktifFirma);
    if (e.target.checked) gorunenler.forEach(k => _seciliKayitIdleri.add(k.id));
    else gorunenler.forEach(k => _seciliKayitIdleri.delete(k.id));
    kayitTablosunuCiz(document.getElementById('aramaKutusu').value);
  });

  document.getElementById('topluSilBtn').addEventListener('click', async () => {
    const sayi = _seciliKayitIdleri.size;
    if (!sayi) return;
    if (!(await onayModali(`Seçili ${sayi} eğitim/sertifika kaydını silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`, 'Sil'))) return;
    _seciliKayitIdleri.forEach(id => egitimKaydiSil(id));
    _seciliKayitIdleri.clear();
    kayitTablosunuCiz(document.getElementById('aramaKutusu').value);
  });

  // Kullanıcı isteği: "bu sayfada seçtiklerimi toplu sertifika basmak
  // istiyorum" — bkz. cikti.js egitimSertifikalariTopluOlustur.
  document.getElementById('topluSertifikaBtn').addEventListener('click', async e => {
    const sayi = _seciliKayitIdleri.size;
    if (!sayi) return;
    const btn = e.target;
    btn.disabled = true;
    const eskiMetin = btn.textContent;
    btn.textContent = 'Oluşturuluyor…';
    try {
      await egitimSertifikalariTopluOlustur(Array.from(_seciliKayitIdleri));
    } catch (hata) {
      console.error(hata);
      alert('Toplu sertifika oluşturulamadı: ' + (hata.message || hata));
    } finally {
      btn.disabled = false;
      btn.textContent = eskiMetin;
    }
  });

  document.getElementById('sablonIndirBtn').addEventListener('click', () => {
    excelSablonIndir(EGITIM_IMPORT_KOLONLARI, 'egitim_sablonu.xlsx');
  });
  document.getElementById('disaAktarBtn').addEventListener('click', () => {
    excelDisaAktar(egitimKayitlariniGetir('', _aktifFirma), EGITIM_EXPORT_KOLONLARI, 'egitim_kayitlari.xlsx');
  });
  document.getElementById('iceAktarBtn').addEventListener('click', () => {
    document.getElementById('iceAktarDosya').click();
  });
  document.getElementById('iceAktarDosya').addEventListener('change', e => {
    const dosya = e.target.files[0];
    excelIceAktar(dosya, EGITIM_IMPORT_KOLONLARI, (satirlar, hataMesaji) => {
      e.target.value = '';
      if (hataMesaji) { alert(hataMesaji); return; }
      const sonuc = excelToplulIceAktarSonucOzetle(satirlar, _egitimIceAktarSatiriEkle);
      alert(excelIceAktarOzetMesaji(sonuc));
      kayitTablosunuCiz(document.getElementById('aramaKutusu').value);
    });
  });

  document.getElementById('mykBelgeEkleBtn').addEventListener('click', () => mykKaydiModalAc());
  document.getElementById('mykRaporuBtn').addEventListener('click', async () => {
    const dugme = document.getElementById('mykRaporuBtn');
    const eskiMetin = dugme.textContent;
    dugme.disabled = true;
    dugme.textContent = 'Hazırlanıyor...';
    try {
      await egitimMykRaporuPdfOlustur();
    } catch (hata) {
      console.error(hata);
      alert('Rapor üretilemedi: ' + (hata.message || hata));
    } finally {
      dugme.disabled = false;
      dugme.textContent = eskiMetin;
    }
  });

  document.getElementById('eskiMatrisIceAktarBtn').addEventListener('click', () => document.getElementById('eskiMatrisIceAktarDosya').click());
  document.getElementById('eskiMatrisIceAktarDosya').addEventListener('change', e => {
    const dosya = e.target.files[0];
    e.target.value = '';
    if (dosya) _eskiEgitimMatrisiIceAktar(dosya);
  });

  document.getElementById('personelAramaKutusu').addEventListener('input', e => {
    personelSecimleriniDoldur(e.target.value, document.getElementById('personelId').value);
  });
  document.getElementById('serbestAdMi').addEventListener('change', _serbestAdAlaniniGuncelle);

  document.getElementById('topluGirisBtn').addEventListener('click', () => topluModalAc());
  document.getElementById('topluIptalBtn').addEventListener('click', topluModalKapat);
  document.getElementById('topluKapatBtn').addEventListener('click', topluModalKapat);
  document.getElementById('topluForm').addEventListener('submit', topluFormGonderildi);
  document.getElementById('topluTuruId').addEventListener('change', topluTurAlanlariniGuncelle);
  document.getElementById('topluPersonelArama').addEventListener('input', e => _topluPersonelListesiCiz(e.target.value));
  document.getElementById('topluTumunuSecCheckbox').addEventListener('change', e => {
    const kucuk = (document.getElementById('topluPersonelArama').value || '').trim().toLocaleLowerCase('tr-TR');
    const gorunenler = _personelSirali().filter(p =>
      !kucuk || p.adSoyad.toLocaleLowerCase('tr-TR').includes(kucuk) || p.sicilNo.toLowerCase().includes(kucuk)
    );
    if (e.target.checked) gorunenler.forEach(p => _topluSeciliPersonelIdleri.add(p.id));
    else gorunenler.forEach(p => _topluSeciliPersonelIdleri.delete(p.id));
    _topluPersonelListesiCiz(document.getElementById('topluPersonelArama').value);
  });

  document.getElementById('turYonetBtn').addEventListener('click', () => turYonetModalAc());
  document.getElementById('turYonetKapatBtn').addEventListener('click', turYonetModalKapat);
  document.getElementById('turEkleBtn').addEventListener('click', () => {
    const sonuc = firmaOzelEgitimTuruEkle(_aktifFirma.id, document.getElementById('yeniTurAdi').value, document.getElementById('yeniTurYil').value);
    if (!sonuc.basarili) { alert(sonuc.hata); return; }
    _aktifFirma = sonuc.firma;
    egitimTurleriniAyarla(_aktifFirma);
    document.getElementById('yeniTurAdi').value = '';
    document.getElementById('yeniTurYil').value = '1';
    _ozelTurListesiCiz();
    _turSureListesiCiz();
    turSecimleriniDoldur();
  });

  personelSecimleriniDoldur();
  turSecimleriniDoldur();
  gorunumDegistir('kayitlar');
}

function gorunumDegistir(gorunum) {
  _egitimGorunum = gorunum;
  document.getElementById('sekmeKayitlar').classList.toggle('sekme-seciliDegil', gorunum !== 'kayitlar');
  document.getElementById('sekmeDurum').classList.toggle('sekme-seciliDegil', gorunum !== 'durum');
  document.getElementById('sekmeTemelIsg').classList.toggle('sekme-seciliDegil', gorunum !== 'temelIsg');
  document.getElementById('sekmeSinav').classList.toggle('sekme-seciliDegil', gorunum !== 'sinav');
  document.getElementById('sekmeMateryal').classList.toggle('sekme-seciliDegil', gorunum !== 'materyal');
  document.getElementById('kayitlarBolumu').style.display = gorunum === 'kayitlar' ? '' : 'none';
  document.getElementById('durumBolumu').style.display = gorunum === 'durum' ? '' : 'none';
  document.getElementById('temelIsgBolumu').style.display = gorunum === 'temelIsg' ? '' : 'none';
  document.getElementById('sinavBolumu').style.display = gorunum === 'sinav' ? '' : 'none';
  document.getElementById('materyalBolumu').style.display = gorunum === 'materyal' ? '' : 'none';

  if (gorunum === 'kayitlar') {
    kayitTablosunuCiz(document.getElementById('aramaKutusu').value);
  } else if (gorunum === 'durum') {
    durumTablosunuCiz();
  } else if (gorunum === 'temelIsg') {
    _temelIsgFiltreSecimleriniDoldur();
    temelIsgTablosunuCiz();
  } else if (gorunum === 'materyal') {
    materyalTablosunuCiz(document.getElementById('materyalAramaKutusu').value);
  } else {
    sinavSekmeDegistir(_sinavSekme);
  }
}

// Personel listesi her yerde alfabetik (kullanıcı isteği: "personeller
// alfabitik sıraya göre dizilsin"); 260+ kayıtla arama olmadan bulmak zor
// olduğundan tek kayıt modalında da bir arama kutusu var (bkz. modalAc,
// _personelAramaKutusuFiltrele).
function _personelSirali() {
  return personelleriGetir('', false).sort((a, b) => a.adSoyad.localeCompare(b.adSoyad, 'tr-TR'));
}

// Kullanıcı isteği (2026-12-02): "iş kazası sonrası personel işten ayrılmış,
// işe dönüş eğitimi girişi yapamıyorum" — tek kayıt formunda işten ayrılanlar
// da listenin sonunda ayrı grupta seçilebilir (toplu giriş/durum tablosu yine
// yalnızca çalışanlar).
function personelSecimleriniDoldur(aramaMetni, seciliId) {
  const secim = document.getElementById('personelId');
  const kucuk = (aramaMetni || '').trim().toLocaleLowerCase('tr-TR');
  const eslesir = p => !kucuk || p.adSoyad.toLocaleLowerCase('tr-TR').includes(kucuk) || String(p.sicilNo || '').toLowerCase().includes(kucuk);
  const personeller = _personelSirali().filter(eslesir);
  const ayrilanlar = personelleriGetir('', true).filter(eslesir).sort((a, b) => a.adSoyad.localeCompare(b.adSoyad, 'tr-TR'));
  const secenek = (p, ek) => `<option value="${p.id}">${_egKacir(p.adSoyad)} (${_egKacir(p.sicilNo)})${p.isveren ? ' — ' + _egKacir(p.isveren) : ''}${ek || ''}</option>`;
  secim.innerHTML = personeller.map(p => secenek(p)).join('')
    + (ayrilanlar.length ? `<optgroup label="İşten ayrılanlar">${ayrilanlar.map(p => secenek(p, ` — ayrıldı ${p.istenCikisTarihi ? gunAyYil(p.istenCikisTarihi) : ''}`)).join('')}</optgroup>` : '');
  if (seciliId && personeller.concat(ayrilanlar).some(p => p.id === seciliId)) secim.value = seciliId;
}

// "Personel listesinde yok — ismi elle yaz" seçiliyken liste yerine isim kutusu.
function _serbestAdAlaniniGuncelle() {
  const serbest = document.getElementById('serbestAdMi').checked;
  document.getElementById('serbestAd').style.display = serbest ? '' : 'none';
  document.getElementById('personelId').style.display = serbest ? 'none' : '';
  document.getElementById('personelAramaKutusu').style.display = serbest ? 'none' : '';
  if (serbest) document.getElementById('serbestAd').focus();
}

function turSecimleriniDoldur() {
  const secim = document.getElementById('egitimTuruId');
  secim.innerHTML = egitimTurleriTumu().map(t => `<option value="${t.id}">${_egKacir(t.ad)}</option>`).join('');
  turAlanlariniGuncelle();
}

function turAlanlariniGuncelle() {
  const tur = egitimTuruGetir(document.getElementById('egitimTuruId').value);
  const suresizMi = document.getElementById('suresizMi').checked;
  document.getElementById('tarihEtiket').textContent = tur && tur.hesaplama === 'dogrudan'
    ? (suresizMi ? 'Düzenlenme Tarihi (opsiyonel)' : 'Son Geçerlilik Tarihi')
    : (tur && tur.ikiGunluMu ? '1. Gün Tarihi' : 'Eğitim Tarihi');
  // Kullanıcı isteği: "eğitim türlerini yönette süre var, tek tek eğitim
  // girerken de sormasın, direkt eğitim türüne göre süreyi kendi yazsın" —
  // alan artık hiç gösterilmiyor; yeni kayıtta türün varsayılan süresi
  // sessizce kullanılır (düzenlemede mevcut kaydın süresi korunur, bkz.
  // modalAc).
  document.getElementById('saatSatiri').style.display = 'none';
  if (tur && tur.saatliMi && !_duzenlenenKayitId) {
    document.getElementById('saat').value = tur.varsayilanSaat || '';
  }
  document.getElementById('tarih2Satiri').style.display = tur && tur.ikiGunluMu ? '' : 'none';
  document.getElementById('aciklamaSatiri').style.display = tur && tur.belgeAdiVarMi ? '' : 'none';
}

// Depoda normal olmayan bir değer varsa (ör. eski/bozuk bir kayıtta tam zaman
// damgası saklanmışsa) bile tabloda her zaman sade "GG.AA.YYYY" gösterir.
function _egitimTarihGoruntu(deger) {
  if (!deger) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(deger)) return gunAyYil(deger.slice(0, 10));
  const d = new Date(deger);
  return isNaN(d) ? deger : gunAyYil(d.toISOString().slice(0, 10));
}

function kayitTablosunuCiz(aramaMetni) {
  const govde = document.getElementById('tabloGovde');
  const bosDurum = document.getElementById('bosDurum');
  // Kullanıcı isteği: "eğitimler düzenlenme tarihine göre sıralansın" --
  // eğitimin kendi tarihi değil, kaydın oluşturulma/son düzenlenme zamanı
  // (en yeni en üstte); toplu girişte eklenen kayıtlar böylece bir arada görünür.
  const turFiltre = document.getElementById('turFiltre');
  let kayitlar = egitimKayitlariniGetir(aramaMetni, _aktifFirma, turFiltre ? turFiltre.value : '');
  kayitlar = _egtSiralamaAlani
    ? _egtSutunSiraliListe(kayitlar)
    : kayitlar.sort((a, b) => (b.guncellemeTarihi || b.olusturmaTarihi || '').localeCompare(a.guncellemeTarihi || a.olusturmaTarihi || ''));
  _egtBaslikOklariniGuncelle();

  govde.innerHTML = '';

  if (kayitlar.length === 0) {
    bosDurum.classList.add('gorunur');
    bosDurum.textContent = aramaMetni
      ? 'Aramanızla eşleşen kayıt bulunamadı.'
      : 'Henüz eğitim/sertifika kaydı eklenmedi.';
    _topluSilDurumunuGuncelle([]);
    _egtUstAltScrollGenisligiGuncelle();
    return;
  }
  bosDurum.classList.remove('gorunur');

  kayitlar.forEach(k => {
    const satir = document.createElement('tr');
    satir.innerHTML = `
      <td><input type="checkbox" class="satir-secim" data-secim="${k.id}" ${_seciliKayitIdleri.has(k.id) ? 'checked' : ''}></td>
      <td>
        <div style="display:grid; grid-template-columns:repeat(2, auto); gap:4px;">
          <button class="tablo-buton" data-duzenle="${k.id}">Düzenle</button>
          <button class="tablo-buton sil" data-sil="${k.id}">Sil</button>
          <button class="tablo-buton" data-sertifika-word="${k.id}">Sertifika</button>
          ${k.belgeDosyasi ? `<button class="tablo-buton" data-belge-ac="${k.belgeDosyasi}" style="grid-column:1 / -1;">📄 Belge</button>` : ''}
        </div>
      </td>
      <td>${_egKacir(k.personelAdi)}${k.serbestMi ? ' <span class="genel-rozet" style="background:#f1f5f9; color:#475569;" title="Personel listesinde yok, adı elle yazıldı">listede yok</span>' : ''}${k.ayrildiMi ? ' <span class="genel-rozet" style="background:#fef3c7; color:#92400e;">ayrıldı</span>' : ''}</td>
      <td>${_egKacir(k.personelIsveren) || '-'}</td>
      <td>${_egKacir(k.turAdi)}${k.aciklama ? ' — ' + _egKacir(k.aciklama) : ''}</td>
      <td>${k.tarih2 ? _egitimTarihGoruntu(k.tarih) + ' - ' + _egitimTarihGoruntu(k.tarih2) : _egitimTarihGoruntu(k.tarih)}</td>
      <td>${_egKacir(k.saat) || '-'}</td>
      <td>${k.bitisTarihi ? _egitimTarihGoruntu(k.bitisTarihi) : '-'}</td>
      <td><span class="durum-rozet durum-${k.durum}">${_egtDurumMetni(k)}</span></td>
    `;
    govde.appendChild(satir);
  });

  govde.querySelectorAll('[data-belge-ac]').forEach(btn => {
    btn.addEventListener('click', () => _egtBelgeAc(btn.getAttribute('data-belge-ac')));
  });

  govde.querySelectorAll('[data-duzenle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const kayit = egitimKaydiIdIleGetirRepo(btn.getAttribute('data-duzenle'));
      if (kayit) modalAc(kayit);
    });
  });

  // Kullanıcı isteği: "sertifika sadece word olsun pdf istemiyorum" — PDF
  // seçeneği tamamen kaldırıldı, tek "Sertifika" butonu her zaman Word üretir
  // (Temel İSG için ayar modalı açılır, diğer türlerde doğrudan üretilir).
  govde.querySelectorAll('[data-sertifika-word]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-sertifika-word');
      const kayit = egitimKaydiIdIleGetirRepo(id);
      if (kayit && kayit.egitimTuruId === 'temel_isg') {
        sertifikaAyarModalAc(id);
        return;
      }
      btn.disabled = true;
      try { await egitimSertifikasiOlustur(id, null, 'word'); }
      catch (hata) { console.error(hata); alert('Sertifika oluşturulamadı: ' + (hata.message || hata)); }
      finally { btn.disabled = false; }
    });
  });

  govde.querySelectorAll('[data-sil]').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (await onayModali('Bu kaydı silmek istediğinize emin misiniz?', 'Sil')) {
        const id = btn.getAttribute('data-sil');
        egitimKaydiSil(id);
        _seciliKayitIdleri.delete(id);
        kayitTablosunuCiz(document.getElementById('aramaKutusu').value);
      }
    });
  });

  govde.querySelectorAll('[data-secim]').forEach(kutu => {
    kutu.addEventListener('change', () => {
      const id = kutu.getAttribute('data-secim');
      if (kutu.checked) _seciliKayitIdleri.add(id);
      else _seciliKayitIdleri.delete(id);
      _topluSilDurumunuGuncelle(kayitlar);
    });
  });

  _topluSilDurumunuGuncelle(kayitlar);
  _egtUstAltScrollGenisligiGuncelle();
}

function _topluSilDurumunuGuncelle(gorunenler) {
  const buton = document.getElementById('topluSilBtn');
  const sayi = _seciliKayitIdleri.size;
  buton.style.display = sayi ? '' : 'none';
  buton.textContent = `Seçilenleri Sil (${sayi})`;

  const sertifikaBtn = document.getElementById('topluSertifikaBtn');
  sertifikaBtn.style.display = sayi ? '' : 'none';
  sertifikaBtn.textContent = `Seçilenlere Sertifika Bas (${sayi})`;

  const tumunuSec = document.getElementById('tumunuSecCheckbox');
  const gorunenSecili = gorunenler.length > 0 && gorunenler.every(k => _seciliKayitIdleri.has(k.id));
  tumunuSec.checked = gorunenSecili;
  tumunuSec.indeterminate = !gorunenSecili && gorunenler.some(k => _seciliKayitIdleri.has(k.id));
}

// ==================== TEMEL İSG EĞİTİMLERİ (ayrı sekme) ====================
// Kullanıcı isteği: "eğitim modülünde temel isg eğitimlerini ayrı bir
// sekmede görmek istiyorum, yıl olarak seçilebilsin, kişi olarak arama
// yapılabilsin veya bölüm olarak, çıktı alınabilsin" sonra "istediğim şey
// personellerin tamamı olsun, sicil no'suna göre istersem isimlerine göre
// de sıralayayım, aldığı eğitim tarihleri yazsın tabloda, tüm personel
// olsun yani temel eğitim aldıkça tabloya eklensin" — satır = PERSONEL
// (eğitim almamışlar dahil TÜM aktif personel), o kişinin bugüne kadarki
// TÜM Temel İSG eğitim tarihleri tek satırda listelenir.

const TEMEL_ISG_SIRALANABILIR_ALANLAR = ['sicilNo', 'adSoyad', 'bolum', 'gorev', 'bitisTarihi'];
let _temelIsgSiralamaAlani = 'sicilNo';
let _temelIsgSiralamaYon = 'asc';

const TEMEL_ISG_EXPORT_KOLONLARI = [
  { anahtar: 'sicilNo', baslik: 'Sicil No' },
  { anahtar: 'adSoyad', baslik: 'Ad Soyad' },
  { anahtar: 'bolum', baslik: 'Bölüm' },
  { anahtar: 'gorev', baslik: 'Görev' },
  { anahtar: 'isveren', baslik: 'İşyeri Sicili' },
  { anahtar: 'tarihlerMetni', baslik: 'Eğitim Tarihleri' },
  { anahtar: 'donemDurumMetni', baslik: 'Dönemde' },
  { anahtar: 'bitisTarihiMetni', baslik: 'Geçerlilik Bitiş' },
  { anahtar: 'durumMetni', baslik: 'Durum' }
];

// TÜM aktif personeli, her birinin TÜM Temel İSG eğitim kayıtlarıyla
// birleştirip tek satıra indirger -- hiç eğitimi olmayan personel de dahil
// (durum: 'kayit_yok'), en güncel kayda göre Geçerlilik Bitiş/Durum hesaplanır.
function _temelIsgPersonelListesi() {
  const tumKayitlar = egitimKayitlariniGetir('', _aktifFirma, 'temel_isg');
  const personelBasinaKayitlar = new Map();
  tumKayitlar.forEach(k => {
    if (!personelBasinaKayitlar.has(k.personelId)) personelBasinaKayitlar.set(k.personelId, []);
    personelBasinaKayitlar.get(k.personelId).push(k);
  });

  return personelleriGetir('', false).map(p => {
    const kayitlar = (personelBasinaKayitlar.get(p.id) || [])
      .slice()
      .sort((a, b) => (a.tarih || '').localeCompare(b.tarih || ''));

    // Her kayıt için ilk/tekrar ve görüntü metni önceden hesaplanır; dönem/tür
    // filtresi bu zenginleştirilmiş kayıtlar üzerinden uygulanır (bkz.
    // _temelIsgFiltrelenmisListe).
    const zengin = kayitlar.map(k => {
      const ilkTekrar = _egitimIlkMiTekrarMi(k, tumKayitlar);
      const tarihMetni = k.tarih2 ? `${_egitimTarihGoruntu(k.tarih)} - ${_egitimTarihGoruntu(k.tarih2)}` : _egitimTarihGoruntu(k.tarih);
      return { tarih: k.tarih || '', ilkTekrar, metin: `${tarihMetni} (${ilkTekrar === 'tekrar' ? 'Tekrar' : 'İlk'})` };
    });
    const tarihlerMetni = zengin.length ? zengin.map(z => z.metin).join(', ') : '-';

    const sonKayit = kayitlar[kayitlar.length - 1] || null;

    return {
      personelId: p.id,
      sicilNo: p.sicilNo || '',
      adSoyad: p.adSoyad || '',
      bolum: p.bolum || '',
      gorev: p.gorev || '',
      isveren: p.isveren || '',
      kayitSayisi: kayitlar.length,
      kayitlar: zengin,
      tarihlerMetni,
      bitisTarihi: sonKayit ? (sonKayit.bitisTarihi || '') : '',
      bitisTarihiMetni: sonKayit && sonKayit.bitisTarihi ? _egitimTarihGoruntu(sonKayit.bitisTarihi) : '-',
      durum: sonKayit ? sonKayit.durum : 'kayit_yok',
      durumMetni: sonKayit ? (DURUM_METIN[sonKayit.durum] || sonKayit.durum) : DURUM_METIN.kayit_yok
    };
  });
}

function _temelIsgFiltreSecimleriniDoldur() {
  const yilSecim = document.getElementById('temelIsgYilFiltre');
  const seciliYil = yilSecim.value;
  const tumKayitlar = egitimKayitlariniGetir('', _aktifFirma, 'temel_isg');
  const yillar = Array.from(new Set(tumKayitlar.map(k => (k.tarih || '').slice(0, 4)).filter(Boolean))).sort((a, b) => b.localeCompare(a));
  yilSecim.innerHTML = '<option value="">Tüm Yıllar</option>' + yillar.map(y => `<option value="${y}">${y}</option>`).join('');
  if (yillar.includes(seciliYil)) yilSecim.value = seciliYil;

  const bolumSecim = document.getElementById('temelIsgBolumFiltre');
  const seciliBolum = bolumSecim.value;
  const bolumler = personelBolumleriGetir(false);
  bolumSecim.innerHTML = '<option value="">Tüm Bölümler</option>' + bolumler.map(b => `<option value="${_egKacir(b)}">${_egKacir(b)}</option>`).join('');
  if (bolumler.includes(seciliBolum)) bolumSecim.value = seciliBolum;
}

function _temelIsgSutunSiraliListe(liste) {
  const alan = _temelIsgSiralamaAlani;
  if (!TEMEL_ISG_SIRALANABILIR_ALANLAR.includes(alan)) return liste;
  const yon = _temelIsgSiralamaYon === 'desc' ? -1 : 1;
  return liste.slice().sort((a, b) => String(a[alan] || '').localeCompare(String(b[alan] || ''), 'tr') * yon);
}

// Kullanıcı isteği: "sicil no'suna göre istersem isimlerine göre de
// sıralayayım" — Personel modülündeki tablo başlığına tıklayarak sıralama
// deseninin aynısı (bkz. personel/ui.js _prsBaslikSiralamayiKur).
function _temelIsgBaslikSiralamayiKur() {
  document.querySelectorAll('#temelIsgTabloBasligi [data-sirala]').forEach(th => {
    th.style.cursor = 'pointer';
    th.addEventListener('click', () => {
      const alan = th.getAttribute('data-sirala');
      if (_temelIsgSiralamaAlani === alan) {
        _temelIsgSiralamaYon = _temelIsgSiralamaYon === 'asc' ? 'desc' : 'asc';
      } else {
        _temelIsgSiralamaAlani = alan;
        _temelIsgSiralamaYon = 'asc';
      }
      temelIsgTablosunuCiz();
    });
  });
}

function _temelIsgBaslikOklariniGuncelle() {
  document.querySelectorAll('#temelIsgTabloBasligi [data-sirala]').forEach(th => {
    const alan = th.getAttribute('data-sirala');
    const temizMetin = th.getAttribute('data-baslik-metni') || th.textContent.replace(/[▲▼]\s*$/, '').trim();
    th.setAttribute('data-baslik-metni', temizMetin);
    th.textContent = temizMetin + (alan === _temelIsgSiralamaAlani ? (_temelIsgSiralamaYon === 'asc' ? ' ▲' : ' ▼') : '');
  });
}

// Kullanıcı isteği: "eylül ekim kasım aylarında temel eğitim tekrarı
// yapıyoruz, bunları ayrı filtreleyebilmem lazım, kimlere yaptık, kaç kişiye
// yaptık, kimlere yapmadık" — Yıl / Dönem (başlangıç–bitiş) / Eğitim türü
// (İlk/Tekrar) filtreleri, personelin DÖNEMDE eğitim alıp almadığını belirler:
//  - hiçbir dönem/tür/yıl filtresi yoksa "aldı" = hiç Temel İSG eğitimi var,
//  - varsa "aldı" = filtreye uyan en az bir eğitim kaydı var ve satırda sadece
//    o dönemin eğitim tarihleri gösterilir.
// Dönüş: { liste (Alan/Almayan filtresi uygulanmış), ozet }; özet sayıları
// arama/bölüm filtresine göre ama Alan/Almayan filtresinden ÖNCE hesaplanır.
function _temelIsgFiltreVeOzet() {
  const aramaMetni = document.getElementById('temelIsgAramaKutusu').value.trim().toLowerCase();
  const yil = document.getElementById('temelIsgYilFiltre').value;
  const bolum = document.getElementById('temelIsgBolumFiltre').value;
  const baslangic = document.getElementById('temelIsgBaslangic').value;
  const bitis = document.getElementById('temelIsgBitis').value;
  const tur = document.getElementById('temelIsgTurFiltre').value;
  const aldiFiltre = document.getElementById('temelIsgAldiFiltre').value;
  const donemFiltreAktif = !!(yil || baslangic || bitis || tur);

  const kapsam = _temelIsgPersonelListesi()
    .filter(p => !aramaMetni ||
      p.sicilNo.toLowerCase().includes(aramaMetni) ||
      p.adSoyad.toLowerCase().includes(aramaMetni) ||
      p.bolum.toLowerCase().includes(aramaMetni) ||
      p.gorev.toLowerCase().includes(aramaMetni))
    .filter(p => !bolum || p.bolum === bolum)
    .map(p => {
      const eslesen = p.kayitlar.filter(k =>
        (!yil || k.tarih.startsWith(yil)) &&
        (!baslangic || k.tarih >= baslangic) &&
        (!bitis || k.tarih <= bitis) &&
        (!tur || k.ilkTekrar === tur));
      const aldi = eslesen.length > 0;
      return Object.assign({}, p, {
        aldi,
        tarihlerMetni: donemFiltreAktif ? (eslesen.length ? eslesen.map(k => k.metin).join(', ') : '-') : p.tarihlerMetni,
        donemDurumMetni: aldi ? 'Aldı' : 'Almadı'
      });
    });

  const alanSayisi = kapsam.filter(p => p.aldi).length;
  const liste = kapsam.filter(p => !aldiFiltre || (aldiFiltre === 'aldi' ? p.aldi : !p.aldi));
  return {
    liste: _temelIsgSutunSiraliListe(liste),
    ozet: { toplam: kapsam.length, aldi: alanSayisi, almadi: kapsam.length - alanSayisi, donemFiltreAktif }
  };
}

function _temelIsgFiltrelenmisListe() {
  return _temelIsgFiltreVeOzet().liste;
}

function temelIsgTablosunuCiz() {
  const govde = document.getElementById('temelIsgTabloGovde');
  const bosDurum = document.getElementById('temelIsgBosDurum');
  const { liste, ozet } = _temelIsgFiltreVeOzet();

  govde.innerHTML = '';
  _temelIsgBaslikOklariniGuncelle();

  const kutu = (etiket, deger, renk) => `<div style="padding:8px 14px; border:1px solid var(--kenarlik); border-radius:8px; font-size:13px;">${etiket}: <b style="color:${renk};">${deger}</b></div>`;
  document.getElementById('temelIsgOzet').innerHTML =
    kutu('Toplam personel', ozet.toplam, 'inherit') +
    kutu(ozet.donemFiltreAktif ? 'Bu dönemde eğitim alan' : 'Eğitim alan', ozet.aldi, '#15803d') +
    kutu(ozet.donemFiltreAktif ? 'Bu dönemde eğitim almayan' : 'Hiç eğitim almayan', ozet.almadi, '#b91c1c');

  if (!liste.length) {
    bosDurum.classList.add('gorunur');
    bosDurum.textContent = 'Filtreyle eşleşen personel bulunamadı.';
    return;
  }
  bosDurum.classList.remove('gorunur');

  liste.forEach(p => {
    const satir = document.createElement('tr');
    satir.innerHTML = `
      <td>${_egKacir(p.sicilNo) || '-'}</td>
      <td>${_egKacir(p.adSoyad)}</td>
      <td>${_egKacir(p.bolum) || '-'}</td>
      <td>${_egKacir(p.gorev) || '-'}</td>
      <td>${_egKacir(p.isveren) || '-'}</td>
      <td>${_egKacir(p.tarihlerMetni)}</td>
      <td><span class="durum-rozet ${p.aldi ? 'durum-gecerli' : 'durum-gecmis'}">${p.donemDurumMetni}</span></td>
      <td>${_egKacir(p.bitisTarihiMetni)}</td>
      <td><span class="durum-rozet durum-${p.durum}">${_egKacir(p.durumMetni)}</span></td>
    `;
    govde.appendChild(satir);
  });
}

function durumTablosunuCiz() {
  const kutu = document.getElementById('durumTablosuKutusu');
  const satirlar = egitimDurumTablosuOlustur(_aktifFirma);

  if (satirlar.length === 0) {
    kutu.innerHTML = '<div class="bos-durum gorunur">Durum tablosu için aktif personel bulunamadı.</div>';
    return;
  }

  const basliklar = egitimTurleriTumu().map(t => `<th>${_egKacir(t.ad)}</th>`).join('');
  const govde = satirlar.map(satir => `
    <tr>
      <td>${_egKacir(satir.personelAdi)}</td>
      <td>${_egKacir(satir.personelIsveren) || '-'}</td>
      ${satir.hucreler.map(h => `
        <td>
          <span class="durum-rozet durum-${h.durum}" title="${h.sonTarih ? 'Son: ' + _egitimTarihGoruntu(h.sonTarih) : ''}">${DURUM_METIN[h.durum]}</span>
        </td>
      `).join('')}
    </tr>
  `).join('');

  kutu.innerHTML = `
    <div class="tablo-scroll">
      <table class="veri-tablosu">
        <thead><tr><th>Personel</th><th>İşyeri Sicili</th>${basliklar}</tr></thead>
        <tbody>${govde}</tbody>
      </table>
    </div>
  `;
}

// MYK belgesi girişleri sık tekrarlandığı için ayrı bir hızlı giriş butonu:
// aynı modalı açar, sadece Eğitim/Sertifika Türü'nü doğrudan "MYK Belgesi"ne
// ayarlar (kullanıcı her seferinde dropdown'dan seçmek zorunda kalmaz).
function mykKaydiModalAc() {
  modalAc();
  document.getElementById('egitimTuruId').value = 'myk';
  turAlanlariniGuncelle();
}

// ---- Belge (PDF) ekleme ----
// Kullanıcı isteği: "myk belgesi girişinde pdf ekleme de olsun, belgeyi
// ekleyip daha sonra indirebileyim veya tıkladığımda açılsın" — core/data.js
// fotoSikistir/fotoYukle SADECE görsel (jpeg/png/webp) kabul ettiğinden PDF
// için kullanılamaz; dosya doğrudan data URL'e okunup mevcut "fotoref:<id>"
// dolaylı referans sistemine (fotoBuyukKaydet) aynen bir fotoğrafmış gibi
// yazılır — bu sistem içerik türünü kontrol etmez, yalnızca boyut sorunundan
// (Firestore ~1MB belge sınırı) kaçınmak için her PDF kendi küçük belgesine
// yazılır.
function _pdfDosyasiniDataUrlOku(dosya) {
  return new Promise((coz, red) => {
    const okuyucu = new FileReader();
    okuyucu.onload = () => coz(okuyucu.result);
    okuyucu.onerror = () => red(new Error('Dosya okunamadı.'));
    okuyucu.readAsDataURL(dosya);
  });
}

// Kullanıcı isteği: "tüm eğitim kayıtlarına istersem pdf veya fotoğraf ile
// eğitim kayıtlarını ekyebileyim" — PDF Seç, Fotoğraf Çek ve Fotoğraf Seç
// düğmelerinin ÜÇÜ de bu tek fonksiyona bağlanır; dosya türüne göre PDF
// (yukarıdaki ham data URL yolu) veya fotoğraf (fotoSikistir ile küçültülmüş)
// olarak aynı belgeDosyasi alanına yazılır.
async function _egtBelgeDosyasiSecildi(e) {
  const dosya = e.target.files[0];
  e.target.value = '';
  if (!dosya) return;
  const pdfMi = dosya.type === 'application/pdf';
  const fotoMi = dosya.type.startsWith('image/');
  if (!pdfMi && !fotoMi) { alert('Lütfen bir PDF dosyası veya fotoğraf seçin.'); return; }
  // Firestore belge başına ~1MB sınırı var; base64 kodlama ham boyutu ~%37
  // büyüttüğünden 2MB üzerindeki dosyalar güvenli aralığın dışında kalır.
  // Fotoğraflar zaten fotoSikistir ile küçültüldüğünden bu sınıra takılmaz.
  if (pdfMi && dosya.size > 2 * 1024 * 1024) { alert('PDF dosyası çok büyük (maks. 2 MB). Lütfen daha küçük bir dosya seçin.'); return; }
  try {
    const dataUrl = pdfMi ? await _pdfDosyasiniDataUrlOku(dosya) : await fotoSikistir(dosya, 1600, 0.7);
    _egtBelgeDosyasi = await fotoBuyukKaydet(dataUrl, _aktifFirma ? _aktifFirma.slug : '');
    _egtBelgeOnizlemeCiz();
  } catch (hata) {
    alert(hata.message || 'Belge yüklenemedi.');
  }
}

function _egtBelgeOnizlemeCiz() {
  const kutu = document.getElementById('belgeDosyasiOnizleme');
  if (!kutu) return;
  if (!_egtBelgeDosyasi) {
    kutu.innerHTML = '<div style="font-size:12px; color:var(--metin-soluk);">Henüz belge eklenmedi.</div>';
    return;
  }
  kutu.innerHTML = `
    <div style="display:flex; align-items:center; gap:10px;">
      <span style="font-size:12px; color:#16a34a; font-weight:600;">✓ Belge eklendi</span>
      <a href="#" id="belgeDosyasiAcLink" style="font-size:12px;">Aç / İndir</a>
      <button type="button" class="tablo-buton sil">Kaldır</button>
    </div>
  `;
  kutu.querySelector('#belgeDosyasiAcLink').addEventListener('click', e => {
    e.preventDefault();
    _egtBelgeAc(_egtBelgeDosyasi);
  });
  kutu.querySelector('button.sil').addEventListener('click', () => { _egtBelgeDosyasi = ''; _egtBelgeOnizlemeCiz(); });
}

// Kayıt tablosundaki "Belge" bağlantısı (bkz. kayitTablosunuCiz) — aynı
// aç/indir mantığı, sadece kayıt id'sinden okunmuş kaydın belgeDosyasi'nı kullanır.
//
// Kullanıcı raporu: "aç indir değince myk da belgeyi göremiyor" — ekran
// görüntüsü, yeni sekmenin "data:application/pdf;base64,..." adresine
// gittiğini ama TAMAMEN BOŞ kaldığını gösterdi. İki ayrı sorun vardı:
// 1) window.open(...) fotoBuyukCoz'un (Firestore'dan okuyan) await'inden
//    SONRA çağrılıyordu -- tıklamanın doğrudan tetiklediği senkron kullanıcı
//    hareketi zinciri kopuyor, çoğu tarayıcı bunu popup engelleyici ile
//    sessizce engelliyor (bu yüzden önce BOŞ bir sekme senkron açılır).
// 2) Chrome, üst düzey (adres çubuğu) bir sekmenin data: URL'ine
//    YÖNLENDİRİLMESİNİ güvenlik gereği reddeder/boş bırakır -- data URL
//    önce bir Blob'a, sonra kısa ömürlü bir blob: URL'ine çevrilip sekme
//    ORAYA yönlendirilir (tarayıcıların PDF gösterdiği standart yöntem).
async function _egtBelgeAc(referans) {
  if (!referans) { alert('Belge bulunamadı.'); return; }
  const yeniSekme = window.open('', '_blank');
  try {
    const dataUrl = await fotoBuyukCoz(referans);
    if (!dataUrl) { if (yeniSekme) yeniSekme.close(); alert('Belge açılamadı.'); return; }
    const yanit = await fetch(dataUrl);
    const blob = await yanit.blob();
    const blobUrl = URL.createObjectURL(blob);
    if (yeniSekme) yeniSekme.location.href = blobUrl;
    else window.open(blobUrl, '_blank');
  } catch (hata) {
    console.error(hata);
    if (yeniSekme) yeniSekme.close();
    alert('Belge açılamadı: ' + (hata.message || hata));
  }
}

function modalAc(kayit) {
  _duzenlenenKayitId = kayit ? kayit.id : null;
  document.getElementById('modalBaslik').textContent = kayit ? 'Eğitim/Sertifika Kaydını Düzenle' : 'Yeni Eğitim/Sertifika Kaydı';

  document.getElementById('personelAramaKutusu').value = '';
  personelSecimleriniDoldur('', kayit ? kayit.personelId : null);
  turSecimleriniDoldur();

  document.getElementById('personelId').value = kayit ? kayit.personelId : '';
  const serbestKayit = !!(kayit && !kayit.personelId && kayit.serbestAd);
  document.getElementById('serbestAdMi').checked = serbestKayit;
  document.getElementById('serbestAd').value = serbestKayit ? kayit.serbestAd : '';
  _serbestAdAlaniniGuncelle();
  document.getElementById('egitimTuruId').value = kayit ? kayit.egitimTuruId : document.getElementById('egitimTuruId').value;
  document.getElementById('suresizMi').checked = kayit ? !!kayit.suresizMi : false;
  turAlanlariniGuncelle();

  document.getElementById('tarih').value = kayit ? kayit.tarih : '';
  document.getElementById('tarih2').value = kayit ? kayit.tarih2 : '';
  // Yeni kayıtta süre zaten turAlanlariniGuncelle() tarafından türün
  // varsayılanıyla dolduruldu; düzenlemede kaydın kendi süresi kullanılır.
  if (kayit) document.getElementById('saat').value = kayit.saat;
  document.getElementById('aciklama').value = kayit ? (kayit.aciklama || '') : '';
  _egtBelgeDosyasi = kayit ? (kayit.belgeDosyasi || '') : '';
  document.getElementById('belgePdfDosya').value = '';
  document.getElementById('belgeFotoCekDosya').value = '';
  document.getElementById('belgeFotoSecDosya').value = '';
  _egtBelgeOnizlemeCiz();
  temizleFormHatalari();
  document.getElementById('modalKatman').classList.add('acik');
}

function modalKapat() {
  document.getElementById('modalKatman').classList.remove('acik');
  _duzenlenenKayitId = null;
}

function temizleFormHatalari() {
  document.querySelectorAll('#egitimForm .alan-hatasi').forEach(el => el.textContent = '');
}

function formGonderildi(e) {
  e.preventDefault();
  temizleFormHatalari();

  const serbestMi = document.getElementById('serbestAdMi').checked;
  const veriler = {
    personelId: serbestMi ? '' : document.getElementById('personelId').value,
    serbestAd: serbestMi ? document.getElementById('serbestAd').value : '',
    egitimTuruId: document.getElementById('egitimTuruId').value,
    tarih: document.getElementById('tarih').value,
    tarih2: document.getElementById('tarih2').value,
    saat: document.getElementById('saat').value,
    aciklama: document.getElementById('aciklama').value,
    suresizMi: document.getElementById('suresizMi').checked,
    belgeDosyasi: _egtBelgeDosyasi
  };

  const sonuc = _duzenlenenKayitId ? egitimKaydiGuncelle(_duzenlenenKayitId, veriler) : egitimKaydiEkle(veriler);

  if (!sonuc.basarili) {
    Object.keys(sonuc.hatalar).forEach(alan => {
      const hataEl = document.getElementById(alan + 'Hata');
      if (hataEl) hataEl.textContent = sonuc.hatalar[alan];
    });
    return;
  }

  modalKapat();
  kayitTablosunuCiz(document.getElementById('aramaKutusu').value);
  // İşe dönüş eğitimi girildiyse hatırlatma kapansın (bkz. index.html).
  if (typeof window.iseDonusUyarisiniYenile === 'function') window.iseDonusUyarisiniYenile();
}
