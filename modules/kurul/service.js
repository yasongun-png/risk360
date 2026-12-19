// İSG Kurulu iş kuralları.

function _bugun() {
  return new Date().toISOString().slice(0, 10);
}

// ---- Denetim Kaydı (audit log) ----
// Eski üretim uygulamasındaki her modülde create/update/delete izleyen
// audit() fonksiyonunun karşılığı (bkz. isg-kurul-standalone-patched.html
// satır ~1227). Fotoğraf gibi büyük alanlar önce/sonra kaydından çıkarılır
// (denetim izinin amacı hangi alanların değiştiğini görmektir, veri yedeği değil).
function _denetimIcinSadelestir(nesne) {
  if (!nesne || typeof nesne !== 'object') return nesne;
  const { fotoOncesi, fotoSonrasi, fotografEk, ...geri } = nesne;
  return geri;
}

function _denetimKullaniciAdi() {
  const kullanici = typeof oturumdakiKullanici === 'function' ? oturumdakiKullanici() : null;
  return kullanici ? kullanici.adSoyad : '';
}

function _denetimEkle(varlikTuru, varlikId, eylem, once, sonra) {
  denetimEkleRepo(denetimKaydiOlustur({
    varlikTuru,
    varlikId,
    eylem,
    once: once ? _denetimIcinSadelestir(once) : null,
    sonra: sonra ? _denetimIcinSadelestir(sonra) : null,
    kullanici: _denetimKullaniciAdi()
  }));
}

function denetimKayitlariniGetir() {
  return denetimTumunuGetir().slice().sort((a, b) => (b.tarihISO || '').localeCompare(a.tarihISO || ''));
}

function denetimTemizle() {
  denetimTemizleRepo();
  return { basarili: true };
}

// 2026-12-10 kullanıcı isteği: "kararlara aktardığımız uygunsuzluklar kapandıysa
// durumları, yapılanlar buraya da gelmeli" (olaydan aktarılan kararlar için de
// aynı). Kaynağı Uygunsuzluk ('uyg-<id>') ya da Olay/Kaza ('oto-<kazaId>' veya
// kurul olay id'si) olan kararın kaynağındaki güncel durum ve yapılanlar.
let _kkOnbellek = { zaman: 0, uyg: null };
function _kkUygunsuzluklar() {
  if (!_kkOnbellek.uyg || Date.now() - _kkOnbellek.zaman > 1500) _kkOnbellek = { zaman: Date.now(), uyg: oku(tenantAnahtar('uygunsuzluk_kayitlari'), []) };
  return _kkOnbellek.uyg;
}
function kararKaynakTakibiGetir(karar) {
  const anahtar = String((karar && karar.kaynakOlayId) || '');
  if (!anahtar) return null;
  if (/^uyg-/.test(anahtar)) {
    const u = _kkUygunsuzluklar().find(x => x.id === anahtar.slice(4));
    if (!u) return null;
    const kapali = /^(Kapalı|Tamamlandı)$/.test(u.durum || '');
    const yapilanlar = [u.duzelticiFaaliyet, u.kanitAciklamasi && 'Kanıt: ' + u.kanitAciklamasi].map(s => String(s || '').trim()).filter(Boolean);
    return {
      kaynak: 'Uygunsuzluk', kaynakNo: u.aksiyonNo || '', kapali, kapanisTarihi: kapali ? (u.kapanisTarihi || '') : '',
      durumMetni: `Uygunsuzluk${u.aksiyonNo ? ' ' + u.aksiyonNo : ''}: ${kapali ? 'Kapatıldı' + (u.kapanisTarihi ? ' (' + gunAyYil(u.kapanisTarihi) + ')' : '') : (u.durum || 'Açık')}`,
      yapilanlar, fotoSonrasi: u.fotoSonrasi || ''
    };
  }
  const olay = /^oto-/.test(anahtar) ? { otomatik: true, id: anahtar } : olayTumunuGetir().find(o => o.id === anahtar);
  if (!olay) return null;
  const tk = kurulOlayTakibiGetir(olay);
  if (!tk.kaynakli) return null;
  const kapali = /^Kapatıldı/.test(tk.durumMetni); // Olay/Kaza kaydı Kapalı
  return { kaynak: 'Olay/Kaza', kaynakNo: '', kapali, kapanisTarihi: tk.kapanisTarihi, durumMetni: 'Olay/Kaza: ' + tk.durumMetni, yapilanlar: kurulOlayYapilanSatirlari(tk), fotoSonrasi: '' };
}

function _kararZenginlestir(karar) {
  // Kaynağında (uygunsuzluk / olay) kapatılmış karar burada da Tamamlandı görünür
  // (yalnızca görüntü; kayıt değişmez). Elle İptal edilmiş karara dokunulmaz.
  const kt = kararKaynakTakibiGetir(karar);
  let k = karar;
  if (kt && kt.kapali && !kararKapaliMi(karar.durum) && karar.durum !== 'İptal') {
    k = Object.assign({}, karar, { durum: 'Tamamlandı', kapanisTarihi: karar.kapanisTarihi || kt.kapanisTarihi, kaynaktanKapandi: true });
  }
  const gecikmisMi = kararGecikmisMi(k, _bugun());
  return Object.assign({}, k, {
    kaynakTakip: kt,
    durumGoruntu: gecikmisMi ? 'Gecikmiş' : kararDurumGoster(k.durum)
  });
}

function toplantilariGetir(aramaMetni) {
  let liste = toplantiTumunuGetir().slice().sort((a, b) => b.tarih.localeCompare(a.tarih));
  if (!aramaMetni) return liste;
  const kucuk = aramaMetni.trim().toLowerCase();
  return liste.filter(t =>
    t.baslik.toLowerCase().includes(kucuk) ||
    (t.yer || '').toLowerCase().includes(kucuk) ||
    (t.toplantiNo || '').toLowerCase().includes(kucuk)
  );
}

function toplantiKararSayisi(toplantiId) {
  return kararTumunuGetir().filter(k => k.toplantiId === toplantiId).length;
}

function toplantiEkle(veriler) {
  const dogrulama = toplantiDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  const mevcut = toplantiTumunuGetir();
  const toplantiNo = (veriler.toplantiNo || '').trim() || toplantiNoUret(veriler.donem, veriler.tarih, mevcut);
  const yeniToplanti = toplantiOlustur(Object.assign({}, veriler, { toplantiNo }));
  toplantiEkleRepo(yeniToplanti);
  _imzaListesiniOncekiToplantidanKopyala(yeniToplanti.id, yeniToplanti.id);
  _denetimEkle('toplanti', yeniToplanti.id, 'ekle', null, yeniToplanti);
  return { basarili: true, toplanti: yeniToplanti };
}

// Eski sistemden JSON içe aktarım için: N toplantıyı TEK bir bulut yazımıyla
// ekler (uygunsuzlukTopluEkle ile aynı gerekçe — bkz. o modüldeki yorum).
// _imzaListesiniOncekiToplantidanKopyala BİLEREK çağrılmaz: içe aktarımda
// katılımcı listesi zaten kaynak JSON'daki gerçek imza satırlarından ayrıca
// yazılır, önceki toplantıdan kopyalama burada yanlış/tekrarlı veri üretir.
async function toplantiTopluEkle(verilerListesi) {
  const hatalar = [];
  const yeniKayitlar = [];
  verilerListesi.forEach((veriler, index) => {
    const dogrulama = toplantiDogrula(veriler);
    if (!dogrulama.gecerli) {
      hatalar.push(`Toplantı ${index + 1}: ${Object.values(dogrulama.hatalar)[0]}`);
      return;
    }
    yeniKayitlar.push(toplantiOlustur(veriler));
  });
  const yazimSonucu = await toplantiTopluEkleRepo(yeniKayitlar);
  return {
    basarili: yazimSonucu.basarili ? yeniKayitlar.length : 0,
    basarisizSayisi: yazimSonucu.basarili ? hatalar.length : (yeniKayitlar.length + hatalar.length),
    hatalar: yazimSonucu.basarili ? hatalar : hatalar.concat(['Bulut yazımı başarısız oldu.']),
    bulutBasarili: yazimSonucu.basarili,
    kayitlar: yazimSonucu.basarili ? yeniKayitlar : []
  };
}

function toplantiGuncelle(id, veriler) {
  const dogrulama = toplantiDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  // Başkan/Kurul Sekreteri artık toplantı formunda elle girilmiyor (İmza
  // Listesi'ndeki "Kuruldaki Görevi" işaretlemesinden otomatik hesaplanıyor,
  // bkz. toplantiBaskanSekreterGetir). Form bu alanları göndermiyorsa mevcut
  // (eski, elle girilmiş) değer korunur -- her düzenlemede sıfırlanmaz.
  const mevcut = toplantiIdIleGetirRepo(id);
  const toplantiNo = (veriler.toplantiNo || '').trim()
    || (mevcut && mevcut.toplantiNo)
    || toplantiNoUret(veriler.donem, veriler.tarih, toplantiTumunuGetir(), id);
  const guncellenen = toplantiGuncelleRepo(id, {
    toplantiNo,
    baslik: veriler.baslik.trim(),
    tarih: veriler.tarih,
    saat: veriler.saat || '14:00',
    donem: veriler.donem || '',
    yer: (veriler.yer || '').trim(),
    tesis: (veriler.tesis || '').trim(),
    bolum: (veriler.bolum || '').trim(),
    baskan: veriler.baskan !== undefined ? (veriler.baskan || '').trim() : (mevcut ? mevcut.baskan : ''),
    yazman: veriler.yazman !== undefined ? (veriler.yazman || '').trim() : (mevcut ? mevcut.yazman : ''),
    katilimcilar: katilimcilariAyir(veriler.katilimcilar),
    katilimciSayisi: veriler.katilimciSayisi != null && veriler.katilimciSayisi !== '' ? String(veriler.katilimciSayisi) : '',
    gundem: veriler.gundem || [],
    durum: veriler.durum || 'Planlandı',
    faaliyetMetni: (veriler.faaliyetMetni || '').trim(),
    metrikler: (veriler.metrikler || '').trim(),
    calisanTemsilcisiGorusleri: (veriler.calisanTemsilcisiGorusleri || '').trim(),
    notlar: (veriler.notlar || '').trim(),
    // Taranmış/imzalı belgeler (bkz. toplanti-ui.js _ktBelgeKur): gönderilmezse mevcut değer korunur.
    imzaliBelgeUrl: veriler.imzaliBelgeUrl !== undefined ? veriler.imzaliBelgeUrl : (mevcut ? mevcut.imzaliBelgeUrl || '' : ''),
    imzaliDavetUrl: veriler.imzaliDavetUrl !== undefined ? veriler.imzaliDavetUrl : (mevcut ? mevcut.imzaliDavetUrl || '' : ''),
    imzaliImzaListesiUrl: veriler.imzaliImzaListesiUrl !== undefined ? veriler.imzaliImzaListesiUrl : (mevcut ? mevcut.imzaliImzaListesiUrl || '' : '')
  });
  _denetimEkle('toplanti', id, 'guncelle', mevcut, guncellenen);
  return { basarili: true, toplanti: guncellenen };
}

function toplantiSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  const mevcut = toplantiIdIleGetirRepo(id);
  toplantiSilRepo(id);
  _denetimEkle('toplanti', id, 'sil', mevcut, null);
  return { basarili: true };
}

function toplantiKararlariniGetir(toplantiId) {
  return kararTumunuGetir()
    .filter(k => k.toplantiId === toplantiId)
    .map(_kararZenginlestir);
}

