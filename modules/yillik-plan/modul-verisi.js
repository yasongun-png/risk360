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
function _mvDagilim(liste, fn) {
  const m = new Map();
  liste.forEach(x => { const a = String(fn(x) || '').trim(); if (a) m.set(a, (m.get(a) || 0) + 1); });
  return Array.from(m.entries()).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} (${v})`).join(', ');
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
    const tamam = _mvSay(kararlar, k => k.durum === 'Tamamlandı');
    ekle('kurul', 'Toplantı Yönetimi', {
      work: 'İş Sağlığı ve Güvenliği Kurulu Toplantıları',
      date: _mvTarihListesi(toplantilar.map(t => t.tarih), y),
      person: 'İSG Kurulu' + (uzman ? ` — Sekreter: ${uzman}` : ''),
      repeat: toplantilar.length,
      method: 'İş Sağlığı ve Güvenliği Kurulları Hakkında Yönetmelik',
      result: `${toplantilar.length} kurul toplantısı yapılmıştır.${kararlar.length ? ` Alınan ${kararlar.length} karardan ${tamam} adedi tamamlanmış, ${kararlar.length - tamam} adedinin takibi sürmektedir.` : ''}`
    });
  }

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

  // ---- İş kazaları ve ramak kala ----
  const KAZA = ['Kayıp Gün (LTI)', 'Kısıtlı İş / Transfer (DART)', 'Tıbbi Tedavi', 'Ölüm'];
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
function yillikRaporModulVerisiniUygula(yil, secilenler, hizmetPersoneli, metaDoldur) {
  const rapor = raporYilGetir(yil) || { meta: bosRaporMeta(), rows: [] };
  let eklenen = 0, guncellenen = 0;
  secilenler.forEach(o => {
    const alanlar = { work: o.work, date: o.date, person: o.person, repeat: o.repeat, method: o.method, result: o.result, kaynak: o.kaynak };
    const mevcut = rapor.rows.find(r => r.kaynak && r.kaynak === o.kaynak);
    if (mevcut) { Object.assign(mevcut, alanlar); guncellenen++; } else { rapor.rows.push(raporSatiriOlustur(alanlar)); eklenen++; }
  });
  const metaDolan = [];
  if (metaDoldur && hizmetPersoneli) {
    if (!rapor.meta.expert && hizmetPersoneli.uzman.length) { rapor.meta.expert = hizmetPersoneli.uzman.join(', '); metaDolan.push('İG Uzmanı'); }
    if (!rapor.meta.doctor && hizmetPersoneli.hekim.length) { rapor.meta.doctor = hizmetPersoneli.hekim.join(', '); metaDolan.push('İşyeri Hekimi'); }
  }
  raporYilKaydet(yil, rapor);
  return { eklenen, guncellenen, metaDolan };
}
