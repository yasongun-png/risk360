// Dokümantasyon modülü iş kuralları: numaralandırma, onay akışı, revizyon.

function _dkmKullaniciAdi() {
  const k = typeof oturumdakiKullanici === 'function' ? oturumdakiKullanici() : null;
  return k ? (k.adSoyad || k.kullaniciAdi || '') : '';
}

function _dkmGecmisKaydi(islem, kisi, not) {
  return { tarih: new Date().toISOString(), islem, kisi: kisi || _dkmKullaniciAdi(), not: String(not || '').trim() };
}

// Bir dokümanın tüm sürümleri (oncekiSurumId / sonrakiSurumId zinciri).
function dkmRevizyonZinciriIdleri(id) {
  if (!id) return [];
  const liste = dkmDokumanlariTumunuGetir();
  const harita = new Map(liste.map(d => [d.id, d]));
  const sonuc = new Set([id]);
  let d = harita.get(id);
  while (d && d.oncekiSurumId && !sonuc.has(d.oncekiSurumId)) { sonuc.add(d.oncekiSurumId); d = harita.get(d.oncekiSurumId); }
  d = harita.get(id);
  while (d && d.sonrakiSurumId && !sonuc.has(d.sonrakiSurumId)) { sonuc.add(d.sonrakiSurumId); d = harita.get(d.sonrakiSurumId); }
  liste.forEach(x => { if (x.oncekiSurumId && sonuc.has(x.oncekiSurumId)) sonuc.add(x.id); });
  return Array.from(sonuc);
}

// ---- Numaralandırma ----
// Kural: <ön ek><sıra no (hane sayısı kadar sıfırla)> <son ek>, ör. "P003 İSG".
// Sıra no, aynı türde kullanılmış en büyük numaranın bir fazlasıdır.
function dkmNumaraBicimle(tur, sira, ayarlar) {
  const a = ayarlar || dkmAyarlariGetir();
  const onek = a.onekler[tur] || dkmTurBilgisi(tur).onek;
  return `${onek}${String(sira).padStart(a.haneSayisi, '0')}${a.sonek ? ' ' + a.sonek : ''}`;
}