// Bir kararın "eve sahip olduğu" (oluşturulduğu) toplantı dışındaki her
// toplantıda otomatik olarak nasıl görüneceğini hesaplar — manuel "devret"
// işlemine gerek kalmadan: açık olduğu sürece her sonraki toplantıda devreden
// olarak görünür; kapandığında ise kapandıktan sonraki ilk toplantıda bir kez
// "devreden / tamamlandı" olarak görünür, ardından devredenTamamlandiGosterildi
// bayrağı sayesinde bir daha hiçbir toplantıda görünmez. Yan etkisi yoktur
// (raporlar/PPTX/PDF gibi salt okunur kullanımlar için güvenlidir).
// Termin girilmiş VE durumu "Kapalı"/"İptal" olmayan olaylar (Karar Metni/
// Sorumlu/Termin/Öncelik/Durum alanlarıyla, bkz. model.js kurulOlayiOlustur),
// gerçek bir Karar kaydı OLUŞTURMADAN, daha sonraki her toplantının "Devreden
// Kararlar" listesine de karar-benzeri (salt okunur) bir satır olarak dahil
// edilir — kullanıcı isteği. Otomatik (Olay/Kaza modülünden çekilen) olaylar
// bu alanlara sahip olamayacağından burada zaten yer almaz (termin hep boş).
// 2026-12-10 kullanıcı isteği: "olaylar var ama sonrasında yapılanlar yok — ne
// yapıldı, kapandı mı açık mı hâlâ" + "olay tarafından kapatıldıysa burada da
// durumu öyle görünmeli". Kurul olayının bağlı olduğu Olay/Kaza kaydından
// (otomatik satır "oto-<id>" ya da Düzenle ile yükseltilmiş kayıtta
// kaynakKazaId) GÜNCEL durum, kapanış tarihi ve alınan önlemler okunur.
// Önlem satırları Uygunsuzluk modülüne de yazıldığından (olay-kaza/service.js
// _aksiyonlariUygunsuzluguYaz: aciklama'da "Kaynak: Olay/Kaza <kayitNo>"),
// orada kapatılan önlem burada da tamamlanmış görünür.
function kurulOlayTakibiGetir(o) {
  const bos = { kaynakli: false, durum: (o && o.durum) || '', durumMetni: (o && o.durum) ? kararDurumGoster(o.durum) : '', kapanisTarihi: '', yapilanlar: [], sonuc: '' };
  if (!o) return bos;
  const kazaId = o.kaynakKazaId || (o.otomatik ? String(o.id || '').replace(/^oto-/, '') : '');
  const kaza = kazaId ? oku(tenantAnahtar('olay_kaza_kayitlari'), []).find(k => k.id === kazaId) : null;
  if (!kaza) return bos;
  const uyglar = kaza.kayitNo ? oku(tenantAnahtar('uygunsuzluk_kayitlari'), []).filter(u => String(u.aciklama || '').includes('Kaynak: Olay/Kaza ' + kaza.kayitNo)) : [];
  const yapilanlar = (kaza.aksiyonlar || []).filter(a => a && (a.baslik || a.duzelticiFaaliyet)).map(a => {
    const u = uyglar.find(x => String(x.baslik || '').trim() === String(a.baslik || a.duzelticiFaaliyet || '').trim());
    const uKapali = u && /^(Kapalı|Tamamlandı)$/.test(u.durum || '');
    let durum = a.durum || 'Açık';
    if (uKapali) durum = 'Tamamlandı'; else if (durum === 'Devam') durum = 'Devam Ediyor';
    return { metin: a.duzelticiFaaliyet || a.baslik, sorumlu: a.sorumlu || '', termin: a.termin || '', durum, kapanisTarihi: (uKapali && u.kapanisTarihi) || '' };
  });
  const kapali = kaza.durum === 'Kapalı';
  // Elle "Tamamlandı/İptal" denmiş kurul olayı olduğu gibi kalır; aksi hâlde Olay/Kaza'daki durum esas alınır.
  let durum;
  if (kapali) durum = 'Tamamlandı';
  else if (o.durum && (kararKapaliMi(o.durum) || o.durum === 'İptal')) durum = o.durum;
  else durum = yapilanlar.some(y => y.durum === 'Tamamlandı' || y.durum === 'Devam Ediyor') ? 'Devam Ediyor' : 'Açık';
  const kapanisTarihi = kapali ? (kaza.kapanisTarihi || '') : '';
  const durumMetni = kapali ? ('Kapatıldı' + (kapanisTarihi ? ' (' + gunAyYil(kapanisTarihi) + ')' : ''))
    : (yapilanlar.length && yapilanlar.every(y => y.durum === 'Tamamlandı' || y.durum === 'İptal') && !kararKapaliMi(durum) && durum !== 'İptal'
      ? 'Tüm önlemler tamamlandı — olay kaydı henüz kapatılmadı'
      : kararDurumGoster(durum) + (yapilanlar.length ? ` — ${yapilanlar.filter(y => y.durum === 'Tamamlandı').length}/${yapilanlar.length} önlem tamamlandı` : ''));
  return { kaynakli: true, durum, durumMetni, kapanisTarihi, yapilanlar, sonuc: String(kaza.sonucDegerlendirme || '').trim() };
}

// Önlemlerin tek satırlık metin hâli (rapor/PPTX/tablo için).
function kurulOlayYapilanSatirlari(takip) {
  return (takip.yapilanlar || []).map(y => {
    const ek = [y.sorumlu, y.termin ? 'Termin: ' + gunAyYil(y.termin) : ''].filter(Boolean).join(', ');
    return `${y.metin}${ek ? ' (' + ek + ')' : ''} — ${y.durum}${y.kapanisTarihi ? ' ' + gunAyYil(y.kapanisTarihi) : ''}`;
  });
}
function _olayKaynakliDevredenKararlariGetir(toplanti) {
  return olayTumunuGetir()
    .filter(o => o.termin && o.toplantiId !== toplanti.id && !kararKapaliMi(o.durum) && o.durum !== 'İptal')
    // Olay/Kaza modülünde kapatılan olay artık devretmez.
    .filter(o => !kararKapaliMi(kurulOlayTakibiGetir(o).durum))
    .filter(o => {
      const eviToplanti = toplantiIdIleGetirRepo(o.toplantiId);
      return eviToplanti && eviToplanti.tarih && toplanti.tarih && eviToplanti.tarih < toplanti.tarih;
    })
    .map(o => _kararZenginlestir({
      id: 'olay-' + o.id,
      kararNo: '(Olay) ' + (o.tur || '-'),
      toplantiId: o.toplantiId,
      kararMetni: o.kararMetni || '',
      kaynakGundem: [o.tur, o.olusSekli].filter(Boolean).join(' — '),
      // Sunum özeti, olay kapanana kadar devrettiği toplantılarda da görünür.
      ozet: o.ozet || '',
      sorumlu: o.sorumlu || '',
      termin: o.termin || '',
      oncelik: o.oncelik || 'Normal',
      durum: o.durum || 'Açık',
      devrederMi: true,
      kapanisTarihi: '',
      kanit: '',
      aksiyonNotu: '',
      oy: '',
      oySonucu: '',
      oyKabul: null,
      oyRet: null,
      oyCekimser: null,
      fotoOncesi: '',
      fotoSonrasi: '',
      fotografEk: (o.fotograflar || []).slice(0, 3),
      olayKaynakli: true
    }));
}

function toplantiKararGruplariniGetir(toplantiId) {
  const toplanti = toplantiIdIleGetirRepo(toplantiId);
  if (!toplanti) return { devreden: [], yeni: [] };

  const tumu = kararTumunuGetir().map(_kararZenginlestir);
  // Toplantı tarihinden sonra kapanan karar, o toplantının görünümünde açık
  // (o günkü durumuyla) gösterilir — yalnızca görüntü kopyası, kayıt değişmez.
  const tarihselKopya = k => {
    const o = Object.assign({}, k, { durum: 'Devam Ediyor', kapanisTarihi: '', tarihselAcik: true });
    o.durumGoruntu = kararGecikmisMi(o, toplanti.tarih) ? 'Gecikmiş' : kararDurumGoster(o.durum);
    return o;
  };
  const yeni = tumu.filter(k => k.toplantiId === toplantiId)
    .map(k => (kararKapaliMi(k.durum) && k.kapanisTarihi && toplanti.tarih && k.kapanisTarihi > toplanti.tarih) ? tarihselKopya(k) : k);

  // Kullanıcı isteği (2026-12-09): geçmiş toplantılar geriye dönük girildiğinde
  // devreden listesi o toplantının TARİHİNE göre hesaplansın. Kapanış tarihi
  // olan kapalı karar: bu toplantıdan sonra kapandıysa o gün hâlâ açıktı
  // (açık gösterilir); önceki toplantıdan bu yana kapandıysa bir kez
  // "Tamamlandı" olarak görünür; daha önce kapandıysa görünmez. Kapanış tarihi
  // olmayan eski kayıtlarda "bir kez gösterildi" bayrağı kuralı sürer.
  const oncekiTarih = toplanti.tarih
    ? toplantiTumunuGetir().map(t => t.tarih || '').filter(t => t && t < toplanti.tarih).sort().pop() || ''
    : '';
  const devreden = [];
  tumu.forEach(k => {
    if (k.toplantiId === toplantiId) return;
    const eviToplanti = toplantiIdIleGetirRepo(k.toplantiId);
    if (eviToplanti && eviToplanti.tarih && toplanti.tarih && eviToplanti.tarih >= toplanti.tarih) return;
    // İptal edilen karar da (pasif karar gibi) gündemden düşer.
    if (k.durum === 'İptal') return;
    if (!kararKapaliMi(k.durum)) { if (!kararToplantidaPasifMi(k, toplanti.tarih)) devreden.push(k); return; }
    if (k.kapanisTarihi && toplanti.tarih) {
      if (k.kapanisTarihi > toplanti.tarih) {
        // Yalnızca bu toplantının görünümü için: o tarihte karar açıktı.
        if (!kararToplantidaPasifMi(k, toplanti.tarih)) devreden.push(tarihselKopya(k));
        return;
      }
      if (!oncekiTarih || k.kapanisTarihi > oncekiTarih) devreden.push(k);
      return;
    }
    if (!k.devredenTamamlandiGosterildi) devreden.push(k);
  });
  devreden.push(..._olayKaynakliDevredenKararlariGetir(toplanti));

  // Kullanıcı isteği: devreden kararlar karar numarasına göre, en eskiden başlayarak sıralı olsun
  // (numara "AY.YIL/SIRA" biçimindedir: önce yıl, sonra ay, sonra sıra). Numarası çözülemeyenler sona kalır.
  const siraAnahtari = k => {
    const m = String(k.kararNo || '').match(/^(\d{1,2})\.(\d{4})\/(\d+)/);
    return m ? [Number(m[2]), Number(m[1]), Number(m[3])] : null;
  };
  devreden.sort((a, b) => {
    const ka = siraAnahtari(a), kb = siraAnahtari(b);
    if (ka && kb) return (ka[0] - kb[0]) || (ka[1] - kb[1]) || (ka[2] - kb[2]);
    if (ka) return -1;
    if (kb) return 1;
    return String(a.olusturmaTarihi || a.termin || '').localeCompare(String(b.olusturmaTarihi || b.termin || ''));
  });

  return { devreden, yeni };
}

// Yalnızca toplantı ekranı gerçekten görüntülenirken çağrılmalıdır: kapanmış
// ve bu görüntülemede devreden listesinde gösterilen kararları kalıcı olarak
// işaretler ki bir daha başka bir toplantının devreden listesinde çıkmasınlar.
function toplantiKararGruplariniGetirVeIsaretle(toplantiId) {
  const gruplar = toplantiKararGruplariniGetir(toplantiId);
  gruplar.devreden.forEach(k => {
    if (kararKapaliMi(k.durum) && !k.devredenTamamlandiGosterildi) {
      kararGuncelleRepo(k.id, { devredenTamamlandiGosterildi: true });
    }
  });
  return gruplar;
}

// Kararı başka bir toplantıya taşır (kopyalamaz — tek kayıt olarak kalır).
// Devreden/Bu Toplantının Kararı ayrımı otomatik hesaplandığı için, bir
// kararı istediğiniz yönde (devredene veya güncel toplantıya) taşımak
// için kullanılır; "tamamlandı bir kez gösterildi" bayrağı sıfırlanır ki
// yeni konumunda tekrar normal şekilde değerlendirilsin.
// Bu toplantının kararlarına, henüz oy dökümü girilmemişse (hepsi kabul etmiş
// varsayımıyla) katılımcı sayısını Kabul olarak uygular — kullanıcı isteği:
// "hepsi kabul olacak şekilde girsin, gerekirse değiştirebileyim". Yalnızca
// dökümü tamamen boş olan kararlara dokunulur, elle girilmiş değerler ezilmez.
function toplantiKararlarinaVarsayilanOyUygula(toplantiId) {
  const katilimciSayisi = toplantiImzalariniGetir(toplantiId).filter(i => i.katildiMi).length;
  const kararlar = kararTumunuGetir().filter(k => k.toplantiId === toplantiId);
  let guncellenenSayisi = 0;
  kararlar.forEach(k => {
    if (k.oyKabul == null && k.oyRet == null && k.oyCekimser == null) {
      kararGuncelleRepo(k.id, { oyKabul: katilimciSayisi, oyRet: 0, oyCekimser: 0 });
      guncellenenSayisi++;
    }
  });
  return { basarili: true, guncellenenSayisi, katilimciSayisi };
}

// Kararı tamamlanmadan gündemden düşürür (pasif) ya da yeniden devreden
// listesine alır. Karar silinmez; durumu ve numarası değişmez.
function kararPasifeAl(kararId, neden) {
  const mevcut = kararIdIleGetirRepo(kararId);
  if (!mevcut) return { basarili: false, hata: 'Karar bulunamadı.' };
  const guncellenen = kararGuncelleRepo(kararId, { devrederMi: false, pasifTarihi: _bugun(), pasifNedeni: (neden || '').trim() });
  _denetimEkle('karar', kararId, 'guncelle', mevcut, guncellenen);
  return { basarili: true, karar: guncellenen };
}

// Pasif dönemi kapatır: dönem, en son toplantıdan (tarihe göre) önce biter ki
// aktif edilen karar o toplantının devreden kararları arasına girsin; arada
// yapılmış toplantılar ise kararı pasif dönemdeki gibi göstermeye devam eder.
function _kararPasifDonemiKapatAlanlari(mevcut) {
  const alanlar = { devrederMi: true, pasifTarihi: '', pasifNedeni: '' };
  if (!kararPasifMi(mevcut) || !mevcut.pasifTarihi) return alanlar;
  const enSon = toplantiTumunuGetir().filter(t => t.tarih).sort((a, b) => b.tarih.localeCompare(a.tarih))[0];
  const bit = enSon && enSon.tarih < _bugun() ? enSon.tarih : _bugun();
  alanlar.pasifDonemleri = (mevcut.pasifDonemleri || []).concat([{ bas: mevcut.pasifTarihi, bit, neden: mevcut.pasifNedeni || '' }]);
  return alanlar;
}

function kararAktifEt(kararId) {
  const mevcut = kararIdIleGetirRepo(kararId);
  if (!mevcut) return { basarili: false, hata: 'Karar bulunamadı.' };
  const guncellenen = kararGuncelleRepo(kararId, _kararPasifDonemiKapatAlanlari(mevcut));
  _denetimEkle('karar', kararId, 'guncelle', mevcut, guncellenen);
  return { basarili: true, karar: guncellenen };
}

