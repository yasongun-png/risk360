// Sağlık Birimi iş kuralları (doğrulama dahil).

function _sgPersonelBilgisi(personelId) {
  const p = personelId && typeof personelIdIleGetirRepo === 'function' ? personelIdIleGetirRepo(personelId) : null;
  return p ? { adSoyad: p.adSoyad, sicilNo: p.sicilNo || '', bolum: p.bolum || '' } : null;
}

// Form personel seçtiyse ad/sicil/bölüm personel kaydından alınır; listede
// olmayan biri (yüklenici çalışanı, ziyaretçi) için ad elle yazılabilir.
function _sgKisiyiTamamla(v) {
  const p = _sgPersonelBilgisi(v.personelId);
  return p ? Object.assign({}, v, { adSoyad: p.adSoyad, sicilNo: v.sicilNo || p.sicilNo, bolum: v.bolum || p.bolum }) : v;
}

function _sgTarihGecerli(t) { return /^\d{4}-\d{2}-\d{2}$/.test(t || ''); }

// ---------------- MUAYENE ----------------

function sgMuayeneDogrula(v) {
  const h = {};
  if (!v.personelId && !(v.adSoyad || '').trim()) h.adSoyad = 'Personel seçin ya da ad soyad yazın.';
  if (!_sgTarihGecerli(v.tarih)) h.tarih = 'Muayene tarihi zorunludur.';
  if (v.sonrakiTarih && !_sgTarihGecerli(v.sonrakiTarih)) h.sonrakiTarih = 'Geçersiz tarih.';
  if (v.sonrakiTarih && v.tarih && v.sonrakiTarih <= v.tarih) h.sonrakiTarih = 'Sonraki muayene, muayene tarihinden sonra olmalı.';
  return { gecerli: !Object.keys(h).length, hatalar: h };
}

// Tehlike sınıfına göre yasal periyot; işten ayrılış muayenesinde sonraki yok.
function sgSonrakiMuayeneOner(tarih, tur, tehlikeSinifi) {
  if (!_sgTarihGecerli(tarih) || tur === 'İşten Ayrılış') return '';
  return _sgTarihEkle(tarih, sgPeriyotYili(tehlikeSinifi), 0);
}

function sgMuayeneKaydet(veriler, id) {
  const v = _sgKisiyiTamamla(veriler);
  const d = sgMuayeneDogrula(v);
  if (!d.gecerli) return { basarili: false, hatalar: d.hatalar };
  if (id) {
    const k = _sgGuncelle(SG_MUAYENE_ANAHTAR, id, sgMuayeneOlustur(Object.assign({}, v, { id })));
    return k ? { basarili: true, kayit: k } : { basarili: false, hatalar: { genel: 'Kayıt bulunamadı.' } };
  }
  return { basarili: true, kayit: _sgEkle(SG_MUAYENE_ANAHTAR, sgMuayeneOlustur(v)) };
}

function sgMuayeneSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false };
  _sgSil(SG_MUAYENE_ANAHTAR, id);
  return { basarili: true };
}

function sgMuayeneleriGetir(arama, f) {
  f = f || {};
  let l = sgMuayeneleriTumunuGetir().slice();
  if (f.tur) l = l.filter(k => k.tur === f.tur);
  if (f.sonuc) l = l.filter(k => k.sonuc === f.sonuc);
  if (arama) {
    const a = arama.toLocaleLowerCase('tr');
    l = l.filter(k => [k.adSoyad, k.sicilNo, k.bolum, k.hekim, k.kisitlama].some(x => String(x || '').toLocaleLowerCase('tr').includes(a)));
  }
  return l.sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''));
}

// Muayene durumu (personel bazlı): her aktif personelin son muayenesi ve
// sonraki muayene tarihine göre Geçerli / Yaklaşıyor / Gecikmiş / Kayıt Yok.
function sgPersonelMuayeneDurumlari() {
  const bugun = _sgBugun();
  const sinir = _sgTarihEkle(bugun, 0, SG_YAKLASIYOR_GUN);
  const muayeneler = sgMuayeneleriTumunuGetir();
  const personeller = typeof personelleriGetir === 'function' ? personelleriGetir('', false) : [];
  const sonGetir = (pid, ad) => muayeneler
    .filter(m => (pid && m.personelId === pid) || (!m.personelId && ad && m.adSoyad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr')))
    .sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''))[0] || null;
  return personeller.map(p => {
    const son = sonGetir(p.id, p.adSoyad);
    let durum = 'Kayıt Yok';
    if (son) {
      if (!son.sonrakiTarih) durum = 'Geçerli';
      else if (son.sonrakiTarih < bugun) durum = 'Gecikmiş';
      else if (son.sonrakiTarih <= sinir) durum = 'Yaklaşıyor';
      else durum = 'Geçerli';
    }
    return { personel: p, son, durum };
  }).sort((a, b) => {
    const sira = { 'Gecikmiş': 0, 'Kayıt Yok': 1, 'Yaklaşıyor': 2, 'Geçerli': 3 };
    return (sira[a.durum] - sira[b.durum]) || ((a.son && a.son.sonrakiTarih) || '').localeCompare((b.son && b.son.sonrakiTarih) || '') || a.personel.adSoyad.localeCompare(b.personel.adSoyad, 'tr');
  });
}

