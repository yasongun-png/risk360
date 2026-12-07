// Patlamadan Korunma Dokümanı (PKD) — veri modeli, depolama ve revizyon mantığı.
// Firma bazlı izole: tenantAnahtar('pkd_dokumanlari') altında doküman dizisi.
// Her doküman revizyonlardan oluşur; aynı anda en fazla bir "Taslak" ve bir
// "Yürürlükte" revizyon bulunur, yayınlanan revizyonun öncekisi "Arşiv" olur.
// Yürürlükteki/arşivdeki revizyonun içeriği değiştirilemez; yalnızca kontrol
// maddelerinin takip alanları (durum, sorumlu, termin, tamamlanma, takip notu)
// güncellenebilir — böylece aksiyon takibi için yeni revizyon gerekmez.

const PKD_REV_DURUMLARI = ['Taslak', 'Yürürlükte', 'Arşiv'];
const PKD_BOLGELER = ['Bölge 0', 'Bölge 1', 'Bölge 2', 'Bölge 2 (NE – ihmal edilebilir)', 'Bölge 20', 'Bölge 21', 'Bölge 22', 'Tehlikesiz'];
const PKD_KONTROL_DURUMLARI = ['Hayır', 'Kontrol', 'Belirsiz', 'Evet'];

// Tablo alan tanımları: anahtar, etiket, tür (metin/sayi/tarih/secim/uzun), seçenekler, takip (yürürlükte düzenlenebilir mi)
const PKD_MADDE_ALANLARI = [
  { a: 'ad', e: 'Madde', zorunlu: true },
  { a: 'formul', e: 'Formül' },
  { a: 'parlama', e: 'Parlama Noktası (°C)' },
  { a: 'yogunluk', e: 'Bağıl Buhar Yoğ. / Yoğunluk' },
  { a: 'lel', e: 'Alt Patlama Lim. (% hacim)' },
  { a: 'uel', e: 'Üst Patlama Lim. (% hacim)' },
  { a: 'kaynama', e: 'Kaynama Noktası (°C)' },
  { a: 'tutusma', e: 'Tutuşma Sıcaklığı (°C)' },
  { a: 'grup', e: 'Gaz Grubu', t: 'secim', s: ['', 'IIA', 'IIB', 'IIC', 'IIIA', 'IIIB', 'IIIC'] },
  { a: 'tSinifi', e: 'Sıcaklık Sınıfı', t: 'secim', s: ['', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6'] },
  { a: 'aciklama', e: 'Açıklama / Kaynak', t: 'uzun' }
];
const PKD_KAYNAK_ALANLARI = [
  { a: 'no', e: 'No', zorunlu: true },
  { a: 'tanim', e: 'Boşalma Kaynağı', zorunlu: true, t: 'uzun' },
  { a: 'tesis', e: 'Tesis / Ünite' },
  { a: 'lokasyon', e: 'Lokasyon', t: 'secim', s: ['', 'Açık', 'Kapalı'] },
  { a: 'bosalma', e: 'Boşalma Derecesi', t: 'secim', s: ['', 'Sürekli', 'Ana', 'Tali'] },
  { a: 'sicaklik', e: 'Sıcaklık (°C)' },
  { a: 'basinc', e: 'Basınç (kPa)' },
  { a: 'madde', e: 'Yanıcı Madde' },
  { a: 'hal', e: 'Fiziksel Hal', t: 'secim', s: ['', 'Gaz', 'Sıvı', 'Buhar', 'Toz', 'Katı'] },
  { a: 'havTipi', e: 'Havalandırma Tipi', t: 'secim', s: ['', 'Doğal', 'Cebri'] },
  { a: 'havDerece', e: 'Havalandırma Derecesi' },
  { a: 'kullanilabilirlik', e: 'Kullanılabilirlik', t: 'secim', s: ['', 'İyi', 'Orta', 'Vasat', 'Zayıf'] },
  { a: 'bolge', e: 'Bölge', t: 'secim', s: [''].concat(PKD_BOLGELER) },
  { a: 'ex', e: 'Asgari Ex Özelliği' },
  { a: 'zonYaricap', e: 'Zon Yarıçapı (m)' },
  { a: 'referans', e: 'Referans' },
  { a: 'aciklama', e: 'Diğer Bilgi / Görüş', t: 'uzun' }
];
const PKD_KONTROL_ALANLARI = [
  { a: 'soru', e: 'Kontrol Maddesi', zorunlu: true, t: 'uzun' },
  { a: 'durum', e: 'Evet / Hayır', t: 'secim', s: PKD_KONTROL_DURUMLARI, takip: true },
  { a: 'aksiyon', e: 'Yapılacak Aksiyon', t: 'uzun' },
  { a: 'sorumlu', e: 'Sorumlu', takip: true },
  { a: 'termin', e: 'Termin', t: 'tarih', takip: true },
  { a: 'tamamlanma', e: 'Tamamlanma Tarihi', t: 'tarih', takip: true },
  { a: 'takipNotu', e: 'Takip Notu', t: 'uzun', takip: true }
];
const PKD_LISTELER = {
  maddeler: { ad: 'Yanıcı Maddeler', tekil: 'Madde', alanlar: PKD_MADDE_ALANLARI, baslik: 'ad' },
  kaynaklar: { ad: 'Boşalma Kaynakları', tekil: 'Boşalma Kaynağı', alanlar: PKD_KAYNAK_ALANLARI, baslik: 'tanim' },
  kontroller: { ad: 'Risk Değerlendirme / Aksiyonlar', tekil: 'Kontrol Maddesi', alanlar: PKD_KONTROL_ALANLARI, baslik: 'soru' }
};

// Yerel tarih (toISOString UTC'ye kaydığı için yerel Y/A/G bileşenlerinden).
function bugunIso() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// ---------- depolama ----------
function _pkdAnahtar() { return tenantAnahtar('pkd_dokumanlari'); }
function pkdTumunuGetir() { return oku(_pkdAnahtar(), []); }
function _pkdKaydet(liste) { yaz(_pkdAnahtar(), liste); }
function pkdGetir(id) { return pkdTumunuGetir().find(d => d.id === id) || null; }
function _pkdGuncelle(id, fn) {
  const liste = pkdTumunuGetir();
  const i = liste.findIndex(d => d.id === id);
  if (i === -1) return null;
  const kopya = JSON.parse(JSON.stringify(liste[i]));
  const sonuc = fn(kopya);
  if (sonuc === false) return null;
  kopya.guncellemeTarihi = new Date().toISOString();
  liste[i] = kopya;
  _pkdKaydet(liste);
  return kopya;
}

// ---------- model ----------
function pkdRevizyonOlustur(v) {
  v = v || {};
  return {
    id: v.id || rastgeleId(),
    revNo: v.revNo != null ? String(v.revNo) : '00',
    tarih: v.tarih || '',
    durum: v.durum || 'Taslak',
    degisiklik: v.degisiklik || '',
    hazirlayanlar: v.hazirlayanlar || '',
    onaylayan: v.onaylayan || '',
    onayTarihi: v.onayTarihi || '',
    gozdenGecirmeTarihi: v.gozdenGecirmeTarihi || '',
    ekDosya: v.ekDosya || null,
    yalnizKayit: !!v.yalnizKayit,
    notlar: v.notlar || '',
    maddeler: (v.maddeler || []).map(x => Object.assign({ id: rastgeleId() }, x)),
    kaynaklar: (v.kaynaklar || []).map(x => Object.assign({ id: rastgeleId() }, x)),
    kontroller: (v.kontroller || []).map(x => Object.assign({ id: rastgeleId() }, x)),
    olusturmaTarihi: v.olusturmaTarihi || new Date().toISOString()
  };
}
function pkdDokumanOlustur(v) {
  return {
    id: v.id || rastgeleId(),
    ad: (v.ad || '').trim(),
    dokumanNo: (v.dokumanNo || '').trim(),
    kapsam: (v.kapsam || '').trim(),
    hazirlayanKurum: (v.hazirlayanKurum || '').trim(),
    revizyonlar: (v.revizyonlar || [pkdRevizyonOlustur({})]).map(pkdRevizyonOlustur),
    olusturmaTarihi: v.olusturmaTarihi || new Date().toISOString()
  };
}

function pkdRevSirala(d) {
  return (d.revizyonlar || []).slice().sort((a, b) => (parseInt(b.revNo, 10) || 0) - (parseInt(a.revNo, 10) || 0) || String(b.tarih).localeCompare(String(a.tarih)));
}
function pkdYururlukteki(d) { return (d.revizyonlar || []).find(r => r.durum === 'Yürürlükte') || null; }
function pkdTaslak(d) { return (d.revizyonlar || []).find(r => r.durum === 'Taslak') || null; }
function pkdRevNoBicim(n) { return String(n).padStart(2, '0'); }

function pkdAcikAksiyonlar(rev) {
  return ((rev && rev.kontroller) || []).filter(k => k.durum !== 'Evet' && !k.tamamlanma);
}
function pkdGecikenAksiyonlar(rev) {
  const bugun = bugunIso();
  return pkdAcikAksiyonlar(rev).filter(k => k.termin && k.termin < bugun);
}

// ---------- işlemler ----------
function pkdDokumanEkle(v) {
  if (!String(v.ad || '').trim()) return { basarili: false, hata: 'Doküman adı zorunludur.' };
  const d = pkdDokumanOlustur(v);
  const liste = pkdTumunuGetir(); liste.push(d); _pkdKaydet(liste);
  return { basarili: true, kayit: d };
}
function pkdDokumanBilgiGuncelle(id, v) {
  if (!String(v.ad || '').trim()) return { basarili: false, hata: 'Doküman adı zorunludur.' };
  const d = _pkdGuncelle(id, k => { ['ad', 'dokumanNo', 'kapsam', 'hazirlayanKurum'].forEach(a => { k[a] = String(v[a] || '').trim(); }); });
  return d ? { basarili: true, kayit: d } : { basarili: false, hata: 'Doküman bulunamadı.' };
}
function pkdDokumanSil(id) { _pkdKaydet(pkdTumunuGetir().filter(d => d.id !== id)); }

// Yürürlükteki (yoksa en son) revizyonun içeriğini kopyalayarak yeni taslak açar.
// Satır id'leri korunur — revizyonlar arası karşılaştırma bu id'lerle yapılır.
function pkdYeniRevizyon(dokId) {
  let hata = '';
  let yeni = null;
  const d = _pkdGuncelle(dokId, k => {
    if (pkdTaslak(k)) { hata = 'Zaten açık bir taslak revizyon var.'; return false; }
    const kaynak = pkdYururlukteki(k) || pkdRevSirala(k).find(r => !r.yalnizKayit) || pkdRevSirala(k)[0];
    const enBuyuk = Math.max(-1, ...k.revizyonlar.map(r => parseInt(r.revNo, 10) || 0));
    yeni = pkdRevizyonOlustur({
      revNo: pkdRevNoBicim(enBuyuk + 1),
      hazirlayanlar: kaynak ? kaynak.hazirlayanlar : '',
      gozdenGecirmeTarihi: '',
      maddeler: kaynak ? JSON.parse(JSON.stringify(kaynak.maddeler)) : [],
      kaynaklar: kaynak ? JSON.parse(JSON.stringify(kaynak.kaynaklar)) : [],
      kontroller: kaynak ? JSON.parse(JSON.stringify(kaynak.kontroller)) : []
    });
    k.revizyonlar.push(yeni);
  });
  if (hata) return { basarili: false, hata };
  return d ? { basarili: true, kayit: d, revizyon: yeni } : { basarili: false, hata: 'Doküman bulunamadı.' };
}

function pkdRevizyonBilgiGuncelle(dokId, revId, v) {
  let hata = '';
  const d = _pkdGuncelle(dokId, k => {
    const r = k.revizyonlar.find(x => x.id === revId);
    if (!r) { hata = 'Revizyon bulunamadı.'; return false; }
    const serbest = ['gozdenGecirmeTarihi', 'notlar'];
    const taslakAlan = ['revNo', 'tarih', 'degisiklik', 'hazirlayanlar', 'onaylayan', 'onayTarihi'];
    serbest.forEach(a => { if (a in v) r[a] = String(v[a] || '').trim(); });
    if (r.durum === 'Taslak' || r.yalnizKayit) taslakAlan.forEach(a => { if (a in v) r[a] = String(v[a] || '').trim(); });
    if ('ekDosya' in v) r.ekDosya = v.ekDosya;
  });
  if (hata) return { basarili: false, hata };
  return d ? { basarili: true, kayit: d } : { basarili: false, hata: 'Doküman bulunamadı.' };
}

function pkdYayinla(dokId, revId) {
  let hata = '';
  const d = _pkdGuncelle(dokId, k => {
    const r = k.revizyonlar.find(x => x.id === revId);
    if (!r || r.durum !== 'Taslak') { hata = 'Yalnızca taslak revizyon yayınlanabilir.'; return false; }
    const eksik = [];
    if (!r.tarih) eksik.push('revizyon tarihi');
    if (!r.onaylayan) eksik.push('onaylayan');
    if (!r.degisiklik) eksik.push('değişiklik açıklaması');
    if (eksik.length) { hata = 'Yayınlamak için doldurun: ' + eksik.join(', ') + '.'; return false; }
    k.revizyonlar.forEach(x => { if (x.durum === 'Yürürlükte') x.durum = 'Arşiv'; });
    r.durum = 'Yürürlükte';
    if (!r.onayTarihi) r.onayTarihi = r.tarih;
  });
  if (hata) return { basarili: false, hata };
  return d ? { basarili: true, kayit: d } : { basarili: false, hata: 'Doküman bulunamadı.' };
}

function pkdTaslakSil(dokId, revId) {
  let hata = '';
  const d = _pkdGuncelle(dokId, k => {
    const r = k.revizyonlar.find(x => x.id === revId);
    if (!r || r.durum !== 'Taslak') { hata = 'Yalnızca taslak revizyon silinebilir.'; return false; }
    if (k.revizyonlar.length === 1) { hata = 'Dokümanın tek revizyonu silinemez; dokümanı silin.'; return false; }
    k.revizyonlar = k.revizyonlar.filter(x => x.id !== revId);
  });
  if (hata) return { basarili: false, hata };
  return d ? { basarili: true, kayit: d } : { basarili: false, hata: 'Doküman bulunamadı.' };
}

// Geçmiş (yalnızca kayıt) revizyon: eski basılı/PDF revizyonların künyesi.
function pkdGecmisRevizyonEkle(dokId, v) {
  if (!v.revNo || !v.tarih) return { basarili: false, hata: 'Rev. no ve tarih zorunludur.' };
  const d = _pkdGuncelle(dokId, k => {
    k.revizyonlar.push(pkdRevizyonOlustur(Object.assign({}, v, { durum: 'Arşiv', yalnizKayit: true })));
  });
  return d ? { basarili: true, kayit: d } : { basarili: false, hata: 'Doküman bulunamadı.' };
}

// Satır ekle/güncelle/sil. Taslak dışında yalnızca kontrol takip alanları değişebilir.
function pkdSatirKaydet(dokId, revId, liste, satir) {
  const tanim = PKD_LISTELER[liste];
  let hata = '';
  let kayit = null;
  const d = _pkdGuncelle(dokId, k => {
    const r = k.revizyonlar.find(x => x.id === revId);
    if (!r) { hata = 'Revizyon bulunamadı.'; return false; }
    const dizi = r[liste];
    const mevcut = satir.id ? dizi.find(x => x.id === satir.id) : null;
    if (r.durum !== 'Taslak') {
      if (!mevcut || liste !== 'kontroller') { hata = 'Yürürlükteki/arşiv revizyon değiştirilemez. Değişiklik için "Yeni Revizyon" açın.'; return false; }
      tanim.alanlar.filter(a => a.takip).forEach(a => { mevcut[a.a] = String(satir[a.a] ?? '').trim(); });
      kayit = mevcut; return;
    }
    const eksik = tanim.alanlar.filter(a => a.zorunlu && !String(satir[a.a] ?? '').trim()).map(a => a.e);
    if (eksik.length) { hata = 'Zorunlu alan: ' + eksik.join(', '); return false; }
    const temiz = {};
    tanim.alanlar.forEach(a => { temiz[a.a] = String(satir[a.a] ?? '').trim(); });
    if (mevcut) { Object.assign(mevcut, temiz); kayit = mevcut; }
    else { kayit = Object.assign({ id: rastgeleId() }, temiz); dizi.push(kayit); }
  });
  if (hata) return { basarili: false, hata };
  return d ? { basarili: true, kayit: d, satir: kayit } : { basarili: false, hata: 'Doküman bulunamadı.' };
}
function pkdSatirSil(dokId, revId, liste, satirId) {
  let hata = '';
  const d = _pkdGuncelle(dokId, k => {
    const r = k.revizyonlar.find(x => x.id === revId);
    if (!r || r.durum !== 'Taslak') { hata = 'Yalnızca taslak revizyondan satır silinebilir.'; return false; }
    r[liste] = r[liste].filter(x => x.id !== satirId);
  });
  if (hata) return { basarili: false, hata };
  return d ? { basarili: true, kayit: d } : { basarili: false, hata: 'Doküman bulunamadı.' };
}

// İki revizyon arasındaki farklar: { liste: { eklenen:[], silinen:[], degisen:[{eski,yeni,alanlar:[...]}] } }
function pkdKarsilastir(eski, yeni) {
  const sonuc = {};
  Object.keys(PKD_LISTELER).forEach(l => {
    const tanim = PKD_LISTELER[l];
    const e = new Map((eski[l] || []).map(x => [x.id, x]));
    const y = new Map((yeni[l] || []).map(x => [x.id, x]));
    const r = { eklenen: [], silinen: [], degisen: [] };
    y.forEach((v, id) => { if (!e.has(id)) r.eklenen.push(v); });
    e.forEach((v, id) => {
      if (!y.has(id)) { r.silinen.push(v); return; }
      const n = y.get(id);
      const alanlar = tanim.alanlar.filter(a => String(v[a.a] ?? '') !== String(n[a.a] ?? '')).map(a => ({ e: a.e, eski: v[a.a] || '', yeni: n[a.a] || '' }));
      if (alanlar.length) r.degisen.push({ eski: v, yeni: n, alanlar });
    });
    sonuc[l] = r;
  });
  return sonuc;
}