function kararTasi(kararId, yeniToplantiId) {
  const karar = kararIdIleGetirRepo(kararId);
  if (!karar) return { basarili: false, hata: 'Karar bulunamadı.' };
  const guncellenen = kararGuncelleRepo(kararId, { toplantiId: yeniToplantiId, devredenTamamlandiGosterildi: false });
  return { basarili: true, karar: guncellenen };
}

function tumKararlariGetir(aramaMetni, filtreler) {
  const f = filtreler || {};
  let liste = kararTumunuGetir().map(_kararZenginlestir);
  const toplantilar = toplantiTumunuGetir();
  const enSonToplanti = toplantilar.slice().sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''))[0];

  liste = liste.map(k => Object.assign({}, k, {
    toplantiBasligi: (toplantilar.find(t => t.id === k.toplantiId) || {}).baslik || 'Silinmiş Toplantı',
    toplantiNo: (toplantilar.find(t => t.id === k.toplantiId) || {}).toplantiNo || '-',
    pasif: kararPasifMi(k),
    suAndaDevredenMi: !kararKapaliMi(k.durum) && k.durum !== 'İptal' && !kararPasifMi(k) && (!enSonToplanti || k.toplantiId !== enSonToplanti.id)
  }));

  if (f.toplantiId) liste = liste.filter(k => k.toplantiId === f.toplantiId);
  if (f.durum === 'Pasif') liste = liste.filter(k => k.pasif);
  else if (f.durum) liste = liste.filter(k => k.durumGoruntu === f.durum);

  if (aramaMetni) {
    const kucuk = aramaMetni.trim().toLowerCase();
    liste = liste.filter(k =>
      k.kararMetni.toLowerCase().includes(kucuk) ||
      k.sorumlu.toLowerCase().includes(kucuk) ||
      (k.kararNo || '').toLowerCase().includes(kucuk)
    );
  }

  return liste.sort((a, b) => (b.termin || '').localeCompare(a.termin || ''));
}

// Kullanıcı isteğiyle GERİ ALINDI: olaylardan otomatik karar taslağı açma
// özelliği (toplantiOlaylariIcinKararTaslaklariniOlustur) kaldırıldı — Karar
// Metni/Sorumlu/Termin artık doğrudan Olay kaydının kendisinde tutuluyor
// (bkz. model.js kurulOlayiOlustur). Test sırasında zaten açılmış, hiç
// doldurulmamış taslak kararlar (kaynakOlayId işaretli + boş kararMetni/sorumlu)
// bir kerelik temizlenir; kullanıcı bir taslağı doldurup gerçek bir karara
// çevirdiyse (kararMetni veya sorumlu doluysa) dokunulmaz.
function _kaynakOlayliBosKararlariTemizle(toplantiId) {
  const bosTaslaklar = kararTumunuGetir().filter(k =>
    k.toplantiId === toplantiId && k.kaynakOlayId && !k.kararMetni.trim() && !k.sorumlu.trim()
  );
  bosTaslaklar.forEach(k => kararSilRepo(k.id));
}

// "11.2025.01" / "11.2025-1" gibi elle yazılmış numaraları standart AA.YYYY/SS biçimine çevirir.
function kararNoNormallestir(no) {
  const s = String(no || '').trim();
  const m = s.match(/^(\d{1,2})[.\/-](\d{4})[.\/-](\d{1,3})\.?$/); // sondaki nokta ("09.2026/04.") da kabul
  return m ? m[1].padStart(2, '0') + '.' + m[2] + '/' + m[3].padStart(2, '0') : s;
}

