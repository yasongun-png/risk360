// Yıllık özet — iki yerde kullanılır:
//  1) Yıllık Değerlendirme Raporu > "Modüllerden Veri Al" (modules/yillik-plan).
//  2) Her modülün üstündeki "📊 Yıllık Özet" düğmesi (core/dokumanlar.js ekler,
//     bu dosyayı ihtiyaç anında yükler): seçili yılın özet sayıları, grafikler
//     ve yıllık değerlendirme satırı; tek tıkla rapora eklenir.
//
// Yıllık Değerlendirme Raporu — "Modüllerden Veri Al".
// Kullanıcı isteği (2026-12-02): "yıllık değerlendirme raporunda kullanmak
// için modüllerden veri al". Seçili yılın verisi diğer modüllerin kayıtlarından
// (aynı firma, tenantAnahtar) okunur ve rapor satırı önerisi olarak sunulur;
// kullanıcı işaretlediklerini ekler. Her öneri bir "kaynak" kimliği taşır —
// tekrar veri alınınca aynı satır güncellenir, çoğalmaz. Bu sayfa
// bulutFirmaHazirOlduğunda ile firmanın tüm modül verisini zaten dinler.
// Yalnızca OKUR; diğer modüllerin verisine yazmaz.

function _mvOku(anahtar) {
  try { const v = oku(tenantAnahtar(anahtar), []); return Array.isArray(v) ? v : []; } catch (e) { return []; }
}
function _mvYilMi(tarih, yil) { return String(tarih || '').slice(0, 4) === String(yil); }
function _mvTarih(iso) {
  const s = String(iso || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '';
  const [y, a, g] = s.split('-');
  return `${g}.${a}.${y}`;
}
function _mvAralik(tarihler, yil) {
  const t = tarihler.map(x => String(x || '').slice(0, 10)).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x)).sort();
  if (!t.length) return `01.01.${yil} - 31.12.${yil}`;
  return t[0] === t[t.length - 1] ? _mvTarih(t[0]) : `${_mvTarih(t[0])} - ${_mvTarih(t[t.length - 1])}`;
}
// Az sayıda tarih varsa tek tek, çoksa aralık.
function _mvTarihListesi(tarihler, yil) {
  const t = Array.from(new Set(tarihler.map(x => String(x || '').slice(0, 10)).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x)))).sort();
  return t.length && t.length <= 6 ? t.map(_mvTarih).join(', ') : _mvAralik(t, yil);
}
function _mvSay(liste, fn) { return liste.filter(fn).length; }
// Kurul kararında eski "Kapalı" değeri de tamamlanmış sayılır (bkz. kurul/model.js kararKapaliMi).
function _mvKararKapaliMi(durum) { return durum === 'Kapalı' || durum === 'Tamamlandı'; }

