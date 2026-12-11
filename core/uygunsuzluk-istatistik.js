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
  // Kullanıcı (2026-12-11): "burada toplama gerek yok" — tek yıl varken Toplam
  // sütunları o yılın aynısı; yalnız birden fazla yıl varsa gösterilir.
  return { yillar, satirlar, toplam, toplamSutunu: yillar.length > 1 };
}

// ---- Sorumlu adı standartlaştırma (kullanıcı isteği 2026-12-11: aynı müdürlük
// farklı yazımlarla ayrı satır çıkıyordu). Kayıtlara dokunulmaz; eşleme yalnız
// istatistikte uygulanır. Saklama: { normalAnahtar: hedefAd }; hedef '' = olduğu
// gibi, UYG_SORUMLU_YOKSAY = "Sorumlu belirtilmemiş" say.
const UYG_SORUMLU_YOKSAY = '__yoksay__';

function uygunsuzlukSorumluAnahtari(ad) {
  return String(ad || '').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim();
}

// Benzerlik için kaba normal biçim: Türkçe harfler sadeleşir, "ve", "müdürlüğü"
// (ve yaygın yazım hataları), noktalama atılır.
function _uygSorumluKok(ad) {
  const harf = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
  return String(ad || '').toLocaleLowerCase('tr-TR').replace(/[çğıöşüâîû]/g, c => harf[c])
    .replace(/m[uü]d[uü]r[uü]?l[uü]g[uü]|mudurlugu|mudurulugu|mud\.?(?=\s|$)|mudurluk/g, ' ')
    .replace(/\bve\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
}

// Ham sorumlu adı için firma müdürlük listesinden öneri (yoksa '').
function uygunsuzlukSorumluOnerisi(ham, liste) {
  const k = _uygSorumluKok(ham);
  if (!k) return '';
  const adaylar = (liste || []).map(b => ({ b, k: _uygSorumluKok(b) })).filter(x => x.k);
  const tam = adaylar.find(x => x.k === k);
  if (tam) return tam.b;
  const icerir = adaylar.filter(x => (` ${k} `).includes(` ${x.k} `) || (` ${x.k} `).includes(` ${k} `));
  return icerir.length === 1 ? icerir[0].b : '';
}

function uygunsuzlukSorumlulari(k, eslesme) {
  const es = eslesme || {};
  const sonuc = [];
  String((k && k.sorumlu) || '').split(/[,;\n]+/).map(x => x.trim()).filter(Boolean).forEach(ham => {
    const hedef = es[uygunsuzlukSorumluAnahtari(ham)];
    const ad = hedef === UYG_SORUMLU_YOKSAY ? '' : (hedef || ham);
    if (ad && !sonuc.some(x => uygunsuzlukSorumluAnahtari(x) === uygunsuzlukSorumluAnahtari(ad))) sonuc.push(ad);
  });
  return sonuc.length ? sonuc : ['Sorumlu belirtilmemiş'];
}

// kayitlar: uygunsuzluk kayıtları; konular: [{id, ad}].
// secenek.sorumluEslesme verilmezse kayıtlı eşleme (İSG uygunsuzlukları) okunur.
function uygunsuzlukAcikKapaliIstatistigi(kayitlar, konular, secenek) {
  const kl = konular || [];
  const s = secenek || {};
  const eslesme = s.sorumluEslesme || (typeof oku === 'function' && typeof tenantAnahtar === 'function'
    ? oku(typeof uygunsuzlukAnahtari === 'function' ? uygunsuzlukAnahtari('uygunsuzluk_sorumlu_eslesmeleri') : tenantAnahtar('uygunsuzluk_sorumlu_eslesmeleri'), {}) || {}
    : {});
  const konuAdi = k => [String(k.konuAdi || (kl.find(x => x.id === k.konuId) || {}).ad || 'Konusuz kayıtlar').trim()];
  return {
    sorumlu: _uiAcikKapaliTablo(kayitlar || [], k => uygunsuzlukSorumlulari(k, eslesme), s),
    konu: _uiAcikKapaliTablo(kayitlar || [], konuAdi, s)
  };
}