// 2026-12-11: PPTX sunum notları (toplanti.sunumNotlari) ve slayt düzeni
// (toplanti.sunumDuzeni.sira/silinen) karar slaytlarında Karar No içeren
// anahtarlarla tutulur ("KART|DEVREDEN KARAR|09.2026/03", "KART|DEVREDEN
// KARAR · 09.2026/03|Konuşulanlar", "METİN|09.2026/03 — Ek 1"; bkz. cikti.js
// kartBasligi). Numara değişince bu anahtarlar yeni numaraya taşınır — yoksa
// notlar sahipsiz kalıyordu. Taşıma slayt SIRASINA göre değil, anahtardaki
// numara parçası değiştirilerek yapılır (sıra numaraya göre değişebilir).
// degisimler: [{ eski, yeni }] (ham Karar No metinleri). Eski numara hâlâ başka
// bir kararda duruyorsa (çift numara) hangi karara ait olduğu bilinemez, atlanır.
function _sunumNotAnahtarlariniTasi(degisimler) {
  const kalan = new Set(kararTumunuGetir().map(k => String(k.kararNo || '').trim()));
  const harita = {};
  (degisimler || []).forEach(d => {
    const eski = String(d.eski || '').trim(), yeni = String(d.yeni || '').trim();
    if (eski && yeni && eski !== yeni && !kalan.has(eski)) harita[eski] = yeni;
  });
  if (!Object.keys(harita).length) return 0;
  const cevir = a => {
    let m;
    if ((m = a.match(/^KART\|(.+?) · (.+?)\|Konuşulanlar$/)) && harita[m[2]]) return 'KART|' + m[1] + ' · ' + harita[m[2]] + '|Konuşulanlar';
    if ((m = a.match(/^KART\|([^|]+)\|(.+?)(#\d+)?$/)) && harita[m[2]]) return 'KART|' + m[1] + '|' + harita[m[2]] + (m[3] || '');
    if ((m = a.match(/^METİN\|(.+?) — (.+)$/)) && harita[m[1]]) return 'METİN|' + harita[m[1]] + ' — ' + m[2];
    return a;
  };
  let tasinan = 0;
  const liste = toplantiTumunuGetir();
  let degisti = false;
  const yeniListe = liste.map(t => {
    if (!t || (!t.sunumNotlari && !t.sunumDuzeni)) return t;
    const ek = {};
    if (t.sunumNotlari && typeof t.sunumNotlari === 'object') {
      const notlar = {};
      const eskiler = Object.keys(t.sunumNotlari);
      // Önce değişmeyen anahtarlar, sonra taşınanlar; hedefte zaten not varsa
      // üzerine yazılmaz, eski anahtar korunur (veri kaybı olmasın).
      eskiler.filter(a => cevir(a) === a).forEach(a => { notlar[a] = t.sunumNotlari[a]; });
      eskiler.filter(a => cevir(a) !== a).forEach(a => {
        const h = cevir(a);
        if (notlar[h] === undefined) { notlar[h] = t.sunumNotlari[a]; tasinan++; } else notlar[a] = t.sunumNotlari[a];
      });
      if (eskiler.some(a => cevir(a) !== a)) ek.sunumNotlari = notlar;
    }
    if (t.sunumDuzeni && typeof t.sunumDuzeni === 'object') {
      const sira = (t.sunumDuzeni.sira || []).map(cevir);
      const silinen = (t.sunumDuzeni.silinen || []).map(cevir);
      if (sira.some((a, i) => a !== t.sunumDuzeni.sira[i]) || silinen.some((a, i) => a !== t.sunumDuzeni.silinen[i])) ek.sunumDuzeni = Object.assign({}, t.sunumDuzeni, { sira, silinen });
    }
    if (!Object.keys(ek).length) return t;
    degisti = true;
    return Object.assign({}, t, ek);
  });
  if (degisti) _toplantiKaydet(yeniListe);
  return tasinan;
}

function _kararNoCakisani(kararNo, haricId) {
  const n = kararNoNormallestir(kararNo);
  return n ? kararTumunuGetir().find(k => k.id !== haricId && kararNoNormallestir(k.kararNo) === n) || null : null;
}

// 2026-12-10: Karar No sorunları — "11.2025.01" gibi farklı biçim ve aynı
// numaranın iki karara verilmesi (eski "karar sayısı + 1" hatası). İlk
// oluşturulan karar numarasını korur; sonrakiler aynı AA.YYYY önekinde sıradaki
// boş numarayı alır. Tüm Kararlar sekmesindeki "Numaraları Düzelt" kullanır.
function kararNoSorunlariniBul() {
  const liste = kararTumunuGetir();
  const kullanilan = new Set();
  const enBuyuk = {};
  liste.forEach(k => { const p = kararNoNormallestir(k.kararNo).split('/'); if (p.length === 2) enBuyuk[p[0]] = Math.max(enBuyuk[p[0]] || 0, parseInt(p[1], 10) || 0); });
  const sirali = liste.map((k, i) => ({ k, i })).sort((a, b) => String(a.k.olusturmaTarihi || '').localeCompare(String(b.k.olusturmaTarihi || '')) || a.i - b.i);
  const degisiklikler = [];
  sirali.forEach(({ k }) => {
    const eski = String(k.kararNo || '').trim();
    if (!eski) return;
    let yeni = kararNoNormallestir(eski);
    if (kullanilan.has(yeni)) {
      const p = yeni.split('/');
      if (p.length === 2) { enBuyuk[p[0]] = (enBuyuk[p[0]] || 0) + 1; yeni = p[0] + '/' + String(enBuyuk[p[0]]).padStart(2, '0'); }
      else return; // standart dışı (ör. serbest metin) ve çift — elle düzeltilmeli
    }
    kullanilan.add(yeni);
    if (yeni !== eski) degisiklikler.push({ id: k.id, eskiNo: eski, yeniNo: yeni, metin: String(k.kararMetni || '').slice(0, 80), cift: kararNoNormallestir(eski) !== yeni });
  });
  return degisiklikler;
}

function kararNoSorunlariniDuzelt() {
  const degisiklikler = kararNoSorunlariniBul();
  if (!degisiklikler.length) return 0;
  const harita = new Map(degisiklikler.map(d => [d.id, d.yeniNo]));
  const liste = kararTumunuGetir().map(k => harita.has(k.id) ? Object.assign({}, k, { kararNo: harita.get(k.id) }) : k);
  _kararKaydet(liste);
  degisiklikler.forEach(d => _denetimEkle('karar', d.id, 'guncelle', { kararNo: d.eskiNo }, { kararNo: d.yeniNo }));
  _sunumNotAnahtarlariniTasi(degisiklikler.map(d => ({ eski: d.eskiNo, yeni: d.yeniNo })));
  return degisiklikler.length;
}
function kararEkle(toplantiId, veriler) {
  const dogrulama = kararDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  // Kullanıcı Karar No'yu elle girmişse onu kullan; boş bırakılırsa eski
  // üretim uygulamasındaki AY.YIL/SIRA sistemiyle otomatik üretilir (bkz.
  // model.js ayYilSiraNoUret): toplantının DEĞERLENDİRDİĞİ DÖNEM + o toplantı
  // içindeki sıradaki karar numarası. Kullanıcı isteği (2026-09-14): "ağustos
  // kurulunu 09 ile başlatmış" — toplantı Eylül'de yapılıp Ağustos dönemini
  // görüştüğünde numaralandırma toplantının kendi TARİHİNİ değil, raporlarda/
  // istatistiklerde zaten kullanılan aynı öncelik sırasını (dönem, yoksa
  // tarih) izlemeliydi (bkz. _ciktiDonemMetni, toplantiKazaIstatistikleriHesapla
  // ve diğerleri — hepsi toplanti.donem || toplanti.tarih kullanır).
  const toplanti = toplantiIdIleGetirRepo(toplantiId);
  const numaralandirmaTarihi = toplanti ? (toplanti.donem ? toplanti.donem + '-01' : toplanti.tarih) : '';
  // 2026-12-10: eskiden "bu toplantıdaki karar sayısı + 1" kullanılıyordu; bir karar
  // silinince ya da elle numara verilince aynı numara iki karara düşüyordu
  // (09.2026/04 ve /07 ikişer kez). Artık aynı AA.YYYY önekindeki en büyük sıra + 1.
  const tumKararlar = kararTumunuGetir();
  const onek = ayYilSiraNoUret(numaralandirmaTarihi, 1).split('/')[0];
  const enBuyukSira = tumKararlar.reduce((m, k) => { const p = kararNoNormallestir(k.kararNo).split('/'); return p[0] === onek ? Math.max(m, parseInt(p[1], 10) || 0) : m; }, 0);
  const kararNo = kararNoNormallestir(veriler.kararNo) || ayYilSiraNoUret(numaralandirmaTarihi, enBuyukSira + 1);
  const cakisan = _kararNoCakisani(kararNo, null);
  if (cakisan) return { basarili: false, hatalar: { kararNo: 'Bu Karar No (' + kararNo + ') başka bir kararda kullanılıyor. Boş bırakırsanız sıradaki numara verilir.' } };
  const yeniKarar = kararOlustur(Object.assign({}, veriler, { toplantiId, kararNo }));
  kararEkleRepo(yeniKarar);
  _denetimEkle('karar', yeniKarar.id, 'ekle', null, yeniKarar);
  return { basarili: true, karar: yeniKarar };
}

// Eski sistemden JSON içe aktarım — bkz. toplantiTopluEkle. Karar No verilen
// kararlarda korunur (eski sistemin "AY.YIL/SIRA" numaraları zaten
// ayYilSiraNoUret ile aynı kalıpta — bkz. model.js).
async function kararTopluEkle(verilerListesi) {
  const hatalar = [];
  const yeniKayitlar = [];
  verilerListesi.forEach((veriler, index) => {
    const dogrulama = kararDogrula(veriler);
    if (!dogrulama.gecerli) {
      hatalar.push(`Karar ${index + 1} (${veriler.kararNo || '?'}): ${Object.values(dogrulama.hatalar)[0]}`);
      return;
    }
    yeniKayitlar.push(kararOlustur(veriler));
  });
  const yazimSonucu = await kararTopluEkleRepo(yeniKayitlar);
  return {
    basarili: yazimSonucu.basarili ? yeniKayitlar.length : 0,
    basarisizSayisi: yazimSonucu.basarili ? hatalar.length : (yeniKayitlar.length + hatalar.length),
    hatalar: yazimSonucu.basarili ? hatalar : hatalar.concat(['Bulut yazımı başarısız oldu.']),
    bulutBasarili: yazimSonucu.basarili
  };
}

function kararGuncelle(id, veriler) {
  const dogrulama = kararDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  const mevcut = kararIdIleGetirRepo(id);
  const kararNo = kararNoNormallestir(veriler.kararNo) || (mevcut ? mevcut.kararNo : '');
  // 2026-12-11: eskiden kalma çift numaralı bir kararın (ör. iki tane
  // 09.2026/04) yalnız metni düzenlenirken de kayıt engelleniyordu. Numara
  // DEĞİŞMEDİYSE izin verilir; çakışma yalnız yeni bir numara seçilince
  // denetlenir (çiftler "Numaraları Düzelt" ile giderilir).
  const noDegisti = !mevcut || kararNoNormallestir(mevcut.kararNo) !== kararNo;
  if (kararNo && noDegisti && _kararNoCakisani(kararNo, id)) return { basarili: false, hatalar: { kararNo: 'Bu Karar No (' + kararNo + ') başka bir kararda kullanılıyor.' } };
  const guncellenen = kararGuncelleRepo(id, {
    kararNo,
    kararMetni: veriler.kararMetni.trim(),
    kaynakGundem: (veriler.kaynakGundem || '').trim(),
    ...(veriler.ozet !== undefined ? { ozet: String(veriler.ozet || '').trim() } : {}),
    yasalSartlar: Array.isArray(veriler.yasalSartlar) ? veriler.yasalSartlar.filter(Boolean) : [],
    yasalDayanak: (veriler.yasalDayanak || '').trim(),
    sorumlu: veriler.sorumlu.trim(),
    termin: veriler.termin || '',
    oncelik: veriler.oncelik || 'Normal',
    durum: veriler.durum || 'Açık',
    oy: (veriler.oy || '').trim(),
    oySonucu: (veriler.oySonucu || '').trim(),
    oyKabul: veriler.oyKabul === '' || veriler.oyKabul == null ? null : Number(veriler.oyKabul),
    oyRet: veriler.oyRet === '' || veriler.oyRet == null ? null : Number(veriler.oyRet),
    oyCekimser: veriler.oyCekimser === '' || veriler.oyCekimser == null ? null : Number(veriler.oyCekimser),
    devrederMi: veriler.devrederMi !== undefined ? !!veriler.devrederMi : (mevcut ? mevcut.devrederMi !== false : true),
    ...(veriler.devrederMi === false
      ? { pasifTarihi: (mevcut && mevcut.devrederMi === false && mevcut.pasifTarihi) || _bugun(), pasifNedeni: veriler.pasifNedeni !== undefined ? (veriler.pasifNedeni || '').trim() : ((mevcut && mevcut.pasifNedeni) || '') }
      : veriler.devrederMi === true ? (mevcut ? _kararPasifDonemiKapatAlanlari(mevcut) : { pasifTarihi: '', pasifNedeni: '' }) : {}),
    kapanisTarihi: kararKapaliMi(veriler.durum) ? (veriler.kapanisTarihi || _bugun()) : '',
    kanit: (veriler.kanit || '').trim(),
    aksiyonNotu: veriler.aksiyonNotu !== undefined ? (veriler.aksiyonNotu || '').trim() : ((mevcut && mevcut.aksiyonNotu) || ''),
    toplantiNotlari: veriler.toplantiNotlari !== undefined ? _kararNotlariTemizle(veriler.toplantiNotlari) : ((mevcut && mevcut.toplantiNotlari) || {}),
    fotoOncesi: veriler.fotoOncesi || '',
    fotoSonrasi: veriler.fotoSonrasi || '',
    fotografEk: (Array.isArray(veriler.fotografEk) ? veriler.fotografEk : []).slice(0, 3)
  });
  _denetimEkle('karar', id, 'guncelle', mevcut, guncellenen);
  if (mevcut && guncellenen && mevcut.kararNo !== guncellenen.kararNo) _sunumNotAnahtarlariniTasi([{ eski: mevcut.kararNo, yeni: guncellenen.kararNo }]);
  return { basarili: true, karar: guncellenen };
}

// ---- Toplantı bazlı karar notları ----
// Kullanıcı isteği: "ÇSGB'deki gibi toplantı bazında, İSG kurulunda da
// toplantı notları yapalım, aksiyon ilerleme yerine". Not karar üzerinde
// { toplantiId: 'not' } olarak tutulur; gösterimde toplantı tarihine göre
// sıralanıp "gg.aa: not" biçiminde alt alta yazılır.

function _kararNotlariTemizle(notlar) {
  const temiz = {};
  Object.entries(notlar || {}).forEach(([id, not]) => { if (String(not || '').trim()) temiz[id] = String(not).trim(); });
  return temiz;
}

function _kurulNotTarihi(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  return m ? `${m[3]}.${m[2]}` : '';
}

// [{ toplantiId, tarih, toplantiNo, not, eski? }] -- tarih sırasıyla. sinirToplantiId
// verilirse o toplantının tarihinden SONRAKİ toplantıların notları alınmaz
// (eski bir toplantının çıktısında sonraki notlar görünmesin). Eski tek
// parça aksiyonNotu varsa en başta "önceki not" olarak yer alır.
function kararToplantiNotlariniGetir(karar, sinirToplantiId) {
  if (!karar) return [];
  const toplantilar = toplantiTumunuGetir();
  const sinir = sinirToplantiId ? toplantilar.find(t => t.id === sinirToplantiId) : null;
  const liste = Object.entries(karar.toplantiNotlari || {})
    .filter(([, not]) => String(not || '').trim())
    .map(([toplantiId, not]) => {
      const t = toplantilar.find(x => x.id === toplantiId);
      return { toplantiId, tarih: t ? (t.tarih || '') : '', toplantiNo: t ? (t.toplantiNo || '') : '', not: String(not).trim() };
    })
    .filter(n => !sinir || !sinir.tarih || !n.tarih || n.tarih <= sinir.tarih)
    .sort((a, b) => (a.tarih || '').localeCompare(b.tarih || ''));
  if ((karar.aksiyonNotu || '').trim()) liste.unshift({ toplantiId: '', tarih: '', toplantiNo: '', not: karar.aksiyonNotu.trim(), eski: true });
  return liste;
}

// "13.10: not" satırları (eski not "Önceki not: ..." olarak).
function kararNotSatirlari(karar, sinirToplantiId) {
  return kararToplantiNotlariniGetir(karar, sinirToplantiId).map(n => (n.eski ? 'Önceki not' : (_kurulNotTarihi(n.tarih) || n.toplantiNo || 'Toplantı')) + ': ' + n.not);
}

// Toplantı penceresinden toplu not girişi: { kararId: 'not' } -- boş not o
// toplantının notunu siler. Tek yazımla kaydedilir.
function kurulToplantiNotlariniKaydet(toplantiId, notlar) {
  const liste = kararTumunuGetir();
  let degisen = 0;
  const yeni = liste.map(k => {
    if (!Object.prototype.hasOwnProperty.call(notlar, k.id)) return k;
    const mevcutNot = (k.toplantiNotlari || {})[toplantiId] || '';
    const yeniNot = String(notlar[k.id] || '').trim();
    if (mevcutNot === yeniNot) return k;
    degisen++;
    const tn = Object.assign({}, k.toplantiNotlari || {});
    if (yeniNot) tn[toplantiId] = yeniNot; else delete tn[toplantiId];
    return Object.assign({}, k, { toplantiNotlari: tn });
  });
  if (degisen) _kararKaydet(yeni);
  return { basarili: true, degisen };
}

// Aksiyon Planı kapsamı (bu toplantı itibarıyla): bu toplantıya kadar alınmış
// ve hâlâ açık tüm kararlar + bir önceki toplantıdan bu yana kapananlar + bu
// toplantıda konuşulanı olan kararlar. Karar numarasına göre (yıl, ay, sıra).
function kurulAksiyonPlaniKararlari(toplantiId) {
  const toplanti = toplantiIdIleGetirRepo(toplantiId);
  if (!toplanti) return [];
  const toplantilar = toplantiTumunuGetir();
  const tarih = toplanti.tarih || '';
  const oncekiTarih = toplantilar.map(t => t.tarih || '').filter(t => t && (!tarih || t < tarih)).sort().pop() || '';
  const evTarihi = k => { const t = toplantilar.find(x => x.id === k.toplantiId); return t ? (t.tarih || '') : ''; };
  const liste = kararTumunuGetir().map(_kararZenginlestir).filter(k => {
    if (k.toplantiId !== toplantiId && tarih && evTarihi(k) && evTarihi(k) > tarih) return false;
    if ((k.toplantiNotlari || {})[toplantiId]) return true;
    if (!kararKapaliMi(k.durum)) return true;
    const kapanis = k.kapanisTarihi || '';
    return !!kapanis && (!oncekiTarih || kapanis > oncekiTarih) && (!tarih || kapanis <= tarih);
  });
  const anahtar = k => { const m = String(k.kararNo || '').match(/^(\d{1,2})\.(\d{4})\/(\d+)/); return m ? [Number(m[2]), Number(m[1]), Number(m[3])] : null; };
  return liste.sort((a, b) => {
    const ka = anahtar(a), kb = anahtar(b);
    if (ka && kb) return (ka[0] - kb[0]) || (ka[1] - kb[1]) || (ka[2] - kb[2]);
    if (ka) return -1;
    if (kb) return 1;
    return String(a.olusturmaTarihi || '').localeCompare(String(b.olusturmaTarihi || ''));
  });
}

function kararSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  const mevcut = kararIdIleGetirRepo(id);
  kararSilRepo(id);
  _denetimEkle('karar', id, 'sil', mevcut, null);
  return { basarili: true };
}

function kararDevret(kararId, yeniToplantiId) {
  const karar = kararIdIleGetirRepo(kararId);
  if (!karar) return { basarili: false, hata: 'Karar bulunamadı.' };

  const mevcut = kararTumunuGetir();
  const kararNo = sonrakiNoUret('KR', mevcut, 'kararNo');
  const yeniKarar = kararOlustur({
    toplantiId: yeniToplantiId,
    kararNo,
    kararMetni: karar.kararMetni,
    kaynakGundem: karar.kaynakGundem,
    sorumlu: karar.sorumlu,
    termin: karar.termin,
    oncelik: karar.oncelik,
    durum: 'Açık',
    devreden: true
  });
  kararEkleRepo(yeniKarar);
  return { basarili: true, karar: yeniKarar };
}

// ---- Olaylar (toplantıda görüşülen) ----

// Toplantının ait olduğu dönem (girilmişse "donem" alanı, yoksa toplantı
// tarihinin ayı) içinde Olay/Kaza modülünde kayıtlı kaza/ramak kala varsa,
// bunlar kurul toplantısının Olaylar bölümüne otomatik olarak (ayrı bir
// kurul_olaylari kaydı oluşturmadan, salt okunur şekilde) dahil edilir.
// Not: olay-kaza/repository.js'i script olarak yüklemiyoruz -- o dosyadaki
// _olayAnahtari()/_olayKaydet() isimleri kurul/repository.js'teki aynı isimli
// (ama farklı işlev gören) fonksiyonlarla çakışıp birbirinin üzerine yazardı
// (ikisi de global scope'ta, namespace yok). Bunun yerine tenantAnahtar('olay_kaza_kayitlari')
// anahtarı doğrudan burada, tek satırda okunur.
function _kurulOtomatikOlaylariGetir(toplanti) {
  if (!toplanti) return [];
  const ay = toplanti.donem || (toplanti.tarih || '').slice(0, 7);
  const kayitlar = oku(tenantAnahtar('olay_kaza_kayitlari'), []);
  // Kullanıcı isteği: ay kuralı aynen kalsın, istenirse başka ayların olayları
  // da eklenebilsin (bkz. kurulEkOlaylariEkle) — bunlara ay/tarih kuralı uygulanmaz.
  const ekSet = new Set(toplanti.ekOlayKazaIdleri || []);
  // Aynı ay içinde ama toplantı tarihinden SONRA meydana gelen bir kaza henüz
  // görüşülmemiş sayılır — kullanıcı isteği: "bu ayda toplantı tarihine kadar
  // kaza olduysa onu da ekleyelim". toplanti.tarih yoksa (nadir/eski kayıt) ay
  // eşleşmesi tek başına yeterli sayılır.
  // Kullanıcı bir otomatik satırı "Düzenle" ya da "Sil" yaptıysa, o kaza id'si
  // burada dışlanır — Düzenle gerçek bir manuel kurul_olaylari kaydına
  // "yükseltir" (kaynakKazaId ile işaretli), Sil ise toplanti.otomatikOlayGizliKazaIdleri
  // listesine eklenir. İkisi de olmadan aynı satır her sayfa açılışında
  // yeniden (olduğu gibi) üretilirdi, hiç "silinmiş"/"düzenlenmiş" sayılmazdı.
  const gizliSet = new Set(toplanti.otomatikOlayGizliKazaIdleri || []);
  const yukseltilmisSet = new Set(olayTumunuGetir().filter(o => o.toplantiId === toplanti.id && o.kaynakKazaId).map(o => o.kaynakKazaId));
  return kayitlar
    .filter(k => ekSet.has(k.id) || (ay && String(k.kazaTarihi || '').slice(0, 7) === ay
      && (!toplanti.tarih || !k.kazaTarihi || k.kazaTarihi <= toplanti.tarih)))
    .filter(k => !gizliSet.has(k.id) && !yukseltilmisSet.has(k.id))
    .map(k => ({
      id: 'oto-' + k.id,
      toplantiId: toplanti.id,
      tur: kazaTipiGorunen(k.olayTipi),
      tarih: k.kazaTarihi || '',
      yer: k.kazaYeri || '',
      birim: k.bolum || '',
      adSoyad: k.adSoyad || '',
      olusSekli: (typeof olayAciklamaOnEkiTemizle === 'function' ? olayAciklamaOnEkiTemizle(k.aciklama) : k.aciklama) || k.olayOzeti || '',
      kokNeden: k.kokNeden || k.analizNeden || k.temelNeden || k.dogrudanNeden || '',
      isGunuKaybi: k.kayipGun != null && k.kayipGun !== '' ? String(k.kayipGun) : '',
      // Olay/Kaza kaydının "Olay Yeri Fotoğrafları" (en fazla 3) buraya
      // taşınır ki kurul raporunda da gösterilebilsin (bkz. cikti.js
      // _pdfOlaylarFotoCoz / _wordOlayKarti) — ham foto referansları, henüz çözülmemiş.
      fotograflar: Array.isArray(k.olayYeriFotograflari) ? k.olayYeriFotograflari.slice(0, 3) : [],
      otomatik: true
    }));
}

function toplantiOlaylariniGetir(toplantiId) {
  const manuel = olayTumunuGetir().filter(o => o.toplantiId === toplantiId)
    .sort((a, b) => Number(a.sira || 0) - Number(b.sira || 0));
  const otomatik = _kurulOtomatikOlaylariGetir(toplantiIdIleGetirRepo(toplantiId));
  return [...otomatik, ...manuel];
}

// Toplantının ait olduğu yıl için Olay/Kaza modülünden (bkz.
// _kurulOtomatikOlaylariGetir'deki namespace notu -- aynı sebeple burada da
// tenantAnahtar('olay_kaza_kayitlari') doğrudan okunur) yıl bazlı iş kazası
// istatistikleri -- kullanıcı isteği: "ilk slaytta/word raporda ilk
// konularda 2026 yılı içinde gerçekleşen iş kazası sayısı, toplam iş günü
// kaybı, kaza sıklık hızı ve kaza ağırlık oranı yer alsın". Hesap yöntemi
// olay-kaza/model.js guvenlikOranlariniHesapla ile AYNI formüller (OSHA
// benzeri, yıllık çalışılan saate göre): Sıklık Hızı = (LTI x 1.000.000) /
// yıllık çalışma saati, Ağırlık Oranı = (toplam kayıp gün x 1.000.000) /
// yıllık çalışma saati. Yıllık çalışma saati Olay/Kaza modülünün Ayarlar
// bölümünde girilmemişse (0 ise) oranlar hesaplanamaz, null döner.
function toplantiKazaIstatistikleriHesapla(toplanti) {
  const yil = String((toplanti && (toplanti.donem || toplanti.tarih)) || '').slice(0, 4);
  if (!/^\d{4}$/.test(yil)) return null;

  const kayitlar = oku(tenantAnahtar('olay_kaza_kayitlari'), [])
    .filter(k => String(k.kazaTarihi || '').slice(0, 4) === yil)
    // Toplantı tarihinden SONRAKİ kazalar henüz "bu döneme kadar" sayılmaz
    // (_kurulOtomatikOlaylariGetir'deki aynı ilke).
    .filter(k => !toplanti.tarih || !k.kazaTarihi || k.kazaTarihi <= toplanti.tarih);

  const sayac = tip => kayitlar.filter(k => k.olayTipi === tip).length;
  const dart = sayac('Kısıtlı İş / Transfer (DART)');
  const tibbi = sayac('Tıbbi Tedavi');
  const olum = sayac('Ölüm');
  // İlk Yardım da iş kazası sayılır (Olay/Kaza modülündeki İş Kazaları ile aynı küme).
  const kazaSayisi = sayac('Kayıp Gün (LTI)') + dart + tibbi + sayac('İlk Yardım') + olum;
  // Kayıp günlü kaza = tipi LTI YA DA kayıp günü > 0 olan kaza (bkz. core/kaza-istatistik.js
  // kazaKayipGunluMu) — kullanıcı bildirdi: kayıp günlü kaza sayısı gün kaybıyla çelişiyordu.
  const KAZA_TIPLERI = ['Kayıp Gün (LTI)', 'Kısıtlı İş / Transfer (DART)', 'Tıbbi Tedavi', 'İlk Yardım', 'Ölüm'];
  const lti = kayitlar.filter(k => KAZA_TIPLERI.includes(k.olayTipi) && k.olayTipi !== 'Ölüm' && (k.olayTipi === 'Kayıp Gün (LTI)' || Number(k.kayipGun) > 0)).length;
  const toplamKayipGun = kayitlar.reduce((t, k) => t + (Number(k.kayipGun) || 0), 0);

  // Kullanıcı isteği: "bagfaş, servis ve tekniğin toplamını dikkate al" --
  // departman ayrımı yapılmadan yalnızca aylık toplam çalışma saati tutulur
  // (bkz. olay-kaza/model.js CALISMA_SAATI_VARSAYILAN ile aynı şekil: {yil:
  // {ay: {saat, tahmini}}}). Toplantı tarihinin ait olduğu aya kadar (YTD)
  // toplanır -- kazalar da zaten toplantı tarihine kadar filtrelendiği için
  // (yukarıdaki filtre) oranlar tutarlı kalır. Aylık tablo henüz girilmemişse
  // eski tek sayılık yillikCalismaSaati alanına düşülür.
  const ayarlar = oku(tenantAnahtar('olay_kaza_ayarlari'), {});
  const sonAy = toplanti && toplanti.tarih ? String(toplanti.tarih).slice(5, 7) : '12';
  const ayVerileri = ayarlar.aylikCalismaSaatleri && ayarlar.aylikCalismaSaatleri[yil];
  const saat = ayVerileri
    ? Object.keys(ayVerileri).filter(ay => ay <= sonAy).reduce((t, ay) => t + (Number((ayVerileri[ay] && ayVerileri[ay].saat) || 0)), 0)
    : Number(ayarlar.yillikCalismaSaati || 0);

  // Kullanıcı isteği: "hangi ay kaç kaza olmuş, hangi ay kaç gün rapor
  // alınmış, en yüksek raporlu ilk 3 kaza" — PPTX'teki yıllık istatistik
  // slaydına eklenen aylık kırılım ve en ağır (kayıp günü en yüksek) 3 kaza.
  const AY_ADLARI = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const aylikDagilim = AY_ADLARI.map((ad, i) => {
    const ayNo = String(i + 1).padStart(2, '0');
    const ayKayitlari = kayitlar.filter(k => String(k.kazaTarihi || '').slice(5, 7) === ayNo);
    // Aylık kaza sayısı, yıllık "İş Kazası Sayısı" ile AYNI kurala uyar: sadece
    // LTI + DART + Tıbbi Tedavi + İlk Yardım + Ölüm (ramak kala/tehlike bildirimi
    // vb. olaylar kaza sayılmaz) — aksi halde grafik, kaza olmayan aylarda da değer gösteriyordu.
    const ayKazalari = ayKayitlari.filter(k =>
      ['Kayıp Gün (LTI)', 'Kısıtlı İş / Transfer (DART)', 'Tıbbi Tedavi', 'İlk Yardım', 'Ölüm'].includes(k.olayTipi));
    return {
      ay: ad,
      kazaSayisi: ayKazalari.length,
      kayipGun: ayKayitlari.reduce((t, k) => t + (Number(k.kayipGun) || 0), 0)
    };
  });

  // Kullanıcı isteği (2026-09-11): "aylık bazda toplam kayıp gün değil, kaza
  // başına en yüksekten en düşüğe sırala" — aylık toplam yerine HER kazanın
  // kendi kayıp günüyle, en yüksekten en düşüğe sıralı tam liste. En yüksek
  // kayıp günlü ilk 3'ü de (açıklamalı kartlar için) bu aynı sıralı listeden
  // türetilir, ayrı bir sıralama tekrarlanmaz.
  const kazalarKayipGuneSirali = kayitlar
    .filter(k => Number(k.kayipGun) > 0)
    .slice()
    .sort((a, b) => (Number(b.kayipGun) || 0) - (Number(a.kayipGun) || 0))
    .map(k => ({
      tarih: k.kazaTarihi || '',
      tur: kazaTipiGorunen(k.olayTipi),
      yer: k.kazaYeri || '',
      kayipGun: Number(k.kayipGun) || 0,
      // Kullanıcı isteği: "kazaların nasıl olduğu ile ilgili bilgi yok,
      // sorarlarsa nasıl cevaplarım" — toplantıda soru gelirse cevap
      // verebilsin diye oluş şekli açıklaması da eklendi.
      aciklama: k.aciklama || '',
      // Kullanıcı isteği: "iş kazası detayları sorulduğunda cevaplayamıyorum,
      // mesela kim kaza geçirdi" — PPTX'te kazalı, bölüm, yaralanma, kök neden
      // ve alınan önlemler (bkz. cikti.js kayıp gün slaydı ve konuşmacı notları).
      kayitNo: k.kayitNo || '',
      saat: k.kazaSaati || '',
      adSoyad: k.adSoyad || '',
      sicilNo: k.sicilNo || '',
      gorev: k.gorev || '',
      yas: k.magdurYasi,
      iseGiris: k.iseGirisTarihi || '',
      bolum: k.bolum || '',
      kazaBolumu: k.kazaBolumu || '',
      isTanimi: k.isTanimi || '',
      yaralanma: k.yaralanmaTuru || '',
      uzuv: (typeof kazaUzuvTurkce === 'function' ? kazaUzuvTurkce(k.yaralananUzuv) : k.yaralananUzuv) || '',
      kokNeden: k.analizNeden || '',
      onlemler: (k.aksiyonlar || []).map(a => a.duzelticiFaaliyet || a.baslik).filter(Boolean)
    }));
  const enYuksekKayipGunlu = kazalarKayipGuneSirali.slice(0, 3);

  return {
    yil, kazaSayisi, toplamKayipGun, lti, dart, tibbi, olum,
    yillikCalismaSaati: saat,
    kazaSiklikHizi: saat ? (lti * 1000000) / saat : null,
    kazaAgirlikOrani: saat ? (toplamKayipGun * 1000000) / saat : null,
    aylikDagilim, kazalarKayipGuneSirali, enYuksekKayipGunlu
  };
}

// Kullanıcı isteği: kurul raporunun ilk sayfalarında yıllık/aylık iş kazası
// istatistikleri. Hesap core/kaza-istatistik.js'te (Olay/Kaza modülünün Özet
// sekmesi de aynısını kullanır); burada toplantının yılı, ayı ve tarihi verilir —
// geçmiş yıllar da Ocak–toplantı ayı aralığında, bu yıl ayrıca toplantı tarihine
// kadar sayılır. kazaTipiGorunen de oraya taşındı.
function toplantiDetayliKazaIstatistikleri(toplanti) {
  const yil = Number(String((toplanti && (toplanti.donem || toplanti.tarih)) || '').slice(0, 4));
  if (!yil) return null;
  const sonAy = toplanti.tarih ? Number(String(toplanti.tarih).slice(5, 7)) : (toplanti.donem ? Number(String(toplanti.donem).slice(5, 7)) || 12 : 12);
  return kazaIstatistikleriHesapla(yil, sonAy, toplanti.tarih);
}
// Gündemdeki "Olaylar" maddesinin altında gösterilmek üzere, bu toplantının
// (otomatik + elle eklenen, toplantı tarihine kadar olan) olaylarının kısa
// bir dökümü — kullanıcı isteği: "toplantı tarihine kadar olan olayları da
// gündeme ekleyelim". Tarih filtrelemesi zaten toplantiOlaylariniGetir'in
// kaynağı olan _kurulOtomatikOlaylariGetir'de yapılıyor.
function toplantiOlaylarGundemMetni(toplantiId) {
  const olaylar = toplantiOlaylariniGetir(toplantiId);
  if (!olaylar.length) return '';
  return olaylar.map(o => `${gunAyYil(o.tarih) || '-'} - ${o.tur}${o.yer ? ' (' + o.yer + ')' : ''}`).join('; ');
}

// Otomatik (Olay/Kaza modülünden çekilen) bir satırda "Sil" denildiğinde:
// gerçek bir Olay/Kaza kaydı silinmez (o modülün kendi verisi), sadece bu
// toplantının Olaylar listesinden kalıcı olarak gizlenir.
function kurulOtomatikOlayiGizle(toplantiId, kazaId) {
  const toplanti = toplantiIdIleGetirRepo(toplantiId);
  if (!toplanti) return { basarili: false };
  const mevcut = Array.isArray(toplanti.otomatikOlayGizliKazaIdleri) ? toplanti.otomatikOlayGizliKazaIdleri : [];
  if (!mevcut.includes(kazaId)) {
    toplantiGuncelleRepo(toplantiId, { otomatikOlayGizliKazaIdleri: mevcut.concat([kazaId]) });
  }
  return { basarili: true };
}

// "Başka Aydan Ekle" listesi: Olay/Kaza kayıtlarından bu toplantıda henüz
// görünmeyenler, yeniden eskiye. "Sil" ile gizlenmiş olanlar da burada çıkar,
// böylece yanlışlıkla silinen bir olay geri alınabilir.
function kurulEklenebilirOlaylariGetir(toplantiId) {
  const toplanti = toplantiIdIleGetirRepo(toplantiId);
  if (!toplanti) return [];
  const gorunen = new Set(toplantiOlaylariniGetir(toplantiId).map(o => o.otomatik ? o.id.replace(/^oto-/, '') : o.kaynakKazaId).filter(Boolean));
  return oku(tenantAnahtar('olay_kaza_kayitlari'), [])
    .filter(k => k.id && !gorunen.has(k.id))
    .sort((a, b) => String(b.kazaTarihi || '').localeCompare(String(a.kazaTarihi || '')));
}

function kurulEkOlaylariEkle(toplantiId, kazaIdleri) {
  const toplanti = toplantiIdIleGetirRepo(toplantiId);
  if (!toplanti || !kazaIdleri.length) return { basarili: false };
  const eklenen = new Set(kazaIdleri);
  toplantiGuncelleRepo(toplantiId, {
    ekOlayKazaIdleri: Array.from(new Set([...(toplanti.ekOlayKazaIdleri || []), ...kazaIdleri])),
    otomatikOlayGizliKazaIdleri: (toplanti.otomatikOlayGizliKazaIdleri || []).filter(id => !eklenen.has(id))
  });
  return { basarili: true };
}

// Otomatik bir satırda "Düzenle" denildiğinde: o satır gerçek, düzenlenebilir
// bir kurul_olaylari kaydına "yükseltilir" (kaynakKazaId ile kaynağına
// bağlanır) — böylece kullanıcı Karar Metni/Sorumlu/Termin/Öncelik/Durum
// girebilir ve normal bir olay gibi düzenleyip silebilir.
function kurulOtomatikOlayiYukselt(toplantiId, otomatikOlay) {
  const mevcutSayisi = olayTumunuGetir().filter(o => o.toplantiId === toplantiId).length;
  const yeni = kurulOlayiOlustur({
    toplantiId,
    tur: otomatikOlay.tur,
    tarih: otomatikOlay.tarih,
    yer: otomatikOlay.yer,
    birim: otomatikOlay.birim,
    adSoyad: otomatikOlay.adSoyad,
    olusSekli: otomatikOlay.olusSekli,
    kokNeden: otomatikOlay.kokNeden,
    isGunuKaybi: otomatikOlay.isGunuKaybi,
    fotograflar: otomatikOlay.fotograflar,
    kaynakKazaId: otomatikOlay.id.replace(/^oto-/, ''),
    sira: mevcutSayisi
  });
  olayEkleRepo(yeni);
  _denetimEkle('olay', yeni.id, 'ekle', null, yeni);
  return { basarili: true, olay: yeni };
}

function kurulOlayiEkle(toplantiId, veriler) {
  const dogrulama = kurulOlayiDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  const mevcutSayisi = olayTumunuGetir().filter(o => o.toplantiId === toplantiId).length;
  const yeni = kurulOlayiOlustur(Object.assign({}, veriler, { toplantiId, sira: mevcutSayisi }));
  olayEkleRepo(yeni);
  _denetimEkle('olay', yeni.id, 'ekle', null, yeni);
  return { basarili: true, olay: yeni };
}

function kurulOlayiGuncelle(id, veriler) {
  const dogrulama = kurulOlayiDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  const mevcut = olayTumunuGetir().find(o => o.id === id) || null;
  // Formda olmayan alanlar (kaynak kaza bağı, sıra) korunur — aksi halde
  // kurulOlayiOlustur bunları boşaltıyor, yükseltilmiş olay düzenlenince
  // aynı kaza otomatik satır olarak tekrar beliriyor ve sıra 0'a dönüyordu.
  const korunan = mevcut ? { kaynakKazaId: mevcut.kaynakKazaId, sira: mevcut.sira } : {};
  const guncellenen = olayGuncelleRepo(id, kurulOlayiOlustur(Object.assign({}, korunan, veriler, { id, toplantiId: mevcut ? mevcut.toplantiId : veriler.toplantiId })));
  _denetimEkle('olay', id, 'guncelle', mevcut, guncellenen);
  return { basarili: true, olay: guncellenen };
}

// Eski sistemden JSON içe aktarım — bkz. toplantiTopluEkle.
async function olayTopluEkle(verilerListesi) {
  const hatalar = [];
  const yeniKayitlar = [];
  verilerListesi.forEach((veriler, index) => {
    const dogrulama = kurulOlayiDogrula(veriler);
    if (!dogrulama.gecerli) {
      hatalar.push(`Olay ${index + 1}: ${Object.values(dogrulama.hatalar)[0]}`);
      return;
    }
    yeniKayitlar.push(kurulOlayiOlustur(veriler));
  });
  const yazimSonucu = await olayTopluEkleRepo(yeniKayitlar);
  return {
    basarili: yazimSonucu.basarili ? yeniKayitlar.length : 0,
    basarisizSayisi: yazimSonucu.basarili ? hatalar.length : (yeniKayitlar.length + hatalar.length),
    hatalar: yazimSonucu.basarili ? hatalar : hatalar.concat(['Bulut yazımı başarısız oldu.']),
    bulutBasarili: yazimSonucu.basarili
  };
}

function kurulOlayiSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  const mevcut = olayTumunuGetir().find(o => o.id === id) || null;
  olaySilRepo(id);
  _denetimEkle('olay', id, 'sil', mevcut, null);
  return { basarili: true };
}

// Aynı toplantı içindeki elle eklenen olayları komşusuyla yer değiştirerek
// yukarı/aşağı taşır (kullanıcı isteği: "isg kurulu olay içinde yukarı aşağı
// taşıma olsun" — toplantılar arası değil, tek bir toplantının Olaylar
// listesi içinde sıralama). Otomatik satırlar zaten en üstte sabittir ve bu
// fonksiyona konu değildir.
function _kurulOlayiKomsuylaDegistir(olayId, yon) {
  const olay = olayTumunuGetir().find(o => o.id === olayId);
  if (!olay) return { basarili: false, hata: 'Olay bulunamadı.' };
  const liste = olayTumunuGetir().filter(o => o.toplantiId === olay.toplantiId)
    .sort((a, b) => Number(a.sira || 0) - Number(b.sira || 0));

  // Bu özellikten önce oluşturulmuş olayların hepsinde sira boş/0 olabilir —
  // bu durumda komşu değerleri de 0/0 olup "değiştirme" etkisiz kalırdı. Önce
  // mevcut (stabil) sıraya göre 0,1,2... değerlerini kesinleştiriyoruz.
  liste.forEach((o, i) => {
    if (Number(o.sira || 0) !== i) olayGuncelleRepo(o.id, { sira: i });
    o.sira = i;
  });

  const index = liste.findIndex(o => o.id === olayId);
  const komsuIndex = index + yon;
  if (index === -1 || komsuIndex < 0 || komsuIndex >= liste.length) return { basarili: false };

  const mevcut = liste[index];
  const komsu = liste[komsuIndex];
  olayGuncelleRepo(mevcut.id, { sira: komsu.sira });
  olayGuncelleRepo(komsu.id, { sira: mevcut.sira });
  return { basarili: true };
}

function kurulOlayiYukariTasi(olayId) {
  return _kurulOlayiKomsuylaDegistir(olayId, -1);
}

function kurulOlayiAsagiTasi(olayId) {
  return _kurulOlayiKomsuylaDegistir(olayId, 1);
}

// ---- İmza Listesi ----

function toplantiImzalariniGetir(toplantiId) {
  // Sıra numarası her zaman 1..N ardışık gösterilir (önceden silinmiş satırların
  // bıraktığı boşluklar dahil, bkz. repository.js imzaSilRepo).
  return imzaTumunuGetir()
    .filter(i => i.toplantiId === toplantiId)
    .sort((a, b) => Number(a.siraNo || 0) - Number(b.siraNo || 0))
    .map((i, index) => Object.assign({}, i, { siraNo: String(index + 1) }));
}

function imzaSatiriEkle(toplantiId, veriler) {
  const dogrulama = imzaSatiriDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  const siraNo = String(toplantiImzalariniGetir(toplantiId).length + 1);
  const yeni = imzaSatiriOlustur(Object.assign({}, veriler, { toplantiId, siraNo }));
  imzaEkleRepo(yeni);
  _denetimEkle('imza', yeni.id, 'ekle', null, yeni);
  return { basarili: true, imza: yeni };
}

// Eski sistemden JSON içe aktarım — bkz. toplantiTopluEkle. siraNo çağıran
// tarafından (import sırasındaki listedeki sırayla) verilir.
async function imzaTopluEkle(verilerListesi) {
  const hatalar = [];
  const yeniKayitlar = [];
  verilerListesi.forEach((veriler, index) => {
    const dogrulama = imzaSatiriDogrula(veriler);
    if (!dogrulama.gecerli) {
      hatalar.push(`İmza ${index + 1}: ${Object.values(dogrulama.hatalar)[0]}`);
      return;
    }
    yeniKayitlar.push(imzaSatiriOlustur(veriler));
  });
  const yazimSonucu = await imzaTopluEkleRepo(yeniKayitlar);
  return {
    basarili: yazimSonucu.basarili ? yeniKayitlar.length : 0,
    basarisizSayisi: yazimSonucu.basarili ? hatalar.length : (yeniKayitlar.length + hatalar.length),
    hatalar: yazimSonucu.basarili ? hatalar : hatalar.concat(['Bulut yazımı başarısız oldu.']),
    bulutBasarili: yazimSonucu.basarili
  };
}

function imzaSatiriGuncelle(id, veriler) {
  const dogrulama = imzaSatiriDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  const mevcut = imzaTumunuGetir().find(i => i.id === id) || null;
  const guncellenen = imzaGuncelleRepo(id, {
    adSoyad: veriler.adSoyad.trim(),
    unvan: (veriler.unvan || '').trim(),
    birim: (veriler.birim || '').trim(),
    kuruldakiGorev: (veriler.kuruldakiGorev || '').trim(),
    eposta: (veriler.eposta || '').trim(),
    katildiMi: veriler.katildiMi !== undefined ? !!veriler.katildiMi : true
  });
  if (!guncellenen) return { basarili: false, hata: 'Katılımcı bulunamadı.' };
  _denetimEkle('imza', id, 'guncelle', mevcut, guncellenen);
  return { basarili: true, imza: guncellenen };
}

// Kullanıcı isteği: "İSG kurulu üyelerini aşağı yukarı taşıyabilmek
// istiyorum" — yon: -1 (yukarı) / +1 (aşağı); komşuyla yer değiştirip tüm
// liste tek yazımla yeniden numaralanır.
function imzaSatiriTasi(id, yon) {
  const mevcut = imzaTumunuGetir().find(i => i.id === id);
  if (!mevcut) return { basarili: false };
  const idler = toplantiImzalariniGetir(mevcut.toplantiId).map(i => i.id);
  const index = idler.indexOf(id);
  const hedef = index + yon;
  if (index === -1 || hedef < 0 || hedef >= idler.length) return { basarili: false };
  [idler[index], idler[hedef]] = [idler[hedef], idler[index]];
  imzaSiralaRepo(mevcut.toplantiId, idler);
  return { basarili: true };
}

// Kullanıcı isteği: "bunları direk uygulamaya yapıştırabileyim" — Outlook'tan
// kopyalanan "Ad Soyad <adres>; Ad2 <adres2>" listesindeki adresleri, ad
// eşleşmesiyle (büyük/küçük harf ve Türkçe karakter farkı gözetmeden) bu
// toplantının katılımcılarına yazar; tek yazımla kaydedilir.
function _epostaAdNormallestir(ad) {
  return String(ad || '').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim();
}

function imzaEpostalariniYapistirdanEsle(toplantiId, metin) {
  const girdiler = [];
  String(metin || '').split(/;|\n/).forEach(parca => {
    const m = parca.match(/^\s*(.*?)\s*<?\s*([^\s<>;,"']+@[^\s<>;,"']+)\s*>?\s*$/);
    if (m) girdiler.push({ ad: _epostaAdNormallestir(m[1].replace(/["']/g, '')), eposta: m[2] });
  });

  const liste = imzaTumunuGetir();
  let eslesen = 0;
  const eslesmeyen = [];
  girdiler.forEach(g => {
    const kayit = liste.find(i => i.toplantiId === toplantiId && _epostaAdNormallestir(i.adSoyad) === g.ad);
    if (kayit) { kayit.eposta = g.eposta; eslesen++; } else eslesmeyen.push(g.ad || g.eposta);
  });
  if (eslesen) _imzaKaydet(liste);
  return { eslesen, eslesmeyen, toplam: girdiler.length };
}

function imzaSatiriSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  const mevcut = imzaTumunuGetir().find(i => i.id === id) || null;
  imzaSilRepo(id);
  _denetimEkle('imza', id, 'sil', mevcut, null);
  return { basarili: true };
}

// Yeni toplantı oluşturulduğunda, en son toplantının imza listesini (katılımcı
// rosterini) yeni toplantıya kopyalar; her yeni toplantıda katılımcıları
// tekrar tekrar elle girmemek için. "Katıldı mı" varsayılan olarak Evet'e
// sıfırlanır (yeni toplantının fiili katılımı henüz bilinmiyor).
// imzaTopluEkle (TEK bulut yazımı) kasıtlı olarak kullanılır — imzaSatiriEkle
// ile satır satır eklemek büyük rosterlerde (ör. 21 kişi) son satırların
// kaybolmasına yol açıyordu: her satır kendi async Firestore .set() çağrısını
// aynı belgeye ateşliyor, canlı onSnapshot dinleyicisi ise ara yazımlardan
// birinin yerel önbellek yankısını en son (tam) durumdan SONRA uygulayıp
// _bulutOnbellek'i eski/eksik bir listeyle geri yazabiliyordu (bkz.
// toplantiTopluEkle/uygunsuzlukTopluEkle'deki aynı gerekçe).
function _imzaListesiniOncekiToplantidanKopyala(yeniToplantiId, oncekiHaric) {
  const oncekiToplantilar = toplantiTumunuGetir()
    .filter(t => t.id !== oncekiHaric)
    .sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''));

  for (const onceki of oncekiToplantilar) {
    const roster = toplantiImzalariniGetir(onceki.id);
    if (!roster.length) continue;
    // Üye atamaları tutuluyorsa liste atamalardan gelir (bkz. atama.js).
    const kaynak = (typeof kurulAtamaliKatilimcilar === 'function' && kurulAtamaliKatilimcilar(roster)) || roster;
    imzaTopluEkle(kaynak.map((i, index) => ({
      toplantiId: yeniToplantiId,
      siraNo: String(index + 1),
      adSoyad: i.adSoyad,
      unvan: i.unvan,
      birim: i.birim,
      kuruldakiGorev: i.kuruldakiGorev,
      eposta: i.eposta || '',
      katildiMi: true
    })));
    return kaynak.length;
  }
  return 0;
}

// Başkan/Kurul Sekreteri artık toplantı formunda elle girilmez: İmza
// Listesi'nde "Kuruldaki Görevi" alanı "Kurul Başkanı" / "Kurul Sekreteri"
// olarak işaretlenen katılımcıdan otomatik gelir. Henüz kimse işaretlenmediyse
// (ör. bu özellikten önce oluşturulmuş eski toplantılar), toplantı kaydındaki
// eski elle-girilmiş baskan/yazman alanına düşülür.
function toplantiBaskanSekreterGetir(toplantiId) {
  const toplanti = toplantiIdIleGetirRepo(toplantiId);
  const imzalar = toplantiImzalariniGetir(toplantiId);
  const baskanSatiri = imzalar.find(i => i.kuruldakiGorev === 'Kurul Başkanı' || i.kuruldakiGorev.startsWith('Kurul Başkanı / '));
  const sekreterSatiri = imzalar.find(i => i.kuruldakiGorev === 'Kurul Sekreteri');
  return {
    baskan: baskanSatiri ? baskanSatiri.adSoyad : ((toplanti && toplanti.baskan) || ''),
    yazman: sekreterSatiri ? sekreterSatiri.adSoyad : ((toplanti && toplanti.yazman) || '')
  };
}

// ---- Ay İçi İSG Çalışmaları (serbest biçimli faaliyet dökümü) ----

// Kullanıcı isteği: "yapılan periyodik kontrolü de İSG kuruluna yapılan isg
// faaliyetlerine taşı" + "acil durum ekipman kontrollerini de İSG kurulunda
// yapılan İSG faaliyetlerinde özet bilgi olarak göster , örn 15 adet göz boy
// duruşun kontrolü yapıldı 30 adet yangın dolabı kontrol edildi vb." — Acil
// Durum modülünden iki otomatik satır türü, olay-kaza/eğitim entegrasyonlarıyla
// aynı gerekçeyle (script çakışması) doğrudan tenantAnahtar() ile okunur ve
// gerçek bir ayIciFaaliyet kaydı oluşturmadan, salt okunur şekilde listeye eklenir.
function _kurulOtomatikAyIciFaaliyetleriGetir(toplanti) {
  const ay = toplanti && (toplanti.donem || (toplanti.tarih || '').slice(0, 7));
  if (!ay) return [];
  const sonuc = [];

  const ziyaretler = oku(tenantAnahtar('acil_durum_yangin_tupu_ziyaretleri'), [])
    .filter(z => String(z.tarih || '').slice(0, 7) === ay)
    .filter(z => !toplanti.tarih || !z.tarih || z.tarih <= toplanti.tarih);
  ziyaretler.forEach(z => {
    sonuc.push({
      id: 'oto-ytz-' + z.id,
      toplantiId: toplanti.id,
      faaliyet: 'Yangın Tüpü Periyodik Kontrolü' + (z.yapanFirma ? ' - ' + z.yapanFirma : ''),
      adet: z.alinanTupSayisi != null && z.alinanTupSayisi !== '' ? String(z.alinanTupSayisi) : '0',
      aciklama: [z.alinanTupCinsi, z.teslimDurumu ? ('Teslim Durumu: ' + z.teslimDurumu) : ''].filter(Boolean).join(' — '),
      otomatik: true
    });
  });

  // Kullanıcı isteği: "tek tek detay yazmana gerek yok, şu kadar adet acil
  // durum ekipmanı kontrol edildi gibi olsa yeterli" — önceden her ekipman
  // türü (Yangın Tüpü, Hidrant, Ekipman Dolabı, İtfaiye Aracı vb.) için ayrı
  // bir satır üretiliyordu; artık tüm türler TEK bir toplam satırda özetlenir.
  const ekipmanlar = oku(tenantAnahtar('acil_durum_ekipmanlari'), [])
    .filter(e => String(e.sonKontrol || '').slice(0, 7) === ay)
    .filter(e => !toplanti.tarih || !e.sonKontrol || e.sonKontrol <= toplanti.tarih);
  if (ekipmanlar.length) {
    sonuc.push({
      id: 'oto-ek-toplam',
      toplantiId: toplanti.id,
      faaliyet: 'Acil Durum Ekipman Kontrolü',
      adet: String(ekipmanlar.length),
      aciklama: ekipmanlar.length + ' adet acil durum ekipmanı kontrol edildi.',
      otomatik: true
    });
  }

  return sonuc;
}

// Bir toplantı için, belirli bir türdeki (egitim/ayiciFaaliyet) otomatik
// satırlardan kullanıcının gündemden kaldırdıklarının id kümesi.
function _gundemHaricIdSeti(toplantiId, tur) {
  return new Set(
    gundemHaricTumunuGetir()
      .filter(g => g.toplantiId === toplantiId && g.tur === tur)
      .map(g => g.otomatikId)
  );
}

function toplantiAyIciFaaliyetleriniGetir(toplantiId) {
  const manuel = ayIciFaaliyetTumunuGetir().filter(f => f.toplantiId === toplantiId);
  const haric = _gundemHaricIdSeti(toplantiId, 'ayiciFaaliyet');
  const otomatik = _kurulOtomatikAyIciFaaliyetleriGetir(toplantiIdIleGetirRepo(toplantiId))
    .filter(f => !haric.has(f.id));
  return [...otomatik, ...manuel];
}

function ayIciFaaliyetEkle(toplantiId, veriler) {
  const dogrulama = ayIciFaaliyetDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  const yeni = ayIciFaaliyetOlustur(Object.assign({}, veriler, { toplantiId }));
  ayIciFaaliyetEkleRepo(yeni);
  _denetimEkle('ayIciFaaliyet', yeni.id, 'ekle', null, yeni);
  return { basarili: true, faaliyet: yeni };
}

function ayIciFaaliyetGuncelle(id, veriler) {
  const dogrulama = ayIciFaaliyetDogrula(veriler);
  if (!dogrulama.gecerli) return { basarili: false, hatalar: dogrulama.hatalar };

  const mevcut = ayIciFaaliyetTumunuGetir().find(f => f.id === id) || null;
  const guncellenen = ayIciFaaliyetGuncelleRepo(id, {
    faaliyet: veriler.faaliyet.trim(),
    adet: veriler.adet != null && veriler.adet !== '' ? String(veriler.adet) : '',
    aciklama: (veriler.aciklama || '').trim()
  });
  _denetimEkle('ayIciFaaliyet', id, 'guncelle', mevcut, guncellenen);
  return { basarili: true, faaliyet: guncellenen };
}

function ayIciFaaliyetSil(id) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  const mevcut = ayIciFaaliyetTumunuGetir().find(f => f.id === id) || null;
  ayIciFaaliyetSilRepo(id);
  _denetimEkle('ayIciFaaliyet', id, 'sil', mevcut, null);
  return { basarili: true };
}

// Acil Durum modülünden otomatik gelen (gerçek kaydı olmayan) bir ay içi
// faaliyet satırını, sadece bu toplantının gündeminden kaldırır.
function ayIciFaaliyetOtomatikGizle(toplantiId, otomatikId) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  const yeni = gundemHaricEkleRepo(gundemHaricKaydiOlustur({ toplantiId, tur: 'ayiciFaaliyet', otomatikId }));
  _denetimEkle('ayIciFaaliyet', otomatikId, 'sil', { otomatik: true }, null);
  return { basarili: true, kayit: yeni };
}

// ---- Uygunsuzluk modülünden: Ay İçinde Kapatılan Uygunsuzluklar ----
// olay-kaza entegrasyonuyla aynı gerekçeyle (bkz. _kurulOtomatikOlaylariGetir):
// uygunsuzluk/repository.js'i script olarak yüklemek isim çakışmasına yol açar,
// bu yüzden tenantAnahtar('uygunsuzluk_kayitlari') doğrudan burada okunur.
// Tespit tarihi değil KAPANIŞ tarihi toplantı dönemine göre filtrelenir (eski
// üretim uygulamasındaki isNCInMeetingPeriod ile aynı kural).
// Not (2026-08-04 düzeltme): eski üretim uygulamasının kendi verisinde
// "kaynak" iç yönetim ızgarasında vardı ama gerçek Word/PDF/PPTX çıktısında
// hiç gösterilmiyordu (bkz. isg-kurul-standalone-patched.html satır 4447 —
// tablo sütunları no/bölüm/tarihler/tanım/sorumlu/durum/açıklama, kaynak yok)
// — bu yüzden burada da taşınmadı. Aynı eski uygulamada bu liste satırları
// öncesi/sonrası fotoğraflarıyla birlikte kart olarak basılıyordu (nc-card /
// nc-photos, satır ~5992) — fotoOncesi/fotoSonrasi burada da taşınır ve
// toplanti-ui.js/cikti.js tarafında görüntülenir.
function _uygunsuzlukSatiriEsle(k) {
  return {
    id: k.id,
    konuBasligi: k.baslik || k.konuAdi || '-',
    tespitTarihi: k.bildirimTarihi || '',
    kapanisTarihi: k.kapanisTarihi || '',
    bolum: k.bolum || '',
    uygunsuzluk: k.aciklama || '',
    alinanOnlem: [k.duzelticiFaaliyet, k.onleyiciFaaliyet].filter(Boolean).join(' / ') || k.kanitAciklamasi || '',
    sorumlu: k.sorumlu || '',
    durum: k.durum,
    fotoOncesi: k.fotoOncesi || '',
    fotoSonrasi: k.fotoSonrasi || ''
  };
}

// Kullanıcı isteği (2026-12-10): "istersem burada göstermemeye bileyim, pasife
// al gibi — rapora ve PPTX'e girmeyecek". Pasif satır toplantı sayfasında soluk
// görünmeye devam eder (geri alınabilir), ama Word/PDF/PPTX çıktısına girmez.
// Varsayılan (seçeneksiz) çağrı pasifleri DIŞLAR — çıktı kodu bu şekilde çağırır;
// toplantı sayfası { pasiflerDahil: true } ile çağırıp satırı pasif: true işaretler.
function _uygunsuzlukPasifUygula(liste, toplantiId, tur, secenek) {
  const pasif = _gundemHaricIdSeti(toplantiId, tur + 'Pasif');
  if (secenek && secenek.pasiflerDahil) return liste.map(s => Object.assign(s, { pasif: pasif.has(s.id) }));
  return liste.filter(s => !pasif.has(s.id));
}

function uygunsuzlukGundemPasifDegistir(toplantiId, tur, otomatikId, pasifYap) {
  if (!['tespitEdilenUygunsuzluk', 'kapananUygunsuzluk'].includes(tur)) return { basarili: false, hata: 'Geçersiz tür.' };
  if (typeof kullaniciEklemeYapabilirMi === 'function' && typeof oturumdakiKullanici === 'function'
      && !kullaniciEklemeYapabilirMi(oturumdakiKullanici(), 'kurul')) {
    return { basarili: false, hata: 'Bu işlem için düzenleme yetkiniz yok.' };
  }
  const pTur = tur + 'Pasif';
  const mevcut = gundemHaricTumunuGetir().filter(g => g.toplantiId === toplantiId && g.tur === pTur && g.otomatikId === otomatikId);
  if (pasifYap && !mevcut.length) {
    gundemHaricEkleRepo(gundemHaricKaydiOlustur({ toplantiId, tur: pTur, otomatikId }));
  } else if (!pasifYap) {
    mevcut.forEach(g => gundemHaricSilRepo(g.id));
  }
  _denetimEkle('uygunsuzluk', otomatikId, 'guncelle', { gundemPasif: !pasifYap }, { gundemPasif: !!pasifYap });
  return { basarili: true };
}

function toplantiKapananUygunsuzluklariGetir(toplanti, secenek) {
  const ay = toplanti && (toplanti.donem || (toplanti.tarih || '').slice(0, 7));
  if (!ay) return [];
  const haric = _gundemHaricIdSeti(toplanti.id, 'kapananUygunsuzluk');
  const kayitlar = oku(tenantAnahtar('uygunsuzluk_kayitlari'), []);
  return _uygunsuzlukPasifUygula(kayitlar
    .filter(k => k.durum === 'Kapalı' && String(k.kapanisTarihi || '').slice(0, 7) === ay && !haric.has(k.id))
    .map(_uygunsuzlukSatiriEsle), toplanti.id, 'kapananUygunsuzluk', secenek);
}

// Gündem maddesi "Ay içinde tespit edilen, ay içinde kapatılan uygunsuzluklar"
// (2026-08-04) — kapanan listeden ayrı: TESPİT/bildirim tarihi döneme denk
// gelen kayıtları gösterir. Kullanıcı isteği (2026-09-11): "Kapalı" durumdaki
// hiçbir kayıt burada (Yeni Açılan) GÖRÜNMEMELİ — ne zaman kapandığından
// bağımsız olarak, kapanmış her kayıt yalnızca "Kapatılan Uygunsuzluklar"
// listesinde yer alır; burası sadece HÂLÂ AÇIK olanları gösterir.
function toplantiTespitEdilenUygunsuzluklariGetir(toplanti, secenek) {
  const ay = toplanti && (toplanti.donem || (toplanti.tarih || '').slice(0, 7));
  if (!ay) return [];
  const haric = _gundemHaricIdSeti(toplanti.id, 'tespitEdilenUygunsuzluk');
  const kayitlar = oku(tenantAnahtar('uygunsuzluk_kayitlari'), []);
  return _uygunsuzlukPasifUygula(kayitlar
    .filter(k => String(k.bildirimTarihi || '').slice(0, 7) === ay && !haric.has(k.id))
    .filter(k => k.durum !== 'Kapalı')
    .map(_uygunsuzlukSatiriEsle), toplanti.id, 'tespitEdilenUygunsuzluk', secenek);
}

// Kullanıcı isteği: kurul çalışma istatistikleri — yıl içinde (toplantı tarihine kadar) kaç karar alındı,
// kaçı tamamlandı, kaçı açık/geciken. İptal edilen kararlar sayıma girmez. Toplantı bazında kırılım da verilir.
function toplantiKararIstatistikleriHesapla(toplanti) {
  const yil = String((toplanti && (toplanti.donem || toplanti.tarih)) || '').slice(0, 4);
  if (!/^\d{4}$/.test(yil)) return null;
  const sinir = toplanti.tarih || '';
  const toplantilar = toplantiTumunuGetir()
    .filter(t => String(t.donem || t.tarih || '').slice(0, 4) === yil && (!sinir || !t.tarih || t.tarih <= sinir))
    .sort((a, b) => String(a.tarih || '').localeCompare(String(b.tarih || '')));
  const idler = new Set(toplantilar.map(t => t.id));
  const kararlar = kararTumunuGetir().filter(k => idler.has(k.toplantiId)).map(_kararZenginlestir);
  const gecerli = kararlar.filter(k => k.durum !== 'İptal');
  const tamamlandiMi = k => kararKapaliMi(k.durum) && (!sinir || !k.kapanisTarihi || k.kapanisTarihi <= sinir);
  const tamamlanan = gecerli.filter(tamamlandiMi);
  const acik = gecerli.filter(k => !tamamlandiMi(k));
  const geciken = acik.filter(k => kararGecikmisMi(k, sinir || _bugun()));
  return {
    yil,
    alinan: gecerli.length,
    tamamlanan: tamamlanan.length,
    acik: acik.length,
    geciken: geciken.length,
    iptal: kararlar.length - gecerli.length,
    oran: gecerli.length ? (tamamlanan.length * 100) / gecerli.length : null,
    buToplantiAlinan: gecerli.filter(k => k.toplantiId === toplanti.id).length,
    // Pasif kararlar açık sayılır ama gündeme devretmez.
    devreden: acik.filter(k => k.toplantiId !== toplanti.id && !kararToplantidaPasifMi(k, toplanti.tarih)).length,
    toplantilar: toplantilar.map(t => {
      const kt = gecerli.filter(k => k.toplantiId === t.id);
      return { toplantiNo: t.toplantiNo || '-', alinan: kt.length, tamamlanan: kt.filter(tamamlandiMi).length, acik: kt.filter(k => !tamamlandiMi(k)).length };
    })
  };
}

// Kullanıcı isteği: "kurulda uygunsuzlukların değerlendirmesi olsun — bu yıl
// içinde kaç uygunsuzluk açıldı, kaçı yapıldı, tamamlama oranı". Toplantının ait
// olduğu YILDA (toplantı tarihine kadar) bildirilen uygunsuzluklar sayılır;
// "yapıldı" = bu açılanlar içinde kapatılmış (durum Kapalı, kapanış tarihi
// toplantı tarihinden sonra değil) olanlar. Tamamlama oranı = kapatılan / açılan.
// Aylık kırılım: aylar için açılan (bildirim tarihine göre) ve kapatılan
// (kapanış tarihine göre, yine bu yıl açılanlar içinden).
function toplantiUygunsuzlukIstatistikleriHesapla(toplanti) {
  const yil = String((toplanti && (toplanti.donem || toplanti.tarih)) || '').slice(0, 4);
  if (!/^\d{4}$/.test(yil)) return null;
  const sinir = (toplanti && toplanti.tarih) || '';

  // Kullanıcı isteği (2026-12-12): "burada da yine saha uygunsuzlukları yazmalı,
  // tamamı değil". Yalnız saha uygunsuzlukları sayılır: konusu adında "saha"
  // geçenler (ör. "Saha Kontrolü Uygunsuzlukları") + konusuz olup Saha Denetimi
  // modülünden gelenler. ÇSGB/Seveso denetimi, yemekhane, iş kazası, JSA vb. hariç.
  const sahaKonuIdleri = new Set((oku(tenantAnahtar('uygunsuzluk_konulari'), []) || [])
    .filter(c => /saha/i.test(c.ad || c.baslik || '')).map(c => c.id));
  const sahaMi = k => (k.konuId ? sahaKonuIdleri.has(k.konuId) : (/saha/i.test(k.konuAdi || '') || /saha/i.test(k.kaynakTuru || '')));

  const yilinKayitlari = oku(tenantAnahtar('uygunsuzluk_kayitlari'), [])
    .filter(k => sahaMi(k) && k.durum !== 'İptal')
    .filter(k => String(k.bildirimTarihi || '').slice(0, 4) === yil)
    .filter(k => !sinir || !k.bildirimTarihi || k.bildirimTarihi <= sinir);

  const kapaliMi = k => k.durum === 'Kapalı' && (!sinir || !k.kapanisTarihi || k.kapanisTarihi <= sinir);
  const acilan = yilinKayitlari.length;
  const kapatilan = yilinKayitlari.filter(kapaliMi).length;

  const AY_ADLARI = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const aylik = AY_ADLARI.map((ad, i) => {
    const ayNo = String(i + 1).padStart(2, '0');
    return {
      ay: ad,
      acilan: yilinKayitlari.filter(k => String(k.bildirimTarihi || '').slice(5, 7) === ayNo).length,
      // Kapanış tarihi girilmemiş kapalı kayıtlar (ör. Excel'den aktarılanlar) bildirim ayına yazılır; böylece aylık toplam, kartlardaki Kapatılan sayısıyla tutarlı kalır.
      kapatilan: yilinKayitlari.filter(k => kapaliMi(k) && String(k.kapanisTarihi || k.bildirimTarihi || '').slice(5, 7) === ayNo).length
    };
  });

  return {
    yil, acilan, kapatilan, acik: acilan - kapatilan,
    tamamlamaOrani: acilan ? (kapatilan * 100) / acilan : null,
    aylik
  };
}

// Kullanıcı isteği: "kapatılan/yeni açılan uygunsuzlukları da istersem
// gündemden çıkarabileyim, ama orijinal (Uygunsuzluk modülündeki asıl kayıt)
// yerinde kalsın" — ay içi faaliyet/eğitim ile aynı mekanizma: gerçek
// uygunsuzluk kaydı SİLİNMEZ, sadece bu toplantının gündeminden bir daha
// görünmeyecek şekilde işaretlenir (bkz. gundemHaricKaydiOlustur).
function kapananUygunsuzlukOtomatikGizle(toplantiId, otomatikId) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  const yeni = gundemHaricEkleRepo(gundemHaricKaydiOlustur({ toplantiId, tur: 'kapananUygunsuzluk', otomatikId }));
  _denetimEkle('uygunsuzluk', otomatikId, 'sil', { otomatik: true }, null);
  return { basarili: true, kayit: yeni };
}

function tespitEdilenUygunsuzlukOtomatikGizle(toplantiId, otomatikId) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  const yeni = gundemHaricEkleRepo(gundemHaricKaydiOlustur({ toplantiId, tur: 'tespitEdilenUygunsuzluk', otomatikId }));
  _denetimEkle('uygunsuzluk', otomatikId, 'sil', { otomatik: true }, null);
  return { basarili: true, kayit: yeni };
}

// ---- Eğitim modülünden: Ay İçinde Yapılan Eğitimler ----
// Aynı script-yükleme çakışması gerekçesiyle egitim/personel modüllerinin
// anahtarları doğrudan tenantAnahtar() ile okunur. Aynı ay içinde aynı eğitim
// türünde verilen kayıtlar TEK bir özet satırında toplanır (katılımcı sayısı
// birleştirilerek) — eski üretim uygulamasındaki groupTrainingsForKurul ile
// aynı davranış.
function toplantiAylikEgitimleriGetir(toplanti) {
  const ay = toplanti && (toplanti.donem || (toplanti.tarih || '').slice(0, 7));
  if (!ay) return [];
  const kayitlar = oku(tenantAnahtar('egitim_kayitlari'), []);
  const personelListesi = oku(tenantAnahtar('personel'), []);
  const buAyKayitlari = kayitlar.filter(k => {
    const tarih1 = String(k.tarih || '').slice(0, 7);
    const tarih2 = String(k.tarih2 || '').slice(0, 7);
    return tarih1 === ay || tarih2 === ay;
  });

  // Kullanıcı raporu: firmaya özel (Eğitim → Türleri Yönet ile eklenen)
  // eğitim türlerinde ad yerine "ozel_xxxx" kimliği görünüyordu — egitim/
  // model.js'teki özel tür listesi yalnızca egitimTurleriniAyarla(firma)
  // çağrılınca dolar ve kurul sayfası bunu hiç çağırmıyordu (bkz.
  // personel/ui.js'teki aynı çağrı). Tür silinmişse kimlik yerine genel ad.
  const firma = typeof aktifFirmaGetir === 'function' ? aktifFirmaGetir() : null;
  if (typeof egitimTurleriniAyarla === 'function') egitimTurleriniAyarla(firma);
  const ozelTurler = firma && Array.isArray(firma.ozelEgitimTurleri) ? firma.ozelEgitimTurleri : [];
  const gruplar = new Map();
  buAyKayitlari.forEach(k => {
    const tur = (typeof egitimTuruGetir === 'function' && egitimTuruGetir(k.egitimTuruId))
      || ozelTurler.find(t => t.id === k.egitimTuruId)
      || { ad: /^ozel_/.test(k.egitimTuruId || '') ? 'Diğer Eğitim' : (k.egitimTuruId || 'Eğitim') };
    const personel = personelListesi.find(p => p.id === k.personelId);
    const anahtar = k.egitimTuruId + '|' + (k.tarih || '') + '|' + (k.tarih2 || '');
    if (!gruplar.has(anahtar)) {
      gruplar.set(anahtar, {
        id: anahtar,
        egitimAdi: tur.ad,
        egitimTarihi: k.tarih || '',
        egitimTarihi2: k.tarih2 || '',
        katilimciSayisi: 0,
        birimler: new Set()
      });
    }
    const grup = gruplar.get(anahtar);
    grup.katilimciSayisi += 1;
    if (personel && personel.bolum) grup.birimler.add(personel.bolum);
  });

  const haric = _gundemHaricIdSeti(toplanti.id, 'egitim');
  return Array.from(gruplar.values())
    .filter(g => !haric.has(g.id))
    .map((g, i) => ({
      id: g.id,
      siraNo: i + 1,
      egitimAdi: g.egitimAdi,
      egitimTarihi: g.egitimTarihi,
      egitimTarihi2: g.egitimTarihi2,
      katilimciSayisi: g.katilimciSayisi,
      birim: Array.from(g.birimler).join(', ')
    }));
}

// Eğitim modülünden otomatik gelen (gerçek kaydı olmayan), bu ay için
// gruplanmış bir eğitim satırını, sadece bu toplantının gündeminden kaldırır.
function egitimOtomatikGizle(toplantiId, otomatikId) {
  if (!_silmeYetkisiKontrolEt()) return { basarili: false, hata: 'Bu işlem için silme yetkiniz yok.' };
  const yeni = gundemHaricEkleRepo(gundemHaricKaydiOlustur({ toplantiId, tur: 'egitim', otomatikId }));
  _denetimEkle('egitim', otomatikId, 'sil', { otomatik: true }, null);
  return { basarili: true, kayit: yeni };
}

function kurulOzetiHesapla() {
  const toplantilar = toplantiTumunuGetir();
  const kararlar = kararTumunuGetir().map(_kararZenginlestir);
  const enSonToplanti = toplantilar.slice().sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''))[0];

  return {
    toplamToplanti: toplantilar.length,
    toplamKarar: kararlar.length,
    acikKarar: kararlar.filter(k => !kararKapaliMi(k.durumGoruntu) && k.durumGoruntu !== 'İptal').length,
    kapaliKarar: kararlar.filter(k => kararKapaliMi(k.durum)).length,
    gecikmisKarar: kararlar.filter(k => k.durumGoruntu === 'Gecikmiş').length,
    // Şu anda hâlâ açık olup en son toplantıdan önce açılmış (yani otomatik
    // olarak bir sonraki toplantıya devreden) karar sayısı.
    devredenKarar: kararlar.filter(k => !kararKapaliMi(k.durum) && k.durum !== 'İptal' && !kararPasifMi(k) && (!enSonToplanti || k.toplantiId !== enSonToplanti.id)).length,
    pasifKarar: kararlar.filter(kararPasifMi).length
  };
}