// ÇSGB denetimi takip toplantıları (uygunsuzluk_csgb_*) ve konu toplantıları
// (kurul_konu_*, ör. "Çevre Toplantısı") — yıl içindeki toplantılar gruplanır.
// gerceklesen=true: yalnızca bugüne kadar yapılmış olanlar (rapor satırı için).
function _mvTakipToplantiGruplari(y, gerceklesen) {
  const bugun = bugunIsoMv();
  const sec = liste => liste.filter(t => _mvYilMi(t.tarih, y) && (!gerceklesen || String(t.tarih) <= bugun));
  const gruplar = [];
  const csgbT = sec(_mvOku('uygunsuzluk_csgb_toplantilari'));
  if (csgbT.length) {
    const ids = new Set(csgbT.map(t => t.denetimId));
    const maddeler = _mvOku('uygunsuzluk_csgb_maddeleri').filter(m => ids.has(m.denetimId) && m.durum !== 'İptal');
    gruplar.push({ kaynak: 'csgb-toplanti', tur: 'ÇSGB takip toplantısı', baslik: 'ÇSGB Denetimi Aksiyon Planı Takip Toplantıları', kisi: 'Takip toplantısı katılımcıları',
      yontem: '6331 sayılı İş Sağlığı ve Güvenliği Kanunu — ÇSGB iş müfettişi denetim raporu', toplantilar: csgbT, maddeler, tamam: _mvSay(maddeler, m => m.durum === 'Kapalı') });
  }
  const konuT = sec(_mvOku('kurul_konu_toplantilari'));
  if (konuT.length) {
    const konular = _mvOku('kurul_konu_denetimleri');
    const maddelerTum = _mvOku('kurul_konu_maddeleri');
    const map = new Map();
    konuT.forEach(t => { (map.get(t.denetimId) || map.set(t.denetimId, []).get(t.denetimId)).push(t); });
    map.forEach((liste, id) => {
      const konu = konular.find(k => k.id === id);
      const ad = ((konu && konu.ad) || 'Konu').trim();
      const maddeler = maddelerTum.filter(m => m.denetimId === id && m.durum !== 'İptal');
      gruplar.push({ kaynak: 'konu-toplanti:' + id, tur: ad, baslik: /toplantısı$/i.test(ad) ? ad.replace(/sı$/i, 'ları') : (/toplantıları$/i.test(ad) ? ad : ad + ' Toplantıları'), kisi: 'Toplantı katılımcıları',
        yontem: 'İş Sağlığı ve Güvenliği Kanunu ve ilgili yönetmelikler', toplantilar: liste, maddeler, tamam: _mvSay(maddeler, m => m.durum === 'Kapalı') });
    });
  }
  return gruplar;
}
function _mvDagilim(liste, fn) {
  const m = new Map();
  liste.forEach(x => { const a = String(fn(x) || '').trim(); if (a) m.set(a, (m.get(a) || 0) + 1); });
  return Array.from(m.entries()).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} (${v})`).join(', ');
}

// İş hijyeni ölçümleri (periyodik-kontrol/hijyen.js ile aynı anahtarlar).
// Parametre adları bu sayfada hijyen.js yüklü değilse buradaki listeden gelir.
const _YO_HIJYEN_AD = { 'gurultu-kisisel': 'Kişisel gürültü', 'gurultu-ortam': 'Ortam gürültüsü', 'toz-maruziyet': 'Kişisel toz', 'toz-ortam': 'Ortam tozu',
  'aydinlatma': 'Aydınlatma', 'termal': 'Termal konfor', 'titresim-vucut': 'Tüm vücut titreşimi', 'titresim-elkol': 'El-kol titreşimi', 'anlik-gaz': 'Anlık gaz', 'kimyasal': 'Kimyasal maruziyet', 'diger': 'Diğer' };
function _yoHijyen(y) {
  const olcumler = _mvOku('periyodik_hijyen_olcumleri').filter(o => _mvYilMi(o.tarih, y));
  const raporIds = new Set(olcumler.map(o => o.raporId));
  const raporlar = _mvOku('periyodik_hijyen_raporlari').filter(r => raporIds.has(r.id));
  const parametreAd = p => _YO_HIJYEN_AD[p] || (typeof hijyenParametreBilgisi === 'function' ? hijyenParametreBilgisi(p).ad : p);
  return { olcumler, raporlar, parametreAd, laboratuvarlar: Array.from(new Set(raporlar.map(r => (r.laboratuvar || '').trim()).filter(Boolean))) };
}
// SEVESO / BEKRA (modules/bekra/bekra.js ile aynı anahtarlar).
function _yoBekra(y) {
  let ayar = {};
  try { ayar = oku(tenantAnahtar('bekra_ayar'), {}) || {}; } catch (e) { ayar = {}; }
  const dokumanlar = _mvOku('bekra_dokumanlar');
  const denetim = _mvOku('bekra_denetim');
  const uygulanir = denetim.filter(d => d.durum !== 'Uygulanamaz');
  const bugun = bugunIsoMv();
  return { ayar, dokumanlar, denetim, uygulanir, hazir: _mvSay(uygulanir, d => d.durum === 'Hazır'),
    yilDok: dokumanlar.filter(d => _mvYilMi(d.tarih, y)),
    gecmis: _mvSay(dokumanlar, d => d.gozdenGecirme && d.gozdenGecirme < bugun && d.durum !== 'Arşiv') };
}

// Rapordaki "Yapan Kişi" için: Hizmet Sözleşmeleri'nden o yıl geçerli İG uzmanı / hekim.
function _mvHizmetPersoneli(yil) {
  const bas = `${yil}-01-01`, son = `${yil}-12-31`;
  const gecerli = _mvOku('hizmet_sozlesmeleri').filter(s =>
    (!s.sozlesmeBaslangicTarihi || s.sozlesmeBaslangicTarihi <= son) && (!s.sozlesmeBitisTarihi || s.sozlesmeBitisTarihi >= bas));
  const adlar = tur => Array.from(new Set(gecerli.filter(s => s.gorevTuru === tur).map(s => (s.adSoyad || '').trim()).filter(Boolean)));
  return { uzman: adlar('İG Uzmanı'), hekim: adlar('İşyeri Hekimi') };
}

function yillikRaporModulOnerileri(yil, meta) {
  const y = String(yil);
  const hp = _mvHizmetPersoneli(y);
  const uzman = (meta && meta.expert) || hp.uzman.join(', ');
  const hekim = (meta && meta.doctor) || hp.hekim.join(', ');
  const isgBirimi = uzman ? `${uzman} (İş Güvenliği Uzmanı)` : 'İSG Birimi';
  const isgVeHekim = [uzman ? `${uzman} (İş Güvenliği Uzmanı)` : '', hekim ? `${hekim} (İşyeri Hekimi)` : ''].filter(Boolean).join(', ') || 'İSG Birimi';
  const oneriler = [];
  const ekle = (kaynak, modul, satir) => oneriler.push(Object.assign({ kaynak, modul }, satir));

  // ---- Risk değerlendirmesi ----
  const riskYili = r => { const n = Number(r.yil); return Number.isFinite(n) && n > 2000 ? Math.floor(n) : Number(String(r.olusturmaTarihi || '').slice(0, 4)); };
  const riskler = _mvOku('risk_kayitlari').filter(r => r.durum !== 'İptal' && String(riskYili(r)) === y);
  if (riskler.length) {
    const donemler = Array.from(new Set(riskler.map(r => String(r.yil || y)))).sort();
    const yontemler = Array.from(new Set(riskler.map(r => r.yontem === '5x5' ? '5x5 Matris' : 'Fine-Kinney')));
    const kapali = _mvSay(riskler, r => r.durum === 'Kapalı');
    const operasyonel = _mvSay(riskler, r => r.durum === 'Operasyonel');
    const acik = riskler.length - kapali - operasyonel;
    const bolumSayisi = new Set(riskler.map(r => (r.bolum || '').trim()).filter(Boolean)).size;
    ekle('risk', 'Risk Değerlendirmesi', {
      work: 'Risk Değerlendirmesi',
      date: donemler.length > 1 ? `${y} (${donemler.join(', ')} dönemleri)` : y,
      person: 'Risk Değerlendirme Ekibi' + (uzman ? ` — ${uzman} (İş Güvenliği Uzmanı)` : ''),
      repeat: donemler.length,
      method: `${yontemler.join(' ve ')} yöntemi — İş Sağlığı ve Güvenliği Risk Değerlendirmesi Yönetmeliği`,
      result: `${bolumSayisi ? bolumSayisi + ' tesis/konuda ' : ''}${riskler.length} risk değerlendirilmiştir. ${kapali} riskin önlemi tamamlanmış, ${operasyonel} risk operasyonel kontrollerle yönetilmekte, ${acik} risk için önlem çalışmaları sürmektedir.`
    });
  }

  // ---- Eğitimler (tür bazında) ----
  // Eğitim modülünün model.js'i bu sayfada yüklü değil — standart tür adları
  // (egitim/model.js EGITIM_TURLERI ile aynı) + firmaya özel türler.
  const turler = {
    temel_isg: 'Temel İSG Eğitimi', is_basi: 'İş Başı Eğitimi', ise_donus: 'İşe Dönüş Eğitimi',
    acil_durum: 'Acil Durum Ekip Eğitimi', yukseklik: 'Yüksekte Çalışma Eğitimi', kapali_alan: 'Kapalı Alanda Çalışma Eğitimi',
    is_izni: 'İş İzni Eğitimi', risk_ekip: 'Risk Değerlendirmesi Ekip Eğitimi', myk: 'MYK Belgesi',
    ilkyardim: 'İlkyardım Sertifikası', forklift: 'Forklift Operatörlük Belgesi', is_makinasi: 'İş Makinası Operatörlük Belgesi'
  };
  const firma = typeof aktifFirmaGetir === 'function' ? aktifFirmaGetir() : null;
  ((firma && firma.ozelEgitimTurleri) || []).forEach(t => { if (t && t.id) turler[t.id] = t.ad; });
  const egitimler = _mvOku('egitim_kayitlari').filter(e => _mvYilMi(e.tarih, y));
  const egitimGruplari = new Map();
  egitimler.forEach(e => { const k = e.egitimTuruId || 'diger'; (egitimGruplari.get(k) || egitimGruplari.set(k, []).get(k)).push(e); });
  Array.from(egitimGruplari.entries()).sort((a, b) => b[1].length - a[1].length).forEach(([turId, liste]) => {
    const ad = turler[turId] || (turId === 'diger' ? 'Diğer Eğitimler' : turId);
    const kisi = new Set(liste.map(e => e.personelId || (e.serbestAd ? 'ad:' + String(e.serbestAd).toLocaleLowerCase('tr') : '')).filter(Boolean)).size || liste.length;
    const saat = liste.reduce((t, e) => t + (Number(e.saat) || 0), 0);
    const belgeMi = /belge|sertifika/i.test(ad);
    ekle('egitim:' + turId, 'Eğitim', {
      work: ad,
      date: _mvAralik(liste.map(e => e.tarih), y),
      person: belgeMi ? 'Yetkili kurum / eğitim kuruluşu' : isgVeHekim,
      repeat: liste.length,
      method: belgeMi ? 'Mesleki yeterlilik / belgelendirme mevzuatı' : 'Çalışanların İş Sağlığı ve Güvenliği Eğitimlerinin Usul ve Esasları Hakkında Yönetmelik',
      result: belgeMi ? `${kisi} çalışanın belgesi kayıt altına alınmıştır.` : `${kisi} çalışana ${ad} verilmiştir${saat ? ` (toplam ${saat} saat)` : ''}.`
    });
  });

  // ---- İSG Kurulu / toplantılar ----
  const toplantilar = _mvOku('kurul_toplantilari').filter(t => _mvYilMi(t.tarih, y) && !['İptal', 'Ertelendi'].includes(t.durum) && (t.durum === 'Tamamlandı' || String(t.tarih) <= bugunIsoMv()));
  if (toplantilar.length) {
    const ids = new Set(toplantilar.map(t => t.id));
    const kararlar = _mvOku('kurul_kararlari').filter(k => ids.has(k.toplantiId) && k.durum !== 'İptal');
    const tamam = _mvSay(kararlar, k => _mvKararKapaliMi(k.durum));
    ekle('kurul', 'Toplantı Yönetimi', {
      work: 'İş Sağlığı ve Güvenliği Kurulu Toplantıları',
      date: _mvTarihListesi(toplantilar.map(t => t.tarih), y),
      person: 'İSG Kurulu' + (uzman ? ` — Sekreter: ${uzman}` : ''),
      repeat: toplantilar.length,
      method: 'İş Sağlığı ve Güvenliği Kurulları Hakkında Yönetmelik',
      result: `${toplantilar.length} kurul toplantısı yapılmıştır.${kararlar.length ? ` Alınan ${kararlar.length} karardan ${tamam} adedi tamamlanmış, ${kararlar.length - tamam} adedinin takibi sürmektedir.` : ''}`
    });
  }

  // ---- ÇSGB denetimi takip toplantıları ve konu toplantıları ----
  // Kullanıcı isteği (2026-12-03): "çsgb toplantısı da var" — Toplantı
  // Yönetimi'ndeki ÇSGB ve konu toplantıları da ayrı satır olarak gelsin.
  _mvTakipToplantiGruplari(y, true).forEach(g => {
    ekle(g.kaynak, 'Toplantı Yönetimi', {
      work: g.baslik,
      date: _mvTarihListesi(g.toplantilar.map(t => t.tarih), y),
      person: g.kisi + (uzman ? ` — ${uzman} (İş Güvenliği Uzmanı)` : ''),
      repeat: g.toplantilar.length,
      method: g.yontem,
      result: `${g.toplantilar.length} takip toplantısı yapılmıştır.${g.maddeler.length ? ` ${g.maddeler.length} maddeden ${g.tamam} adedi tamamlanmış, ${g.maddeler.length - g.tamam} adedinin takibi sürmektedir.` : ''}`
    });
  });

  // ---- Acil durum tatbikatları ----
  const tatbikatlar = _mvOku('acil_durum_tatbikatlari').filter(t => _mvYilMi(t.gerceklesmeTarihi, y) && t.durum !== 'İptal');
  if (tatbikatlar.length) {
    const katilim = tatbikatlar.reduce((t, x) => t + (Number(x.katilimciSayisi) || 0), 0);
    ekle('tatbikat', 'Acil Durum', {
      work: 'Acil Durum Tatbikatları',
      date: _mvTarihListesi(tatbikatlar.map(t => t.gerceklesmeTarihi), y),
      person: 'Acil Durum Ekipleri — ' + isgBirimi,
      repeat: tatbikatlar.length,
      method: 'İşyerlerinde Acil Durumlar Hakkında Yönetmelik (md. 13)',
      result: `${tatbikatlar.length} tatbikat yapılmıştır: ${_mvDagilim(tatbikatlar, t => t.tur)}.${katilim ? ` Toplam ${katilim} katılımcı.` : ''} Tatbikat bulguları değerlendirilerek aksiyonlar belirlenmiştir.`
    });
  }

  // ---- Acil durum ekipman kontrolleri ----
  // Kullanıcı bildirdi: "yıllık özette acil durum ekipman kontrolleri yok".
  const ek = _yoAcilEkipmanKontrolleri(y);
  if (ek.kontroller.length) {
    const kontrolEdenler = Array.from(new Set(ek.kontroller.map(k => (k.kontrolEden || '').trim()).filter(Boolean)));
    ekle('acil-ekipman', 'Acil Durum', {
      work: 'Acil Durum Ekipmanlarının Periyodik Kontrolleri (yangın dolabı, hidrant, göz/boy duşu, kaçış yolu vb.)',
      date: _mvAralik(ek.kontroller.map(k => k.tarih), y),
      person: kontrolEdenler.length ? kontrolEdenler.slice(0, 3).join(', ') + (kontrolEdenler.length > 3 ? ' vd.' : '') : isgBirimi,
      repeat: ek.kontroller.length,
      method: 'Ekipman türüne özgü kontrol listeleri — İşyerlerinde Acil Durumlar Hakkında Yönetmelik; Binaların Yangından Korunması Hakkında Yönetmelik',
      result: `${ek.kontrolEdilen.length} acil durum ekipmanının (${_mvDagilim(ek.kontrolEdilen, e => e.tur)}) ${ek.kontroller.length} kontrolü kayıt altına alınmıştır. ${ek.uygunDegil.length ? `Son kontrolde ${ek.uygunDegil.length} ekipmanda uygunsuzluk tespit edilmiş, giderilmesi için takip edilmektedir.` : 'Son kontrollerde uygunsuzluk bulunmamaktadır.'}${ek.suresiGecmis.length ? ` ${ek.suresiGecmis.length} ekipmanın kontrol süresi geçmiştir.` : ''}`
    });
  }
  if (ek.tupZiyaretleri.length) {
    const firmalar = Array.from(new Set(ek.tupZiyaretleri.map(z => (z.yapanFirma || '').trim()).filter(Boolean)));
    const tupSayisi = ek.tupZiyaretleri.reduce((t, z) => t + (Number(z.alinanTupSayisi) || 0), 0);
    ekle('yangin-tupu', 'Acil Durum', {
      work: 'Yangın Söndürme Tüplerinin Periyodik Bakım ve Dolumu',
      date: _mvTarihListesi(ek.tupZiyaretleri.map(z => z.tarih), y),
      person: firmalar.length ? firmalar.join(', ') + ' (yetkili firma)' : 'Yetkili firma',
      repeat: ek.tupZiyaretleri.length,
      method: 'TS ISO 11602-2 / TS 862-7 EN 3-7 — Binaların Yangından Korunması Hakkında Yönetmelik',
      result: `${ek.tupler.length} yangın tüpü envanterde kayıtlıdır; yıl içinde ${ek.tupZiyaretleri.length} bakım/dolum ziyaretinde ${tupSayisi ? tupSayisi + ' tüp ' : 'tüpler '}bakım ve dolum için teslim edilmiştir.`
    });
  }

  // ---- Periyodik kontroller ----
  const kontroller = _mvOku('periyodik_kontroller').filter(k => _mvYilMi(k.kontrolTarihi, y));
  if (kontroller.length) {
    const ekipmanlar = _mvOku('periyodik_ekipmanlar').reduce((m, e) => (m[e.id] = e, m), {});
    const ekipmanSayisi = new Set(kontroller.map(k => k.ekipmanId)).size;
    const uygunDegil = _mvSay(kontroller, k => k.sonuc === 'Uygun Değil');
    const sartli = _mvSay(kontroller, k => k.sonuc === 'Şartlı Uygun');
    const firmalar = Array.from(new Set(kontroller.map(k => (k.firma || '').trim()).filter(Boolean)));
    ekle('periyodik', 'Periyodik Kontrol', {
      work: 'İş Ekipmanlarının Periyodik Kontrolleri',
      date: _mvAralik(kontroller.map(k => k.kontrolTarihi), y),
      person: firmalar.length ? firmalar.slice(0, 3).join(', ') + (firmalar.length > 3 ? ' vd.' : '') + ' (yetkili kontrol firması)' : 'Yetkili kişi / kuruluş',
      repeat: kontroller.length,
      method: 'İş Ekipmanlarının Kullanımında Sağlık ve Güvenlik Şartları Yönetmeliği (Ek-III)',
      result: `${ekipmanSayisi} ekipmanın ${kontroller.length} periyodik kontrolü yapılmıştır (${_mvDagilim(kontroller, k => (ekipmanlar[k.ekipmanId] || {}).kategori) || 'çeşitli ekipmanlar'}). ${uygunDegil ? `${uygunDegil} kontrolde uygunsuzluk tespit edilmiş, giderilmesi için takip edilmektedir.` : 'Uygun değil sonucu çıkan ekipman bulunmamaktadır.'}${sartli ? ` ${sartli} kontrol şartlı uygundur.` : ''}`
    });
  }

  // ---- İş hijyeni ölçümleri (Periyodik Kontrol > İş Hijyeni) ----
  const hj = _yoHijyen(y);
  if (hj.olcumler.length) {
    const ud = _mvSay(hj.olcumler, o => o.uygunluk === 'Uygun Değil');
    const eylem = _mvSay(hj.olcumler, o => o.uygunluk === 'Eylem Değeri Aşıldı');
    ekle('hijyen', 'Periyodik Kontrol', {
      work: 'Çalışma Ortamı Gözetimi — İş Hijyeni Ölçümleri',
      date: _mvAralik(hj.olcumler.map(o => o.tarih), y),
      person: hj.laboratuvarlar.length ? hj.laboratuvarlar.join(', ') + ' (yetkili laboratuvar)' : 'Yetkili laboratuvar',
      repeat: hj.raporlar.length || 1,
      method: 'İş Hijyeni Ölçüm, Test ve Analizi Yapan Laboratuvarlar Hakkında Yönetmelik; Gürültü, Titreşim ve Tozla Mücadele yönetmelikleri',
      result: `${hj.olcumler.length} ölçüm yapılmıştır (${_mvDagilim(hj.olcumler, o => hj.parametreAd(o.parametre))}). ${ud ? `${ud} ölçüm sınır değeri aşmış` : 'Sınır değeri aşan ölçüm bulunmamış'}${eylem ? `, ${eylem} ölçüm eylem değerini aşmıştır` : ''}${ud || eylem ? '; iyileştirme önlemleri belirlenerek takip edilmektedir.' : '.'}`
    });
  }

  // ---- Patlamadan Korunma Dokümanı ----
  const pkdRevler = [], pkdTamam = [];
  let pkdAcik = 0;
  _mvOku('pkd_dokumanlari').forEach(d => (d.revizyonlar || []).forEach(r => {
    if (_mvYilMi(r.tarih, y)) pkdRevler.push({ d, r });
    (r.kontroller || []).forEach(k => { if (_mvYilMi(k.tamamlanma, y)) pkdTamam.push(k); });
    if (r.durum === 'Yürürlükte') pkdAcik += _mvSay(r.kontroller || [], k => k.durum !== 'Evet' && !k.tamamlanma);
  }));
  if (pkdRevler.length || pkdTamam.length) {
    const hazirlayan = Array.from(new Set(pkdRevler.map(x => (x.r.hazirlayanlar || x.d.hazirlayanKurum || '').trim()).filter(Boolean)));
    ekle('pkd', 'Patlamadan Korunma Dokümanı', {
      work: pkdRevler.length ? 'Patlamadan Korunma Dokümanının Hazırlanması / Revizyonu' : 'Patlamadan Korunma Dokümanı Aksiyonlarının Takibi',
      date: pkdRevler.length ? _mvTarihListesi(pkdRevler.map(x => x.r.tarih), y) : `01.01.${y} - 31.12.${y}`,
      person: hazirlayan.length ? hazirlayan.join(', ') : isgBirimi,
      repeat: pkdRevler.length || pkdTamam.length,
      method: 'Çalışanların Patlayıcı Ortamların Tehlikelerinden Korunması Hakkında Yönetmelik (md. 10)',
      result: `${pkdRevler.length ? pkdRevler.map(x => `${x.d.ad || 'PKD'} Rev.${x.r.revNo}`).join(', ') + ' hazırlanmıştır. ' : ''}${pkdTamam.length ? `Dokümandaki ${pkdTamam.length} aksiyon tamamlanmıştır. ` : ''}${pkdAcik ? `${pkdAcik} aksiyonun takibi sürmektedir.` : 'Açık aksiyon bulunmamaktadır.'}`.trim()
    });
  }

  // ---- SEVESO / BEKRA ----
  const bk = _yoBekra(y);
  if (bk.ayar.seviye || bk.dokumanlar.length) {
    ekle('bekra', 'SEVESO / BEKRA', {
      work: 'Büyük Endüstriyel Kazaların Önlenmesi (SEVESO / BEKRA) Çalışmaları',
      date: bk.yilDok.length ? _mvTarihListesi(bk.yilDok.map(d => d.tarih), y) : `31.12.${y} itibarıyla`,
      person: isgBirimi,
      repeat: bk.yilDok.length || 1,
      method: 'Büyük Endüstriyel Kazaların Önlenmesi ve Etkilerinin Azaltılması Hakkında Yönetmelik (BEKRA)',
      result: `${bk.ayar.seviye ? `Kuruluş ${bk.ayar.seviye.toLocaleLowerCase('tr')} kuruluştur${bk.ayar.bildirimTarihi ? ` (son bildirim ${_mvTarih(bk.ayar.bildirimTarihi)})` : ''}. ` : ''}${bk.yilDok.length ? `Yıl içinde ${bk.yilDok.length} doküman hazırlanmış / revize edilmiştir (${_mvDagilim(bk.yilDok, d => d.tur)}). ` : ''}${bk.uygulanir.length ? `Denetim listesindeki ${bk.uygulanir.length} belgeden ${bk.hazir} adedi hazırdır.` : ''}${bk.gecmis ? ` Gözden geçirme tarihi geçmiş ${bk.gecmis} doküman bulunmaktadır.` : ''}`.trim()
    });
  }

  // ---- İSG dokümantasyonu ----
  const dkmYil = _mvOku('dokumantasyon_dokumanlari').filter(d => _mvYilMi(d.surumTarihi, y) && ['Yürürlükte', 'Arşiv (Eski Sürüm)', 'Yürürlükten Kaldırıldı'].includes(d.durum));
  if (dkmYil.length) {
    const turAd = { yonetmelik: 'yönetmelik', surec: 'süreç', prosedur: 'prosedür', talimat: 'talimat', form: 'form', liste: 'liste', plan: 'plan', defter: 'değer kayıt defteri', sema: 'şema', 'acil-durum-plani': 'acil durum planı' };
    const yeni = _mvSay(dkmYil, d => !d.oncekiSurumId);
    ekle('dokumantasyon', 'Dokümantasyon', {
      work: 'İSG Dokümanlarının (Prosedür, Talimat, Form vb.) Hazırlanması ve Revizyonu',
      date: _mvAralik(dkmYil.map(d => d.surumTarihi), y),
      person: isgBirimi,
      repeat: dkmYil.length,
      method: 'Doküman kontrol ve onay süreci (hazırlayan / kontrol eden / onaylayan) — 6331 sayılı Kanun md. 4, 16',
      result: `${dkmYil.length} doküman onaylanarak yürürlüğe alınmıştır (${_mvDagilim(dkmYil, d => turAd[d.tur] || d.tur)}); ${yeni} adedi yeni, ${dkmYil.length - yeni} adedi revizyondur.`
    });
  }

  // ---- İş kazaları ve ramak kala ----
  const KAZA =['Kayıp Gün (LTI)', 'Kısıtlı İş / Transfer (DART)', 'Tıbbi Tedavi', 'Ölüm'];
  const olaylar = _mvOku('olay_kaza_kayitlari').filter(k => _mvYilMi(k.kazaTarihi, y));
  const kazalar = olaylar.filter(k => KAZA.includes(k.olayTipi));
  const ramakKala = _mvSay(olaylar, k => k.olayTipi === 'Ramak Kala');
  if (kazalar.length || ramakKala) {
    const kayipGunlu = _mvSay(kazalar, k => k.olayTipi !== 'Ölüm' && (k.olayTipi === 'Kayıp Gün (LTI)' || Number(k.kayipGun) > 0));
    const gun = kazalar.reduce((t, k) => t + (Number(k.kayipGun) || 0), 0);
    ekle('kaza', 'Olay / Kaza', {
      work: 'İş Kazası ve Ramak Kala Olaylarının Araştırılması',
      date: `01.01.${y} - 31.12.${y}`,
      person: isgVeHekim,
      repeat: kazalar.length + ramakKala,
      method: 'Olay yeri incelemesi ve kök neden analizi — 6331 sayılı Kanun md. 14',
      result: `${kazalar.length} iş kazası (${kayipGunlu} kayıp günlü, toplam ${gun} iş günü kaybı) ve ${ramakKala} ramak kala olayı kayıt altına alınmış, araştırılmış ve düzeltici faaliyetler belirlenmiştir.`
    });
  }

  // ---- Uygunsuzluk / DÖF ----
  const uygunsuzluklar = _mvOku('uygunsuzluk_kayitlari').filter(k => _mvYilMi(k.bildirimTarihi || k.olusturmaTarihi, y) && k.durum !== 'İptal');
  if (uygunsuzluklar.length) {
    const kapali = _mvSay(uygunsuzluklar, k => k.durum === 'Kapalı');
    ekle('uygunsuzluk', 'Uygunsuzluk', {
      work: 'Saha Gözetimi — Uygunsuzlukların Tespiti ve Düzeltici / Önleyici Faaliyetler',
      date: `01.01.${y} - 31.12.${y}`,
      person: isgBirimi,
      repeat: uygunsuzluklar.length,
      method: 'Saha gözetimi, uygunsuzluk bildirimi ve DÖF takibi — 6331 sayılı Kanun md. 8',
      result: `${uygunsuzluklar.length} uygunsuzluk tespit edilerek ilgili birimlere bildirilmiştir; ${kapali} adedi kapatılmış, ${uygunsuzluklar.length - kapali} adedinin takibi sürmektedir.`
    });
  }

  // ---- Saha denetimleri ----
  const sahaDenetim = _mvOku('saha_denetimleri').filter(d => _mvYilMi(d.tarih, y));
  const lokasyonDenetim = _mvOku('saha_lokasyon_denetimleri').filter(d => _mvYilMi(d.tarih, y));
  if (sahaDenetim.length || lokasyonDenetim.length) {
    const lokSayisi = lokasyonDenetim.reduce((t, d) => t + ((d.ziyaretler || []).length), 0);
    ekle('saha', 'Saha Denetim', {
      work: 'Saha Kontrolleri (İSG Denetimleri)',
      date: _mvAralik(sahaDenetim.map(d => d.tarih).concat(lokasyonDenetim.map(d => d.tarih)), y),
      person: isgBirimi,
      repeat: sahaDenetim.length + lokasyonDenetim.length,
      method: 'Kontrol listeleri ile saha kontrolü',
      result: `${sahaDenetim.length + lokasyonDenetim.length} saha kontrolü yapılmıştır${lokSayisi ? ` (lokasyon bazlı kontrollerde ${lokSayisi} lokasyon)` : ''}; tespit edilen uygunsuzluklar DÖF sürecine aktarılmıştır.`
    });
  }

  // ---- Tespit ve öneri defteri ----
  const tespitler = _mvOku('tespit_oneri_kayitlari').filter(k => _mvYilMi(k.tespitTarihi, y));
  if (tespitler.length) {
    const kapanan = _mvSay(tespitler, k => !!k.kapanisTarihi);
    ekle('tespit', 'Tespit ve Öneri Defteri', {
      work: 'Tespit ve Öneri Defterine Yazılan Hususlar',
      date: `01.01.${y} - 31.12.${y}`,
      person: isgVeHekim,
      repeat: tespitler.length,
      method: 'İş Güvenliği Uzmanlarının / İşyeri Hekimlerinin Görev, Yetki ve Sorumlulukları Hakkında Yönetmelik',
      result: `${tespitler.length} tespit ve öneri deftere yazılarak işverene bildirilmiştir; ${kapanan} adedi kapatılmıştır.`
    });
  }

  // ---- KKD ----
  const zimmetler = _mvOku('kkd_zimmetler').filter(z => _mvYilMi(z.degisimTarihi || z.olusturmaTarihi, y));
  const ihlaller = _mvOku('kkd_ihlaller').filter(i => _mvYilMi(i.tarih, y));
  if (zimmetler.length || ihlaller.length) {
    const kisi = new Set(zimmetler.map(z => z.personelId || z.personelAdi).filter(Boolean)).size;
    ekle('kkd', 'KKD Takibi', {
      work: 'Kişisel Koruyucu Donanım Temini ve Kullanım Kontrolü',
      date: `01.01.${y} - 31.12.${y}`,
      person: isgBirimi,
      repeat: zimmetler.length + ihlaller.length,
      method: 'Kişisel Koruyucu Donanımların İşyerlerinde Kullanılması Hakkında Yönetmelik',
      result: `${zimmetler.length ? `${kisi} çalışana ${zimmetler.length} KKD zimmetlenmiştir.` : ''}${ihlaller.length ? ` ${ihlaller.length} KKD kullanım ihlali tespit edilerek gerekli işlem yapılmıştır.` : ''}`.trim()
    });
  }

  // ---- İş izinleri ----
  const izinler = _mvOku('is_izinleri').filter(i => _mvYilMi(i.baslangic || i.olusturmaTarihi, y) && !['Taslak', 'İptal', 'Reddedildi'].includes(i.durum));
  if (izinler.length) {
    ekle('isizni', 'İş İzinleri', {
      work: 'Tehlikeli İşler için Çalışma İzinleri',
      date: `01.01.${y} - 31.12.${y}`,
      person: isgBirimi + ' ve ilgili birim sorumluları',
      repeat: izinler.length,
      method: 'İş izni sistemi (sıcak çalışma, yüksekte çalışma, kapalı alan vb.)',
      result: `${izinler.length} iş izni düzenlenmiştir: ${_mvDagilim(izinler, i => i.izinTuru)}.`
    });
  }

  // ---- Kimyasal envanteri ----
  const kimyasallar = _mvOku('kimyasal_envanteri').filter(k => !['İptal', 'Kullanım Dışı'].includes(k.durum));
  if (kimyasallar.length) {
    const proses = _mvSay(kimyasallar, k => /Proseste/.test(k.kaynakTuru || ''));
    const depo = kimyasallar.length - proses;
    const sdsli = _mvSay(kimyasallar, k => !/Proseste/.test(k.kaynakTuru || '') && k.sdsRevizyonTarihi);
    ekle('kimyasal', 'Kimyasal', {
      work: 'Kimyasal Envanterinin ve Güvenlik Bilgi Formlarının Takibi',
      date: `31.12.${y} itibarıyla`,
      person: isgBirimi,
      repeat: 1,
      method: 'Kimyasal Maddelerle Çalışmalarda Sağlık ve Güvenlik Önlemleri Hakkında Yönetmelik; GBF Yönetmeliği',
      result: `Envanterde ${depo} kimyasal${proses ? ` ve proseste oluşan ${proses} ara ürün/emisyon` : ''} kayıtlıdır; ${depo ? `${sdsli} kimyasalın GBF/SDS'i mevcuttur.` : ''}`
    });
  }

  // ---- Yükleniciler ----
  const ykFirmalar = _mvOku('yuklenici_firmalari').filter(f => !f.pasif);
  const ykKisiler = _mvOku('yuklenici_kisileri').filter(k => !k.pasif);
  if (ykFirmalar.length || ykKisiler.length) {
    ekle('yuklenici', 'Yüklenici', {
      work: 'Yüklenici (Alt İşveren) Firmaların İSG Evrak ve Uygunluk Kontrolleri',
      date: `01.01.${y} - 31.12.${y}`,
      person: isgBirimi,
      repeat: ykKisiler.length || ykFirmalar.length,
      method: '6331 sayılı Kanun md. 23 — işverenler arası iş birliği ve koordinasyon',
      result: `${ykFirmalar.length} yüklenici firma ve ${ykKisiler.length} yüklenici personelinin İSG evrakları (sağlık raporu, İSG eğitimi, SGK vb.) kontrol edilerek işyerine giriş uygunlukları takip edilmiştir.`
    });
  }

  return { oneriler, hizmetPersoneli: hp };
}

function bugunIsoMv() { return new Date().toISOString().slice(0, 10); }

// Seçilen önerileri rapora işler: aynı kaynaktaki satır varsa güncellenir, yoksa eklenir.
// metaDoldur: rapordaki İG uzmanı / hekim alanı boşsa Hizmet Sözleşmeleri'nden doldurulur.
// Modül sayfalarında (Yıllık Özet penceresi) yillik-plan dosyaları yüklü değil:
// rapor doğrudan tenantAnahtar('yillik_degerlendirme_raporu') belgesine
// (yillik-plan/repository.js ile aynı şekil: { "<yıl>": { meta, rows } }) yazılır.
function _yoRaporGetir(yil) {
  if (typeof raporYilGetir === 'function') return raporYilGetir(yil);
  return (oku(tenantAnahtar('yillik_degerlendirme_raporu'), {}) || {})[yil] || null;
}
function _yoRaporKaydet(yil, rapor) {
  if (typeof raporYilKaydet === 'function') return raporYilKaydet(yil, rapor);
  const tumu = oku(tenantAnahtar('yillik_degerlendirme_raporu'), {}) || {};
  tumu[yil] = rapor;
  yaz(tenantAnahtar('yillik_degerlendirme_raporu'), tumu);
}
function _yoBosMeta() {
  if (typeof bosRaporMeta === 'function') return bosRaporMeta();
  const firma = typeof aktifFirmaGetir === 'function' ? aktifFirmaGetir() : null;
  return { company: (firma && firma.ad) || '', sgk: '', sector: '', address: '', phone: '', email: '', male: 0, female: 0, young: 0, child: 0, expert: '', doctor: '', employer: '' };
}

function yillikRaporModulVerisiniUygula(yil, secilenler, hizmetPersoneli, metaDoldur) {
  yil = String(yil);
  const rapor = _yoRaporGetir(yil) || { meta: _yoBosMeta(), rows: [] };
  rapor.rows = Array.isArray(rapor.rows) ? rapor.rows : [];
  rapor.meta = rapor.meta || _yoBosMeta();
  let eklenen = 0, guncellenen = 0;
  secilenler.forEach(o => {
    const alanlar = { work: o.work, date: o.date, person: o.person, repeat: o.repeat, method: o.method, result: o.result, kaynak: o.kaynak };
    const mevcut = rapor.rows.find(r => r.kaynak && r.kaynak === o.kaynak);
    if (mevcut) { Object.assign(mevcut, alanlar); guncellenen++; }
    else { rapor.rows.push(Object.assign({ id: rastgeleId() }, alanlar)); eklenen++; }
  });
  const metaDolan = [];
  if (metaDoldur && hizmetPersoneli) {
    if (!rapor.meta.expert && hizmetPersoneli.uzman.length) { rapor.meta.expert = hizmetPersoneli.uzman.join(', '); metaDolan.push('İG Uzmanı'); }
    if (!rapor.meta.doctor && hizmetPersoneli.hekim.length) { rapor.meta.doctor = hizmetPersoneli.hekim.join(', '); metaDolan.push('İşyeri Hekimi'); }
  }
  _yoRaporKaydet(yil, rapor);
  return { eklenen, guncellenen, metaDolan };
}


// ==================== MODÜL "📊 YILLIK ÖZET" PENCERESİ ====================
// Kullanıcı isteği (2026-12-02): "her modülün yıllık özet bilgilerinin raporu
// olmalı, modülün üstünde bir butonla açılmalı (Dokümanlar butonunun yanında),
// oradan alıp yıllık değerlendirmeye yazacağım şekilde" + "grafikler vs olmalı".

const _YO_AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
function _yoAylik(liste, tarihFn, yil) {
  const s = new Array(12).fill(0);
  liste.forEach(x => { const t = String(tarihFn(x) || ''); if (t.slice(0, 4) === String(yil)) { const a = Number(t.slice(5, 7)); if (a >= 1 && a <= 12) s[a - 1]++; } });
  return s;
}
function _yoDag(liste, fn, n) {
  const m = new Map();
  liste.forEach(x => { const a = String(fn(x) || '').trim(); if (a) m.set(a, (m.get(a) || 0) + 1); });
  return Array.from(m.entries()).sort((a, b) => b[1] - a[1]).slice(0, n || 10).map(([etiket, sayi]) => ({ etiket, sayi }));
}

// Modül klasörü → özet. veri(yil) = { kpi: [{etiket, deger}], aylik: {baslik, sayilar}, dagilimlar: [{baslik, liste}] }
const _YO_MODULLER = {
  'risk': { ad: 'Risk Değerlendirmesi', kaynak: k => k === 'risk', veri: y => {
    const riskYili = r => { const n = Number(r.yil); return Number.isFinite(n) && n > 2000 ? Math.floor(n) : Number(String(r.olusturmaTarihi || '').slice(0, 4)); };
    const l = _mvOku('risk_kayitlari').filter(r => r.durum !== 'İptal' && String(riskYili(r)) === String(y));
    return { kpi: [['Değerlendirilen risk', l.length], ['Kapalı', _mvSay(l, r => r.durum === 'Kapalı')], ['Operasyonel', _mvSay(l, r => r.durum === 'Operasyonel')], ['Açık / devam eden', _mvSay(l, r => !['Kapalı', 'Operasyonel'].includes(r.durum))]],
      dagilimlar: [{ baslik: 'Durumlara göre riskler', liste: _yoDag(l, r => r.durum) }, { baslik: 'Tesis / konuya göre riskler', liste: _yoDag(l, r => r.bolum, 12) }] };
  } },
  'egitim': { ad: 'Eğitim', kaynak: k => k.startsWith('egitim:'), veri: y => {
    const l = _mvOku('egitim_kayitlari').filter(e => _mvYilMi(e.tarih, y));
    const turAd = {}; (yillikRaporModulOnerileri(y, {}).oneriler || []).filter(o => o.kaynak.startsWith('egitim:')).forEach(o => { turAd[o.kaynak.slice(7)] = o.work; });
    const kisi = new Set(l.map(e => e.personelId || (e.serbestAd ? 'ad:' + e.serbestAd : '')).filter(Boolean)).size;
    return { kpi: [['Eğitim kaydı', l.length], ['Eğitim alan kişi', kisi], ['Toplam saat', l.reduce((t, e) => t + (Number(e.saat) || 0), 0)], ['Eğitim türü', new Set(l.map(e => e.egitimTuruId)).size]],
      aylik: { baslik: 'Aylara göre eğitim kaydı', sayilar: _yoAylik(l, e => e.tarih, y) },
      dagilimlar: [{ baslik: 'Eğitim türlerine göre', liste: _yoDag(l, e => turAd[e.egitimTuruId] || e.egitimTuruId, 12) }] };
  } },
  'kurul': { ad: 'Toplantı Yönetimi', kaynak: k => k === 'kurul' || k === 'csgb-toplanti' || k.startsWith('konu-toplanti:'), veri: y => {
    const t = _mvOku('kurul_toplantilari').filter(x => _mvYilMi(x.tarih, y) && !['İptal', 'Ertelendi'].includes(x.durum));
    const ids = new Set(t.map(x => x.id));
    const k = _mvOku('kurul_kararlari').filter(x => ids.has(x.toplantiId) && x.durum !== 'İptal');
    const tamam = _mvSay(k, x => _mvKararKapaliMi(x.durum));
    const gruplar = _mvTakipToplantiGruplari(y, false);
    const csgb = gruplar.filter(g => g.kaynak === 'csgb-toplanti');
    const konu = gruplar.filter(g => g.kaynak !== 'csgb-toplanti');
    const say = l => l.reduce((n, g) => n + g.toplantilar.length, 0);
    const digerT = gruplar.flatMap(g => g.toplantilar);
    const kpi = [['İSG Kurulu toplantısı', t.length], ['Kurul kararı', k.length], ['Tamamlanan karar', tamam], ['Açık karar', k.length - tamam]];
    if (csgb.length) kpi.push(['ÇSGB takip toplantısı', say(csgb)], ['ÇSGB maddesi (tamamlanan)', `${csgb[0].maddeler.length} (${csgb[0].tamam})`]);
    if (konu.length) kpi.push(['Konu toplantısı', say(konu)]);
    const dagilimlar = [{ baslik: 'Kurul kararlarının durumu', liste: _yoDag(k, x => (typeof kararDurumGoster === 'function' ? kararDurumGoster(x.durum) : (x.durum === 'Kapalı' ? 'Tamamlandı' : x.durum))) }];
    if (gruplar.length) dagilimlar.push({ baslik: 'Toplantı türleri', liste: [['İSG Kurulu', t.length], ...gruplar.map(g => [g.tur, g.toplantilar.length])].filter(x => x[1] > 0).map(([etiket, sayi]) => ({ etiket, sayi })) });
    return { kpi,
      aylik: { baslik: 'Aylara göre toplantı (tüm türler)', sayilar: _yoAylik(t.concat(digerT), x => x.tarih, y) },
      dagilimlar };
  } },
  'acil-durum': { ad: 'Acil Durum', kaynak: k => k === 'tatbikat' || k === 'acil-ekipman' || k === 'yangin-tupu', veri: y => {
    const l = _mvOku('acil_durum_tatbikatlari').filter(t => _mvYilMi(t.gerceklesmeTarihi, y) && t.durum !== 'İptal');
    const ek = _yoAcilEkipmanKontrolleri(y);
    return { kpi: [['Tatbikat', l.length], ['Toplam katılımcı', l.reduce((t, x) => t + (Number(x.katilimciSayisi) || 0), 0)], ['Acil durum ekipmanı', ek.ekipmanlar.length], ['Yıl içinde kontrol edilen ekipman', ek.kontrolEdilen.length], ['Ekipman kontrolü (kayıtlı)', ek.kontroller.length], ['Son kontrolde uygun değil', ek.uygunDegil.length], ['Kontrol süresi geçmiş', ek.suresiGecmis.length], ['Yangın tüpü', ek.tupler.length]],
      aylik: { baslik: 'Aylara göre ekipman kontrolü', sayilar: _yoAylik(ek.kontroller, x => x.tarih, y) },
      dagilimlar: [{ baslik: 'Kontrol edilen ekipman türleri', liste: _yoDag(ek.kontrolEdilen, x => x.tur, 12) }, { baslik: 'Son kontrol sonucu', liste: _yoDag(ek.kontrolEdilen, x => ek.sonuc(x)) }, { baslik: 'Tatbikat türleri', liste: _yoDag(l, x => x.tur) }] };
  } },
  'periyodik-kontrol': { ad: 'Periyodik Kontrol', kaynak: k => k === 'periyodik' || k === 'hijyen', veri: y => {
    const l = _mvOku('periyodik_kontroller').filter(k => _mvYilMi(k.kontrolTarihi, y));
    const ek = _mvOku('periyodik_ekipmanlar').reduce((m, e) => (m[e.id] = e, m), {});
    const hj = _yoHijyen(y);
    const kpi = [['Kontrol', l.length], ['Ekipman', new Set(l.map(k => k.ekipmanId)).size], ['Uygun', _mvSay(l, k => k.sonuc === 'Uygun')], ['Uygun değil', _mvSay(l, k => k.sonuc === 'Uygun Değil')]];
    const dagilimlar = [{ baslik: 'Kontrol sonuçları', liste: _yoDag(l, k => k.sonuc) }, { baslik: 'Ekipman kategorileri', liste: _yoDag(l, k => (ek[k.ekipmanId] || {}).kategori, 12) }];
    if (hj.olcumler.length) {
      kpi.push(['İş hijyeni ölçümü', hj.olcumler.length], ['Hijyen: sınırı aşan', _mvSay(hj.olcumler, o => o.uygunluk === 'Uygun Değil')], ['Hijyen: eylem değeri aşan', _mvSay(hj.olcumler, o => o.uygunluk === 'Eylem Değeri Aşıldı')]);
      dagilimlar.push({ baslik: 'İş hijyeni ölçümleri (parametre)', liste: _yoDag(hj.olcumler, o => hj.parametreAd(o.parametre), 12) }, { baslik: 'İş hijyeni sonuçları', liste: _yoDag(hj.olcumler, o => o.uygunluk) });
    }
    return { kpi, aylik: { baslik: 'Aylara göre periyodik kontrol', sayilar: _yoAylik(l, k => k.kontrolTarihi, y) }, dagilimlar };
  } },
  'pkd': { ad: 'Patlamadan Korunma Dokümanı', kaynak: k => k === 'pkd', veri: y => {
    const dok = _mvOku('pkd_dokumanlari');
    const rev = dok.flatMap(d => (d.revizyonlar || []).map(r => Object.assign({ dokAd: d.ad }, r)));
    const yur = rev.filter(r => r.durum === 'Yürürlükte');
    const aks = yur.flatMap(r => r.kontroller || []);
    const acik = aks.filter(k => k.durum !== 'Evet' && !k.tamamlanma);
    const bugun = bugunIsoMv();
    return { kpi: [['PKD', dok.length], ['Yıl içindeki revizyon', _mvSay(rev, r => _mvYilMi(r.tarih, y))], ['Yürürlükteki yanıcı madde', yur.reduce((t, r) => t + (r.maddeler || []).length, 0)], ['Boşalma kaynağı', yur.reduce((t, r) => t + (r.kaynaklar || []).length, 0)],
      ['Yıl içinde tamamlanan aksiyon', _mvSay(aks, k => _mvYilMi(k.tamamlanma, y))], ['Açık aksiyon', acik.length], ['Termini geçmiş aksiyon', _mvSay(acik, k => k.termin && k.termin < bugun)]],
      aylik: { baslik: 'Aylara göre tamamlanan PKD aksiyonu', sayilar: _yoAylik(aks, k => k.tamamlanma, y) },
      dagilimlar: [{ baslik: 'Aksiyon durumu (yürürlükteki revizyon)', liste: _yoDag(aks, k => k.durum === 'Evet' ? 'Uygun (Evet)' : k.tamamlanma ? 'Tamamlandı' : 'Açık') }, { baslik: 'Açık aksiyonların sorumlusu', liste: _yoDag(acik, k => k.sorumlu || 'Belirtilmemiş', 12) }] };
  } },
  'bekra': { ad: 'SEVESO / BEKRA', kaynak: k => k === 'bekra', veri: y => {
    const bk = _yoBekra(y);
    let maddeler = 0; try { maddeler = _mvOku('bekra_maddeler').length; } catch (e) { maddeler = 0; }
    return { kpi: [['Bildirilen seviye', bk.ayar.seviye || '-'], ['Son bildirim', _mvTarih(bk.ayar.bildirimTarihi) || '-'], ['Tehlikeli madde', maddeler], ['Doküman', bk.dokumanlar.length], ['Yıl içinde hazırlanan / revize', bk.yilDok.length],
      ['Gözden geçirmesi geçmiş', bk.gecmis], ['Denetim belgesi hazır', `${bk.hazir} / ${bk.uygulanir.length}`]],
      dagilimlar: [{ baslik: 'Denetim listesi durumu', liste: _yoDag(bk.denetim, d => d.durum) }, { baslik: 'Doküman türleri', liste: _yoDag(bk.dokumanlar, d => d.tur, 12) }] };
  } },
  'dokumantasyon': { ad: 'Dokümantasyon', kaynak: k => k === 'dokumantasyon', veri: y => {
    const turAd = { yonetmelik: 'Yönetmelik', surec: 'Süreç', prosedur: 'Prosedür', talimat: 'Talimat', form: 'Form', liste: 'Liste', plan: 'Plan', defter: 'Değer Kayıt Defteri', sema: 'Şema', 'acil-durum-plani': 'Acil Durum Planı' };
    const tum = _mvOku('dokumantasyon_dokumanlari');
    const yur = tum.filter(d => d.durum === 'Yürürlükte');
    const yil = tum.filter(d => _mvYilMi(d.surumTarihi, y) && ['Yürürlükte', 'Arşiv (Eski Sürüm)', 'Yürürlükten Kaldırıldı'].includes(d.durum));
    const bugun = bugunIsoMv();
    return { kpi: [['Yürürlükteki doküman', yur.length], ['Yıl içinde yürürlüğe giren', yil.length], ['Bunların revizyonu', _mvSay(yil, d => !!d.oncekiSurumId)], ['Onay sürecinde', _mvSay(tum, d => ['Taslak', 'İade Edildi', 'Kontrolde', 'Onay Bekliyor'].includes(d.durum))], ['Gözden geçirmesi geçmiş', _mvSay(yur, d => d.gozdenGecirmeTarihi && d.gozdenGecirmeTarihi < bugun)]],
      aylik: { baslik: 'Aylara göre yürürlüğe giren doküman', sayilar: _yoAylik(yil, d => d.surumTarihi, y) },
      dagilimlar: [{ baslik: 'Yürürlükteki dokümanlar (tür)', liste: _yoDag(yur, d => turAd[d.tur] || d.tur, 12) }, { baslik: 'Doküman durumları', liste: _yoDag(tum, d => d.durum) }] };
  } },
  'olay-kaza': { ad: 'Olay / Kaza', kaynak: k => k === 'kaza', veri: y => {
    const KAZA = ['Kayıp Gün (LTI)', 'Kısıtlı İş / Transfer (DART)', 'Tıbbi Tedavi', 'Ölüm'];
    const o = _mvOku('olay_kaza_kayitlari').filter(k => _mvYilMi(k.kazaTarihi, y));
    const kz = o.filter(k => KAZA.includes(k.olayTipi));
    const tipAd = t => ({ 'Kayıp Gün (LTI)': 'Kayıp günlü kaza', 'Kısıtlı İş / Transfer (DART)': 'Kısıtlı iş / görev değişikliği', 'Ölüm': 'İş kazası' }[t] || t);
    return { kpi: [['İş kazası', kz.length], ['Kayıp günlü kaza', _mvSay(kz, k => k.olayTipi !== 'Ölüm' && (k.olayTipi === 'Kayıp Gün (LTI)' || Number(k.kayipGun) > 0))], ['İş günü kaybı', kz.reduce((t, k) => t + (Number(k.kayipGun) || 0), 0)], ['Ramak kala', _mvSay(o, k => k.olayTipi === 'Ramak Kala')]],
      aylik: { baslik: 'Aylara göre iş kazası', sayilar: _yoAylik(kz, k => k.kazaTarihi, y) },
      dagilimlar: [{ baslik: 'Olay türleri', liste: _yoDag(o, k => tipAd(k.olayTipi)) }, { baslik: 'Kazaların bölümü', liste: _yoDag(kz, k => k.kazaBolumu || k.bolum, 12) }] };
  } },
  'uygunsuzluk': { ad: 'Uygunsuzluk', kaynak: k => k === 'uygunsuzluk', veri: y => {
    const l = _mvOku('uygunsuzluk_kayitlari').filter(k => _mvYilMi(k.bildirimTarihi || k.olusturmaTarihi, y) && k.durum !== 'İptal');
    return { kpi: [['Uygunsuzluk', l.length], ['Kapalı', _mvSay(l, k => k.durum === 'Kapalı')], ['Açık / devam eden', _mvSay(l, k => k.durum !== 'Kapalı')]],
      aylik: { baslik: 'Aylara göre tespit edilen uygunsuzluk', sayilar: _yoAylik(l, k => k.bildirimTarihi || k.olusturmaTarihi, y) },
      dagilimlar: [{ baslik: 'Risk seviyesine göre', liste: _yoDag(l, k => k.riskSeviyesi) }, { baslik: 'Bölüme göre', liste: _yoDag(l, k => k.bolum, 12) }] };
  } },
  'saha-denetim': { ad: 'Saha Denetim', kaynak: k => k === 'saha', veri: y => {
    const s = _mvOku('saha_denetimleri').filter(d => _mvYilMi(d.tarih, y));
    const l = _mvOku('saha_lokasyon_denetimleri').filter(d => _mvYilMi(d.tarih, y));
    return { kpi: [['Saha kontrolü', s.length + l.length], ['Konu bazlı', s.length], ['Lokasyon bazlı', l.length], ['Kontrol edilen lokasyon', l.reduce((t, d) => t + ((d.ziyaretler || []).length), 0)]],
      aylik: { baslik: 'Aylara göre saha kontrolü', sayilar: _yoAylik(s.concat(l), d => d.tarih, y) },
      dagilimlar: [{ baslik: 'Kontrol türleri', liste: _yoDag(s, d => d.denetimTuru).concat(l.length ? [{ etiket: 'Lokasyon bazlı kontrol', sayi: l.length }] : []) }] };
  } },
  'tespit-oneri': { ad: 'Tespit ve Öneri Defteri', kaynak: k => k === 'tespit', veri: y => {
    const l = _mvOku('tespit_oneri_kayitlari').filter(k => _mvYilMi(k.tespitTarihi, y));
    return { kpi: [['Tespit / öneri', l.length], ['Kapatılan', _mvSay(l, k => !!k.kapanisTarihi)], ['Açık', _mvSay(l, k => !k.kapanisTarihi)]],
      aylik: { baslik: 'Aylara göre deftere yazılan', sayilar: _yoAylik(l, k => k.tespitTarihi, y) },
      dagilimlar: [{ baslik: 'Önceliğe göre', liste: _yoDag(l, k => k.oncelik) }, { baslik: 'Bölüme göre', liste: _yoDag(l, k => k.bolum, 12) }] };
  } },
  'kkd': { ad: 'KKD Takibi', kaynak: k => k === 'kkd', veri: y => {
    const z = _mvOku('kkd_zimmetler').filter(x => _mvYilMi(x.degisimTarihi || x.olusturmaTarihi, y));
    const i = _mvOku('kkd_ihlaller').filter(x => _mvYilMi(x.tarih, y));
    return { kpi: [['KKD zimmeti', z.length], ['Zimmet verilen kişi', new Set(z.map(x => x.personelId || x.personelAdi).filter(Boolean)).size], ['KKD ihlali', i.length]],
      aylik: { baslik: 'Aylara göre KKD zimmeti', sayilar: _yoAylik(z, x => x.degisimTarihi || x.olusturmaTarihi, y) },
      dagilimlar: [{ baslik: 'Zimmetlenen KKD', liste: _yoDag(z, x => x.kkdAdi, 12) }, { baslik: 'İhlal edilen KKD', liste: _yoDag(i, x => x.kkd) }] };
  } },
  'is-izni': { ad: 'İş İzinleri', kaynak: k => k === 'isizni', veri: y => {
    const l = _mvOku('is_izinleri').filter(i => _mvYilMi(i.baslangic || i.olusturmaTarihi, y) && !['Taslak', 'İptal', 'Reddedildi'].includes(i.durum));
    return { kpi: [['İş izni', l.length], ['Kapatılan', _mvSay(l, i => i.durum === 'Kapalı')], ['İzin türü', new Set(l.map(i => i.izinTuru)).size]],
      aylik: { baslik: 'Aylara göre iş izni', sayilar: _yoAylik(l, i => i.baslangic || i.olusturmaTarihi, y) },
      dagilimlar: [{ baslik: 'İzin türleri', liste: _yoDag(l, i => i.izinTuru) }] };
  } },
  'kimyasal': { ad: 'Kimyasal', kaynak: k => k === 'kimyasal', veri: () => {
    const l = _mvOku('kimyasal_envanteri').filter(k => !['İptal', 'Kullanım Dışı'].includes(k.durum));
    const proses = k => /Proseste/.test(k.kaynakTuru || '');
    return { kpi: [['Kimyasal', _mvSay(l, k => !proses(k))], ['Proseste oluşan', _mvSay(l, proses)], ['GBF/SDS mevcut', _mvSay(l, k => !proses(k) && k.sdsRevizyonTarihi)], ['Kritik / yüksek risk', _mvSay(l, k => ['Kritik', 'Yüksek'].includes(k.riskSeviyesi))]],
      dagilimlar: [{ baslik: 'Risk seviyesine göre', liste: _yoDag(l, k => k.riskSeviyesi) }, { baslik: 'Bölüme göre', liste: _yoDag(l, k => k.bolum, 12) }] };
  } },
  // Kullanıcı isteği: "personel modülünde hangi sicilde kaç kişi olduğu yazsın".
  // Çalışan sayısı yıl sonu (içinde bulunulan yılda bugün) itibarıyladır.
  'personel': { ad: 'Personel', kaynak: () => false, satirsiz: true, veri: y => {
    const bugun = new Date().toISOString().slice(0, 10);
    const sinir = String(y) === bugun.slice(0, 4) ? bugun : `${y}-12-31`;
    const tum = _mvOku('personel');
    const calisan = tum.filter(p => (!p.iseGirisTarihi || String(p.iseGirisTarihi).slice(0, 10) <= sinir) && (!p.istenCikisTarihi || String(p.istenCikisTarihi).slice(0, 10) > sinir));
    return { kpi: [[`Çalışan (${sinir.split('-').reverse().join('.')} itibarıyla)`, calisan.length], ['Yıl içinde işe giren', _mvSay(tum, p => _mvYilMi(p.iseGirisTarihi, y))], ['Yıl içinde ayrılan', _mvSay(tum, p => _mvYilMi(p.istenCikisTarihi, y))], ['İşyeri sicili', new Set(calisan.map(p => (p.isveren || '').trim()).filter(Boolean)).size]],
      tablo: { baslik: 'İşyeri siciline göre çalışan sayısı', sutun: 'İşyeri Sicili', liste: _yoDag(calisan, p => p.isveren || 'Belirtilmemiş', 50) },
      aylik: { baslik: 'Aylara göre işe giriş', sayilar: _yoAylik(tum, p => p.iseGirisTarihi, y) },
      dagilimlar: [{ baslik: 'İşyeri siciline göre çalışan', liste: _yoDag(calisan, p => p.isveren || 'Belirtilmemiş', 15) }, { baslik: 'Bölüme göre çalışan', liste: _yoDag(calisan, p => p.bolum, 15) }] };
  } },
  'yuklenici': { ad: 'Yüklenici', kaynak: k => k === 'yuklenici', veri: () => {
    const f = _mvOku('yuklenici_firmalari').filter(x => !x.pasif);
    const p = _mvOku('yuklenici_kisileri').filter(x => !x.pasif);
    return { kpi: [['Yüklenici firma', f.length], ['Yüklenici personel', p.length], ['İlk giriş (eğitim verilecek)', _mvSay(p, x => x.ilkGiris)]],
      dagilimlar: [{ baslik: 'Firmalara göre personel', liste: _yoDag(p, x => x.firmaAdi, 12) }] };
  } }
};

// Acil durum ekipman kontrolleri: kontrolGecmisi (core/data.js tutar) + son kontrol.
// Geçmiş tutulmaya başlamadan önceki kontroller için yalnızca son kontrol bilinir.
function _yoAcilEkipmanKontrolleri(y) {
  const ekipmanlar = _mvOku('acil_durum_ekipmanlari').filter(e => !['Pasif', 'Hurda', 'İptal'].includes(e.durum));
  const kontroller = [];
  ekipmanlar.forEach(e => {
    const tarihler = new Set();
    (Array.isArray(e.kontrolGecmisi) ? e.kontrolGecmisi : []).forEach(g => { if (_mvYilMi(g.tarih, y) && !tarihler.has(g.tarih)) { tarihler.add(g.tarih); kontroller.push({ ekipman: e, tarih: g.tarih, sonuc: g.sonuc, kontrolEden: g.kontrolEden }); } });
    const son = String(e.sonKontrol || '').slice(0, 10);
    if (_mvYilMi(son, y) && !tarihler.has(son)) kontroller.push({ ekipman: e, tarih: son, kontrolEden: e.kontrolEden });
  });
  const sonuc = e => (Object.values(e.kontrolCevaplari || {}).concat(Object.values(e.malzemeKontrolleri || {})).includes('Uygun Değil') ? 'Uygun değil' : 'Uygun');
  const kontrolEdilen = ekipmanlar.filter(e => kontroller.some(k => k.ekipman === e));
  const bugun = new Date().toISOString().slice(0, 10);
  return {
    ekipmanlar, kontroller, kontrolEdilen, sonuc,
    uygunDegil: kontrolEdilen.filter(e => sonuc(e) === 'Uygun değil'),
    suresiGecmis: ekipmanlar.filter(e => e.sonrakiKontrol && e.sonrakiKontrol < bugun),
    tupler: _mvOku('acil_durum_yangin_tupleri').filter(t => !['Pasif', 'Hurda', 'İptal'].includes(t.durum)),
    tupZiyaretleri: _mvOku('acil_durum_yangin_tupu_ziyaretleri').filter(z => _mvYilMi(z.tarih, y))
  };
}

function _yoModulAnahtari() {
  const m = location.pathname.match(/\/modules\/([^/]+)\//);
  return m ? decodeURIComponent(m[1]) : '';
}
function yillikOzetModulVarMi() { return !!_YO_MODULLER[_yoModulAnahtari()]; }

// ---- Grafikler (canvas → PNG; Word'e kopyalanabilir / indirilebilir) ----
const _YO_RENKLER = ['#1d4ed8', '#dc2626', '#16a34a', '#f59e0b', '#7c3aed', '#0891b2', '#db2777', '#65a30d', '#ea580c', '#475569', '#0ea5e9', '#a16207'];
function _yoAylikGrafik(baslik, sayilar) {
  const G = 1200, Y = 460, c = document.createElement('canvas'); c.width = G; c.height = Y;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, G, Y);
  x.fillStyle = '#0f172a'; x.font = 'bold 30px Arial'; x.fillText(baslik, 40, 50);
  const sol = 50, alt = 70, ust = 100, gen = G - sol - 30, yuk = Y - ust - alt;
  const tavan = Math.max(1, ...sayilar) * 1.15;
  const kolon = gen / 12;
  x.strokeStyle = '#e2e8f0'; x.lineWidth = 2; x.beginPath(); x.moveTo(sol, ust + yuk); x.lineTo(sol + gen, ust + yuk); x.stroke();
  sayilar.forEach((s, i) => {
    const h = (s / tavan) * yuk, bx = sol + i * kolon + kolon * 0.18, bw = kolon * 0.64;
    x.fillStyle = s ? '#1d4ed8' : '#cbd5e1'; x.fillRect(bx, ust + yuk - Math.max(h, s ? 4 : 2), bw, Math.max(h, s ? 4 : 2));
    x.textAlign = 'center';
    if (s) { x.fillStyle = '#0f172a'; x.font = 'bold 24px Arial'; x.fillText(String(s), bx + bw / 2, ust + yuk - h - 10); }
    x.fillStyle = '#475569'; x.font = '22px Arial'; x.fillText(_YO_AYLAR[i], bx + bw / 2, ust + yuk + 34);
  });
  x.textAlign = 'left'; x.fillStyle = '#64748b'; x.font = '20px Arial'; x.fillText('Toplam: ' + sayilar.reduce((a, b) => a + b, 0), sol, Y - 14);
  return c.toDataURL('image/png');
}
function _yoYatayGrafik(baslik, liste) {
  const satir = 44, G = 1200, ust = 80, Y = ust + Math.max(1, liste.length) * satir + 30;
  const c = document.createElement('canvas'); c.width = G; c.height = Y;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, G, Y);
  x.fillStyle = '#0f172a'; x.font = 'bold 30px Arial'; x.fillText(baslik, 40, 50);
  if (!liste.length) { x.fillStyle = '#64748b'; x.font = '22px Arial'; x.fillText('Kayıt yok', 40, ust + 30); return c.toDataURL('image/png'); }
  const toplam = liste.reduce((t, l) => t + l.sayi, 0), maks = Math.max(...liste.map(l => l.sayi));
  const etiketG = 420, cubukX = 40 + etiketG + 10, cubukG = G - cubukX - 140;
  liste.forEach((l, i) => {
    const y = ust + i * satir;
    x.fillStyle = '#334155'; x.font = '22px Arial'; x.textAlign = 'left';
    let e = l.etiket; while (x.measureText(e).width > etiketG && e.length > 4) e = e.slice(0, -2); if (e !== l.etiket) e = e.trimEnd() + '…';
    x.fillText(e, 40, y + 28);
    x.fillStyle = _YO_RENKLER[i % _YO_RENKLER.length]; x.fillRect(cubukX, y + 8, Math.max(4, (l.sayi / maks) * cubukG), satir - 16);
    x.fillStyle = '#0f172a'; x.font = 'bold 22px Arial'; x.fillText(`${l.sayi}  (%${Math.round(l.sayi * 100 / toplam)})`, cubukX + Math.max(4, (l.sayi / maks) * cubukG) + 12, y + 28);
  });
  return c.toDataURL('image/png');
}

function _yoK(v) { return String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }

let _yoSonSatirlar = [];
let _yoSonHizmet = null;
function _yoPencereKur() {
  if (document.getElementById('yoKatman')) return;
  const k = document.createElement('div');
  k.className = 'modal-katman'; k.id = 'yoKatman';
  k.innerHTML = `
    <div class="modal-kutu" style="max-width:1000px; position:relative;">
      <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap; margin-bottom:6px;">
        <h3 style="margin:0; flex:1;" id="yoBaslik">📊 Yıllık Özet</h3>
        <label style="font-size:13px; font-weight:600; margin:0;">Yıl <select id="yoYil" style="width:auto; display:inline-block; margin:0 0 0 6px;"></select></label>
        <button type="button" class="tablo-buton" id="yoKapatX">✕</button>
      </div>
      <div id="yoIcerik" style="max-height:70vh; overflow:auto;"></div>
      <div class="modal-eylemler" style="flex-wrap:wrap;">
        <span id="yoBilgi" style="font-size:12.5px; color:#15803d; margin-right:auto;"></span>
        <button type="button" class="ikincil" id="yoKopyala" style="width:auto;">📋 Metni Kopyala</button>
        <button type="button" class="ikincil" id="yoYazdir" style="width:auto;">🖨️ Yazdır</button>
        <button type="button" class="birincil" id="yoEkle" style="width:auto;" title="Bu özet satırını Yıllık Değerlendirme ve Planlama > Yıllık Değerlendirme Raporu'na ekler (varsa günceller)">➕ Yıllık Değerlendirmeye Ekle</button>
      </div>
    </div>`;
  document.body.appendChild(k);
  const buYil = new Date().getFullYear();
  // Kullanıcı isteği: "yıl yıl ayrı seçme yapabileyim" — son 5 yıl + gelecek yıl.
  const yillar = []; for (let y = buYil + 1; y >= buYil - 5; y--) yillar.push(y);
  document.getElementById('yoYil').innerHTML = yillar.map(y => `<option ${y === buYil ? 'selected' : ''}>${y}</option>`).join('');
  document.getElementById('yoYil').addEventListener('change', _yoCiz);
  document.getElementById('yoKapatX').addEventListener('click', () => k.classList.remove('acik'));
  document.getElementById('yoKopyala').addEventListener('click', _yoKopyala);
  document.getElementById('yoYazdir').addEventListener('click', _yoYazdir);
  document.getElementById('yoEkle').addEventListener('click', _yoRaporaEkle);
}

function yillikOzetPenceresiniAc() {
  _yoPencereKur();
  _yoCiz();
  document.getElementById('yoKatman').classList.add('acik');
}

function _yoCiz() {
  const tanim = _YO_MODULLER[_yoModulAnahtari()];
  const yil = document.getElementById('yoYil').value;
  document.getElementById('yoBilgi').textContent = '';
  document.getElementById('yoBaslik').textContent = `📊 Yıllık Özet — ${tanim.ad} — ${yil}`;
  const meta = (_yoRaporGetir(yil) || {}).meta || {};
  const sonuc = yillikRaporModulOnerileri(yil, meta);
  _yoSonHizmet = sonuc.hizmetPersoneli;
  _yoSonSatirlar = sonuc.oneriler.filter(o => tanim.kaynak(o.kaynak));
  const v = tanim.veri(yil);
  _yoSonVeri = v;
  const kpi = (v.kpi || []).map(([e, d]) => `<div class="istatistik-kutu"><span>${_yoK(e)}</span><b>${_yoK(d)}</b></div>`).join('');
  const sayiTablosu = v.tablo && v.tablo.liste.length ? `
    <h4 style="margin:6px 0;">${_yoK(v.tablo.baslik)}</h4>
    <table class="veri-tablosu" style="font-size:13px; max-width:560px; margin-bottom:14px;">
      <thead><tr><th>${_yoK(v.tablo.sutun)}</th><th style="width:90px;">Kişi</th></tr></thead>
      <tbody>${v.tablo.liste.map(s => `<tr><td>${_yoK(s.etiket)}</td><td style="text-align:center;"><b>${s.sayi}</b></td></tr>`).join('')}
        <tr><td><b>Toplam</b></td><td style="text-align:center;"><b>${v.tablo.liste.reduce((t, s) => t + s.sayi, 0)}</b></td></tr></tbody>
    </table>` : '';
  const grafikler = [];
  if (v.aylik && v.aylik.sayilar.some(Boolean)) grafikler.push({ ad: v.aylik.baslik, url: _yoAylikGrafik(v.aylik.baslik, v.aylik.sayilar) });
  (v.dagilimlar || []).filter(d => d.liste.length).forEach(d => grafikler.push({ ad: d.baslik, url: _yoYatayGrafik(d.baslik, d.liste) }));
  const dosyaAdi = ad => `${tanim.ad}_${yil}_${ad}`.replace(/[^\p{L}\p{N}]+/gu, '_') + '.png';
  const satirTablosu = _yoSonSatirlar.length ? `
    <table class="veri-tablosu" style="font-size:12.5px;">
      <thead><tr><th>Yapılan Çalışmalar</th><th>Tarih</th><th>Yapan Kişi ve Unvanı</th><th>Tekrar</th><th>Kullanılan Yöntem</th><th>Sonuç ve Yorum</th></tr></thead>
      <tbody>${_yoSonSatirlar.map(s => `<tr><td><b>${_yoK(s.work)}</b></td><td>${_yoK(s.date)}</td><td>${_yoK(s.person)}</td><td>${_yoK(s.repeat)}</td><td>${_yoK(s.method)}</td><td>${_yoK(s.result)}</td></tr>`).join('')}</tbody>
    </table>` : (tanim.satirsiz ? '' : `<div class="bos-durum gorunur">${_yoK(yil)} yılı için bu modülde kayıt bulunamadı.</div>`);
  document.getElementById('yoIcerik').innerHTML = `
    <div class="istatistik-grid" style="margin-bottom:12px;">${kpi}</div>
    ${sayiTablosu}
    ${grafikler.length ? `<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(380px, 1fr)); gap:12px; margin-bottom:14px;">
      ${grafikler.map(g => `<div style="border:1px solid var(--kenarlik); border-radius:8px; padding:6px; background:#fff;">
        <img src="${g.url}" alt="${_yoK(g.ad)}" style="width:100%; display:block;">
        <a href="${g.url}" download="${_yoK(dosyaAdi(g.ad))}" style="font-size:12px;">⬇ Grafiği indir (PNG)</a>
        <span style="font-size:11px; color:var(--metin-soluk);"> · ya da sağ tıklayıp kopyalayın</span>
      </div>`).join('')}
    </div>` : ''}
    ${tanim.satirsiz ? '' : `<h4 style="margin:6px 0;">Yıllık Değerlendirme Raporu satırı</h4>
    <p style="font-size:12px; color:var(--metin-soluk); margin:0 0 6px;">"Yıllık Değerlendirmeye Ekle" bu satırı raporun ${_yoK(yil)} yılına ekler; daha önce eklendiyse günceller. Raporda dilediğiniz gibi düzenleyebilirsiniz.</p>
    ${satirTablosu}`}`;
  document.getElementById('yoEkle').style.display = tanim.satirsiz ? 'none' : '';
  document.getElementById('yoEkle').disabled = !_yoSonSatirlar.length;
}

// Kopyalanan metin: özet sayılar, sayı tablosu ve (varsa) rapor satırı.
let _yoSonVeri = null;
function _yoMetin() {
  const v = _yoSonVeri || {};
  const bolumler = [];
  if ((v.kpi || []).length) bolumler.push(v.kpi.map(([e, d]) => `${e}: ${d}`).join('\n'));
  if (v.tablo && v.tablo.liste.length) bolumler.push(v.tablo.baslik + '\n' + v.tablo.liste.map(s => `${s.etiket}: ${s.sayi}`).join('\n') + `\nToplam: ${v.tablo.liste.reduce((t, s) => t + s.sayi, 0)}`);
  return bolumler.concat(_yoSonSatirlar.map(s => [
    `Yapılan Çalışmalar: ${s.work}`, `Tarih / Geçerlilik: ${s.date}`, `Yapan Kişi ve Unvanı: ${s.person}`,
    `Tekrar Sayısı: ${s.repeat}`, `Kullanılan Yöntem: ${s.method}`, `Sonuç ve Yorum: ${s.result}`
  ].join('\n'))).join('\n\n');
}

async function _yoKopyala() {
  const metin = _yoMetin();
  try { await navigator.clipboard.writeText(metin); document.getElementById('yoBilgi').textContent = '✓ Metin panoya kopyalandı.'; }
  catch (e) { prompt('Metni kopyalayın (Ctrl+C):', metin); }
}

function _yoRaporaEkle() {
  const yil = document.getElementById('yoYil').value;
  const s = yillikRaporModulVerisiniUygula(yil, _yoSonSatirlar, _yoSonHizmet, true);
  const kok = location.pathname.replace(/modules\/[^/]+\/[^/]*$/, '');
  document.getElementById('yoBilgi').innerHTML = `✓ ${yil} Yıllık Değerlendirme Raporu'na ${s.eklenen ? s.eklenen + ' satır eklendi' : ''}${s.eklenen && s.guncellenen ? ', ' : ''}${s.guncellenen ? s.guncellenen + ' satır güncellendi' : ''}. <a href="${kok}modules/yillik-plan/index.html" target="_blank">Raporu aç ↗</a>`;
}