// ---------------- REVİR ----------------

function sgRevirDogrula(v) {
  const h = {};
  if (!v.personelId && !(v.adSoyad || '').trim()) h.adSoyad = 'Personel seçin ya da ad soyad yazın.';
  if (!_sgTarihGecerli(v.tarih)) h.tarih = 'Tarih zorunludur.';
  if (!(v.sikayet || '').trim() && !v.sikayetGrubu) h.sikayet = 'Şikayet / başvuru nedeni yazın.';
  if (v.istirahatGun != null && v.istirahatGun !== '' && (isNaN(Number(v.istirahatGun)) || Number(v.istirahatGun) < 0)) h.istirahatGun = 'Geçersiz gün.';
  return { gecerli: !Object.keys(h).length, hatalar: h };
}

function sgRevirKaydet(veriler, id) {
  const v = _sgKisiyiTamamla(veriler);
  const d = sgRevirDogrula(v);
  if (!d.gecerli) return { basarili: false, hatalar: d.hatalar };
  if (id) {
    const k = _sgGuncelle(SG_REVIR_ANAHTAR, id, sgRevirOlustur(Object.assign({}, v, { id })));
    return k ? { basarili: true, kayit: k } : { basarili: false, hatalar: { genel: 'Kayıt bulunamadı.' } };
  }
  return { basarili: true, kayit: _sgEkle(SG_REVIR_ANAHTAR, sgRevirOlustur(v)) };
}

function sgRevirSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false };
  _sgSil(SG_REVIR_ANAHTAR, id);
  return { basarili: true };
}

function sgReviriGetir(arama, f) {
  f = f || {};
  let l = sgReviriTumunuGetir().slice();
  if (f.ay) l = l.filter(k => (k.tarih || '').startsWith(f.ay));
  if (f.sonuc) l = l.filter(k => k.sonuc === f.sonuc);
  if (arama) {
    const a = arama.toLocaleLowerCase('tr');
    l = l.filter(k => [k.adSoyad, k.bolum, k.sikayet, k.sikayetGrubu, k.bulgu, k.islem, k.ilac].some(x => String(x || '').toLocaleLowerCase('tr').includes(a)));
  }
  return l.sort((a, b) => ((b.tarih || '') + (b.saat || '')).localeCompare((a.tarih || '') + (a.saat || '')));
}

// ---------------- AŞI ----------------

function sgAsiDogrula(v) {
  const h = {};
  if (!v.personelId && !(v.adSoyad || '').trim()) h.adSoyad = 'Personel seçin ya da ad soyad yazın.';
  if (!_sgTarihGecerli(v.tarih)) h.tarih = 'Tarih zorunludur.';
  if (!SG_ASI_TURLERI.includes(v.asiTuru)) h.asiTuru = 'Aşı türü seçin.';
  if (v.sonrakiDozTarihi && v.tarih && v.sonrakiDozTarihi <= v.tarih) h.sonrakiDozTarihi = 'Sonraki doz, aşı tarihinden sonra olmalı.';
  return { gecerli: !Object.keys(h).length, hatalar: h };
}

function sgAsiKaydet(veriler, id) {
  const v = _sgKisiyiTamamla(veriler);
  const d = sgAsiDogrula(v);
  if (!d.gecerli) return { basarili: false, hatalar: d.hatalar };
  if (id) {
    const k = _sgGuncelle(SG_ASI_ANAHTAR, id, sgAsiOlustur(Object.assign({}, v, { id })));
    return k ? { basarili: true, kayit: k } : { basarili: false, hatalar: { genel: 'Kayıt bulunamadı.' } };
  }
  return { basarili: true, kayit: _sgEkle(SG_ASI_ANAHTAR, sgAsiOlustur(v)) };
}

// Toplu aşı: seçilen personelin hepsine aynı tarih/lot ile tek yazımda kayıt.
// Aynı sezonda aynı aşı türünden kaydı olan personel atlanır.
async function sgAsiTopluKaydet(personelIdleri, ortak) {
  const sezon = sgAsiSezonu(ortak.tarih);
  const mevcut = sgAsilariTumunuGetir();
  const yeniler = [];
  let atlanan = 0;
  (personelIdleri || []).forEach(pid => {
    const v = _sgKisiyiTamamla(Object.assign({}, ortak, { personelId: pid }));
    if (!sgAsiDogrula(v).gecerli) return;
    const varMi = mevcut.some(a => a.personelId === pid && a.asiTuru === v.asiTuru && (v.asiTuru !== 'Grip (İnfluenza)' || sgAsiSezonu(a.tarih) === sezon) && a.tarih === v.tarih);
    const sezondaVar = v.asiTuru === 'Grip (İnfluenza)' && mevcut.some(a => a.personelId === pid && a.asiTuru === v.asiTuru && sgAsiSezonu(a.tarih) === sezon);
    if (varMi || sezondaVar) { atlanan++; return; }
    yeniler.push(sgAsiOlustur(v));
  });
  const s = await _sgTopluEkle(SG_ASI_ANAHTAR, yeniler);
  return { basarili: !!(s && s.basarili), eklenen: yeniler.length, atlanan };
}

function sgAsiSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false };
  _sgSil(SG_ASI_ANAHTAR, id);
  return { basarili: true };
}

function sgAsilariGetir(arama, f) {
  f = f || {};
  let l = sgAsilariTumunuGetir().slice();
  if (f.asiTuru) l = l.filter(k => k.asiTuru === f.asiTuru);
  if (f.sezon) l = l.filter(k => sgAsiSezonu(k.tarih) === f.sezon);
  if (arama) {
    const a = arama.toLocaleLowerCase('tr');
    l = l.filter(k => [k.adSoyad, k.bolum, k.lotNo, k.uygulayan].some(x => String(x || '').toLocaleLowerCase('tr').includes(a)));
  }
  return l.sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''));
}

// Grip sezonu kapsaması: aktif personelin her biri için o sezonda grip aşısı
// durumu (Yapıldı / Reddetti / Tıbbi Engel / Kayıt Yok).
function sgGripKapsamasi(sezon) {
  const personeller = typeof personelleriGetir === 'function' ? personelleriGetir('', false) : [];
  const asilar = sgAsilariTumunuGetir().filter(a => a.asiTuru === 'Grip (İnfluenza)' && sgAsiSezonu(a.tarih) === sezon);
  const satirlar = personeller.map(p => {
    const kayit = asilar.filter(a => a.personelId === p.id).sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''))[0] || null;
    return { personel: p, kayit, durum: kayit ? kayit.durum : 'Kayıt Yok' };
  }).sort((a, b) => (a.personel.bolum || '').localeCompare(b.personel.bolum || '', 'tr') || a.personel.adSoyad.localeCompare(b.personel.adSoyad, 'tr'));
  const say = d => satirlar.filter(s => s.durum === d).length;
  const yapildi = say('Yapıldı');
  return {
    satirlar,
    toplam: satirlar.length, yapildi, reddetti: say('Reddetti'), engel: say('Tıbbi Engel'), kayitYok: say('Kayıt Yok'),
    oran: satirlar.length ? Math.round(yapildi * 100 / satirlar.length) : 0,
    personelDisi: asilar.filter(a => !a.personelId).length
  };
}

function sgSezonlariGetir() {
  const s = new Set(sgAsilariTumunuGetir().map(a => sgAsiSezonu(a.tarih)).filter(Boolean));
  s.add(sgAsiSezonu(_sgBugun()));
  return Array.from(s).sort().reverse();
}

// ---------------- ÖZET ----------------

function sgOzetHesapla(yil) {
  const y = String(yil || new Date().getFullYear());
  const durumlar = sgPersonelMuayeneDurumlari();
  const say = d => durumlar.filter(x => x.durum === d).length;
  const muayeneYil = sgMuayeneleriTumunuGetir().filter(m => (m.tarih || '').startsWith(y));
  const revirYil = sgReviriTumunuGetir().filter(r => (r.tarih || '').startsWith(y));
  const grupla = (liste, sec) => {
    const o = {};
    liste.forEach(k => { const a = sec(k) || 'Belirtilmemiş'; o[a] = (o[a] || 0) + 1; });
    return Object.entries(o).sort((a, b) => b[1] - a[1]);
  };
  const aylik = Array.from({ length: 12 }, (_, i) => revirYil.filter(r => Number((r.tarih || '').slice(5, 7)) === i + 1).length);
  const grip = sgGripKapsamasi(sgAsiSezonu(_sgBugun()));
  return {
    yil: y,
    personel: durumlar.length, gecerli: say('Geçerli'), yaklasiyor: say('Yaklaşıyor'), gecikmis: say('Gecikmiş'), kayitYok: say('Kayıt Yok'),
    muayeneSayisi: muayeneYil.length,
    kisitli: muayeneYil.filter(m => m.sonuc === 'Kısıtlı Elverişli' || m.sonuc === 'Elverişsiz').length,
    muayeneTurleri: grupla(muayeneYil, m => m.tur),
    revirSayisi: revirYil.length,
    istirahatGun: revirYil.reduce((t, r) => t + (Number(r.istirahatGun) || 0), 0),
    sevk: revirYil.filter(r => r.sonuc === 'Hastaneye Sevk').length,
    isKazasi: revirYil.filter(r => r.isKazasiMi).length,
    sikayetler: grupla(revirYil, r => r.sikayetGrubu),
    bolumler: grupla(revirYil, r => r.bolum),
    aylik,
    grip
  };
}