function _dkmNumaradanSira(no, onek) {
  const m = String(no || '').trim().toLocaleUpperCase('tr-TR').match(new RegExp('^' + onek.toLocaleUpperCase('tr-TR').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*0*(\\d+)'));
  return m ? parseInt(m[1], 10) : 0;
}

function dkmSonrakiNumara(tur) {
  const a = dkmAyarlariGetir();
  const onek = a.onekler[tur] || dkmTurBilgisi(tur).onek;
  // Başka türlerin ön eki bu türün ön ekiyle başlıyorsa (P ve PL) karışmasın.
  const uzunOnekler = Object.values(a.onekler).filter(o => o.length > onek.length && o.toLocaleUpperCase('tr-TR').startsWith(onek.toLocaleUpperCase('tr-TR')));
  let enBuyuk = 0;
  dkmDokumanlariTumunuGetir().forEach(d => {
    const no = String(d.dokumanNo || '').toLocaleUpperCase('tr-TR');
    if (uzunOnekler.some(u => no.startsWith(u.toLocaleUpperCase('tr-TR')))) return;
    enBuyuk = Math.max(enBuyuk, _dkmNumaradanSira(d.dokumanNo, onek));
  });
  return dkmNumaraBicimle(tur, enBuyuk + 1, a);
}

// ---- Listeleme ----
function dkmDokumanlariGetir(filtre) {
  filtre = filtre || {};
  let liste = dkmDokumanlariTumunuGetir().slice();
  if (!filtre.arsivDahil) liste = liste.filter(d => d.durum !== 'Arşiv (Eski Sürüm)');
  if (filtre.tur) liste = liste.filter(d => d.tur === filtre.tur);
  if (filtre.durum) liste = liste.filter(d => d.durum === filtre.durum);
  if (filtre.arama) {
    const q = filtre.arama.trim().toLocaleLowerCase('tr-TR');
    liste = liste.filter(d => [d.dokumanNo, d.ad, d.sorumluBirim, d.durum].join(' ').toLocaleLowerCase('tr-TR').includes(q));
  }
  const sira = t => dkmTurBilgisi(t).sira;
  return liste.sort((a, b) => sira(a.tur).localeCompare(sira(b.tur)) || String(a.dokumanNo).localeCompare(String(b.dokumanNo), 'tr', { numeric: true }));
}

function dkmGozdenGecirmeDurumu(d) {
  if (d.durum !== 'Yürürlükte' || !d.gozdenGecirmeTarihi) return '';
  const fark = Math.round((new Date(d.gozdenGecirmeTarihi + 'T00:00:00') - new Date(dkmBugun() + 'T00:00:00')) / 86400000);
  if (fark < 0) return 'gecikmis';
  if (fark <= 30) return 'yaklasiyor';
  return '';
}

function dkmOzetHesapla() {
  const liste = dkmDokumanlariGetir();
  const say = durum => liste.filter(d => d.durum === durum).length;
  return {
    toplam: liste.length,
    yururlukte: say('Yürürlükte'),
    taslak: say('Taslak') + say('İade Edildi'),
    onayda: say('Kontrolde') + say('Onay Bekliyor'),
    gozdenGecirmeGecikmis: liste.filter(d => dkmGozdenGecirmeDurumu(d) === 'gecikmis').length,
    gozdenGecirmeYaklasan: liste.filter(d => dkmGozdenGecirmeDurumu(d) === 'yaklasiyor').length,
    turlere: DKM_TURLERI.map(t => ({ tur: t, sayi: liste.filter(d => d.tur === t.anahtar).length }))
  };
}

// ---- Ekle / güncelle ----
function dkmDokumanEkle(v) {
  if (typeof kullaniciEklemeYapabilirMi === 'function' && !kullaniciEklemeYapabilirMi(oturumdakiKullanici(), 'dokumantasyon')) {
    return { basarili: false, hatalar: { genel: 'Bu modülde ekleme yetkiniz yok.' } };
  }
  const a = dkmAyarlariGetir();
  const veri = Object.assign({}, v);
  if (!String(veri.dokumanNo || '').trim()) veri.dokumanNo = dkmSonrakiNumara(veri.tur);
  const dogrulama = dkmDokumanDogrula(veri, null);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  // Varsayılan onaycılar (Ayarlar) boş rollere önceden yazılır.
  const onay = veri.onay || {};
  DKM_ONAY_ROLLERI.forEach(r => {
    const mevcut = onay[r.anahtar] || {};
    if (!mevcut.ad && a.varsayilanKisiler[r.anahtar].ad) onay[r.anahtar] = Object.assign({}, mevcut, a.varsayilanKisiler[r.anahtar]);
  });
  veri.onay = onay;
  const d = dkmDokumanOlustur(Object.assign(veri, {
    durum: 'Taslak',
    olusturan: _dkmKullaniciAdi(),
    onayGecmisi: [_dkmGecmisKaydi('Oluşturuldu')]
  }));
  dkmDokumanEkleRepo(d);
  return { basarili: true, dokuman: d };
}

function dkmDokumanGuncelle(id, v) {
  const mevcut = dkmDokumanIdIleGetirRepo(id);
  if (!mevcut) return { basarili: false, hatalar: { genel: 'Doküman bulunamadı.' } };
  if (!DKM_DUZENLENEBILIR_DURUMLAR.includes(mevcut.durum)) {
    return { basarili: false, hatalar: { genel: `"${mevcut.durum}" durumundaki doküman düzenlenemez. Değişiklik için "Yeni Revizyon" açın.` } };
  }
  const veri = Object.assign({}, mevcut, v, { id, durum: mevcut.durum, onayGecmisi: mevcut.onayGecmisi, guncellemeTarihi: new Date().toISOString() });
  const dogrulama = dkmDokumanDogrula(veri, id);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };
  const d = dkmDokumanGuncelleRepo(id, dkmDokumanOlustur(veri));
  return { basarili: true, dokuman: d };
}

// Onay durumunu etkilemeyen alanlar (ek dosya, gözden geçirme tarihi) her
// durumda güncellenebilir.
function dkmDokumanEkBilgiGuncelle(id, v) {
  const izinli = {};
  ['ekDosya', 'gozdenGecirmeTarihi', 'sorumluBirim'].forEach(k => { if (k in v) izinli[k] = v[k]; });
  izinli.guncellemeTarihi = new Date().toISOString();
  return dkmDokumanGuncelleRepo(id, izinli);
}

function dkmDokumanSil(id) {
  if (typeof _silmeYetkisiKontrolEt === 'function' && !_silmeYetkisiKontrolEt()) return { basarili: false };
  const d = dkmDokumanIdIleGetirRepo(id);
  if (!d) return { basarili: false };
  // Silinen sürümün zincir bağlantıları temizlenir.
  const guncelleme = {};
  dkmDokumanlariTumunuGetir().forEach(x => {
    if (x.oncekiSurumId === id) guncelleme[x.id] = { oncekiSurumId: d.oncekiSurumId || '' };
    if (x.sonrakiSurumId === id) guncelleme[x.id] = Object.assign(guncelleme[x.id] || {}, { sonrakiSurumId: '' });
  });
  if (Object.keys(guncelleme).length) dkmDokumanlariGuncelleRepo(guncelleme);
  dkmDokumanSilRepo(id);
  return { basarili: true };
}

// ---- Onay akışı ----
// kisi: {ad, unvan, imzaUrl}
function dkmKontroleGonder(id, kisi, not) {
  const d = dkmDokumanIdIleGetirRepo(id);
  if (!d) return { basarili: false, hata: 'Doküman bulunamadı.' };
  if (!DKM_DUZENLENEBILIR_DURUMLAR.includes(d.durum)) return { basarili: false, hata: 'Sadece taslak doküman kontrole gönderilebilir.' };
  if (!d.bolumler.length && !d.ekDosya) return { basarili: false, hata: 'Doküman boş — önce içerik ekleyin veya dosya yükleyin.' };
  if (!kisi || !String(kisi.ad || '').trim()) return { basarili: false, hata: 'Hazırlayanın adı soyadı zorunludur.' };
  const onay = Object.assign({}, d.onay, {
    hazirlayan: dkmOnayKisisiOlustur(Object.assign({}, kisi, { tarih: dkmBugun() })),
    kontrolEden: dkmOnayKisisiOlustur(Object.assign({}, d.onay.kontrolEden, { tarih: '', imzaUrl: '' })),
    onaylayan: dkmOnayKisisiOlustur(Object.assign({}, d.onay.onaylayan, { tarih: '', imzaUrl: '' }))
  });
  const gecmis = d.onayGecmisi.concat(_dkmGecmisKaydi('Kontrole gönderildi', kisi.ad, not));
  return { basarili: true, dokuman: dkmDokumanGuncelleRepo(id, { onay, durum: 'Kontrolde', onayGecmisi: gecmis, guncellemeTarihi: new Date().toISOString() }) };
}

// asama: 'kontrol' | 'onay'. kabul: true -> ileri, false -> iade.
function dkmOnayKarari(id, asama, kabul, kisi, not) {
  const d = dkmDokumanIdIleGetirRepo(id);
  if (!d) return { basarili: false, hata: 'Doküman bulunamadı.' };
  const beklenen = asama === 'kontrol' ? 'Kontrolde' : 'Onay Bekliyor';
  if (d.durum !== beklenen) return { basarili: false, hata: `Doküman "${beklenen}" durumunda değil.` };
  if (!kisi || !String(kisi.ad || '').trim()) return { basarili: false, hata: 'Adı soyadı zorunludur.' };
  if (!kabul && !String(not || '').trim()) return { basarili: false, hata: 'İade gerekçesi yazın.' };
  const rol = asama === 'kontrol' ? 'kontrolEden' : 'onaylayan';
  const a = dkmAyarlariGetir();

  if (!kabul) {
    const gecmis = d.onayGecmisi.concat(_dkmGecmisKaydi(`${a.rolEtiketleri[rol]} iade etti`, kisi.ad, not));
    return { basarili: true, dokuman: dkmDokumanGuncelleRepo(id, { durum: 'İade Edildi', onayGecmisi: gecmis, guncellemeTarihi: new Date().toISOString() }) };
  }

  const onay = Object.assign({}, d.onay, { [rol]: dkmOnayKisisiOlustur(Object.assign({}, kisi, { tarih: dkmBugun() })) });
  if (asama === 'kontrol') {
    const gecmis = d.onayGecmisi.concat(_dkmGecmisKaydi('İçerik kontrol edildi', kisi.ad, not));
    return { basarili: true, dokuman: dkmDokumanGuncelleRepo(id, { onay, durum: 'Onay Bekliyor', onayGecmisi: gecmis, guncellemeTarihi: new Date().toISOString() }) };
  }

  // Onay -> Yürürlükte. Sürüm tarihi onay günü (elle girilmişse korunur),
  // doküman tarihçesine bu sürümün satırı yazılır, bir önceki sürüm arşivlenir.
  const surumTarihi = d.surumTarihi || dkmBugun();
  const revizyonlar = d.revizyonlar.filter(r => r.surumNo !== d.surumNo).concat({
    surumNo: d.surumNo, tarih: surumTarihi,
    aciklama: d.revizyonNotu || (d.oncekiSurumId ? 'Revizyon' : 'İlk yayın')
  }).sort((x, y) => String(x.surumNo).localeCompare(String(y.surumNo), 'tr', { numeric: true }));
  const gecmis = d.onayGecmisi.concat(_dkmGecmisKaydi('Onaylandı, yürürlüğe alındı', kisi.ad, not));
  const guncellemeler = {
    [id]: {
      onay, durum: 'Yürürlükte', surumTarihi, revizyonlar, onayGecmisi: gecmis,
      gozdenGecirmeTarihi: dkmAyEkle(dkmBugun(), a.gozdenGecirmeAy),
      guncellemeTarihi: new Date().toISOString()
    }
  };
  if (d.oncekiSurumId) {
    const eski = dkmDokumanIdIleGetirRepo(d.oncekiSurumId);
    if (eski) guncellemeler[eski.id] = {
      durum: 'Arşiv (Eski Sürüm)', sonrakiSurumId: id,
      onayGecmisi: (eski.onayGecmisi || []).concat(_dkmGecmisKaydi(`Sürüm ${d.surumNo} yürürlüğe girdi, arşivlendi`, kisi.ad))
    };
  }
  dkmDokumanlariGuncelleRepo(guncellemeler);
  return { basarili: true, dokuman: dkmDokumanIdIleGetirRepo(id) };
}

// Kontrol / onaydaki dokümanı hazırlayan geri çekip yeniden düzenleyebilir.
function dkmTaslagaGeriCek(id) {
  const d = dkmDokumanIdIleGetirRepo(id);
  if (!d || !['Kontrolde', 'Onay Bekliyor'].includes(d.durum)) return { basarili: false, hata: 'Sadece kontrol/onay aşamasındaki doküman geri çekilebilir.' };
  const gecmis = d.onayGecmisi.concat(_dkmGecmisKaydi('Taslağa geri çekildi'));
  return { basarili: true, dokuman: dkmDokumanGuncelleRepo(id, { durum: 'Taslak', onayGecmisi: gecmis }) };
}

function dkmYururluktenKaldir(id, not) {
  const d = dkmDokumanIdIleGetirRepo(id);
  if (!d || d.durum !== 'Yürürlükte') return { basarili: false, hata: 'Sadece yürürlükteki doküman kaldırılabilir.' };
  const gecmis = d.onayGecmisi.concat(_dkmGecmisKaydi('Yürürlükten kaldırıldı', null, not));
  return { basarili: true, dokuman: dkmDokumanGuncelleRepo(id, { durum: 'Yürürlükten Kaldırıldı', onayGecmisi: gecmis }) };
}

// Yürürlükteki dokümandan sürüm numarası bir artırılmış yeni taslak açar.
function dkmYeniRevizyon(id, aciklama) {
  const d = dkmDokumanIdIleGetirRepo(id);
  if (!d) return { basarili: false, hata: 'Doküman bulunamadı.' };
  if (d.durum !== 'Yürürlükte') return { basarili: false, hata: 'Sadece yürürlükteki dokümanın revizyonu açılabilir.' };
  if (d.sonrakiSurumId && dkmDokumanIdIleGetirRepo(d.sonrakiSurumId)) return { basarili: false, hata: 'Bu dokümanın açık bir revizyon taslağı zaten var.' };
  if (!String(aciklama || '').trim()) return { basarili: false, hata: 'Revizyon açıklaması yazın (ne değişecek?).' };
  const yeni = dkmDokumanOlustur(Object.assign(JSON.parse(JSON.stringify(d)), {
    id: rastgeleId(),
    surumNo: dkmSurumNoArtir(d.surumNo),
    surumTarihi: '',
    durum: 'Taslak',
    revizyonNotu: String(aciklama).trim(),
    onay: {
      hazirlayan: { ad: d.onay.hazirlayan.ad, unvan: d.onay.hazirlayan.unvan },
      kontrolEden: { ad: d.onay.kontrolEden.ad, unvan: d.onay.kontrolEden.unvan },
      onaylayan: { ad: d.onay.onaylayan.ad, unvan: d.onay.onaylayan.unvan }
    },
    onayGecmisi: [_dkmGecmisKaydi(`Sürüm ${d.surumNo}'dan revizyon açıldı`, null, aciklama)],
    oncekiSurumId: d.id,
    sonrakiSurumId: '',
    ekDosya: null,
    olusturan: _dkmKullaniciAdi(),
    olusturmaTarihi: new Date().toISOString(),
    guncellemeTarihi: new Date().toISOString()
  }));
  dkmDokumanEkleRepo(yeni);
  dkmDokumanGuncelleRepo(d.id, { sonrakiSurumId: yeni.id });
  return { basarili: true, dokuman: yeni };
}

function dkmKopyala(id) {
  const d = dkmDokumanIdIleGetirRepo(id);
  if (!d) return { basarili: false, hatalar: { genel: 'Doküman bulunamadı.' } };
  return dkmDokumanEkle({
    tur: d.tur, ad: d.ad + ' (kopya)', sorumluBirim: d.sorumluBirim, ilgiliMevzuat: d.ilgiliMevzuat,
    numaraliBasliklar: d.numaraliBasliklar, onayTablosuBas: d.onayTablosuBas,
    bolumler: d.bolumler.map(b => Object.assign({}, b, { id: rastgeleId() }))
  });
}

// Şablondan doküman: {FIRMA} yer tutucusu aktif firma adıyla değiştirilir.
function dkmSablondanOlustur(sablonId) {
  const s = DKM_SABLONLARI.find(x => x.id === sablonId);
  if (!s) return { basarili: false, hatalar: { genel: 'Şablon bulunamadı.' } };
  const firma = aktifFirmaGetir();
  const firmaAdi = firma ? firma.ad : 'İşyeri';
  const yerlestir = m => String(m || '').replace(/\{FIRMA\}/g, firmaAdi);
  return dkmDokumanEkle({
    tur: s.tur,
    ad: yerlestir(s.ad),
    sorumluBirim: s.sorumluBirim || 'İSG Birimi',
    ilgiliMevzuat: s.ilgiliMevzuat || '',
    numaraliBasliklar: s.numaraliBasliklar,
    onayTablosuBas: s.onayTablosuBas,
    bolumler: s.bolumler.map(b => dkmBolumOlustur({ baslik: yerlestir(b.baslik), tip: b.tip, metin: yerlestir(b.metin), satir: b.satir }))
  });
}

function dkmAyarlariKaydet(a) {
  if (typeof kullaniciEklemeYapabilirMi === 'function' && !kullaniciEklemeYapabilirMi(oturumdakiKullanici(), 'dokumantasyon')) {
    return { basarili: false, hata: 'Ayarları değiştirme yetkiniz yok.' };
  }
  dkmAyarlariKaydetRepo(a);
  return { basarili: true };
}

// ---- Ek dosya (taranmış / dışarıda hazırlanmış asıl doküman) ----
const DKM_EK_UZANTILAR = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.jpg', '.jpeg', '.png'];

async function _dkmStorageAl() {
  return typeof bulutStorageAl === 'function' ? bulutStorageAl() : null;
}

async function dkmEkDosyaYukle(id, dosya) {
  const d = dkmDokumanIdIleGetirRepo(id);
  if (!d) return { basarili: false, hata: 'Doküman bulunamadı.' };
  const uzanti = (String(dosya.name).match(/\.[^.]+$/) || [''])[0].toLowerCase();
  if (!DKM_EK_UZANTILAR.includes(uzanti)) return { basarili: false, hata: 'Sadece PDF, Word, Excel veya JPEG/PNG yüklenebilir.' };
  if (dosya.size > 50 * 1024 * 1024) return { basarili: false, hata: 'Dosya çok büyük (en fazla 50 MB).' };
  const storage = await _dkmStorageAl();
  if (!storage) return { basarili: false, hata: 'Bulut depolama şu an kullanılamıyor — internet bağlantınızı kontrol edin.' };
  const firma = aktifFirmaGetir();
  const temizAd = String(dosya.name || 'dosya').replace(/[^a-zA-Z0-9._-]+/g, '_').slice(-100);
  const yol = `dokumantasyon/${firma ? firma.slug : 'ortak'}/${id}_${Date.now()}_${temizAd}`;
  try {
    const anlik = await storage.ref().child(yol).put(dosya, { contentType: dosya.type || 'application/octet-stream' });
    const url = await anlik.ref.getDownloadURL();
    const eski = d.ekDosya;
    dkmDokumanEkBilgiGuncelle(id, { ekDosya: { ad: dosya.name, url, yol, boyut: dosya.size } });
    if (eski && eski.yol) storage.ref().child(eski.yol).delete().catch(() => {});
    return { basarili: true };
  } catch (e) {
    return { basarili: false, hata: 'Dosya yüklenemedi: ' + (e.message || e) };
  }
}

async function dkmEkDosyaKaldir(id) {
  const d = dkmDokumanIdIleGetirRepo(id);
  if (!d || !d.ekDosya) return;
  const storage = await _dkmStorageAl();
  if (storage && d.ekDosya.yol) storage.ref().child(d.ekDosya.yol).delete().catch(() => {});
  dkmDokumanEkBilgiGuncelle(id, { ekDosya: null });
}
