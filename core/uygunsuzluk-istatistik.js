// Uygunsuzluk kapatılan / açık istatistiği — yıl yıl, sorumlu bölüme ve konuya göre.
// Kullanıcı isteği (2026-12-11): "saha uygunsuzlukları vb. konu konu ayrı kaç adet
// kapatıldı kaç adet açık, yıl yıl", "hangi bölümün sorumluluğunda kaç adet
// kapatıldı, kaç adet açık", "uygunsuzluk raporlarının başına koyalım, aynı
// zamanda İSG kuruluna koyalım". Uygunsuzluk ekranı, Word raporu ve kurul PPTX'i
// aynı hesabı kullanır.
//  - Yıl = bildirim tarihi. İptal edilenler sayılmaz.
//  - sinirTarih verilirse (kurul toplantı tarihi): o tarihten sonra bildirilenler
//    sayılmaz; o tarihten sonra kapatılanlar o tarihte "açık" sayılır.
//  - Sorumlu alanında birden fazla bölüm/kişi yazılmışsa (virgülle) her birine sayılır.
//  - enFazlaYil: sütun sayısı sınırı; daha eski yıllar tek "≤YYYY" sütununda toplanır.

function _uiAcikKapaliTablo(kayitlar, grupFn, secenek) {
  const s = secenek || {};
  const sinir = s.sinirTarih || '';
  const gecerli = kayitlar.filter(k => k && k.durum !== 'İptal' && !k.silindi &&
    (!sinir || !k.bildirimTarihi || String(k.bildirimTarihi).slice(0, 10) <= sinir));
  const kapaliMi = k => k.durum === 'Kapalı' && (!sinir || !k.kapanisTarihi || String(k.kapanisTarihi).slice(0, 10) <= sinir);
  const tumYillar = Array.from(new Set(gecerli.map(k => String(k.bildirimTarihi || '').slice(0, 4)).filter(y => /^\d{4}$/.test(y)))).sort();
  const enFazla = s.enFazlaYil || 0;
  let yillar = tumYillar, birlesik = '';
  if (enFazla && tumYillar.length > enFazla) {
    const kalan = tumYillar.slice(-(enFazla - 1));
    birlesik = '≤' + tumYillar[tumYillar.length - enFazla];
    yillar = [birlesik].concat(kalan);
  }
  const yilEtiketi = k => {
    const y = String(k.bildirimTarihi || '').slice(0, 4);
    if (!/^\d{4}$/.test(y)) return 'Tarihsiz';
    return birlesik && !yillar.includes(y) ? birlesik : y;
  };
  if (gecerli.some(k => yilEtiketi(k) === 'Tarihsiz')) yillar = yillar.concat(['Tarihsiz']);

  const gruplar = new Map();
  gecerli.forEach(k => {
    const y = yilEtiketi(k);
    const kapali = kapaliMi(k);
    grupFn(k).forEach(ad => {
      const anahtar = String(ad).toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim();
      const g = gruplar.get(anahtar) || { ad, yil: {}, kapali: 0, acik: 0 };
      const h = g.yil[y] = g.yil[y] || { kapali: 0, acik: 0 };
      if (kapali) { h.kapali++; g.kapali++; } else { h.acik++; g.acik++; }
      gruplar.set(anahtar, g);
    });
  });
  const satirlar = Array.from(gruplar.values())
    .sort((a, b) => (b.kapali + b.acik) - (a.kapali + a.acik) || a.ad.localeCompare(b.ad, 'tr'));
  const toplam = { ad: 'Toplam', yil: {}, kapali: 0, acik: 0 };
  // Toplam satırı kayıt sayısıdır (birden fazla sorumlu yazılan kayıt bir kez sayılır).
  gecerli.forEach(k => {
    const y = yilEtiketi(k);
    const h = toplam.yil[y] = toplam.yil[y] || { kapali: 0, acik: 0 };
    if (kapaliMi(k)) { h.kapali++; toplam.kapali++; } else { h.acik++; toplam.acik++; }
  });
  satirlar.forEach(g => { g.oran = (g.kapali + g.acik) ? Math.round(g.kapali * 100 / (g.kapali + g.acik)) : null; });
  toplam.oran = (toplam.kapali + toplam.acik) ? Math.round(toplam.kapali * 100 / (toplam.kapali + toplam.acik)) : null;
  return { yillar, satirlar, toplam };
}

function uygunsuzlukSorumlulari(k) {
  const parca = String((k && k.sorumlu) || '').split(/[,;\n]+/).map(x => x.trim()).filter(Boolean);
  return parca.length ? parca : ['Sorumlu belirtilmemiş'];
}

// kayitlar: uygunsuzluk kayıtları; konular: [{id, ad}].
function uygunsuzlukAcikKapaliIstatistigi(kayitlar, konular, secenek) {
  const kl = konular || [];
  const konuAdi = k => [String(k.konuAdi || (kl.find(x => x.id === k.konuId) || {}).ad || 'Konusuz kayıtlar').trim()];
  return {
    sorumlu: _uiAcikKapaliTablo(kayitlar || [], uygunsuzlukSorumlulari, secenek),
    konu: _uiAcikKapaliTablo(kayitlar || [], konuAdi, secenek)
  };
}