function _yoYazdir() {
  const icerik = document.getElementById('yoIcerik').innerHTML.replace(/<a [^>]*download[^>]*>[\s\S]*?<\/a>/g, '').replace(/<span[^>]*>\s*· ya da sağ tıklayıp kopyalayın<\/span>/g, '');
  const w = window.open('', '_blank');
  if (!w) { alert('Yazdırma penceresi açılamadı (açılır pencere engelleyicisini kontrol edin).'); return; }
  const firma = typeof aktifFirmaGetir === 'function' ? aktifFirmaGetir() : null;
  w.document.write(`<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${_yoK(document.getElementById('yoBaslik').textContent)}</title>
    <style>body{font-family:Arial,sans-serif;margin:16px;color:#0f172a} .istatistik-grid{display:flex;flex-wrap:wrap;gap:8px} .istatistik-kutu{border:1px solid #cbd5e1;border-radius:6px;padding:6px 10px;min-width:120px} .istatistik-kutu span{display:block;font-size:11px;color:#475569} .istatistik-kutu b{font-size:20px} img{max-width:100%} table{border-collapse:collapse;width:100%;font-size:11px} th,td{border:1px solid #94a3b8;padding:4px;vertical-align:top;text-align:left} div[style*="grid"]{display:block!important} div[style*="grid"]>div{margin-bottom:10px;page-break-inside:avoid}</style></head>
    <body><h2 style="margin:0 0 4px;">${_yoK(document.getElementById('yoBaslik').textContent.replace('📊 ', ''))}</h2><div style="font-size:12px;color:#475569;margin-bottom:10px;">${_yoK(firma ? firma.ad : '')}</div>${icerik}</body></html>`);
  w.document.close();
  setTimeout(() => { w.focus(); w.print(); }, 400);
}